import type { ReactNode } from 'react';

// One of the views below the map. On a phone, only the open one is visible.
export function Workplace({ title, isOpen, children }: { title: string; isOpen: boolean; children: ReactNode }) {
  return (
    <section className={`flex-col gap-4.5 lg:flex ${isOpen ? 'flex' : 'hidden'}`}>
      <h2 className="text-2xl">{title}</h2>
      {children}
    </section>
  );
}

// The next step of the kitchen or the rider. It moves a little, so the eye finds it.
export function ActionButton({ label, isOnRed = false, onPress }: { label: string; isOnRed?: boolean; onPress: () => void }) {
  const colours = isOnRed ? 'bg-white text-tomato-deep hover:bg-blush' : 'bg-tomato text-white hover:bg-tomato-deep';
  return (
    <button type="button" className={`min-h-14 w-full animate-ask rounded-full text-lg font-bold ${colours}`} onClick={onPress}>
      {label}
    </button>
  );
}
