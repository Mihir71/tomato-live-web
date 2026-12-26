import type { ReactNode } from 'react';
import { type Account, logOut, type Role } from '../../api/account.ts';
import { Tomato } from '../Vine.tsx';
import { AdminDesk } from './AdminDesk.tsx';
import { CustomerDesk } from './CustomerDesk.tsx';
import { KitchenDesk } from './KitchenDesk.tsx';
import { RiderDesk } from './RiderDesk.tsx';
import { useIsForgotten } from './use-live.ts';

export type DeskProps = {
  account: Account;
  // False when nobody has touched the page for a while. Then the desk asks the server nothing.
  isActive: boolean;
};

const DESKS: Record<Role, (props: DeskProps) => ReactNode> = {
  customer: CustomerDesk,
  restaurant: KitchenDesk,
  rider: RiderDesk,
  admin: AdminDesk,
};

// The page of someone who is logged in. What they see depends on their role.
export function Desk({ account }: { account: Account }) {
  const isForgotten = useIsForgotten();
  const RoleDesk = DESKS[account.role];
  return (
    <div className="flex min-h-screen flex-col bg-ink text-white">
      <header className="flex items-center gap-x-4 bg-tomato py-2.5 px-page">
        <a href="#/" className="flex min-h-11 items-center gap-2.5 font-title text-xl font-bold whitespace-nowrap">
          <span className="w-10 rounded-full bg-white p-1"><Tomato ripeness={1} /></span>
          <span className="max-sm:sr-only">Tomato Live</span>
        </a>
        <span className="ml-auto min-w-0 truncate" title={account.email}>{account.email}</span>
        <button type="button" className="min-h-11 rounded-full bg-tomato-deep px-5 font-bold whitespace-nowrap" onClick={logOut}>
          Log out
        </button>
      </header>
      {isForgotten && (
        <p role="status" className="bg-sun py-3 font-semibold text-ink px-page">
          Paused, because nobody touched this page for ten minutes. Click anywhere to go on.
        </p>
      )}
      <main className="grow">
        <RoleDesk key={account.id} account={account} isActive={!isForgotten} />
      </main>
    </div>
  );
}

export function DeskTitle({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="mb-6 max-w-2xl">
      <h1 className="text-4xl">{children}</h1>
      {note && <p className="mt-2 text-lg text-haze">{note}</p>}
    </div>
  );
}

export function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className={children ? 'my-4 rounded-2xl bg-sun px-4 py-3 font-semibold text-ink' : 'sr-only'}>
      {children}
    </p>
  );
}
