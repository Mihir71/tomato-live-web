import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { loadCityRoutes } from '../src/demo/city-routes.ts';
import { CITIES } from '../src/demo/cities.ts';
import { type OrderDemo, startOrderDemo } from '../src/demo/order-demo.ts';
import { FakeServer } from './fake-server.ts';

let server: FakeServer;
let demo: OrderDemo;

const wait = (seconds: number) => vi.advanceTimersByTimeAsync(seconds * 1000);
const state = () => demo.store.get();

beforeEach(() => {
  vi.useFakeTimers();
  server = new FakeServer();
  server.install();
  const city = CITIES[0]!;
  demo = startOrderDemo(city, city.restaurants[0]!, [{ name: 'Dosa', price: 90, quantity: 1 }], loadCityRoutes(city.id));
});

afterEach(() => {
  demo.stop();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test('autopilot brings an order to the door in about a minute and a half', async () => {
  await wait(100);
  expect(state()).toMatchObject({ stage: 'delivered', autopilot: true, riderIndex: 0, problem: null });
  expect(server.orderKeys.size).toBe(1);
});

test('after the delivery, or after leaving, nothing is sent any more', async () => {
  await wait(100);
  const requestsAtTheEnd = server.requests.length;
  await wait(300);
  expect(server.requests).toHaveLength(requestsAtTheEnd);
});

test('leaving in the middle stops every request', async () => {
  await wait(30);
  demo.stop();
  await wait(1);
  const requestsAtTheEnd = server.requests.length;
  await wait(300);
  expect(server.requests).toHaveLength(requestsAtTheEnd);
  expect(state().problem).toBeNull();
});

test('a forgotten page finishes its order by itself', async () => {
  demo.setAutopilot(false);
  await wait(50);
  expect(state()).toMatchObject({ nextAction: 'accept_order', autopilot: false });
  await wait(130);
  expect(state()).toMatchObject({ stage: 'delivered', autopilot: true, tookOver: true });
});

test('the visitor can press every button', async () => {
  demo.setAutopilot(false);
  for (const action of ['accept_order', 'food_ready', 'accept_offer', 'pick_up', 'deliver'] as const) {
    while (state().nextAction !== action) await wait(1);
    demo.press(action);
    await wait(1);
  }
  await wait(1);
  expect(state()).toMatchObject({ stage: 'delivered', autopilot: false });
});

test('an ignored offer runs out, the late accept is refused, and the next rider gets the order', async () => {
  await wait(1);
  demo.ignoreNextOffer();
  await wait(20);
  expect(state().offer).toMatchObject({ riderIndex: 0, ignored: true });
  await wait(30);
  expect(state().lateAccept).toMatchObject({ ok: false, status: 409, code: 'OFFER_EXPIRED' });
  await wait(90);
  expect(state()).toMatchObject({ stage: 'delivered', riderIndex: 1, ignoreNextOffer: false });
});

test('a lost answer does not end the order, although the repeated request is refused', async () => {
  await wait(1);
  server.loseAnswersOf = { address: '/status', times: 1 };
  await wait(110);
  expect(state()).toMatchObject({ stage: 'delivered', problem: null });
});

test('repeating the order uses the same key', async () => {
  await wait(1);
  const answers = demo.repeatOrder(5);
  await wait(1);
  expect(await answers).toMatchObject(Array(5).fill({ ok: true, data: { id: 'order1' } }));
  expect(server.orderKeys.size).toBe(1);
});

test('waiting riders are never silent for a minute, or they would go offline', async () => {
  demo.setAutopilot(false);
  await wait(1);
  demo.press('accept_order');
  await wait(50);
  const times = server.positions.filter(({ riderId }) => riderId === 'rider4').map(({ at }) => at);
  const pauses = times.slice(1).map((at, index) => at - times[index]!);
  expect(times.length).toBeGreaterThan(5);
  expect(Math.max(...pauses)).toBeLessThan(10_000);
});

test('a server that does not answer ends the demo with a sentence', async () => {
  demo.stop();
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('no connection')));
  demo = startOrderDemo(CITIES[0]!, CITIES[0]!.restaurants[0]!, [], loadCityRoutes(CITIES[0]!.id));
  await wait(200);
  expect(state()).toMatchObject({ stage: 'failed', problem: 'The server did not wake up.' });
});

// Autopilot marks the food as ready after 10 seconds, and the first rider accepts 5 seconds later.
const SECONDS_TO_READY = 12;

