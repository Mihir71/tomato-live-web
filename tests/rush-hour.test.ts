import { afterEach, expect, test, vi } from 'vitest';
import { countMistakes, runRushHour, type RushHour } from '../src/demo/rush-hour.ts';

const RIDERS = [{ id: 'a' }, { id: 'b' }];

test('a clean rush hour has no mistakes', () => {
  expect(countMistakes([['1', '2'], ['3']], ['1', '2', '3'], ['a', 'a', 'b'], RIDERS)).toEqual({
    ordersWithTwoRiders: 0,
    ridersWithTooMany: 0,
  });
});

test('it would show an order with two riders', () => {
  // Both riders were told yes.
  expect(countMistakes([['1'], ['1']], ['1'], ['a'], RIDERS).ordersWithTwoRiders).toBe(1);
  // Rider a was told yes, but the server saved b.
  expect(countMistakes([['1'], []], ['1'], ['b'], RIDERS).ordersWithTwoRiders).toBe(1);
});

test('it would show a rider with too many orders', () => {
  expect(countMistakes([['1', '2', '3'], []], ['1', '2', '3'], ['a', 'a', 'a'], RIDERS).ridersWithTooMany).toBe(1);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// Gives every ready order to a rider with a free place. The first request to `brokenAddress` fails.
function installRushServer(brokenAddress: string, failure: () => Response): Map<string, { status: string; riderId: string | null }> {
  const orders = new Map<string, { status: string; riderId: string | null }>();
  const offeredTo = new Map<string, string>();
  let isBroken = true;
  const actors = (role: string, count: number) => Array.from({ length: count }, (_none, index) => ({ id: `${role}${index}`, token: `${role}${index}` }));
  const answer = (path: string, body: { riders: number; status: string }): object => {
    const [, , , id, , orderId] = path.split('/');
    const order = orders.get(id!);
    if (path === '/api/eval/actors') return { riders: actors('rider', body.riders), restaurants: actors('restaurant', 1), customers: actors('customer', 1) };
    if (path === '/api/orders') {
      orders.set(`order${orders.size}`, { status: 'PLACED', riderId: null });
      return { id: `order${orders.size - 1}` };
    }
    if (path.endsWith('/status')) order!.status = body.status;
    if (path.endsWith('/accept')) orders.get(orderId!)!.riderId = id!;
    if (path.endsWith('/offers')) {
      // One offer per order, as on the real server. The rider keeps it until they accept.
      const load = [...offeredTo.values()].filter((riderId) => riderId === id).length;
      const next = [...orders].find(([orderKey, { status }]) => status === 'READY' && !offeredTo.has(orderKey));
      if (next && load < 2) offeredTo.set(next[0], id!);
      const open = [...offeredTo].filter(([orderKey, riderId]) => riderId === id && orders.get(orderKey)!.riderId === null);
      return { offers: open.map(([orderKey]) => ({ offer_id: orderKey, order_id: orderKey })) };
    }
    return order ? { status: order.status, rider_id: order.riderId } : {};
  };
  vi.stubGlobal('fetch', async (url: string, request: RequestInit) => {
    const path = url.slice(url.search(/\/(api|health)/));
    const body = request.body ? JSON.parse(request.body as string) : {};
    const isTarget = path.endsWith(brokenAddress) && (brokenAddress !== '/status' || body.status === 'READY');
    if (isTarget && isBroken) {
      isBroken = false;
      return failure();
    }
    return Response.json(answer(path, body));
  });
  return orders;
}

async function playRushHour(): Promise<RushHour> {
  vi.useFakeTimers();
  let last: RushHour;
  const running = runRushHour((state) => (last = state));
  await vi.advanceTimersByTimeAsync(130_000);
  await running;
  return last!;
}

const serverError = () => Response.json({ error: { code: 'INTERNAL_ERROR', message: 'Something broke' } }, { status: 500 });

test('when one order cannot become ready, the others still find riders and are delivered', async () => {
  const orders = installRushServer('/status', serverError);
  expect(await playRushHour()).toMatchObject({ stage: 'failed', problem: 'Something broke.', delivered: 19 });
  expect([...orders.values()].filter(({ status }) => status === 'READY')).toHaveLength(0);
});

test('one failed accept does not stop rush hour', async () => {
  installRushServer('/accept', serverError);
  expect(await playRushHour()).toMatchObject({ stage: 'finished', delivered: 20, ordersWithTwoRiders: 0, ridersWithTooMany: 0 });
});
