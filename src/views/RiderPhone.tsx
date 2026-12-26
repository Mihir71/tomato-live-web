import { useEffect, useState } from 'react';
import { RIDER_NAMES } from '../demo/cities.ts';
import { type Offer, OFFER_LIFETIME_MS, type OrderDemo, type OrderDemoState } from '../demo/order-demo.ts';
import { metresBetween } from '../demo/route.ts';
import { ActionButton, Workplace } from './Workplace.tsx';

export function RiderPhone({ demo, state, isOpen }: { demo: OrderDemo; state: OrderDemoState; isOpen: boolean }) {
  const { offer, riderIndex } = state;
  const name = RIDER_NAMES[offer?.riderIndex ?? riderIndex ?? -1];
  return (
    <Workplace title={name ? `Rider: ${name}` : 'Riders'} isOpen={isOpen}>
      <div className="flex min-h-80 grow flex-col items-center justify-between gap-4 rounded-4xl bg-tomato p-6 text-center">
        {offer ? <OfferCard key={offer.id} demo={demo} offer={offer} /> : <Ride demo={demo} state={state} />}
      </div>
    </Workplace>
  );
}

function OfferCard({ demo, offer }: { demo: OrderDemo; offer: Offer }) {
  const { restaurant } = demo.city;
  const start = demo.routes.toRestaurant[offer.riderIndex]!.points[0]!;
  const kilometres = metresBetween(start, restaurant.place) / 1000;
  return (
    <>
      <Countdown seenAt={offer.seenAt} />
      <p>
        <b className="block font-title text-2xl/7">{restaurant.name}</b>
        {kilometres.toFixed(1)} km away
      </p>
      {offer.ignored ? (
        <p className="font-semibold">Not looking at the phone. The offer must run out first</p>
      ) : (
        <ActionButton isOnRed label="Accept" onPress={() => demo.press('accept_offer')} />
      )}
    </>
  );
}

const COUNTDOWN_STEP_MS = 250;

export function Countdown({ seenAt }: { seenAt: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), COUNTDOWN_STEP_MS);
    return () => clearInterval(timer);
  }, []);
  const share = Math.max(0, 1 - (now - seenAt) / OFFER_LIFETIME_MS);
  return (
    <div className="relative grid w-31 place-items-center" role="timer" aria-label="Time left to accept">
      <svg viewBox="0 0 100 100" className="w-full -rotate-90 fill-none stroke-10" aria-hidden="true">
        <circle className="stroke-tomato-deep" cx="50" cy="50" r="44" />
        <circle className="stroke-white" cx="50" cy="50" r="44" pathLength="1" strokeDasharray={`${share} 1`} />
      </svg>
      <span className="absolute font-title text-5xl font-bold tabular-nums">{Math.ceil((share * OFFER_LIFETIME_MS) / 1000)}</span>
    </div>
  );
}

function Ride({ demo, state: { nextAction, riderIndex, update } }: { demo: OrderDemo; state: OrderDemoState }) {
  if (nextAction === 'pick_up') {
    return (
      <>
        <p className="m-auto max-w-72 font-title text-2xl font-semibold text-balance">At {demo.city.restaurant.name}</p>
        <ActionButton isOnRed label="Food picked up" onPress={() => demo.press('pick_up')} />
      </>
    );
  }
  if (nextAction === 'deliver') {
    return (
      <>
        <p className="m-auto max-w-72 font-title text-2xl font-semibold text-balance">At the door in {demo.city.home.label}</p>
        <ActionButton isOnRed label="Delivered" onPress={() => demo.press('deliver')} />
      </>
    );
  }
  return <p className="m-auto max-w-72 font-title text-2xl font-semibold text-balance">{describeRide()}</p>;

  function describeRide(): string {
    switch (update?.status) {
      case 'ACCEPTED':
        return `${RIDER_NAMES.length} riders are online and waiting`;
      case 'READY':
        return riderIndex === null ? 'Looking for the nearest free rider' : `Riding to ${demo.city.restaurant.name}`;
      case 'PICKED_UP':
        return `Riding to ${demo.city.home.label}`;
      case 'DELIVERED':
        return 'Delivered. Free for the next order';
      default:
        return 'Riders come online when the kitchen accepts';
    }
  }
}
