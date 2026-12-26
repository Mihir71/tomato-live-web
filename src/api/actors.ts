import type { Place } from '../demo/cities.ts';
import { type Actor, type Answer, callApi } from './client.ts';
import { sleep } from './sleep.ts';

export type Actors = { riders: Actor[]; restaurants: Actor[]; customers: Actor[] };

export const RIDER_CAPACITY = 2;

// Creates new test users for one demo, so visitors never share an order.
export function createActors(riders: number, near: Place, signal: AbortSignal): Promise<Answer<Actors>> {
  return callApi<Actors>({
    who: 'Test setup',
    method: 'POST',
    path: '/api/eval/actors',
    body: { riders, restaurants: 1, customers: 1, near, rider_capacity: RIDER_CAPACITY },
    note: `${riders} riders`,
    signal,
  });
}

const ASK_AGAIN_MS = 2_000;
const GIVE_UP_AFTER_MS = 150_000;

// The free server sleeps when nobody uses it, and needs about a minute to wake up.
export async function waitUntilAwake(signal: AbortSignal): Promise<boolean> {
  const giveUpAt = Date.now() + GIVE_UP_AFTER_MS;
  while (Date.now() < giveUpAt) {
    const answer = await callApi({ who: 'Test setup', method: 'GET', path: '/health', signal });
    if (answer.ok) return true;
    await sleep(ASK_AGAIN_MS, signal);
  }
  return false;
}
