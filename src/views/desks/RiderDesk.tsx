import { useMemo, useState } from 'react';
import { NEVER_STOP } from '../../api/client.ts';
import type { OwnOrder } from '../../api/market.ts';
import { acceptOffer, listOffers, type NextStatus, sendPosition, setOrderStatus } from '../../api/orders.ts';
import { CITIES, type Place } from '../../demo/cities.ts';
import { createRoute, metresBetween, placeOnRoute } from '../../demo/route.ts';
import type { MapPin } from '../../map/LiveMap.tsx';
import { PlacePin, RiderPin } from '../OrderMap.tsx';
import { Countdown } from '../RiderPhone.tsx';
import { ActionButton } from '../Workplace.tsx';
import { Problem } from '../Problem.tsx';
import type { DeskProps } from './Desk.tsx';
import { DeskTitle } from './DeskTitle.tsx';
import { OrderTicket } from './OrderTicket.tsx';
import { PlacePicker } from './PlacePicker.tsx';
import { useAction, useOwnOrders, useRepeated } from './use-live.ts';

// A few streets from the kitchen of the test accounts, so its first order finds this rider.
const FIRST_PLACE = CITIES.find(({ id }) => id === 'mysuru')!.restaurant.place;
const SEND_POSITION_EVERY_MS = 5_000;
const CHECK_OFFERS_EVERY_MS = 2_000;
// A pretend ride, much faster than real life.
const RIDE_STEPS = 8;
const RIDE_STEP_MS = 2_000;
const ARRIVED_METRES = 50;

const PLACE_KEY = 'tomato-live-rider-place';

// After a reload, a rider with food must not suddenly be in another city.
function readSavedPlace(): Place {
  try {
    return (JSON.parse(sessionStorage.getItem(PLACE_KEY) ?? 'null') as Place | null) ?? FIRST_PLACE;
  } catch {
    return FIRST_PLACE; // the browser blocks storage
  }
}

function savePlace(place: Place): void {
  try {
    sessionStorage.setItem(PLACE_KEY, JSON.stringify(place));
  } catch {
    // Without storage, a reload starts at the first place again.
  }
}

