import { type Actors, createActors, waitUntilAwake } from '../api/actors.ts';
import { type Actor, type Answer, answerOrStop, callApi, DemoProblem, describeProblem } from '../api/client.ts';
import { sleep } from '../api/sleep.ts';
import { followOrder, type OrderUpdate } from '../api/follow-order.ts';
import { acceptOffer, listOffers, type NextStatus, payOrder, placeOrder, sendPosition, setOrderStatus } from '../api/orders.ts';
import { createStore, type Store } from '../store.ts';
import type { BasketItem } from './basket.ts';
import { type City, type Restaurant, RIDER_NAMES } from './cities.ts';
import { placeOnRoute, type Route } from './route.ts';
import { randomPlaceAtSea } from './sea.ts';

// What the kitchen or the rider can do next. The visitor presses a button, or autopilot does it.
export type Action = 'accept_order' | 'food_ready' | 'accept_offer' | 'pick_up' | 'deliver';

const AUTOPILOT_WAITS_MS: Record<Action, number> = {
  accept_order: 4_000,
  food_ready: 6_000,
  accept_offer: 5_000,
  pick_up: 2_500,
  deliver: 2_500,
};
// Riders keep the free database awake. So a forgotten page may not wait for its visitor forever.
const IDLE_LIMIT_MS = 60_000;
const CHECK_BUTTONS_EVERY_MS = 100;

// Much faster than real life, so nobody has to watch for 20 minutes.
const RIDE_TO_RESTAURANT_MS = 14_000;
const RIDE_TO_HOME_MS = 36_000;

// The rider with the food reports more often than the 5 seconds of real life, because the ride is so fast.
export const MOVING_RIDER_REPORTS_EVERY_MS = 2_000;
const STANDING_RIDERS_REPORT_EVERY_MS = 5_000;
export const CHECK_OFFERS_EVERY_MS = 1_500;
// After the server has saved the delivery, the live stream should say so at once.
const WAIT_FOR_LAST_UPDATE_MS = 30_000;
const GIVE_UP_SEARCH_AFTER_MS = 5 * 60_000;

// The same as SECONDS_TO_ACCEPT in the backend.
export const OFFER_LIFETIME_MS = 30_000;

export type Offer = { id: string; riderIndex: number; seenAt: number; ignored: boolean };

export type OrderDemoState = {
  stage: 'waking' | 'running' | 'delivered' | 'failed';
  problem: string | null;
  orderId: string | null;
  total: number;
  paid: boolean;
  // The newest message of the live stream. Status, rider position and arrival time come only from here.
  update: OrderUpdate | null;
  // The action that can be done now.
  nextAction: Action | null;
  offer: Offer | null;
  riderIndex: number | null;
  autopilot: boolean;
  tookOver: boolean; // autopilot switched itself on
  ignoreNextOffer: boolean;
  lateAccept: Answer<unknown> | null;
};

export type OrderDemo = {
  city: City;
  restaurantName: string;
  items: BasketItem[];
  routes: CityRoutes;
  store: Store<OrderDemoState>;
  press: (action: Action) => void;
  setAutopilot: (on: boolean) => void;
  ignoreNextOffer: () => void;
  // Sends the same order again.
  repeatOrder: (times: number) => Promise<Answer<{ id: string }>[]>;
  sendFalsePayment: () => Promise<Answer<unknown>>;
  askSupport: (question: string) => Promise<Answer<SupportAnswer>>;
  stop: () => void;
};

export type SupportAnswer = { answer: string; source: 'ai' | 'fixed' };

export type CityRoutes = { toHome: Route; toRestaurant: Route[] };

const START: OrderDemoState = {
  stage: 'waking',
  problem: null,
  orderId: null,
  total: 0,
  paid: false,
  update: null,
  nextAction: null,
  offer: null,
  riderIndex: null,
  autopilot: true,
  tookOver: false,
  ignoreNextOffer: false,
  lateAccept: null,
};

