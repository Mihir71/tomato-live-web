import type { BasketItem } from '../demo/basket.ts';
import type { Place } from '../demo/cities.ts';
import type { Speaker } from './call-log.ts';
import { type Actor, type Answer, callApi, callApiPatiently } from './client.ts';
import type { OrderStatus } from './follow-order.ts';

// The requests that both the single order and rush hour need.

export type NextStatus = Exclude<OrderStatus, 'PLACED'>;
const SPEAKERS: Record<NextStatus, Speaker> = {
  ACCEPTED: 'Kitchen',
  READY: 'Kitchen',
  PICKED_UP: 'Rider',
  DELIVERED: 'Rider',
  CANCELLED: 'Account', // customers and kitchens can both cancel
};
type SavedOrder = { id: string; total: number; status: OrderStatus; rider_id: string | null };
type NewOrder = { customer: Actor; restaurant: { id: string }; items: BasketItem[]; drop: Place; idempotencyKey: string };

export function placeOrder({ customer, restaurant, items, drop, idempotencyKey }: NewOrder, signal: AbortSignal): Promise<Answer<SavedOrder>> {
  return callApiPatiently({
    who: 'Customer',
    method: 'POST',
    path: '/api/orders',
    token: customer.token,
    // The same key every time, so repeating this is safe.
    headers: { 'idempotency-key': idempotencyKey },
    body: { restaurant_id: restaurant.id, items, drop },
    signal,
  });
}

// Repeating this is harmless: the server marks a second payment as money to give back.
export function payOrder(orderId: string, customer: Actor, signal: AbortSignal): Promise<Answer<unknown>> {
  const body = { order_id: orderId };
  return callApiPatiently({ who: 'Payment', method: 'POST', path: '/api/eval/pay', token: customer.token, body, signal });
}

export function readOrder(orderId: string, reader: Actor, signal: AbortSignal): Promise<Answer<SavedOrder>> {
  return callApiPatiently({ who: 'Test setup', method: 'GET', path: `/api/orders/${orderId}`, token: reader.token, signal });
}

export async function setOrderStatus(orderId: string, status: NextStatus, actor: Actor, signal: AbortSignal): Promise<Answer<unknown>> {
  const answer = await callApiPatiently({
    who: SPEAKERS[status],
    method: 'POST',
    path: `/api/orders/${orderId}/status`,
    token: actor.token,
    body: { status },
    note: status,
    signal,
  });
  if (answer.ok) return answer;
  // If only the answer got lost, the repeated request is refused although the status was saved.
  const saved = await readOrder(orderId, actor, signal);
  return saved.ok && saved.data.status === status ? saved : answer;
}

// A lost position does not matter, because the next one follows soon.
export function sendPosition(rider: Actor, place: Place, signal: AbortSignal): Promise<Answer<unknown>> {
  return callApi({ who: 'Rider', method: 'POST', path: `/api/riders/${rider.id}/location`, token: rider.token, body: place, signal });
}

export function listOffers(rider: Actor, signal: AbortSignal): Promise<Answer<{ offers: { offer_id: string; order_id: string }[] }>> {
  return callApi({ who: 'Rider', method: 'GET', path: `/api/riders/${rider.id}/offers`, token: rider.token, signal });
}

export function acceptOffer(offerId: string, rider: Actor, signal: AbortSignal, riderName?: string): Promise<Answer<unknown>> {
  const path = `/api/riders/${rider.id}/offers/${offerId}/accept`;
  return callApiPatiently({ who: 'Rider', method: 'POST', path, token: rider.token, note: riderName, signal });
}
