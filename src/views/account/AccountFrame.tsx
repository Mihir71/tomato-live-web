import { type FormEvent, type ReactNode, useEffect, useState } from 'react';
import { waitUntilAwake } from '../../api/actors.ts';
import type { Answer } from '../../api/client.ts';
import { Tomato } from '../Vine.tsx';

const PROBLEMS: Record<string, string> = {
  EMAIL_TAKEN: 'This email already has an account. Log in instead.',
  INVALID_LOGIN: 'Wrong email or password.',
  EMAIL_NOT_CONFIRMED: 'First open the link in our email. Look in the spam folder too.',
  WAITING_FOR_APPROVAL: 'An admin has not approved this account yet. Please try again later.',
  LINK_NOT_VALID: 'This link is too old or was used already.',
  NO_EMAIL_SERVICE: 'This server cannot send emails at the moment.',
  VALIDATION_ERROR: 'The server does not accept this. Please check every field.',
  NO_ANSWER: 'The server did not answer. Please try again.',
};

// Sends a form once at a time, and explains in simple words what went wrong.
export function useForm<T>(send: () => Promise<Answer<T>>, onDone?: (data: T) => unknown) {
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setProblem(null);
    setIsSending(true);
    const answer = await send();
    if (answer.ok) await onDone?.(answer.data);
    else setProblem(PROBLEMS[answer.code] ?? `${answer.message}.`);
    setIsSending(false);
  };
  return { isSending, problem, submit };
}

type FrameProps = { title: string; intro: ReactNode; ripeness?: number; children?: ReactNode };

export function AccountFrame({ title, intro, ripeness = 1, children }: FrameProps) {
  // The server wakes up while the visitor types.
  useEffect(() => {
    const leaving = new AbortController();
    waitUntilAwake(leaving.signal).catch(() => {});
    return () => leaving.abort();
  }, []);

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[1.1fr_1fr]">
      <GrowingTomato ripeness={ripeness} />
      <section className="px-page py-8 lg:self-center lg:py-12">
        <div className="mx-auto max-w-md">
          <h1 className="text-4xl lg:text-5xl">{title}</h1>
          <p className="mt-2.5 text-lg text-quiet">{intro}</p>
          {children}
        </div>
      </section>
    </main>
  );
}

// One big tomato on its vine. While a new password grows to its full length, the tomato ripens.
function GrowingTomato({ ripeness }: { ripeness: number }) {
  return (
    <div className="bg-ink" aria-hidden="true">
      {/* Stays in place while someone scrolls through a long form. */}
      <div className="relative h-52 overflow-clip lg:sticky lg:top-0 lg:h-screen">
        <a href="#/" tabIndex={-1} className="absolute top-5 left-[max(5vw,1rem)] z-10 font-title text-2xl font-bold text-white">Tomato Live</a>
        <svg className="absolute inset-0 size-full" viewBox="0 0 600 800" preserveAspectRatio="xMidYMin slice">
          <path className="fill-none stroke-leaf stroke-[14]" d="M-20 60C120 10 190 130 320 105S520 20 640 90" />
        </svg>
        <div className="absolute top-9 left-1/2 w-56 -translate-x-1/2 lg:top-[12vh] lg:w-[min(38vw,72vh)]">
          <div className="origin-top animate-swing [animation-duration:5s]"><Tomato ripeness={ripeness} /></div>
        </div>
      </div>
    </div>
  );
}

export function TextLink({ to, children }: { to: string; children: ReactNode }) {
  return <a href={to} className="inline-block py-2.5 font-bold text-tomato-deep underline underline-offset-4">{children}</a>;
}
