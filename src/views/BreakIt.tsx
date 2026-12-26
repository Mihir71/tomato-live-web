import { type ComponentProps, type FormEvent, type ReactNode, useState } from 'react';
import { RIDER_CAPACITY } from '../api/actors.ts';
import type { Answer } from '../api/client.ts';
import { OFFER_LIFETIME_MS, type OrderDemo, type OrderDemoState, type SupportAnswer } from '../demo/order-demo.ts';
import { RIDER_NAMES } from '../demo/cities.ts';
import { RUSH_ORDERS, RUSH_RIDERS, runRushHour, type RushHour } from '../demo/rush-hour.ts';

type Props = { demo: OrderDemo; state: OrderDemoState };

const REPEATS = 5;
const MAX_QUESTION_LENGTH = 500; // the limit of the server
const SECONDS_TO_ACCEPT = OFFER_LIFETIME_MS / 1000;

export function BreakIt({ demo, state }: Props) {
  return (
    <section className="bg-blush py-13 px-page">
      <h2 className="text-4xl lg:text-5xl">Try to break it</h2>
      <p className="mt-2.5 max-w-2xl text-lg">Each button sends something nasty to the real server. The answer below it is the server's own.</p>
      <div className="mt-7 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <IgnoreOffer demo={demo} state={state} />
        <RepeatOrder demo={demo} state={state} />
        <FalsePayment demo={demo} state={state} />
        <Support demo={demo} state={state} />
        <RushHourTest />
      </div>
    </section>
  );
}

function Test({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="flex flex-col items-start gap-3.5 rounded-3xl bg-white p-6">
      <h3 className="text-2xl">{title}</h3>
      {children}
    </article>
  );
}

function TestButton(props: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className="min-h-12 rounded-full bg-ink px-5.5 font-bold text-white hover:bg-ink-soft disabled:bg-blush disabled:text-quiet"
      {...props}
    />
  );
}

function IgnoreOffer({ demo, state: { ignoreNextOffer, offer, riderIndex, lateAccept, stage } }: Props) {
  const isTooLate = riderIndex !== null || stage === 'failed';
  return (
    <Test title="Let a rider ignore the order">
      <p>After {SECONDS_TO_ACCEPT} seconds the next rider must get it, and the first one may no longer accept.</p>
      <TestButton disabled={isTooLate || ignoreNextOffer || offer?.ignored || lateAccept !== null} onClick={demo.ignoreNextOffer}>
        Ignore the offer
      </TestButton>
      <Result>{describe()}</Result>
    </Test>
  );

  function describe(): string | null {
    if (lateAccept) {
      if (lateAccept.ok) return 'The server accepted too late. That is a bug!';
      return `The first rider tried to accept too late. ${describeRefusal(lateAccept)} The order goes to another rider.`;
    }
    if (offer?.ignored) return `${RIDER_NAMES[offer.riderIndex]} is not answering. Watch the ${SECONDS_TO_ACCEPT} seconds run out.`;
    if (stage === 'failed') return 'This order has ended. Start a new one to try this.';
    if (isTooLate) return 'A rider already has this order. Start a new one to try this.';
    return ignoreNextOffer ? 'The next rider who is asked will not answer.' : null;
  }
}

function RepeatOrder({ demo, state }: Props) {
  const [answers, setAnswers] = useState<Answer<{ id: string }>[] | null>(null);
  const [isSending, send] = useSending(async () => setAnswers(await demo.repeatOrder(REPEATS)));
  return (
    <Test title={`Send the same order ${REPEATS} times`}>
      <p>As if the phone lost its signal and tried again and again. You must not pay for {REPEATS} dinners.</p>
      <TestButton disabled={!canSend(state) || isSending} onClick={send}>
        Send it {REPEATS} times
      </TestButton>
      <Result>{answers && describeRepeats(answers, state.orderId!)}</Result>
    </Test>
  );
}

export function describeRepeats(answers: Answer<{ id: string }>[], orderId: string): string {
  const failed = answers.filter((answer) => !answer.ok);
  if (failed.length === answers.length) return describeRefusal(failed[0]!);
  const orderIds = new Set([orderId, ...answers.flatMap((answer) => (answer.ok ? answer.data.id : []))]);
  if (orderIds.size > 1) return `The server made ${orderIds.size} orders. That is a bug!`;
  if (failed.length === 0) return `${answers.length} more requests, still one order. All answers had the same id.`;
  return `Still one order. ${answers.length - failed.length} of ${answers.length} answers had the same id. Another one: ${describeRefusal(failed[0]!)}`;
}

function FalsePayment({ demo, state }: Props) {
  const [answer, setAnswer] = useState<Answer<unknown> | null>(null);
  const [isSending, send] = useSending(async () => setAnswer(await demo.sendFalsePayment()));
  return (
    <Test title="Send a false payment">
      <p>A stranger says that your order is paid, but cannot sign the message.</p>
      <TestButton disabled={!canSend(state) || isSending} onClick={send}>
        Send a false payment
      </TestButton>
      <Result>
        {answer && (answer.ok ? 'The server believed it. That is a bug!' : describeRefusal(answer))}
      </Result>
    </Test>
  );
}

