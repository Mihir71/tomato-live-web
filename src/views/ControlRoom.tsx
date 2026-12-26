import { callLog, type LoggedCall, shortenIds } from '../api/call-log.ts';
import { useStore } from '../store.ts';
import { Workplace } from './Workplace.tsx';

export function ControlRoom({ isOpen }: { isOpen: boolean }) {
  const { calls, positionsSent, offerChecks, liveUpdates } = useStore(callLog);
  return (
    <Workplace title="Control room" isOpen={isOpen}>
      <dl className="flex flex-wrap gap-x-8 gap-y-2">
        <Counter name="Live updates" count={liveUpdates} />
        <Counter name="Rider positions" count={positionsSent} />
        <Counter name="Offer checks" count={offerChecks} />
      </dl>
      <ol className="h-61 divide-y divide-ink-soft overflow-y-auto pr-3 [scrollbar-color:var(--color-quiet)_transparent]" tabIndex={0} aria-label="Requests to the API, newest first">
        {calls.map((call) => <CallRow key={call.number} call={call} />)}
      </ol>
    </Workplace>
  );
}

function Counter({ name, count }: { name: string; count: number }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-haze">{name}</dt>
      <dd className="font-title text-3xl font-bold tabular-nums">{count}</dd>
    </div>
  );
}

function CallRow({ call: { who, method, path, note, status, code, milliseconds } }: { call: LoggedCall }) {
  const worked = status >= 200 && status < 300;
  return (
    <li className="grid grid-cols-[2.875rem_1fr_auto] gap-3 py-1.5 text-sm">
      <span className={`self-start rounded-lg text-center leading-6 font-bold text-ink ${worked ? 'bg-mint' : 'bg-sun'}`}>
        {status === 0 ? 'none' : status}
      </span>
      <span>
        <code className="block font-semibold wrap-anywhere">{method} {shortenIds(path)}</code>
        <span className="text-haze">{who}{note && `, ${note}`}{code && `, ${code}`}</span>
      </span>
      <span className="whitespace-nowrap text-haze tabular-nums">{milliseconds} ms</span>
    </li>
  );
}
