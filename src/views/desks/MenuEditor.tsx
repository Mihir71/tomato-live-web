import { type FormEvent, useState } from 'react';
import type { Account } from '../../api/account.ts';
import { type MenuItem, type Restaurant, saveMenu } from '../../api/market.ts';
import { rupees } from '../rupees.ts';
import { Problem } from '../Problem.tsx';
import { SecondButton } from './OrderTicket.tsx';

// The same limits as in the backend.
const MAX_DISHES = 50;
const MAX_NAME_LENGTH = 200;
const MIN_PRICE = 0.01;
const MAX_PRICE = 10_000;

// What is in the fields. A price is text while someone is typing it.
type Line = { key: string; name: string; price: string };

const newLine = (dish?: MenuItem): Line => ({ key: crypto.randomUUID(), name: dish?.name ?? '', price: dish ? String(dish.price) : '' });

const FIELD_STYLE = 'h-12 min-w-0 rounded-2xl border-2 border-haze bg-white px-3.5 text-lg focus:border-ink';

type Props = { account: Account; menu: MenuItem[]; onSaved: (restaurant: Restaurant) => void };

export function MenuEditor({ account, menu, onSaved }: Props) {
  const [lines, setLines] = useState(() => (menu.length > 0 ? menu.map(newLine) : [newLine()]));
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const changeLines = (changed: Line[]) => {
    setMessage(null); // it was about the menu before this change
    setLines(changed);
  };
  const changeLine = (key: string, changes: Partial<Line>) =>
    changeLines(lines.map((line) => (line.key === key ? { ...line, ...changes } : line)));

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    const answer = await saveMenu(account, lines.map(({ name, price }) => ({ name, price: Number(price) })));
    setIsSaving(false);
    setMessage(answer.ok ? 'Saved. Customers see this menu now.' : null);
    if (answer.ok) setProblem(null);
    else setProblem(answer.code === 'VALIDATION_ERROR' ? `Every dish needs its own name and a price up to ${rupees(MAX_PRICE)}.` : `${answer.message}.`);
    if (answer.ok) onSaved(answer.data);
  };

  return (
    <form className="mt-11 max-w-2xl rounded-4xl bg-white p-5.5 text-ink lg:p-8" onSubmit={save}>
      {/* No changes while saving, or "Saved" would also seem to be about them. */}
      <fieldset className="min-w-0" disabled={isSaving}>
      <h2 className="text-2xl">Menu</h2>
      <ul className="mt-4 grid gap-3">
        {lines.map(({ key, name, price }, index) => (
          <li key={key} className="grid grid-cols-[1fr_auto] gap-2.5 max-sm:border-b-2 max-sm:border-blush max-sm:pb-3 sm:grid-cols-[1fr_6rem_auto]">
            <input
              className={`${FIELD_STYLE} max-sm:col-span-2`}
              aria-label={`Name of dish ${index + 1}`}
              placeholder="Dish"
              required
              maxLength={MAX_NAME_LENGTH}
              value={name}
              onChange={(event) => changeLine(key, { name: event.target.value })}
            />
            <input
              className={FIELD_STYLE}
              aria-label={`Price of dish ${index + 1} in rupees`}
              placeholder="₹"
              type="number"
              min={MIN_PRICE}
              max={MAX_PRICE}
              step={MIN_PRICE}
              required
              value={price}
              onChange={(event) => changeLine(key, { price: event.target.value })}
            />
            <SecondButton label="Remove" onPress={() => changeLines(lines.filter((line) => line.key !== key))} />
          </li>
        ))}
      </ul>
      <div className="my-3"><Problem>{problem}</Problem></div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {lines.length < MAX_DISHES && <SecondButton label="Add a dish" onPress={() => changeLines([...lines, newLine()])} />}
        <button type="submit" className="min-h-11 rounded-full bg-tomato px-6 font-bold text-white hover:bg-tomato-deep">Save menu</button>
        <span role="status" className="text-leaf">{message}</span>
      </div>
      </fieldset>
    </form>
  );
}
