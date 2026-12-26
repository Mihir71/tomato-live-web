import { vi } from 'vitest';

type Status = 'CANCELLED' | 'PLACED' | 'ACCEPTED' | 'READY' | 'PICKED_UP' | 'DELIVERED';
type Offer = { id: string; riderId: string; expiresAt: number; accepted: boolean };

// The few rules of the real server that the demo depends on. The real rules are tested in the backend.
export class FakeServer {
  status: Status = 'PLACED';
  offers: Offer[] = [];
  requests: string[] = [];
  positions: { riderId: string; at: number; lng: number }[] = [];
  orderKeys = new Set<string>();
  // The server does its work, but the next answers from this address get lost.
  loseAnswersOf = { address: '', times: 0 };
  hasRiders = true;
  hasStream = true;
  private streams = new Set<ReadableStreamDefaultController<Uint8Array>>();

  install(): void {
    vi.stubGlobal('fetch', async (url: string, request: RequestInit = {}) => {
      request.signal?.throwIfAborted();
      const path = url.slice(url.search(/\/(api|health)/));
      this.requests.push(path);
      if (path.endsWith('/track') && !this.hasStream) throw new TypeError('no connection');
      if (path.endsWith('/track')) return new Response(this.openStream(request.signal!));
      const answer = this.answer(path, request);
      if (this.loseAnswersOf.times > 0 && path.endsWith(this.loseAnswersOf.address)) {
        this.loseAnswersOf.times--;
        throw new TypeError('no connection');
      }
      return answer;
    });
  }

  private answer(path: string, request: RequestInit): Response {
    const body = request.body ? JSON.parse(request.body as string) : {};
    const [, , , id] = path.split('/');
    if (path === '/health' || path === '/api/eval/pay') return Response.json({});
    if (path === '/api/eval/actors') {
      const actors = (role: string, count: number) => Array.from({ length: count }, (_none, index) => ({ id: `${role}${index}`, token: '' }));
      return Response.json({ riders: actors('rider', body.riders), restaurants: actors('restaurant', 1), customers: actors('customer', 1) });
    }
    if (path === '/api/orders') {
      this.orderKeys.add((request.headers as Record<string, string>)['idempotency-key']!);
      return Response.json({ id: `order${this.orderKeys.size}`, total: 90 }, { status: 201 });
    }
    if (path === '/api/payments/webhook') return refuse(401, 'INVALID_SIGNATURE');
    if (path === '/api/support/ask') return Response.json({ answer: 'Delivered', source: 'fixed' });
    if (path.endsWith('/status')) return this.setStatus(body.status);
    if (path === '/api/orders/order1') return Response.json({ id: 'order1', status: this.status });
    if (path.endsWith('/location')) {
      this.positions.push({ riderId: id!, at: Date.now(), lng: body.lng });
      return Response.json({ received: true });
    }
    if (path.endsWith('/offers')) {
      this.dispatch();
      const open = this.offers.filter((offer) => offer.riderId === id && !offer.accepted && offer.expiresAt > Date.now());
      return Response.json({ offers: open.map((offer) => ({ offer_id: offer.id, order_id: 'order1' })) });
    }
    const offer = this.offers.find((candidate) => path.includes(`/${candidate.id}/`))!;
    if (this.status === 'CANCELLED') return refuse(409, 'OFFER_WITHDRAWN');
    if (offer.expiresAt <= Date.now()) return refuse(409, 'OFFER_EXPIRED');
    offer.accepted = true;
    this.sendToAll();
    return Response.json({});
  }

  private setStatus(status: Status): Response {
    if (status === this.status) return refuse(409, 'ILLEGAL_TRANSITION');
    this.status = status;
    this.sendToAll();
    return Response.json({});
  }

  cancel(): void {
    this.status = 'CANCELLED';
    this.sendToAll();
  }

  private sendToAll(): void {
    for (const stream of this.streams) this.send(stream);
  }

  // Offers the order to the next rider when nobody has an open offer.
  private dispatch(): void {
    if (!this.hasRiders || this.status !== 'READY') return;
    if (this.offers.some((offer) => offer.accepted || offer.expiresAt > Date.now())) return;
    const number = this.offers.length;
    this.offers.push({ id: `offer${number}`, riderId: `rider${number % 5}`, expiresAt: Date.now() + 30_000, accepted: false });
  }

  private openStream(signal: AbortSignal): ReadableStream<Uint8Array> {
    return new ReadableStream({
      start: (stream) => {
        this.streams.add(stream);
        // As a real connection does.
        signal.addEventListener('abort', () => {
          if (this.streams.delete(stream)) stream.error(signal.reason);
        });
        this.send(stream);
      },
    });
  }

  private send(stream: ReadableStreamDefaultController<Uint8Array>): void {
    const update = { order_id: 'order1', status: this.status, rider_id: this.offers.find((offer) => offer.accepted)?.riderId ?? null, rider_location: null, eta: null };
    stream.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(update)}\n\n`));
    if (this.status === 'DELIVERED' || this.status === 'CANCELLED') {
      this.streams.delete(stream);
      stream.close();
    }
  }
}

function refuse(status: number, code: string): Response {
  return Response.json({ error: { code, message: 'Refused' } }, { status });
}
