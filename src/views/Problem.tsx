import type { ReactNode } from 'react';

// Always on the page, because screen readers announce only changes inside an element they already know.
export function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className={children ? 'rounded-2xl bg-sun px-4 py-3 font-semibold text-ink' : 'sr-only'}>
      {children}
    </p>
  );
}
