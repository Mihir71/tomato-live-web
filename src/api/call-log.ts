import { createStore } from '../store.ts';

export type Speaker = 'Customer' | 'Kitchen' | 'Rider' | 'Payment' | 'Stranger' | 'Test setup' | 'Account';

export type LoggedCall = {
  number: number;
  who: Speaker;
  method: string;
  path: string;
  note: string | undefined;
  status: number;
  code: string | undefined;
  milliseconds: number;
};

const KEPT_CALLS = 40;

type CallLog = {
  calls: LoggedCall[]; // newest first
  // Riders repeat these two all the time, so they are counted, not listed.
  positionsSent: number;
  offerChecks: number;
  liveUpdates: number;
};

const EMPTY_LOG: CallLog = { calls: [], positionsSent: 0, offerChecks: 0, liveUpdates: 0 };

export const callLog = createStore<CallLog>(EMPTY_LOG);

let lastNumber = 0;

export function recordCall(call: Omit<LoggedCall, 'number'>): void {
  const log = callLog.get();
  const worked = call.status === 200;
  if (worked && call.path.endsWith('/location')) callLog.set({ positionsSent: log.positionsSent + 1 });
  else if (worked && call.path.endsWith('/offers')) callLog.set({ offerChecks: log.offerChecks + 1 });
  else callLog.set({ calls: [{ ...call, number: ++lastNumber }, ...log.calls].slice(0, KEPT_CALLS) });
}

export function recordLiveUpdate(): void {
  callLog.set({ liveUpdates: callLog.get().liveUpdates + 1 });
}

export function clearCallLog(): void {
  callLog.set(EMPTY_LOG);
}

// Ids are long and say nothing, so only their last four characters are shown.
export function shortenIds(path: string): string {
  return path.replaceAll(/[0-9a-f]{8}-[0-9a-f-]{23}([0-9a-f]{4})/g, '…$1');
}
