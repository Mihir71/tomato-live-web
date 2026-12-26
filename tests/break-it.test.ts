import { expect, test } from 'vitest';
import type { Answer } from '../src/api/client.ts';
import { describeRepeats, describeRushHour } from '../src/views/BreakIt.tsx';

const order = (id: string): Answer<{ id: string }> => ({ ok: true, status: 200, data: { id } });
const refused: Answer<{ id: string }> = { ok: false, status: 429, code: 'RATE_LIMITED', message: 'Too many requests' };

test('repeated orders: the page says only what the server answered', () => {
  expect(describeRepeats([order('a'), order('a')], 'a')).toBe('2 more requests, still one order. All answers had the same id.');
  expect(describeRepeats([order('a'), refused], 'a')).toContain('1 of 2 answers had the same id');
  expect(describeRepeats([refused, refused], 'a')).toContain('429 RATE_LIMITED');
  expect(describeRepeats([order('b'), order('b')], 'a')).toContain('bug');
});

test('rush hour: one refused order is shown together with the result of the others', () => {
  const text = describeRushHour({
    stage: 'failed',
    problem: 'Something broke.',
    ordersOfRiders: Array.from({ length: 10 }, (_none, index) => (index === 0 ? ['a'] : ['b', 'c'])),
    delivered: 19,
    ordersWithTwoRiders: 0,
    ridersWithTooMany: 0,
    matchedInMs: 2_000,
  });
  expect(text).toMatch(/^Rush hour stopped. Something broke. 19 of 20 orders found their riders in 2.0 seconds./);
});
