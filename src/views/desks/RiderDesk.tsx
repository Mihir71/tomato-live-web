import { useEffect, useRef, useState } from 'react';
import { NEVER_STOP } from '../../api/client.ts';
import type { OwnOrder } from '../../api/market.ts';
import { acceptOffer, listOffers, sendPosition, setOrderStatus } from '../../api/orders.ts';
import { sleep } from '../../api/sleep.ts';
import { CITIES, type Place } from '../../demo/cities.ts';
import { metresBetween } from '../../demo/route.ts';
import type { MapPin } from '../../map/LiveMap.tsx';
import { PlacePin, RiderPin } from '../OrderMap.tsx';
import { Countdown } from '../RiderPhone.tsx';
import { ActionButton } from '../Workplace.tsx';
import { type DeskProps, DeskTitle, Problem } from './Desk.tsx';
import { OrderTicket } from './OrderTicket.tsx';
import { PlacePicker } from './PlacePicker.tsx';
import { useOwnOrders, useRepeated, useRestaurantsOf } from './use-live.ts';

// A few streets from the kitchen of the test accounts, so its first order finds this rider.
const FIRST_PLACE = CITIES.find(({ id }) => id === 'mysuru')!.restaurant.place;
const SEND_POSITION_EVERY_MS = 5_000;
const CHECK_OFFERS_EVERY_MS = 2_000;
// A pretend ride, much faster than real life.
const RIDE_STEPS = 8;
const RIDE_STEP_MS = 2_000;
const ARRIVED_METRES = 50;

export function RiderDesk({ account, isActive }: DeskProps) {
  const [place, setPlace] = useState<Place>(FIRST_PLACE);
  const [wantsOrders, setWantsOrders] = useState(false);
  const [isRiding, setIsRiding] = useState(false);
  const [offer, setOffer] = useState<{ id: string; seenAt: number } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const { orders, readOrders } = useOwnOrders(account, isActive);
  // With an order to deliver, a rider stays online, so the customer can follow the ride.
  const hasOrder = orders !== null && orders.length > 0;
  const isOnline = isActive && (wantsOrders || hasOrder);
  const restaurants = useRestaurantsOf(orders);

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

  const hasLeft = useRef(false);
  useEffect(() => {
    hasLeft.current = false;
    return () => {
      hasLeft.current = true;
    };
  }, []);

  const moveTo = async (next: Place) => {
    setPlace(next);
    if (isOnline) await sendPosition(account, next, NEVER_STOP);
  };
  const rideTo = async (target: Place) => {
    setIsRiding(true);
    for (let step = 1; step <= RIDE_STEPS && !hasLeft.current; step++) {
      await sleep(RIDE_STEP_MS, NEVER_STOP);
      const share = step / RIDE_STEPS;
      await moveTo({ lat: place.lat + (target.lat - place.lat) * share, lng: place.lng + (target.lng - place.lng) * share });
    }
    setIsRiding(false);
  };
  const accept = async (offerId: string) => {
    const answer = await acceptOffer(offerId, account, NEVER_STOP);
    setProblem(answer.ok ? null : `${answer.message}.`);
    setOffer(null);
    await readOrders(NEVER_STOP);
  };
  const setStatus = async (order: OwnOrder, status: 'PICKED_UP' | 'DELIVERED') => {
    const answer = await setOrderStatus(order.id, status, account, NEVER_STOP);
    setProblem(answer.ok ? null : `${answer.message}.`);
    await readOrders(NEVER_STOP);
  };

  const pins: MapPin[] = [];
  for (const order of orders ?? []) {
    const restaurant = restaurants.get(order.restaurant_id);
    if (order.status === 'READY' && restaurant) {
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
          <PlacePicker hasCities place={place} pins={pins} onPick={moveTo} />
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
          <Problem>{problem}</Problem>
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
              const restaurant = restaurants.get(order.restaurant_id);
              const isCollecting = order.status === 'READY';
              const target = isCollecting ? restaurant?.location : order.drop;
              const targetName = isCollecting ? (restaurant?.name ?? 'the kitchen') : 'the customer';
              const hasArrived = target !== undefined && metresBetween(place, target) < ARRIVED_METRES;
              return (
                <OrderTicket key={order.id} order={order} status={isCollecting ? `Collect at ${targetName}` : 'Food on board'}>
                  {isRiding && <p className="text-center font-semibold">Riding</p>}
                  {!isRiding && target && !hasArrived && <ActionButton label={`Ride to ${targetName}`} onPress={() => rideTo(target)} />}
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
