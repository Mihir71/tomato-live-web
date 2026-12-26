import { createActors, RIDER_CAPACITY, waitUntilAwake } from '../api/actors.ts';
import { type Actor, answerOrStop, DemoProblem, describeProblem } from '../api/client.ts';
import { sleep } from '../api/sleep.ts';
import { acceptOffer, listOffers, payOrder, placeOrder, readOrder, sendPosition, setOrderStatus } from '../api/orders.ts';
import type { Place } from './cities.ts';
import { CHECK_OFFERS_EVERY_MS } from './order-demo.ts';
import { randomPlaceAtSea } from './sea.ts';

export const RUSH_RIDERS = 10;
// Exactly as many as the riders can carry, so every place must be found and none may be used twice.
export const RUSH_ORDERS = RUSH_RIDERS * RIDER_CAPACITY;

const REPORT_POSITIONS_EVERY_MS = 20_000; // a rider goes offline after 60 silent seconds
const GIVE_UP_AFTER_MS = 120_000;

export type RushHour = {
  stage: 'placing' | 'matching' | 'delivering' | 'finished' | 'failed';
  problem: string | null;
  // For each rider, the orders they accepted.
  ordersOfRiders: string[][];
  delivered: number;
  // Counted again from the orders on the server, not from our own list.
  ordersWithTwoRiders: number;
  ridersWithTooMany: number;
  matchedInMs: number | null;
};

// Makes 20 orders ready at the same moment for 10 riders, who all accept as fast as they can.
// It always runs to its end, also when the visitor leaves: orders without a rider would stand in the way of other people's.
export async function runRushHour(onChange: (state: RushHour) => void): Promise<void> {
  let state: RushHour = {
    stage: 'placing',
    problem: null,
    ordersOfRiders: Array.from({ length: RUSH_RIDERS }, () => []),
    delivered: 0,
    ordersWithTwoRiders: 0,
    ridersWithTooMany: 0,
    matchedInMs: null,
  };
  const change = (changes: Partial<RushHour>) => {
    state = { ...state, ...changes };
    onChange(state);
  };
  change({});
  const { signal } = new AbortController();

  try {
    if (!(await waitUntilAwake(signal))) throw new DemoProblem('The server did not wake up.');
    // Rush hour is not drawn on the map, so it can happen where nobody else is.
    const place = randomPlaceAtSea();
    const { riders, restaurants, customers } = answerOrStop(await createActors(RUSH_RIDERS, place, signal));
    const [restaurant, customer] = [restaurants[0]!, customers[0]!];
    const orderIds = await Promise.all(Array.from({ length: RUSH_ORDERS }, () => placePaidOrder(restaurant, customer, place, signal)));
    const reportPositions = () => Promise.all(riders.map((rider) => sendPosition(rider, place, signal)));
    await reportPositions();

    change({ stage: 'matching' });
    const readyAt = Date.now();
    const readyAnswers = await Promise.all(orderIds.map((orderId) => setOrderStatus(orderId, 'READY', restaurant, signal)));
    // If one was refused, the others still need their riders. The refusal is shown at the end.
    const readyCount = readyAnswers.filter((answer) => answer.ok).length;
    let positionsAt = Date.now();
    while (state.ordersOfRiders.flat().length < readyCount) {
      if (Date.now() - readyAt > GIVE_UP_AFTER_MS) throw new DemoProblem('Not every order found a rider in time.');
      if (Date.now() - positionsAt > REPORT_POSITIONS_EVERY_MS) {
        positionsAt = Date.now();
        await reportPositions();
      }
      await Promise.all(
        riders.map(async (rider, riderIndex) => {
          for (const orderId of await acceptAllOffers(rider, signal)) {
            change({
              ordersOfRiders: state.ordersOfRiders.map((orders, index) => (index === riderIndex ? [...orders, orderId] : orders)),
            });
          }
        }),
      );
      await sleep(CHECK_OFFERS_EVERY_MS, signal);
    }
    change({ matchedInMs: Date.now() - readyAt });

    const savedRiders = await Promise.all(orderIds.map(async (orderId) => answerOrStop(await readOrder(orderId, customer, signal)).rider_id));
    change({ ...countMistakes(state.ordersOfRiders, orderIds, savedRiders, riders), stage: 'delivering' });

    await Promise.all(
      riders.map(async (rider, riderIndex) => {
        for (const orderId of state.ordersOfRiders[riderIndex]!) {
          answerOrStop(await setOrderStatus(orderId, 'PICKED_UP', rider, signal));
          answerOrStop(await setOrderStatus(orderId, 'DELIVERED', rider, signal));
          change({ delivered: state.delivered + 1 });
        }
      }),
    );
    readyAnswers.forEach(answerOrStop);
    change({ stage: 'finished' });
  } catch (error) {
    change({ stage: 'failed', problem: describeProblem(error) });
  }
}

// Compares what the riders were told with what the server saved.
export function countMistakes(
  ordersOfRiders: string[][],
  orderIds: string[],
  savedRiders: (string | null)[],
  riders: { id: string }[],
): Pick<RushHour, 'ordersWithTwoRiders' | 'ridersWithTooMany'> {
  const ordersWithTwoRiders = orderIds.filter((orderId, orderIndex) => {
    const riderIds = new Set(riders.filter((_rider, index) => ordersOfRiders[index]!.includes(orderId)).map(({ id }) => id));
    const savedRider = savedRiders[orderIndex];
    if (savedRider) riderIds.add(savedRider);
    return riderIds.size > 1;
  }).length;
  const ridersWithTooMany = riders.filter(({ id }) => savedRiders.filter((saved) => saved === id).length > RIDER_CAPACITY).length;
  return { ordersWithTwoRiders, ridersWithTooMany };
}

async function placePaidOrder(restaurant: Actor, customer: Actor, place: Place, signal: AbortSignal): Promise<string> {
  const items = [{ name: 'Thali', price: 150, quantity: 1 }];
  const order = { customer, restaurant, items, drop: place, idempotencyKey: crypto.randomUUID() };
  const { id } = answerOrStop(await placeOrder(order, signal));
  answerOrStop(await payOrder(id, customer, signal));
  answerOrStop(await setOrderStatus(id, 'ACCEPTED', restaurant, signal));
  return id;
}

async function acceptAllOffers(rider: Actor, signal: AbortSignal): Promise<string[]> {
  const list = await listOffers(rider, signal);
  if (!list.ok) return [];
  const accepted = await Promise.all(
    list.data.offers.map(async ({ offer_id, order_id }) => {
      const answer = await acceptOffer(offer_id, rider, signal);
      if (answer.ok) return [order_id];
      // The accept can be saved although its answer got lost.
      const saved = await readOrder(order_id, rider, signal);
      return saved.ok && saved.data.rider_id === rider.id ? [order_id] : [];
    }),
  );
  return accepted.flat();
}
