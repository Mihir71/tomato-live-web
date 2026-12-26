import type { ReactNode } from 'react';
import type { OwnOrder } from '../../api/market.ts';
import { rupees } from '../rupees.ts';

// One order, written on a ticket torn from a roll of paper. The buttons for the next step are the children.
export function OrderTicket({ order, status, children }: { order: OwnOrder; status: string; children?: ReactNode }) {
  const placedAt = new Date(order.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return (
    <article className="torn-edge flex flex-col gap-3 bg-white p-5 pb-8 text-ink">
      <p className="flex justify-between gap-3 border-b-2 border-dashed border-haze pb-2.5 font-bold">
        Order {order.id.slice(-4).toUpperCase()} <span className="font-normal text-quiet">{placedAt}</span>
      </p>
      <ul className="text-lg font-semibold">
        {order.items.map(({ name, quantity }) => (
          <li key={name}>
            <b className="inline-block min-w-6 text-tomato">{quantity}</b> {name}
          </li>
        ))}
      </ul>
      <p className="mt-auto flex justify-between gap-3">
        <span className="text-quiet">{status}</span>
        <b>{rupees(order.total)}</b>
      </p>
      {children}
    </article>
  );
}

export function SecondButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <button type="button" className="min-h-11 rounded-full border-2 border-haze px-5 font-bold hover:border-ink" onClick={onPress}>
      {label}
    </button>
  );
}