test('a lost offer list does not mean that the offer has run out', async () => {
  await wait(1);
  demo.ignoreNextOffer();
  await wait(15);
  expect(state().offer?.ignored).toBe(true);
  server.loseAnswersOf = { address: '/offers', times: 5 };
  await wait(5);
  expect(state()).toMatchObject({ lateAccept: null, offer: { ignored: true } });
  await wait(20);
  expect(state().lateAccept).toMatchObject({ status: 409 });
});

test('a rider whose accept was saved is found, although every answer got lost', async () => {
  await wait(1);
  server.loseAnswersOf = { address: '/accept', times: 3 };
  await wait(120);
  expect(state()).toMatchObject({ stage: 'delivered', riderIndex: 0 });
});

test('a cancelled order ends the search', async () => {
  await wait(SECONDS_TO_READY);
  server.cancel();
  await wait(10);
  expect(state()).toMatchObject({ stage: 'failed', problem: 'Someone cancelled the order.' });
});

test('without any offer, the search gives up and everything goes quiet', async () => {
  server.hasRiders = false;
  await wait(330);
  expect(state()).toMatchObject({ stage: 'failed', problem: 'No rider took the order in time.' });
  const requestsAtTheEnd = server.requests.length;
  await wait(300);
  expect(server.requests).toHaveLength(requestsAtTheEnd);
});

test('leaving during the search still finds a rider, so no order is left waiting on the server', async () => {
  await wait(SECONDS_TO_READY);
  expect(state()).toMatchObject({ riderIndex: null, update: { status: 'READY' } });
  demo.stop();
  await wait(10);
  expect(server.offers.filter((offer) => offer.accepted)).toHaveLength(1);
  const requestsAtTheEnd = server.requests.length;
  await wait(300);
  expect(server.requests).toHaveLength(requestsAtTheEnd);
});

test('at the end all riders have left the city', async () => {
  await wait(100);
  for (const riderId of ['rider0', 'rider1', 'rider2', 'rider3', 'rider4']) {
    const last = server.positions.findLast((position) => position.riderId === riderId)!;
    expect(last.lng).toBeLessThan(70); // in the sea
  }
});

test('the time before there is a button to press does not count as idle', async () => {
  demo.stop();
  let isAsleep = true;
  const awakeFetch = fetch;
  vi.stubGlobal('fetch', (url: string, request?: RequestInit) => (isAsleep ? Promise.reject(new TypeError()) : awakeFetch(url, request)));
  demo = startOrderDemo(CITIES[0]!, CITIES[0]!.restaurants[0]!, [], loadCityRoutes(CITIES[0]!.id));
  demo.setAutopilot(false);
  await wait(70);
  isAsleep = false;
  await wait(20);
  expect(state()).toMatchObject({ nextAction: 'accept_order', autopilot: false });
});

test('the buttons still work after the delivery', async () => {
  await wait(100);
  expect(state().stage).toBe('delivered');
  const answers = Promise.all([demo.repeatOrder(1), demo.sendFalsePayment(), demo.askSupport('Where is it?')]);
  await wait(1);
  expect(await answers).toMatchObject([[{ ok: true, data: { id: 'order1' } }], { status: 401 }, { ok: true }]);
});

test('leaving takes the riders out of the city, also without a live stream', async () => {
  server.hasStream = false;
  await wait(7);
  expect(server.positions.at(-1)!.lng).toBeGreaterThan(70); // in the city
  demo.stop();
  await wait(1);
  expect(server.positions.slice(-5).every(({ lng }) => lng < 70)).toBe(true); // in the sea
});

test('without the live stream, the page gives up soon after the delivery and goes quiet', async () => {
  server.hasStream = false;
  await wait(150);
  expect(server.status).toBe('DELIVERED');
  expect(state()).toMatchObject({ stage: 'failed', problem: expect.stringContaining('live stream') });
  const requestsAtTheEnd = server.requests.length;
  await wait(300);
  expect(server.requests).toHaveLength(requestsAtTheEnd);
});

test('a rider who waits for the visitor still reports the position, and the test buttons count as activity', async () => {
  await wait(1);
  demo.setAutopilot(false);
  for (const action of ['accept_order', 'food_ready', 'accept_offer'] as const) {
    while (state().nextAction !== action) await wait(1);
    demo.press(action);
    await wait(1);
  }
  while (state().nextAction !== 'pick_up') await wait(1);
  const arrivedAt = Date.now();
  for (let round = 0; round < 4; round++) {
    await wait(20);
    void demo.sendFalsePayment();
  }
  expect(server.positions.filter(({ riderId, at }) => riderId === 'rider0' && at > arrivedAt).length).toBeGreaterThan(12);
  expect(state()).toMatchObject({ nextAction: 'pick_up', autopilot: false });
});
