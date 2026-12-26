import { type FormEvent, useState } from 'react';
import type { Account } from '../../api/account.ts';
import { type MenuItem, type Restaurant, saveMenu } from '../../api/market.ts';
import { Problem } from './Desk.tsx';
import { SecondButton } from './OrderTicket.tsx';

// The same as MAX_DISHES in the backend.
const MAX_DISHES = 50;

// What is in the fields. A price is text while someone is typing it.
type Line = { key: string; name: string; price: string };

const newLine = (dish?: MenuItem): Line => ({ key: crypto.randomUUID(), name: dish?.name ?? '', price: dish ? String(dish.price) : '' });

const FIELD_STYLE = 'h-12 min-w-0 rounded-2xl border-2 border-haze bg-white px-3.5 text-lg focus:border-ink';

type Props = { account: Account; menu: MenuItem[]; onSaved: (restaurant: Restaurant) => void };

export function MenuEditor({ account, menu, onSaved }: Props) {
  const [lines, setLines] = useState(() => (menu.length > 0 ? menu.map(newLine) : [newLine()]));
  const [message, setMessage] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const changeLine = (key: string, changes: Partial<Line>) => {
    setMessage(null);
    setLines(lines.map((line) => (line.key === key ? { ...line, ...changes } : line)));
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const answer = await saveMenu(account, lines.map(({ name, price }) => ({ name, price: Number(price) })));
    setMessage(answer.ok ? 'Saved. Customers see this menu now.' : null);
    if (answer.ok) setProblem(null);
    else setProblem(answer.code === 'VALIDATION_ERROR' ? 'Every dish needs its own name and a price up to ₹10,000.' : `${answer.message}.`);
    if (answer.ok) onSaved(answer.data);
  };

  return (
    <form className="mt-11 max-w-2xl rounded-4xl bg-white p-5.5 text-ink lg:p-8" onSubmit={save}>
      <h2 className="text-2xl">Menu</h2>
      <ul className="mt-4 grid gap-3">
        {lines.map(({ key, name, price }, index) => (
          <li key={key} className="grid grid-cols-[1fr_auto] gap-2.5 max-sm:border-b-2 max-sm:border-blush max-sm:pb-3 sm:grid-cols-[1fr_6rem_auto]">
            <input
              className={`${FIELD_STYLE} max-sm:col-span-2`}
              aria-label={`Name of dish ${index + 1}`}
              placeholder="Dish"
              required
              maxLength={200}
              value={name}
              onChange={(event) => changeLine(key, { name: event.target.value })}
            />
            <input
              className={FIELD_STYLE}
              aria-label={`Price of dish ${index + 1} in rupees`}
              placeholder="₹"
              type="number"
              min="0.01"
              max="10000"
              step="0.01"
              required
              value={price}
              onChange={(event) => changeLine(key, { price: event.target.value })}
            />
            <SecondButton label="Remove" onPress={() => setLines(lines.filter((line) => line.key !== key))} />
          </li>
        ))}
      </ul>
      <Problem>{problem}</Problem>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {lines.length < MAX_DISHES && <SecondButton label="Add a dish" onPress={() => setLines([...lines, newLine()])} />}
        <button type="submit" className="min-h-11 rounded-full bg-tomato px-6 font-bold text-white hover:bg-tomato-deep">Save menu</button>
        <span role="status" className="text-leaf">{message}</span>
      </div>
    </form>
  );
}
