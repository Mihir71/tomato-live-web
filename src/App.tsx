import { useState } from 'react';
import type { BasketItem } from './demo/basket.ts';
import type { City } from './demo/cities.ts';
import { Landing } from './views/Landing.tsx';
import { LiveOrder } from './views/LiveOrder.tsx';

export function App() {
  const [order, setOrder] = useState<{ city: City; items: BasketItem[] } | null>(null);
  if (!order) return <Landing onOrder={(city, items) => setOrder({ city, items })} />;
  return <LiveOrder city={order.city} items={order.items} onLeave={() => setOrder(null)} />;
}
