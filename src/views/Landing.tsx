import { useEffect, useState } from 'react';
import { waitUntilAwake } from '../api/actors.ts';
import { basketItems, basketTotal, type BasketItem } from '../demo/basket.ts';
import { CITIES, type City, type Restaurant } from '../demo/cities.ts';
import { AccountBar } from './AccountBar.tsx';
import { DishArt } from './DishArt.tsx';
import { Tomato } from './Vine.tsx';

const MAX_OF_ONE_DISH = 5;
// One of the first dish, so the button works at once.
const firstBasket = ({ menu }: Restaurant): number[] => menu.map((_dish, dishIndex) => (dishIndex === 0 ? 1 : 0));
// Visitors in different cities cannot get each other's riders, so everyone starts in a random one.
const pickCity = () => CITIES[Math.floor(Math.random() * CITIES.length)]!;

type Props = { onOrder: (city: City, restaurant: Restaurant, items: BasketItem[]) => void };

export function Landing({ onOrder }: Props) {
  const [city, setCity] = useState(pickCity);
  const [restaurant, setRestaurant] = useState(city.restaurants[0]!);
  const [quantities, setQuantities] = useState(() => firstBasket(restaurant));
  const [isAwake, setIsAwake] = useState(false);
  const items = basketItems(restaurant.menu, quantities);

  // The server wakes up while the visitor reads the menu.
  useEffect(() => {
    const leaving = new AbortController();
    waitUntilAwake(leaving.signal).then(setIsAwake, () => {});
    return () => leaving.abort();
  }, []);

  const chooseCity = (chosen: City) => {
    setCity(chosen);
    chooseRestaurant(chosen.restaurants[0]!);
  };
  // One order goes to one restaurant, so another restaurant means a new basket.
  const chooseRestaurant = (chosen: Restaurant) => {
    setRestaurant(chosen);
    setQuantities(firstBasket(chosen));
  };
  const changeQuantity = (dishIndex: number, change: number) =>
    setQuantities(quantities.map((quantity, index) => (index === dishIndex ? quantity + change : quantity)));

  return (
    <main className="relative grid min-h-screen items-center gap-x-[6vw] gap-y-8 overflow-clip bg-tomato pt-44 pb-6 text-white px-page lg:grid-cols-[1fr_1.05fr] lg:pt-22 lg:pb-10">
      <HangingVine />
      <AccountBar />
      <div className="max-w-xl self-start lg:pt-36">
        <h1 className="text-[clamp(2.25rem,4.6vw,4rem)] tracking-tight">Dinner in {city.name}, followed to your door</h1>
        <p className="mt-4 text-lg">
          Order something. A real server finds the nearest rider, and you watch them arrive. No login needed, no payment, and
          sadly no food.
        </p>
        <fieldset className="mt-7 flex flex-wrap gap-2">
          <legend className="mb-2.5 font-semibold">Where are you hungry?</legend>
          {CITIES.map((option) => (
            <button
              key={option.id}
              type="button"
              className="min-h-11 rounded-full bg-tomato-deep px-4.5 font-semibold hover:brightness-90 aria-pressed:bg-white aria-pressed:text-tomato-deep"
              aria-pressed={option === city}
              onClick={() => chooseCity(option)}
            >
              {option.name}
            </button>
          ))}
        </fieldset>
      </div>

      <section className="rounded-4xl bg-white p-5.5 text-ink lg:p-8" aria-label={`Menu of ${restaurant.name}`}>
        <fieldset className="mb-5 flex flex-wrap gap-2">
          <legend className="mb-2.5 font-semibold">Who should cook?</legend>
          {city.restaurants.map((option) => (
            <button
              key={option.name}
              type="button"
              className="min-h-11 rounded-full bg-blush px-4.5 font-semibold text-tomato-deep hover:brightness-95 aria-pressed:bg-ink aria-pressed:text-white"
              aria-pressed={option === restaurant}
              onClick={() => chooseRestaurant(option)}
            >
              {option.name}
            </button>
          ))}
        </fieldset>
        <h2 className="text-3xl">{restaurant.name}</h2>
        <ul className="divide-y-2 divide-blush">
          {restaurant.menu.map((dish, dishIndex) => (
            <li key={dish.name} className="grid grid-cols-[4rem_1fr_auto] items-center gap-3 py-2.5 sm:grid-cols-[5rem_1fr_auto] sm:gap-4.5">
              <DishArt drawing={dish.drawing} />
              <div>
                <h3 className="text-xl">{dish.name}</h3>
                <p className="text-quiet">{dish.note}</p>
              </div>
              <div className="grid justify-items-end gap-2">
                <strong className="text-lg">₹{dish.price}</strong>
                <Quantity
                  dishName={dish.name}
                  quantity={quantities[dishIndex]!}
                  onChange={(change) => changeQuantity(dishIndex, change)}
                />
              </div>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="sticky bottom-4 mt-3.5 flex min-h-16 w-full items-center justify-between rounded-full bg-ink px-6 text-xl font-bold text-white hover:bg-ink-soft disabled:bg-haze"
          disabled={items.length === 0}
          onClick={() => onOrder(city, restaurant, items)}
        >
          Order dinner <span>₹{basketTotal(items)}</span>
        </button>
        <p className="mt-3.5 flex items-center gap-2 text-quiet">
          <span className={`size-2.5 shrink-0 rounded-full ${isAwake ? 'bg-leaf' : 'animate-breathe bg-sun'}`} />
          {isAwake ? 'The server is awake.' : 'The free server is waking up. That can take a minute.'}
        </p>
      </section>
    </main>
  );
}

type QuantityProps = { dishName: string; quantity: number; onChange: (change: 1 | -1) => void };

export function Quantity({ dishName, quantity, onChange }: QuantityProps) {
  const buttonStyle = 'size-11 rounded-full text-xl font-bold text-tomato-deep disabled:opacity-35';
  return (
    <div className="flex items-center rounded-full bg-blush">
      <button type="button" className={buttonStyle} aria-label={`One ${dishName} less`} disabled={quantity === 0} onClick={() => onChange(-1)}>
        −
      </button>
      <output className="min-w-4 text-center font-bold" aria-label={`Number of ${dishName}`}>
        {quantity}
      </output>
      <button
        type="button"
        className={buttonStyle}
        aria-label={`One ${dishName} more`}
        disabled={quantity === MAX_OF_ONE_DISH}
        onClick={() => onChange(1)}
      >
        +
      </button>
    </div>
  );
}

// Where the vine is fastened, and the tomato that hangs there.
const HANGING_TOMATOES = [
  { x: 70, y: 40, size: 92, ripeness: 1 },
  { x: 205, y: 78, size: 112, ripeness: 1 },
  { x: 350, y: 44, size: 98, ripeness: 0.72 },
  { x: 475, y: 82, size: 80, ripeness: 0.4 },
  { x: 585, y: 34, size: 60, ripeness: 0 },
];

function HangingVine() {
  return (
    <svg className="absolute top-0 left-0 w-full max-w-160 overflow-visible lg:w-1/2" viewBox="0 0 640 200" aria-hidden="true">
      <path
        className="fill-none stroke-leaf stroke-7"
        d="M-20 6C25 6 30 40 70 40S150 78 205 78 295 44 350 44 420 82 475 82 545 34 585 34 640 20 670-20"
      />
      {/* The ripe ones are darker than elsewhere: on tomato red they could not be seen. */}
      {HANGING_TOMATOES.map(({ x, y, size, ripeness }) => (
        <g key={x} className={ripeness === 1 ? 'brightness-75 saturate-125' : ''}>
          <svg x={x - size / 2} y={y} width={size} height={size}>
            <Tomato ripeness={ripeness} />
          </svg>
        </g>
      ))}
    </svg>
  );
}
