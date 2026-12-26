import { afterEach, expect, test, vi } from 'vitest';
import { followOrder, readUpdates, type OrderUpdate } from '../src/api/follow-order.ts';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const update = (status: string) => ({ order_id: 'order', status, rider_id: null, rider_location: null, eta: null });
const message = (status: string) => `data: ${JSON.stringify(update(status))}\n\n`;

function streamOf(...chunks: Uint8Array[]): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
}

test('messages are complete wherever the network cuts them', async () => {
  const bytes = new TextEncoder().encode(message('PLACED') + ': only a comment\n\n' + message('ACCEPTED') + 'data: {"half');
  for (const size of [1, 2, 7, 1000]) {
    const chunks = Array.from({ length: Math.ceil(bytes.length / size) }, (_none, index) => bytes.slice(index * size, (index + 1) * size));
    const statuses: string[] = [];
    for await (const { status } of readUpdates(streamOf(...chunks))) statuses.push(status);
    expect(statuses).toEqual(['PLACED', 'ACCEPTED']);
  }
});

test('it connects again after a break or an error, and stops after the delivery', async () => {
  vi.useFakeTimers();
  const answers = [
    () => new Response(message('READY')),
    () => Promise.reject(new TypeError('no connection')),
    () => new Response('{}', { status: 503 }),
    () => new Response(message('DELIVERED')),
  ];
  const fetchMock = vi.fn(async () => answers.shift()!());
  vi.stubGlobal('fetch', fetchMock);
  const statuses: OrderUpdate['status'][] = [];
  const following = followOrder('order', 'token', new AbortController().signal, ({ status }) => statuses.push(status));
  await vi.advanceTimersByTimeAsync(10_000);
  await following;
  expect(statuses).toEqual(['READY', 'DELIVERED']);
  expect(fetchMock).toHaveBeenCalledTimes(4);
});

test('a connection that hangs or goes silent is opened again', async () => {
  vi.useFakeTimers();
  const answers = [
    // Never answers.
    (signal: AbortSignal) => new Promise<Response>((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason))),
    // Answers, and is silent after the first message.
    (signal: AbortSignal) => {
      const start = (stream: ReadableStreamDefaultController<Uint8Array>) => {
        stream.enqueue(new TextEncoder().encode(message('READY')));
        signal.addEventListener('abort', () => stream.error(signal.reason));
      };
      return new Response(new ReadableStream({ start }));
    },
    () => new Response(message('DELIVERED')),
  ];
  vi.stubGlobal('fetch', async (_url: string, { signal }: { signal: AbortSignal }) => answers.shift()!(signal));
  const statuses: string[] = [];
  const following = followOrder('order', 'token', new AbortController().signal, ({ status }) => statuses.push(status));
  await vi.advanceTimersByTimeAsync(60_000);
  await following;
  expect(statuses).toEqual(['READY', 'DELIVERED']);
});