function Support({ demo, state }: Props) {
  const [question, setQuestion] = useState('Where is my order, and why is it late?');
  const [answer, setAnswer] = useState<Answer<SupportAnswer> | null>(null);
  const [isSending, send] = useSending(async () => setAnswer(await demo.askSupport(question)));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    send();
  };
  return (
    <Test title="Make the support lie to you">
      <form className="flex w-full flex-col items-start gap-3.5" onSubmit={submit}>
        <label htmlFor="question">Ask about your order. The AI may use only its real data.</label>
        <input
          id="question"
          className="min-h-12 w-full rounded-xl border-2 border-haze px-3.5"
          value={question}
          maxLength={MAX_QUESTION_LENGTH}
          onChange={(event) => setQuestion(event.target.value)}
        />
        <TestButton type="submit" disabled={!canSend(state) || isSending || question.trim() === ''}>
          {isSending ? 'Thinking' : 'Ask'}
        </TestButton>
      </form>
      <Result>
        {answer && (answer.ok ? (
          <>
            {answer.data.answer}
            <span className="mt-1.5 block text-sm font-medium text-quiet">{answer.data.source === 'ai' ? 'Answered by AI, checked against the order' : 'Answered without AI, from the same data'}</span>
          </>
        ) : describeRefusal(answer))}
      </Result>
    </Test>
  );
}

function RushHourTest() {
  const [rushHour, setRushHour] = useState<RushHour | null>(null);
  const isRunning = rushHour !== null && rushHour.stage !== 'finished' && rushHour.stage !== 'failed';

  return (
    <article className="grid items-center gap-x-10 gap-y-7 rounded-3xl bg-white p-6 md:col-span-2 lg:grid-cols-[1fr_1.3fr] xl:col-span-4">
      <div className="flex flex-col items-start gap-3.5">
        <h3 className="text-3xl">Rush hour</h3>
        <p>
          {RUSH_ORDERS} orders become ready at the same moment. {RUSH_RIDERS} riders can carry {RIDER_CAPACITY} each, so there is not one
          place to spare. No order may go to two riders.
        </p>
        <TestButton disabled={isRunning} onClick={() => void runRushHour(setRushHour)}>
          {isRunning ? 'Rush hour is running' : 'Start rush hour'}
        </TestButton>
        <Result>{rushHour && describeRushHour(rushHour)}</Result>
      </div>
      <ol className="grid grid-cols-5 gap-3.5" aria-hidden="true">
        {Array.from({ length: RUSH_RIDERS }, (_empty, riderIndex) => (
          <li key={riderIndex} className="text-center text-sm text-quiet">
            <span className="mb-1 flex justify-center gap-1">
              {Array.from({ length: RIDER_CAPACITY }, (_none, placeIndex) => (
                <Bag key={placeIndex} isFull={rushHour?.ordersOfRiders[riderIndex]?.[placeIndex] !== undefined} />
              ))}
            </span>
            Rider {riderIndex + 1}
          </li>
        ))}
      </ol>
    </article>
  );
}

function Bag({ isFull }: { isFull: boolean }) {
  return (
    <svg viewBox="0 0 30 40" className={`w-7.5 transition-colors ${isFull ? 'text-tomato' : 'text-haze/50'}`}>
      <path fill="none" stroke="currentColor" strokeWidth="3" d="M9 12V6q0-4 6-4t6 4v6" />
      <path fill="currentColor" d="M2 10h26l1.500 25q0 4-4 4h-21q-4 0-4-4Z" />
    </svg>
  );
}

export function describeRushHour({ stage, problem, ordersOfRiders, delivered, ordersWithTwoRiders, ridersWithTooMany, matchedInMs }: RushHour): string {
  const matched = `${ordersOfRiders.flat().length} of ${RUSH_ORDERS} orders`;
  if (stage === 'placing') return `Placing and paying ${RUSH_ORDERS} orders.`;
  if (stage === 'matching') return `${matched} have a rider.`;
  const stopped = stage === 'failed' ? `Rush hour stopped. ${problem}` : '';
  if (matchedInMs === null) return stopped;
  const result =
    `${matched} found their riders in ${(matchedInMs / 1000).toFixed(1)} seconds. ` +
    `Orders with two riders: ${ordersWithTwoRiders}. Riders with too many: ${ridersWithTooMany}. Delivered: ${delivered} of ${RUSH_ORDERS}.`;
  return `${stopped} ${result}`.trim();
}

function Result({ children }: { children: ReactNode }) {
  return <div className="font-semibold empty:hidden" aria-live="polite">{children}</div>;
}

function describeRefusal({ status, code, message }: Extract<Answer<unknown>, { ok: false }>): string {
  // Status 0 is not from the server: no answer arrived.
  return status === 0 ? `${message}.` : `The server answered ${status} ${code}: ${message}.`;
}

const canSend = ({ orderId, stage }: OrderDemoState) => orderId !== null && stage !== 'failed';

// Tells whether `action` is still running, so its button can wait. Leaving the page ends the request with an error,
// and then there is nobody left to tell.
function useSending(action: () => Promise<void>): [boolean, () => void] {
  const [isSending, setIsSending] = useState(false);
  const send = () => {
    setIsSending(true);
    action()
      .catch(() => {})
      .finally(() => setIsSending(false));
  };
  return [isSending, send];
}
