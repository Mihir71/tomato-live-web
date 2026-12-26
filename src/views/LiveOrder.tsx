import { useEffect, useState } from 'react';
import { clearCallLog } from '../api/call-log.ts';
import { API_URL } from '../api/client.ts';
import type { BasketItem } from '../demo/basket.ts';
import { loadCityRoutes } from '../demo/city-routes.ts';
import type { City, Restaurant } from '../demo/cities.ts';
import { type OrderDemo, startOrderDemo } from '../demo/order-demo.ts';
import { useStore } from '../store.ts';
import { BreakIt } from './BreakIt.tsx';
import { ControlRoom } from './ControlRoom.tsx';
import { CustomerCard } from './CustomerCard.tsx';
import { KitchenTicket } from './KitchenTicket.tsx';
import { OrderMap } from './OrderMap.tsx';
import { RiderPhone } from './RiderPhone.tsx';
import { Tomato } from './Vine.tsx';

const API_DOCS_URL = `${API_URL}/docs`;

const TABS = ['Customer', 'Kitchen', 'Rider', 'Control room'] as const;
type Tab = (typeof TABS)[number];

type Props = { city: City; restaurant: Restaurant; items: BasketItem[]; onLeave: () => void };

// Starts the order when the screen opens, and stops everything when it closes.
export function LiveOrder({ city, restaurant, items, onLeave }: Props) {
  const [demo, setDemo] = useState<OrderDemo | null>(null);
  useEffect(() => {
    clearCallLog();
    window.scrollTo(0, 0);
    const started = startOrderDemo(city, restaurant, items, loadCityRoutes(city.id));
    setDemo(started);
    return started.stop;
  }, [city, restaurant, items]);

  return demo && <OrderScreen demo={demo} onLeave={onLeave} />;
}

function OrderScreen({ demo, onLeave }: { demo: OrderDemo; onLeave: () => void }) {
  const state = useStore(demo.store);
  const [openTab, setOpenTab] = useState<Tab>('Customer');
  const isOver = state.stage === 'delivered' || state.stage === 'failed';

  // On a phone only one view is visible, so the tab that needs a press shows a dot.
  const tabWithAction: Tab | null = !state.nextAction ? null
    : state.nextAction === 'accept_order' || state.nextAction === 'food_ready' ? 'Kitchen' : 'Rider';

  return (
    <div className="min-h-screen bg-ink pb-15 text-white lg:pb-0">
      <header className="flex items-center gap-x-4 bg-tomato py-2.5 px-page lg:gap-x-6">
        <button type="button" className="mr-auto flex min-h-11 items-center gap-2.5 font-title text-xl font-bold whitespace-nowrap" onClick={onLeave}>
          <span className="w-10 rounded-full bg-white p-1"><Tomato ripeness={1} /></span>
          <span className="max-sm:sr-only">Tomato Live</span>
        </button>
        {!isOver && (
          <label className="flex min-h-11 items-center gap-2.5 font-semibold">
            <input
              type="checkbox"
              className="relative h-7 w-12 appearance-none rounded-full bg-tomato-deep transition-colors after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:transition-[translate] checked:bg-ink checked:after:translate-x-5"
              checked={state.autopilot}
              onChange={(event) => demo.setAutopilot(event.target.checked)}
            />
            Autopilot
          </label>
        )}
        <a href={API_DOCS_URL} className="flex min-h-11 items-center font-semibold whitespace-nowrap underline-offset-4 hover:underline max-lg:hidden" target="_blank" rel="noreferrer">
          API docs
        </a>
        <button
          type="button"
          className={`min-h-11 rounded-full px-5 font-bold whitespace-nowrap ${isOver ? 'bg-white text-tomato-deep' : 'bg-tomato-deep'}`}
          onClick={onLeave}
        >
          New order
        </button>
      </header>

      <main className="relative text-ink">
        <section className="relative h-[40vh] min-h-70 overflow-clip bg-ground lg:h-[68vh] lg:min-h-130" aria-label="Map">
          <OrderMap demo={demo} state={state} />
        </section>
        <CustomerCard demo={demo} state={state} isOpen={openTab === 'Customer'} onLeave={onLeave} />

        <div className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-[repeat(4,auto)] bg-ink pb-[env(safe-area-inset-bottom)] text-haze lg:hidden" role="group" aria-label="Views">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={tab === openTab}
              className="relative min-h-15 border-t-4 border-transparent font-semibold aria-pressed:border-tomato aria-pressed:text-white"
              onClick={() => setOpenTab(tab)}
            >
              {tab}
              {tab === tabWithAction && <span className="absolute top-2.5 ml-0.5 size-2.5 rounded-full bg-sun"><span className="sr-only">needs you</span></span>}
            </button>
          ))}
        </div>

        <div className={`gap-9 py-7 text-white px-page lg:grid lg:grid-cols-[0.9fr_0.9fr_1.5fr] lg:py-11 ${openTab === 'Customer' ? 'max-lg:hidden' : ''}`}>
          <KitchenTicket demo={demo} state={state} isOpen={openTab === 'Kitchen'} />
          <RiderPhone demo={demo} state={state} isOpen={openTab === 'Rider'} />
          <ControlRoom isOpen={openTab === 'Control room'} />
        </div>
        <BreakIt demo={demo} state={state} />
      </main>
      <footer className="py-7 text-haze px-page">
        Restaurants, riders and payments are pretend. The server, the database and every answer you see are real. Rides are
        much faster than in real life.
      </footer>
    </div>
  );
}
