import { recordCall, type Speaker } from './call-log.ts';
import { sleep } from './sleep.ts';

export const API_URL = import.meta.env.VITE_API_URL;

const REQUEST_TIMEOUT_MS = 30_000;
const RETRY_PAUSES_MS = [1_000, 3_000];

// For requests that should reach the server even if the visitor leaves the page meanwhile.
export const { signal: NEVER_STOP } = new AbortController();

export type Actor = { id: string; token: string };
export type Answer<T> = { ok: true; status: number; data: T } | { ok: false; status: number; code: string; message: string };

export type Call = {
  who: Speaker;
  method: 'GET' | 'POST' | 'PUT';
  path: string;
  token?: string;
  body?: object;
  headers?: Record<string, string>;
  // Shown in the call log beside the address.
  note?: string | undefined;
  signal: AbortSignal;
};

// Sends one request and writes it in the call log. Never throws, except when `signal` has ended the demo.
export async function callApi<T>({ who, method, path, token, body, headers, note, signal }: Call): Promise<Answer<T>> {
  const startedAt = performance.now();
  const answer = await sendRequest<T>(path, signal, {
    method,
    headers: {
      ...(body && { 'content-type': 'application/json' }),
      ...(token && { authorization: `Bearer ${token}` }),
      ...headers,
    },
    ...(body && { body: JSON.stringify(body) }),
  });
  recordCall({
    who,
    method,
    path,
    note,
    status: answer.status,
    code: answer.ok ? undefined : answer.code,
    milliseconds: Math.round(performance.now() - startedAt),
  });
  return answer;
}

async function sendRequest<T>(path: string, signal: AbortSignal, request: RequestInit): Promise<Answer<T>> {
  try {
    const response = await fetch(API_URL + path, {
      ...request,
      signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
    });
    const json = await response.json();
    if (response.ok) return { ok: true, status: response.status, data: json as T };
    return { ok: false, status: response.status, code: json.error.code, message: json.error.message };
  } catch {
    signal.throwIfAborted();
    // Status 0 means that no usable answer arrived: no connection, too slow, or not from our API.
    return { ok: false, status: 0, code: 'NO_ANSWER', message: 'The server did not answer' };
  }
}

// Repeats a request that got no answer. Only for requests that are safe to repeat.
export async function callApiPatiently<T>(call: Call): Promise<Answer<T>> {
  let answer = await callApi<T>(call);
  for (const pauseMs of RETRY_PAUSES_MS) {
    if (answer.status !== 0) break;
    await sleep(pauseMs, call.signal);
    answer = await callApi<T>(call);
  }
  return answer;
}

// A problem that ends a demo, with a sentence for the visitor.
export class DemoProblem extends Error {}

export function answerOrStop<T>(answer: Answer<T>): T {
  if (answer.ok) return answer.data;
  throw new DemoProblem(`${answer.message}.`);
}

export function describeProblem(error: unknown): string {
  if (error instanceof DemoProblem) return error.message;
  console.error(error);
  return 'Something went wrong on this page.';
}
