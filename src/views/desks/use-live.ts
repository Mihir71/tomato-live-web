import { useEffect, useRef, useState } from 'react';
import type { Account } from '../../api/account.ts';
import { type Answer, NEVER_STOP } from '../../api/client.ts';
import { listOwnOrders } from '../../api/market.ts';
import { sleep } from '../../api/sleep.ts';

const FORGOTTEN_AFTER_MS = 10 * 60_000;
const READ_ORDERS_EVERY_MS = 4_000;

// True when nobody has touched the page for ten minutes. Every question to the server keeps the free database awake,
// so a forgotten page has to stop asking. It goes on at the next touch.
export function useIsForgotten(): boolean {
  const [isForgotten, setIsForgotten] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const startAgain = () => {
      clearTimeout(timer);
      setIsForgotten(false);
      timer = setTimeout(() => setIsForgotten(true), FORGOTTEN_AFTER_MS);
    };
    startAgain();
    window.addEventListener('pointerdown', startAgain);
    window.addEventListener('keydown', startAgain);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointerdown', startAgain);
      window.removeEventListener('keydown', startAgain);
    };
  }, []);
  return isForgotten;
}

// Does the work now, and again and again with a pause in between, while `isActive`.
export function useRepeated(work: (signal: AbortSignal) => Promise<unknown>, everyMs: number, isActive: boolean): void {
  const newestWork = useRef(work);
  useEffect(() => {
    newestWork.current = work;
  });
  useEffect(() => {
    if (!isActive) return;
    const stopping = new AbortController();
    const { signal } = stopping;
    const repeat = async () => {
      for (;;) {
        await newestWork.current(signal);
        await sleep(everyMs, signal);
      }
    };
    repeat().catch((error: unknown) => {
      if (!signal.aborted) console.error(error);
    });
    return () => stopping.abort();
  }, [everyMs, isActive]);
}

// What the server answered last, asked again and again. Null until the first answer.
export function useLive<T>(read: (signal: AbortSignal) => Promise<Answer<T>>, everyMs: number, isActive: boolean) {
  const [data, setData] = useState<T | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const newestRead = useRef(0);
  const readNow = async (signal: AbortSignal = NEVER_STOP) => {
    const readNumber = ++newestRead.current;
    const answer = await read(signal);
    // An older answer can arrive after a newer one. It must not bring back an old state.
    if (readNumber !== newestRead.current) return;
    setHasFailed(!answer.ok);
    if (answer.ok) setData(answer.data);
  };
  useRepeated(readNow, everyMs, isActive);
  return { data, hasFailed, readNow };
}

// The orders of this customer, restaurant or rider.
export function useOwnOrders(account: Account, isActive: boolean) {
  const { data, hasFailed, readNow } = useLive((signal) => listOwnOrders(account, signal), READ_ORDERS_EVERY_MS, isActive);
  return { orders: data?.orders ?? null, hasFailed, readOrders: readNow };
}

// For buttons that change something. While one change is on its way, further presses do nothing.
export function useAction() {
  const isRunning = useRef(false);
  const [problem, setProblem] = useState<string | null>(null);
  const run = async (change: () => Promise<Answer<unknown>>, afterwards: () => Promise<unknown> | void) => {
    if (isRunning.current) return;
    isRunning.current = true;
    try {
      const answer = await change();
      setProblem(answer.ok ? null : `${answer.message}.`);
      await afterwards();
    } finally {
      isRunning.current = false;
    }
  };
  return { problem, run };
}
