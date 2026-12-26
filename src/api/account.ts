import type { Place } from '../demo/cities.ts';
import { createStore } from '../store.ts';
import { waitUntilAwake } from './actors.ts';
import { type Actor, type Answer, callApi, NEVER_STOP } from './client.ts';

export type Role = 'customer' | 'restaurant' | 'rider' | 'admin';
export type Account = Actor & { email: string; role: Role };
export type NextStep = 'confirm_email' | 'wait_for_approval' | 'log_in';

export type NewAccount = { email: string; password: string } & (
  | { role: 'customer' }
  | { role: 'rider'; name: string }
  | { role: 'restaurant'; name: string; location: Place }
);

const STORAGE_KEY = 'tomato-live-account';

// Who is logged in. Every browser tab has its own login, so one person can be the customer in one tab and
// the rider in the next. A reload does not log anyone out, closing the tab does.
export const accountStore = createStore<{ account: Account | null }>({ account: readSavedAccount() });

function readSavedAccount(): Account | null {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as Account | null;
  } catch {
    return null; // the browser blocks storage, or someone changed the saved text
  }
}

function setAccount(account: Account | null): void {
  accountStore.set({ account });
  try {
    if (account) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(account));
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Without storage, the login lasts until the next reload.
  }
}

export function logOut(): void {
  setAccount(null);
}

// The password is not kept anywhere.
export async function logIn(email: string, password: string): Promise<Answer<unknown>> {
  const answer = await sendForm<{ token: string; user: Pick<Account, 'id' | 'role'> }>('login', { email, password });
  if (answer.ok) setAccount({ ...answer.data.user, token: answer.data.token, email });
  return answer;
}

export const signUp = (account: NewAccount) => sendForm<{ next_step: NextStep }>('signup', account);
export const confirmEmail = (token: string) => sendForm<{ next_step: NextStep }>('confirm-email', { token });
export const askForNewPassword = (email: string) => sendForm<unknown>('forgot-password', { email });
export const saveNewPassword = (token: string, password: string) =>
  sendForm<{ next_step: NextStep }>('reset-password', { token, password });

async function sendForm<T>(form: string, body: object): Promise<Answer<T>> {
  await waitUntilAwake(NEVER_STOP);
  return callApi<T>({ who: 'Account', method: 'POST', path: `/api/auth/${form}`, body, signal: NEVER_STOP });
}