export function RiderDesk({ account, isActive }: DeskProps) {
  const [place, setPlace] = useState(readSavedPlace);
  const [wantsOrders, setWantsOrders] = useState(false);
  const [ride, setRide] = useState<Place[]>([]); // the places still ahead
  const isRiding = ride.length > 0;
  const [offer, setOffer] = useState<{ id: string; seenAt: number } | null>(null);
  const { problem, run } = useAction();
  const { orders, readOrders } = useOwnOrders(account, isActive);
  // With an order to deliver, a rider stays online, so the customer can follow the ride.
  const hasOrder = orders !== null && orders.length > 0;
  const isOnline = isActive && (wantsOrders || hasOrder);

  useRepeated((signal) => sendPosition(account, place, signal), SEND_POSITION_EVERY_MS, isOnline);
  useRepeated(
    async (signal) => {
      const answer = await listOffers(account, signal);
      if (!answer.ok) return;
      const newest = answer.data.offers[0];
      // The countdown starts when the rider first sees the offer.
      setOffer((known) => (!newest ? null : known?.id === newest.offer_id ? known : { id: newest.offer_id, seenAt: Date.now() }));
    },
    CHECK_OFFERS_EVERY_MS,
    isOnline,
  );

  const moveTo = async (next: Place) => {
    setPlace(next);
    savePlace(next);
    if (isOnline) await sendPosition(account, next, NEVER_STOP);
  };
  const rideTo = (target: Place) => {
    const line = createRoute([place, target].map(({ lat, lng }) => [lng, lat]));
    setRide(Array.from({ length: RIDE_STEPS }, (_none, step) => placeOnRoute(line, (line.length * (step + 1)) / RIDE_STEPS)));
  };
  useRepeated(
    async () => {
      const [next, ...rest] = ride;
      setRide(rest);
      await moveTo(next!);
    },
    RIDE_STEP_MS,
    isActive && isRiding,
  );
  // Clicking on the map ends a ride.
  const jumpTo = (next: Place) => {
    setRide([]);
    return moveTo(next);
  };

  const accept = (offerId: string) =>
    run(() => acceptOffer(offerId, account, NEVER_STOP), () => {
      setOffer(null);
      return readOrders();
    });
  const setStatus = (order: OwnOrder, status: NextStatus) =>
    run(() => setOrderStatus(order.id, status, account, NEVER_STOP), readOrders);

  // The camera moves only when there is another stop, not with every answer of the server.
  const stopsKey = JSON.stringify((orders ?? []).flatMap(({ status, restaurant, drop }) => (status === 'READY' ? [restaurant.location, drop] : [drop])));
  const stops = useMemo(() => JSON.parse(stopsKey) as Place[], [stopsKey]);

  const pins: MapPin[] = [];
  for (const order of orders ?? []) {
    const { restaurant } = order;
    if (order.status === 'READY') {
      pins.push({ id: `${order.id} from`, place: restaurant.location, picture: <PlacePin kind="restaurant" label={restaurant.name ?? 'Kitchen'} /> });
    }
    pins.push({ id: `${order.id} to`, place: order.drop, picture: <PlacePin kind="home" label="Customer" /> });
  }
  pins.push({ id: 'rider', place, picture: <RiderPin /> });

  return (
    <div className="py-8 px-page lg:py-11">
      <DeskTitle note="Click on the map to move. You get orders from kitchens within 10 km.">
        {isOnline ? 'You are online' : 'You are offline'}
      </DeskTitle>
      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section aria-label="Where you are">
          <PlacePicker hasCities place={place} pins={pins} onPick={jumpTo} alsoVisible={stops} />
        </section>

        {/* On a phone, an offer must be visible without scrolling. */}
        <section className="max-lg:order-first" aria-label="Your work">
          <label className="mb-6 flex min-h-14 items-center justify-between gap-4 rounded-full bg-ink-soft px-6 text-lg font-bold">
            Take orders
            <input
              type="checkbox"
              className="relative h-7 w-12 appearance-none rounded-full bg-quiet transition-colors after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:transition-[translate] checked:bg-tomato checked:after:translate-x-5"
              checked={wantsOrders || hasOrder}
              disabled={hasOrder}
              onChange={(event) => {
                setWantsOrders(event.target.checked);
                setOffer(null);
              }}
            />
          </label>
          <div className="mb-4"><Problem>{problem}</Problem></div>
          {offer && isOnline && (
            <div className="mb-6 flex flex-col items-center gap-5 rounded-4xl bg-tomato p-6 text-center">
              <Countdown key={offer.id} seenAt={offer.seenAt} />
              <p className="font-title text-2xl font-bold">An order near you</p>
              <ActionButton isOnRed label="Accept" onPress={() => accept(offer.id)} />
            </div>
          )}
          {orders?.length === 0 && !offer && (
            <p className="text-lg text-haze">{isOnline ? 'Waiting for the next order' : 'Switch on “Take orders” to get work.'}</p>
          )}
          <div className="grid gap-4">
            {orders?.map((order) => {
              const { restaurant } = order;
              const isCollecting = order.status === 'READY';
              const target = isCollecting ? restaurant.location : order.drop;
              const targetName = isCollecting ? (restaurant.name ?? 'the kitchen') : 'the customer';
              const hasArrived = metresBetween(place, target) < ARRIVED_METRES;
              return (
                <OrderTicket key={order.id} order={order} status={isCollecting ? `Collect at ${targetName}` : 'Food on board'}>
                  {isRiding && <p className="text-center font-semibold">Riding</p>}
                  {!isRiding && !hasArrived && <ActionButton label={`Ride to ${targetName}`} onPress={() => rideTo(target)} />}
                  {!isRiding && hasArrived && isCollecting && <ActionButton label="Food picked up" onPress={() => setStatus(order, 'PICKED_UP')} />}
                  {!isRiding && hasArrived && !isCollecting && <ActionButton label="Delivered" onPress={() => setStatus(order, 'DELIVERED')} />}
                </OrderTicket>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
