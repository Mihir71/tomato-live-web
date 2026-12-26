import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { type Account, accountStore, askForNewPassword, confirmEmail, logIn, logOut, saveNewPassword, signUp } from '../src/api/account.ts';
import { approveAccount, listOwnOrders, listRestaurants, saveMenu } from '../src/api/market.ts';
import { setOrderStatus } from '../src/api/orders.ts';
import { rupees } from '../src/views/rupees.ts';

const { signal } = new AbortController();
const PASSWORD = 'a-password-for-tests';

type SentRequest = { method: string; path: string; token: string | undefined; body: unknown };

let saved: Map<string, string>;
let requests: SentRequest[];
let nextAnswer: { status: number; body: object };

beforeEach(() => {
  saved = new Map();
  vi.stubGlobal('sessionStorage', {
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  });
  requests = [];
  nextAnswer = { status: 200, body: { token: 'login-token', user: { id: 'asha', role: 'customer' } } };
  vi.stubGlobal('fetch', async (url: string, { method = 'GET', headers, body }: RequestInit = {}) => {
    const path = url.slice(url.search(/\/(api|health)/));
    if (path === '/health') return Response.json({});
    const token = (headers as Record<string, string>).authorization?.replace('Bearer ', '');
    requests.push({ method, path, token, body: body && JSON.parse(body as string) });
    return Response.json(nextAnswer.body, { status: nextAnswer.status });
  });
});

afterEach(() => {
  logOut();
  vi.unstubAllGlobals();
});

async function logInAsAsha(): Promise<Account> {
  await logIn('asha@people.test', PASSWORD);
  return accountStore.get().account!;
}

function refuseNext(status: number, code: string): void {
  nextAnswer = { status, body: { error: { code, message: code } } };
}

test('a login is remembered without the password, and logging out forgets it', async () => {
  expect(await logInAsAsha()).toEqual({ id: 'asha', role: 'customer', token: 'login-token', email: 'asha@people.test' });
  expect([...saved.values()].join()).toContain('login-token');
  expect([...saved.values()].join()).not.toContain(PASSWORD);
  logOut();
  expect(accountStore.get().account).toBeNull();
  expect(saved.size).toBe(0);
});

test('a refused login logs nobody in and says why', async () => {
  refuseNext(403, 'WAITING_FOR_APPROVAL');
  expect(await logIn('asha@people.test', PASSWORD)).toMatchObject({ ok: false, code: 'WAITING_FOR_APPROVAL' });
  expect(accountStore.get().account).toBeNull();
});

test('logging in works while the browser blocks storage', async () => {
  vi.stubGlobal('sessionStorage', undefined);
  expect((await logInAsAsha()).id).toBe('asha');
});

test('every form reaches the address the server knows', async () => {
  const kitchen = { role: 'restaurant', email: 'dosa@people.test', password: PASSWORD, name: 'Dosa Corner', location: { lat: 12.3, lng: 76.6 } } as const;
  await signUp(kitchen);
  await confirmEmail('link-token');
  await askForNewPassword('dosa@people.test');
  await saveNewPassword('link-token', PASSWORD);
  expect(requests).toEqual([
    { method: 'POST', path: '/api/auth/signup', body: kitchen },
    { method: 'POST', path: '/api/auth/confirm-email', body: { token: 'link-token' } },
    { method: 'POST', path: '/api/auth/forgot-password', body: { email: 'dosa@people.test' } },
    { method: 'POST', path: '/api/auth/reset-password', body: { token: 'link-token', password: PASSWORD } },
  ]);
});

test('the pages of each role use the login of this tab', async () => {
  const account = await logInAsAsha();
  requests = [];
  await listRestaurants(signal);
  await saveMenu(account, [{ name: 'Dosa', price: 90 }]);
  await listOwnOrders(account, signal);
  await setOrderStatus('order1', 'CANCELLED', account, signal);
  await approveAccount(account, 'ravi');
  const token = 'login-token';
  expect(requests).toEqual([
    { method: 'GET', path: '/api/restaurants' },
    { method: 'PUT', path: '/api/restaurants/asha/menu', token, body: { menu: [{ name: 'Dosa', price: 90 }] } },
    { method: 'GET', path: '/api/orders', token },
    { method: 'POST', path: '/api/orders/order1/status', token, body: { status: 'CANCELLED' } },
    { method: 'POST', path: '/api/admin/accounts/ravi/approve', token, body: {} },
  ]);
});

test('a login that has run out is forgotten, any other refusal keeps it', async () => {
  const account = await logInAsAsha();
  refuseNext(403, 'FORBIDDEN');
  await listOwnOrders(account, signal);
  expect(accountStore.get().account).toEqual(account);
  refuseNext(401, 'UNAUTHORIZED');
  await listOwnOrders(account, signal);
  expect(accountStore.get().account).toBeNull();
  expect(saved.size).toBe(0);
});

test.each([
  [40, '₹40'],
  [89.5, '₹89.50'],
  [0.1 * 3, '₹0.30'],
  [19.99 * 3, '₹59.97'],
  [100.999999999999, '₹101'],
])('%s rupees are shown as %s', (amount, text) => {
  expect(rupees(amount)).toBe(text);
});
