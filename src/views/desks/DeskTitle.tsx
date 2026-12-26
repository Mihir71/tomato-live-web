import type { ReactNode } from 'react';

export function DeskTitle({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="mb-6 max-w-2xl">
      <h1 className="text-4xl">{children}</h1>
      {note && <p className="mt-2 text-lg text-haze">{note}</p>}
    </div>
  );
}
