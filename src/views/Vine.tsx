import type { OrderStatus } from '../api/follow-order.ts';

type Colour = [red: number, green: number, blue: number];

const UNRIPE: Colour = [134, 178, 72];
const TURNING: Colour = [244, 163, 53];
const RIPE: Colour = [223, 45, 22];

// 0 is a green tomato, 1 a ripe one.
function ripeColour(ripeness: number): string {
  const [from, to, share] = ripeness < 0.5 ? [UNRIPE, TURNING, ripeness * 2] : [TURNING, RIPE, ripeness * 2 - 1];
  const mixed = from.map((value, index) => Math.round(value + (to[index]! - value) * share));
  return `rgb(${mixed.join(' ')})`;
}

export function Tomato({ ripeness }: { ripeness: number }) {
  return (
    <svg viewBox="0 0 48 48" className="block w-full" aria-hidden="true">
      <path
        className="transition-[fill] duration-1000"
        style={{ fill: ripeColour(ripeness) }}
        d="M24 13c4-3 11-3 15.500 1 5 4.500 6 12 3 19C39.500 41 32 45.500 24 45.500S8.500 41 5.500 33c-3-7-2-14.500 3-19C13 10 20 10 24 13Z"
      />
      <path fill="#fff" opacity=".35" d="M11 20c2-4 6-6 9-5.500-4 1.500-7 5-8 10-1.500-.5-2-2.500-1-4.500Z" />
      <path fill="#1d6b3c" d="M24 14.500c-3 3.500-7 4-10 2.500 2.500-.8 4.500-2.500 6-4.500-2.500-.8-5-.8-7.500.5 2-3.500 6-4.500 9.500-3L22.500 3h3.500l-.5 7c3.500-1.500 7.500-.5 9.500 3-2.500-1.300-5-1.300-7.500-.5 1.500 2 3.500 3.700 6 4.500-3.500 1.500-7.500 1-9.500-2.500Z" />
    </svg>
  );
}

const STEPS = ['Ordered', 'Cooking', 'Ready', 'On the way', 'Delivered'];

const HALF_RIPE = 0.45; // the tomato of the step that comes next

const STEPS_DONE: Record<OrderStatus, number> = { PLACED: 1, ACCEPTED: 2, READY: 3, PICKED_UP: 4, DELIVERED: 5, CANCELLED: 0 };

// The progress of the order: five tomatoes on a vine, and each one ripens when its step begins.
export function Vine({ status }: { status: OrderStatus | null }) {
  const stepsDone = status ? STEPS_DONE[status] : 0;
  return (
    <div className="relative -mx-1.5 mt-6">
      <svg className="absolute h-3 w-full overflow-visible" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
        <path className="fill-none stroke-leaf stroke-4 [vector-effect:non-scaling-stroke]" d="M0 6C12 0 22 9 34 5S58 1 70 5s20 3 30-1" />
      </svg>
      <ol className="relative grid grid-cols-5">
        {STEPS.map((step, index) => {
          const isDone = index < stepsDone;
          const isNewest = index === stepsDone - 1;
          return (
            <li
              key={step}
              className={`pt-1 text-center text-sm leading-tight ${isDone ? 'font-semibold' : 'text-quiet'}`}
              aria-current={isNewest ? 'step' : undefined}
            >
              <div className={`mx-auto mb-1 w-10.5 origin-top ${isNewest ? 'animate-swing' : ''}`}>
                <Tomato ripeness={isDone ? 1 : index === stepsDone ? HALF_RIPE : 0} />
              </div>
              {step}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
