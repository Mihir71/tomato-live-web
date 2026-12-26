import { recordLiveUpdate } from './call-log.ts';
import { API_URL } from './client.ts';
import { sleep } from './sleep.ts';

export type OrderStatus = 'PLACED' | 'ACCEPTED' | 'READY' | 'PICKED_UP' | 'DELIVERED' | 'CANCELLED';

export type OrderUpdate = {
  order_id: string;
  status: OrderStatus;
  rider_id: string | null;
  rider_location: { lat: number; lng: number; seen_at: string } | null;
  eta: { seconds: number; quality: 'rough' | 'live' | 'stale' } | null;
};

const RECONNECT_AFTER_MS = 1_000;
// The server sends something at least every 5 seconds. A longer silence means that the connection is dead.
const LONGEST_SILENCE_MS = 20_000;

// Follows an order live until it is finished, and connects again when the connection breaks.
// Every message holds the full picture, so nothing is lost in between.
// The browser's own EventSource cannot send a token, so this reads the stream with fetch.
export async function followOrder(
  orderId: string,
  token: string,
  signal: AbortSignal,
  onUpdate: (update: OrderUpdate) => void,
): Promise<void> {
  let finished = false;
  while (!finished) {
    // Covers connecting too: a phone that changes its network can wait for an answer that never comes.
    const connection = new AbortController();
    let silenceTimer: ReturnType<typeof setTimeout>;
    const restartSilenceTimer = () => {
      clearTimeout(silenceTimer);
      silenceTimer = setTimeout(() => connection.abort(), LONGEST_SILENCE_MS);
    };
    restartSilenceTimer();
    try {
      const response = await fetch(`${API_URL}/api/orders/${orderId}/track`, {
        headers: { authorization: `Bearer ${token}` },
        signal: AbortSignal.any([signal, connection.signal]),
      });
      if (response.ok && response.body) {
        for await (const update of readUpdates(response.body, restartSilenceTimer)) {
          recordLiveUpdate();
          onUpdate(update);
          finished = update.status === 'DELIVERED' || update.status === 'CANCELLED';
        }
      }
    } catch {
      signal.throwIfAborted();
    } finally {
      clearTimeout(silenceTimer!);
    }
    if (!finished) await sleep(RECONNECT_AFTER_MS, signal);
  }
}

// Network packets can end anywhere, so a message is used only when the empty line after it has arrived.
export async function* readUpdates(body: ReadableStream<Uint8Array>, onChunk = () => {}): AsyncGenerator<OrderUpdate> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let unread = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    onChunk();
    unread += decoder.decode(value, { stream: true });
    const messages = unread.split('\n\n');
    unread = messages.pop()!;
    for (const message of messages) {
      if (message.startsWith('data: ')) yield JSON.parse(message.slice('data: '.length));
    }
  }
}
