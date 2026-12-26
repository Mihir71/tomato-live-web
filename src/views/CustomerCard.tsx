import type { OrderUpdate } from '../api/follow-order.ts';
import { RIDER_NAMES } from '../demo/cities.ts';
import type { OrderDemo, OrderDemoState } from '../demo/order-demo.ts';
import { metresBetween } from '../demo/route.ts';
import { ActionButton } from './Workplace.tsx';
import { Vine } from './Vine.tsx';

const ALMOST_THERE_METRES = 500;

type Props = { demo: OrderDemo; state: OrderDemoState; isOpen: boolean; onLeave: () => void };

export function CustomerCard({ demo, state, isOpen, onLeave }: Props) {
  const { update, stage } = state;
  return (
    <section
      className={`relative z-10 -mt-6 rounded-t-3xl bg-white py-6 px-page lg:absolute lg:top-7 lg:left-[5vw] lg:mt-0 lg:block lg:w-100 lg:rounded-3xl lg:p-7 lg:shadow-2xl ${isOpen ? '' : 'hidden'}`}
      aria-label="Customer"
    >
      <h1 className="text-3xl" aria-live="polite">{describeOrder(demo, state)}</h1>
      {stage === 'failed' ? (
        <>
          <p className="my-4">{state.problem} Please start again.</p>
          <ActionButton label="Start again" onPress={onLeave} />
        </>
      ) : (
        <>
          {state.tookOver && <p className="mt-3 text-quiet">The kitchen or the rider waited for you for a minute, so autopilot took over.</p>}
          {update?.eta && <ArrivalTime eta={update.eta} />}
          <Vine status={update?.status ?? null} />
          <ul className="mt-5 border-t-2 border-blush pt-3">
            {demo.items.map(({ name, price, quantity }) => (
              <li key={name} className="flex justify-between gap-3">
                <span>{quantity} × {name}</span>
                <span>₹{price * quantity}</span>
              </li>
            ))}
            {state.orderId && (
              <li className="flex justify-between gap-3 font-bold">
                <span>{state.paid ? 'Paid with pretend money' : 'To pay'}</span>
                <span>₹{state.total}</span>
              </li>
            )}
          </ul>
        </>
      )}
    </section>
  );
}

export function ArrivalTime({ eta }: { eta: NonNullable<OrderUpdate['eta']> }) {
  const arrival = new Date(Date.now() + eta.seconds * 1000);
  const source = {
    rough: 'A first guess, until a rider accepts',
    live: "From the rider's live position",
    stale: 'The rider is out of signal, so this may be old',
  }[eta.quality];
  return (
    <p className="mt-4 flex items-center gap-3.5 leading-snug text-quiet">
      <strong className="font-title text-7xl leading-none text-tomato tabular-nums">{Math.max(1, Math.round(eta.seconds / 60))}</strong>
      <span>
        <b className="block text-ink">minutes, around {arrival.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</b>
        {source}
      </span>
    </p>
  );
}

function describeOrder({ city, restaurantName }: OrderDemo, { stage, update, riderIndex }: OrderDemoState): string {
  if (stage === 'failed') return 'This order could not go on';
  if (stage === 'waking') return 'Waking up the server';
  const rider = riderIndex === null ? 'A rider' : RIDER_NAMES[riderIndex];
  switch (update?.status) {
    case undefined:
      return 'Sending your order';
    case 'PLACED':
      return `Waiting for ${restaurantName} to accept`;
    case 'ACCEPTED':
      return `${restaurantName} is cooking`;
    case 'READY':
      return riderIndex === null ? 'Food is ready. Asking the nearest rider' : `${rider} is riding to the restaurant`;
    case 'PICKED_UP': {
      const isNear = update.rider_location && metresBetween(update.rider_location, city.home.place) < ALMOST_THERE_METRES;
      return isNear ? `${rider} is almost at your door` : `${rider} has your food`;
    }
    case 'DELIVERED':
      return 'Delivered. Enjoy your dinner!';
    case 'CANCELLED':
      return 'This order was cancelled';
  }
}
