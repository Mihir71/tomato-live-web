import type { Place } from '../demo/cities.ts';
import { type Account, logOut } from './account.ts';
import { type Answer, callApi, type Call, NEVER_STOP } from './client.ts';
import type { OrderStatus } from './follow-order.ts';

// The requests of people who are logged in. The demo does not use them.

export type MenuItem = { name: string; price: number };
export type Restaurant = { id: string; name: string | null; location: Place; menu: MenuItem[] };
export type OwnOrder = {
  id: string;
  status: OrderStatus;
  total: number;
  paid: boolean;
  restaurant_id: string;
  rider_id: string | null;
  items: (MenuItem & { quantity: number })[];
  drop: Place;
  created_at: string;
};
export type WaitingAccount = { id: string; role: 'restaurant' | 'rider'; name: string; signed_up_at: string };
export type LateOrder = { order_id: string; status: OrderStatus; reason: string; minutes_over: number };

export function listRestaurants(signal: AbortSignal): Promise<Answer<{ restaurants: Restaurant[] }>> {
  return callApi({ who: 'Customer', method: 'GET', path: '/api/restaurants', signal });
}

export function readRestaurant(id: string, signal: AbortSignal): Promise<Answer<Restaurant>> {
  return callApi({ who: 'Account', method: 'GET', path: `/api/restaurants/${id}`, signal });
}

export function saveMenu(account: Account, menu: MenuItem[]): Promise<Answer<Restaurant>> {
  return callAs(account, { method: 'PUT', path: `/api/restaurants/${account.id}/menu`, body: { menu }, signal: NEVER_STOP });
}

export function listOwnOrders(account: Account, signal: AbortSignal): Promise<Answer<{ orders: OwnOrder[] }>> {
  return callAs(account, { method: 'GET', path: '/api/orders', signal });
}

export function cancelOrder(account: Account, orderId: string): Promise<Answer<OwnOrder>> {
  const body = { status: 'CANCELLED' };
  return callAs(account, { method: 'POST', path: `/api/orders/${orderId}/status`, body, signal: NEVER_STOP });
}

export function listWaitingAccounts(account: Account, signal: AbortSignal): Promise<Answer<{ accounts: WaitingAccount[] }>> {
  return callAs(account, { method: 'GET', path: '/api/admin/accounts', signal });
}

export function approveAccount(account: Account, id: string): Promise<Answer<unknown>> {
  return callAs(account, { method: 'POST', path: `/api/admin/accounts/${id}/approve`, body: {}, signal: NEVER_STOP });
}

export function listLateOrders(account: Account, signal: AbortSignal): Promise<Answer<{ total: number; orders: LateOrder[] }>> {
  return callAs(account, { method: 'GET', path: '/api/support/delays', signal });
}

// A login lasts a week. When it has run out, the page asks for a new one.
async function callAs<T>(account: Account, call: Pick<Call, 'method' | 'path' | 'body' | 'signal'>): Promise<Answer<T>> {
  const answer = await callApi<T>({ who: 'Account', token: account.token, ...call });
  if (answer.status === 401) logOut();
  return answer;
}
