import { useState } from 'react';
import type { Account } from '../../api/account.ts';
import { NEVER_STOP } from '../../api/client.ts';
import type { Restaurant } from '../../api/market.ts';
import { payOrder, placeOrder } from '../../api/orders.ts';
import { basketTotal } from '../../demo/basket.ts';
import type { Place } from '../../demo/cities.ts';
import { Quantity } from '../Landing.tsx';
import { PlacePin } from '../OrderMap.tsx';
import { rupees } from '../rupees.ts';
import { Problem } from '../Problem.tsx';
import { PlacePicker } from './PlacePicker.tsx';

// The first suggestion for the customer's door: about a kilometre from the kitchen.
const FIRST_DOOR = { north: 0.007, east: 0.006 };

type Props = { account: Account; restaurant: Restaurant; onOrdered: (orderId: string) => void; onLeave: () => void };

export function OrderForm({ account, restaurant, onOrdered, onLeave }: Props) {
  const { menu, location } = restaurant;
  const [quantities, setQuantities] = useState<number[]>(() => menu.map((_dish, dishIndex) => (dishIndex === 0 ? 1 : 0)));
  const [door, setDoor] = useState<Place>({ lat: location.lat + FIRST_DOOR.north, lng: location.lng + FIRST_DOOR.east });
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // Pressing the button again after a lost answer repeats the same order. A changed order is a new one.
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());

  const items = menu.map((dish, dishIndex) => ({ ...dish, quantity: quantities[dishIndex]! })).filter(({ quantity }) => quantity > 0);

  const changeQuantity = (dishIndex: number, change: number) => {
    setQuantities(quantities.map((quantity, index) => (index === dishIndex ? quantity + change : quantity)));
    setIdempotencyKey(crypto.randomUUID());
  };
  const moveDoor = (place: Place) => {
    setDoor(place);
    setIdempotencyKey(crypto.randomUUID());
  };

  const order = async () => {
    setIsSending(true);
    setProblem(null);
    const placed = await placeOrder({ customer: account, restaurant, items, drop: door, idempotencyKey }, NEVER_STOP);
    if (!placed.ok) {
      setProblem(placed.code === 'NOT_ON_MENU' ? 'The kitchen has just changed its menu. Go back and open it again.' : `${placed.message}.`);
      setIsSending(false);
      return;
    }
    // If the payment fails, the order is open and can be paid from its own page.
    await payOrder(placed.data.id, account, NEVER_STOP);
    onOrdered(placed.data.id);
  };

  return (
    <div className="mx-auto max-w-3xl py-8 px-page">
      <button type="button" className="mb-4 min-h-11 font-semibold underline underline-offset-4" onClick={onLeave}>All kitchens</button>
      <div className="rounded-4xl bg-white p-5.5 text-ink lg:p-8">
        <h1 className="text-4xl">{restaurant.name}</h1>
        <ul className="mt-2 divide-y-2 divide-blush">
          {menu.map((dish, dishIndex) => (
            <li key={dish.name} className="flex items-center justify-between gap-4 py-3.5">
              <span>
                <b className="block text-xl">{dish.name}</b> {rupees(dish.price)}
              </span>
              <Quantity dishName={dish.name} quantity={quantities[dishIndex]!} onChange={(change) => changeQuantity(dishIndex, change)} />
            </li>
          ))}
        </ul>
        <h2 className="mt-5 mb-3 text-2xl">Where is your door?</h2>
        <p className="mb-3 text-quiet">Click on the map to move it. This is a demo, so any place is fine.</p>
        <PlacePicker
          place={door}
          onPick={moveDoor}
          pins={[
            { id: 'restaurant', place: location, picture: <PlacePin kind="restaurant" label={restaurant.name ?? 'Kitchen'} /> },
            { id: 'home', place: door, picture: <PlacePin kind="home" label="Your door" /> },
          ]}
        />
        <div className="my-3"><Problem>{problem}</Problem></div>
        <button
          type="button"
          className="mt-5 flex min-h-16 w-full items-center justify-between rounded-full bg-tomato px-6 text-xl font-bold text-white hover:bg-tomato-deep disabled:bg-haze"
          disabled={items.length === 0 || isSending}
          onClick={order}
        >
          {isSending ? 'Sending your order' : 'Order and pay'} <span>{rupees(basketTotal(items))}</span>
        </button>
        <p className="mt-3 text-quiet">You pay with pretend money.</p>
      </div>
    </div>
  );
}
