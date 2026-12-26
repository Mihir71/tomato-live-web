import { useEffect, useMemo, useState } from 'react';
import type { Account } from '../../api/account.ts';
import { NEVER_STOP } from '../../api/client.ts';
import { followOrder, type OrderUpdate } from '../../api/follow-order.ts';
import type { OwnOrder } from '../../api/market.ts';
import { payOrder, setOrderStatus } from '../../api/orders.ts';
import type { Place } from '../../demo/cities.ts';
import { createRoute } from '../../demo/route.ts';
import { LiveMap, type MapPin } from '../../map/LiveMap.tsx';
import { RoadSketch } from '../../map/RoadSketch.tsx';
import { ArrivalTime } from '../CustomerCard.tsx';
import { PlacePin, RiderPin } from '../OrderMap.tsx';
import { rupees } from '../rupees.ts';
import { Vine } from '../Vine.tsx';
import { ActionButton } from '../Workplace.tsx';
import { Problem } from '../Problem.tsx';
import { SecondButton } from './OrderTicket.tsx';
import { useAction } from './use-live.ts';

type Props = {
  account: Account;
  order: OwnOrder;
  // The last read of the order failed, so what we show may be old.
  hasFailed: boolean;
  isActive: boolean;
  onChanged: () => Promise<void>;
  onLeave: () => void;
};

// The customer watches their own order: a map, the steps, and the arrival time from the live stream.
export function FollowOrder({ account, order, hasFailed, isActive, onChanged, onLeave }: Props) {
  const [update, setUpdate] = useState<OrderUpdate | null>(null);
  const { problem, run } = useAction();
  const { restaurant } = order;
  const { status, rider_id } = update ?? order; // the live stream is newer than the list
  const isWaiting = status === 'PLACED';

  useEffect(() => {
    if (!isActive) return;
    const leaving = new AbortController();
    followOrder(order.id, account.token, leaving.signal, setUpdate).catch(() => {});
    return () => leaving.abort();
  }, [order.id, account.token, isActive]);

  const pay = () => run(() => payOrder(order.id, account, NEVER_STOP), onChanged);
  const cancel = () => run(() => setOrderStatus(order.id, 'CANCELLED', account, NEVER_STOP), onChanged);

  return (
    <div className="relative text-ink">
      <section className="relative h-[40vh] min-h-70 overflow-clip bg-ground lg:h-[calc(100vh-4rem)] lg:min-h-150" aria-label="Map">
        <FollowMap restaurant={restaurant} door={order.drop} update={update} />
      </section>
      <section
        className="relative z-10 -mt-6 rounded-t-3xl bg-white py-6 px-page lg:absolute lg:top-7 lg:left-[5vw] lg:mt-0 lg:w-100 lg:rounded-3xl lg:p-7 lg:shadow-2xl"
        aria-label="Your order"
      >
        <h1 className="text-3xl" aria-live="polite">{describe(status, order.paid, rider_id !== null, restaurant.name ?? 'the kitchen')}</h1>
        {update?.eta && <ArrivalTime eta={update.eta} />}
        <Vine status={status} />
        <ul className="my-5 border-t-2 border-blush pt-3">
          {order.items.map(({ name, price, quantity }) => (
            <li key={name} className="flex justify-between gap-3">
              <span>{quantity} × {name}</span>
              <span>{rupees(price * quantity)}</span>
            </li>
          ))}
          <li className="flex justify-between gap-3 font-bold">
            <span>{order.paid ? 'Paid with pretend money' : 'To pay'}</span>
            <span>{rupees(order.total)}</span>
          </li>
        </ul>
        <div className="my-3"><Problem>{hasFailed ? 'Your order could not be read. Trying again.' : problem}</Problem></div>
        {isWaiting && !order.paid && <ActionButton label="Pay with pretend money" onPress={pay} />}
        <div className="mt-3 flex flex-wrap gap-2.5">
          <SecondButton label="All orders" onPress={onLeave} />
          {isWaiting && <SecondButton label="Cancel this order" onPress={cancel} />}
        </div>
      </section>
    </div>
  );
}

function FollowMap({ restaurant, door, update }: { restaurant: OwnOrder['restaurant']; door: Place; update: OrderUpdate | null }) {
  const rider = update?.rider_location ?? null;
  const target = update?.status === 'PICKED_UP' ? door : restaurant.location;
  // We do not know the rider's road here, so this is a straight line, like the distances of the server.
  const line = rider ? [rider, target] : [restaurant.location, door];
  const lineKey = JSON.stringify(line);
  const route = useMemo(() => createRoute(line.map(({ lat, lng }) => [lng, lat])), [lineKey]);
  const pins: MapPin[] = [
    { id: 'restaurant', place: restaurant.location, picture: <PlacePin kind="restaurant" label={restaurant.name ?? 'Kitchen'} /> },
    { id: 'home', place: door, picture: <PlacePin kind="home" label="Your door" /> },
  ];
  if (rider) pins.push({ id: 'rider', place: rider, picture: <RiderPin /> });
  return <LiveMap isBehindCard route={route} pins={pins} focus={route.points} sketch={<RoadSketch route={route} pins={pins} />} />;
}

function describe(status: OwnOrder['status'], isPaid: boolean, hasRider: boolean, kitchen: string): string {
  switch (status) {
    case 'PLACED':
      return isPaid ? `Waiting for ${kitchen} to accept` : 'This order is not paid yet';
    case 'ACCEPTED':
      return `${kitchen} is cooking`;
    case 'READY':
      return hasRider ? `A rider is on the way to ${kitchen}` : 'Food is ready. Waiting for a rider';
    case 'PICKED_UP':
      return 'A rider has your food';
    case 'DELIVERED':
      return 'Delivered. Enjoy your dinner!';
    case 'CANCELLED':
      return 'This order was cancelled';
  }
}
