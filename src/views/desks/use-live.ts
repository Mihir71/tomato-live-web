import { useCallback, useEffect, useRef, useState } from 'react';
import type { Account } from '../../api/account.ts';
import { listOwnOrders, type OwnOrder, readRestaurant, type Restaurant } from '../../api/market.ts';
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

// The orders of this customer, restaurant or rider. Null until the first answer.
export function useOwnOrders(account: Account, isActive: boolean) {
  const [orders, setOrders] = useState<OwnOrder[] | null>(null);
  const newestRead = useRef(0);
  const readOrders = useCallback(
    async (signal: AbortSignal) => {
      const readNumber = ++newestRead.current;
      const answer = await listOwnOrders(account, signal);
      // An older answer can arrive after a newer one. It must not bring back an old status.
      if (answer.ok && readNumber === newestRead.current) setOrders(answer.data.orders);
    },
    [account],
  );
  useRepeated(readOrders, READ_ORDERS_EVERY_MS, isActive);
  return { orders, readOrders };
}

// Name and place of the restaurants of these orders. Each restaurant is read once.
export function useRestaurantsOf(orders: OwnOrder[] | null): Map<string, Restaurant> {
  const [restaurants, setRestaurants] = useState(new Map<string, Restaurant>());
  const missingId = orders?.find(({ restaurant_id }) => !restaurants.has(restaurant_id))?.restaurant_id;
  useEffect(() => {
    if (!missingId) return;
    const leaving = new AbortController();
    readRestaurant(missingId, leaving.signal).then(
      (answer) => {
        if (answer.ok) setRestaurants((known) => new Map(known).set(missingId, answer.data));
      },
      () => {},
    );
    return () => leaving.abort();
    // `orders` is here too, so a failed request is repeated with the next answer.
  }, [missingId, orders]);
  return restaurants;
}