// Plays one real order from the first request to the delivery, as customer, kitchen and riders at once.
export function startOrderDemo(city: City, { name: restaurantName }: Restaurant, items: BasketItem[], routes: CityRoutes): OrderDemo {
  const store = createStore<OrderDemoState>(START);
  const ending = new AbortController();
  const { signal } = ending;
  // The visitor can still try the buttons after the delivery, so their requests end only when the visitor leaves.
  const leaving = new AbortController();
  const idempotencyKey = crypto.randomUUID();
  const riderPlaces = routes.toRestaurant.map((route) => route.points[0]!);
  let actors: Actors;
  // How long the visitor has not touched anything while there was a button to press.
  let idleMs = 0;
  let ridersAreOnline = false;
  let isFindingRider = false; // from the moment the kitchen says that the food is ready
  let pressed: Action | null = null;

  const customer = () => actors.customers[0]!;
  const restaurant = () => actors.restaurants[0]!;
  const rider = (riderIndex: number) => actors.riders[riderIndex]!;

  async function play(): Promise<void> {
    if (!(await waitUntilAwake(signal))) throw new DemoProblem('The server did not wake up.');
    store.set({ stage: 'running' });
    actors = answerOrStop(await createActors(RIDER_NAMES.length, city.foodStreet, signal));
    const { id: orderId, total } = answerOrStop(await sendOrder(signal));
    store.set({ orderId, total });
    answerOrStop(await payOrder(orderId, customer(), signal));
    store.set({ paid: true });
    const following = followOrder(orderId, customer().token, signal, (update) => store.set({ update }));
    // Nobody waits for `following` until the end, so a stop on the way must not count as an unhandled error.
    following.catch(() => {});

    await waitForAction('accept_order');
    await setStatus('ACCEPTED', restaurant());
    ridersAreOnline = true;
    await Promise.all(actors.riders.map((_rider, riderIndex) => reportPosition(riderIndex)));
    void keepRidersOnline().catch(() => {});

    await waitForAction('food_ready');
    isFindingRider = true;
    await setStatus('READY', restaurant());
    const riderIndex = await findRider(orderId);
    isFindingRider = false;
    store.set({ riderIndex, offer: null, ignoreNextOffer: false });
    void sendRidersAway(riderIndex);
    if (leaving.signal.aborted) return; // they left during the search, see stop()

    await ride(riderIndex, routes.toRestaurant[riderIndex]!, RIDE_TO_RESTAURANT_MS);
    await waitForAction('pick_up');
    await setStatus('PICKED_UP', rider(riderIndex));

    await ride(riderIndex, routes.toHome, RIDE_TO_HOME_MS);
    await waitForAction('deliver');
    await setStatus('DELIVERED', rider(riderIndex));
    await Promise.race([following, failAfter(WAIT_FOR_LAST_UPDATE_MS)]);
    store.set({ stage: 'delivered' });
  }

  async function failAfter(milliseconds: number): Promise<never> {
    await sleep(milliseconds, signal);
    throw new DemoProblem('The order was delivered, but the live stream did not come back.');
  }

  function sendOrder(requestSignal: AbortSignal): Promise<Answer<{ id: string; total: number }>> {
    return placeOrder({ customer: customer(), restaurant: restaurant(), items, drop: city.home.place, idempotencyKey }, requestSignal);
  }

  async function setStatus(status: NextStatus, actor: Actor): Promise<void> {
    answerOrStop(await setOrderStatus(store.get().orderId!, status, actor, signal));
  }

  // Asks all waiting riders for offers until one of them has our order. Returns that rider.
  async function findRider(orderId: string): Promise<number> {
    const giveUpAt = Date.now() + GIVE_UP_SEARCH_AFTER_MS;
    while (Date.now() < giveUpAt) {
      const { update } = store.get();
      if (update?.status === 'CANCELLED') throw new DemoProblem('Someone cancelled the order.');
      // An accept can reach the server although its answer got lost.
      const savedRider = actors.riders.findIndex(({ id }) => id === update?.rider_id);
      if (savedRider !== -1) return savedRider;

      await updateOffer(orderId);
      const { offer } = store.get();
      if (offer && !offer.ignored && (await isAccepted(offer)) && (await sendAccept(offer)).ok) return offer.riderIndex;
      await sleep(CHECK_OFFERS_EVERY_MS, signal);
    }
    throw new DemoProblem('No rider took the order in time.');
  }

  // Finds out which rider is being asked now. A rider who ignored the offer tries to accept after it has run out.
  async function updateOffer(orderId: string): Promise<void> {
    const lists = await Promise.all(actors.riders.map((waitingRider) => listOffers(waitingRider, signal)));
    const known = store.get().offer;
    let offer: Offer | null = null;
    for (const [riderIndex, list] of lists.entries()) {
      const ours = list.ok && list.data.offers.find((candidate) => candidate.order_id === orderId);
      if (ours) offer = { id: ours.offer_id, riderIndex, seenAt: Date.now(), ignored: false };
    }
    // A list that did not arrive does not mean that the offer has run out.
    if (!offer && lists.some((list) => !list.ok)) return;
    if (offer?.id === known?.id) return;
    store.set({ offer });
    if (known?.ignored) store.set({ lateAccept: await sendAccept(known) });
  }

  // The rider accepts, or the visitor lets them ignore this offer, or nobody reacts in time.
  async function isAccepted(offer: Offer): Promise<boolean> {
    const wasPressed = waitForAction('accept_offer', () => {
      return store.get().ignoreNextOffer || Date.now() - offer.seenAt > OFFER_LIFETIME_MS;
    });
    if (await wasPressed) return true;
    if (store.get().ignoreNextOffer) store.set({ ignoreNextOffer: false, offer: { ...offer, ignored: true } });
    return false;
  }

  function sendAccept({ id, riderIndex }: Offer): Promise<Answer<unknown>> {
    return acceptOffer(id, rider(riderIndex), signal, RIDER_NAMES[riderIndex]);
  }

  // Waits for the visitor or for autopilot. Returns false when `isOver` says that it is too late.
  async function waitForAction(action: Action, isOver = () => false): Promise<boolean> {
    const waitingSince = Date.now();
    let checkedAt = waitingSince;
    pressed = null;
    store.set({ nextAction: action });
    try {
      while (pressed !== action) {
        if (isOver()) return false;
        idleMs += Date.now() - checkedAt;
        checkedAt = Date.now();
        if (!store.get().autopilot && idleMs > IDLE_LIMIT_MS) store.set({ autopilot: true, tookOver: true });
        if (store.get().autopilot && Date.now() - waitingSince > AUTOPILOT_WAITS_MS[action]) return true;
        await sleep(CHECK_BUTTONS_EVERY_MS, signal);
      }
      return true;
    } finally {
      store.set({ nextAction: null });
    }
  }

  // Moves by the clock, so a slow browser tab cannot make the ride longer.
  async function ride(riderIndex: number, route: Route, durationMs: number): Promise<void> {
    const startedAt = Date.now();
    let share = 0;
    while (share < 1) {
      await sleep(MOVING_RIDER_REPORTS_EVERY_MS, signal);
      share = Math.min(1, (Date.now() - startedAt) / durationMs);
      riderPlaces[riderIndex] = placeOnRoute(route, share * route.length);
      await reportPosition(riderIndex);
    }
  }

  // Riders also report while they stand still: all of them until one has the order, then only that one.
  async function keepRidersOnline(): Promise<void> {
    for (;;) {
      await sleep(STANDING_RIDERS_REPORT_EVERY_MS, signal);
      const { riderIndex } = store.get();
      if (riderIndex === null) await Promise.all(actors.riders.map((_rider, index) => reportPosition(index)));
      else await reportPosition(riderIndex);
    }
  }

  function reportPosition(riderIndex: number): Promise<Answer<unknown>> {
    return sendPosition(rider(riderIndex), riderPlaces[riderIndex]!, signal);
  }

  // Riders stay online for a minute after their last position. In the city, they would get the next visitor's orders.
  async function sendRidersAway(exceptRiderIndex?: number): Promise<void> {
    const unneeded = actors.riders.filter((_rider, riderIndex) => riderIndex !== exceptRiderIndex);
    // Not `signal`, because this also runs after the demo has ended.
    await Promise.all(unneeded.map((unneededRider) => sendPosition(unneededRider, randomPlaceAtSea(), new AbortController().signal)));
  }

  function end(): void {
    if (signal.aborted) return;
    ending.abort();
    if (ridersAreOnline) void sendRidersAway();
  }

  play()
    .catch((error: unknown) => {
      if (!signal.aborted) store.set({ stage: 'failed', problem: describeProblem(error) });
    })
    .finally(end);

  return {
    city,
    restaurantName,
    items,
    routes,
    store,
    press(action) {
      idleMs = 0;
      pressed = action;
    },
    setAutopilot(on) {
      idleMs = 0;
      store.set({ autopilot: on, tookOver: false });
    },
    ignoreNextOffer() {
      idleMs = 0;
      store.set({ ignoreNextOffer: true });
    },
    repeatOrder(times) {
      idleMs = 0;
      return Promise.all(Array.from({ length: times }, () => sendOrder(leaving.signal)));
    },
    sendFalsePayment() {
      idleMs = 0;
      const { orderId, total } = store.get();
      const sentAt = Math.floor(Date.now() / 1000);
      return callApi({
        who: 'Stranger',
        method: 'POST',
        path: '/api/payments/webhook',
        headers: { 'x-signature': `t=${sentAt},v1=${'0'.repeat(64)}` },
        body: { id: `evt_${crypto.randomUUID()}`, type: 'payment.succeeded', data: { order_id: orderId, amount: total } },
        note: 'false signature',
        signal: leaving.signal,
      });
    },
    askSupport(question) {
      idleMs = 0;
      return callApi<SupportAnswer>({
        who: 'Customer',
        method: 'POST',
        path: '/api/support/ask',
        token: customer().token,
        body: { order_id: store.get().orderId, question },
        signal: leaving.signal,
      });
    },
    stop() {
      leaving.abort();
      // Nobody can cancel an order that waits for a rider, and it would stand in the way of other people's orders.
      // So the search is finished in the background, and only then everything stops.
      if (isFindingRider) store.set({ autopilot: true, ignoreNextOffer: false });
      else end();
    },
  };
}
