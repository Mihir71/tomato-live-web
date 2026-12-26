import { approveAccount, listLateOrders, listWaitingAccounts } from '../../api/market.ts';
import { Problem } from '../Problem.tsx';
import type { DeskProps } from './Desk.tsx';
import { DeskTitle } from './DeskTitle.tsx';
import { useAction, useLive } from './use-live.ts';

const READ_AGAIN_MS = 10_000;

const REASONS: Record<string, string> = {
  PAYMENT: 'Not paid',
  RESTAURANT_ACCEPTANCE: 'The restaurant has not accepted it',
  KITCHEN: 'The kitchen is slow',
  FINDING_RIDER: 'No rider found',
  RIDER_PICKUP: 'The rider has not collected it',
  RIDE_TO_CUSTOMER: 'The ride is slow',
};

// Approves kitchens and riders who signed up, and shows which orders are late.
export function AdminDesk({ account, isActive }: DeskProps) {
  const { data: waiting, hasFailed: accountsFailed, readNow: readWaiting } = useLive((signal) => listWaitingAccounts(account, signal), READ_AGAIN_MS, isActive);
  const { data: late, hasFailed: lateOrdersFailed } = useLive((signal) => listLateOrders(account, signal), READ_AGAIN_MS, isActive);
  const { problem, run } = useAction();
  const approve = (id: string) => run(() => approveAccount(account, id), readWaiting);

  return (
    <div className="grid gap-10 py-8 px-page lg:grid-cols-2 lg:py-11">
      <section>
        <DeskTitle note="Kitchens and riders can log in after you approve them.">New accounts</DeskTitle>
        <Problem>{problem ?? (accountsFailed && 'The new accounts could not be read. Trying again.')}</Problem>
        {waiting?.accounts.length === 0 && <p className="text-haze">Nobody is waiting.</p>}
        <ul className="grid gap-3">
          {waiting?.accounts.map(({ id, name, role, signed_up_at }) => (
            <li key={id} className="flex items-center justify-between gap-4 rounded-3xl bg-white p-4 pl-6 text-ink">
              <span className="min-w-0">
                <b className="block truncate text-xl">{name}</b>
                <span className="text-quiet">{role === 'rider' ? 'Rider' : 'Restaurant'}, {new Date(signed_up_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
              </span>
              <button type="button" className="min-h-11 rounded-full bg-leaf px-5 font-bold text-white hover:brightness-90" onClick={() => approve(id)}>
                Approve
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <DeskTitle note="From the last 24 hours, with the step that takes too long.">Late orders</DeskTitle>
        <Problem>{lateOrdersFailed && 'The late orders could not be read. Trying again.'}</Problem>
        {late?.orders.length === 0 && <p className="text-haze">Every order is on time.</p>}
        <ul className="divide-y divide-ink-soft">
          {late?.orders.map(({ order_id, reason, minutes_over }) => (
            <li key={order_id} className="flex justify-between gap-4 py-2.5">
              <span><b>{order_id.slice(-4).toUpperCase()}</b> {REASONS[reason] ?? reason}</span>
              <span className="whitespace-nowrap text-haze">{Math.round(minutes_over)} min over</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
