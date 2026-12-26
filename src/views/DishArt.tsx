import type { ReactNode } from 'react';

export type DishDrawing =
  | 'appam' | 'bread' | 'cup' | 'curry' | 'dosa' | 'jalebi' | 'kachori' | 'momos' | 'rice' | 'sweet' | 'thali';

// Small bowl seen from above.
function Bowl({ x, y, size, food }: { x: number; y: number; size: number; food: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={size} fill="#c9ced6" />
      <circle r={size - 2.5} fill={food} />
      <path d={`M${-size * 0.5} ${-size * 0.3}q${size * 0.5} ${-size * 0.4} ${size} 0`} stroke="#fff" strokeOpacity=".5" strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Leaves() {
  return (
    <g fill="#2f8f4e">
      <path d="M58 44c6-5 11-4 13-1-4 4-9 4-13 1Z" />
      <path d="M57 45c-1-7 3-11 7-11 1 5-2 9-7 11Z" />
    </g>
  );
}

const FOODS: Record<DishDrawing, ReactNode> = {
  kachori: (
    <>
      {[[44, 46], [76, 52], [54, 76]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle r="17" fill="#d98a2b" />
          <circle r="13" fill="#eba848" />
          <path d="M-7-3q7-6 13 0M-6 4q6 4 11-1" stroke="#b96d18" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      ))}
      <Bowl x={83} y={81} size={11} food="#3f8f3c" />
    </>
  ),
  thali: (
    <>
      <Bowl x={42} y={42} size={15} food="#f0b429" />
      <Bowl x={78} y={42} size={15} food="#c8401c" />
      {[[42, 76], [58, 84], [50, 64]].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="10" fill="#c98a3d" />
          <path d={`M${x! - 5} ${y}h10M${x} ${y! - 5}v10`} stroke="#8e5a1e" strokeWidth="1.800" strokeLinecap="round" />
        </g>
      ))}
      <path d="M70 70c12-6 22 2 19 11s-18 9-22 3 0-12 3-14Z" fill="#e9c98b" />
    </>
  ),
  dosa: (
    <>
      <path d="M22 66 88 34c6 1 9 7 7 12L34 82c-8 2-15-8-12-16Z" fill="#d98b2f" />
      <path d="M22 66 88 34c3 0 5 2 6 4L26 74c-3-2-4-5-4-8Z" fill="#f0b458" />
      <path d="M40 62l5 7M54 55l5 8M68 48l5 8" stroke="#b56a1a" strokeWidth="2" strokeLinecap="round" />
      <Bowl x={72} y={80} size={12} food="#f7f2e6" />
      <Bowl x={44} y={36} size={11} food="#d2451f" />
    </>
  ),
  sweet: (
    <g stroke="#c98a12" strokeWidth="1.500">
      {[[34, 38], [60, 34], [42, 62], [68, 60]].map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`rotate(-8 ${x} ${y})`}>
          <rect x={x} y={y! + 5} width="24" height="19" rx="3" fill="#d99a1c" />
          <rect x={x} y={y} width="24" height="19" rx="3" fill="#f6c544" />
          <path d={`M${x! + 5} ${y! + 6}h3M${x! + 13} ${y! + 5}h3M${x! + 9} ${y! + 12}h4`} strokeLinecap="round" />
        </g>
      ))}
    </g>
  ),
  cup: (
    <>
      <circle cx="60" cy="60" r="30" fill="#c9ced6" />
      <circle cx="60" cy="60" r="25" fill="#a9b0bb" />
      <circle cx="60" cy="60" r="22" fill="#b9783f" />
      <path d="M44 58c6-12 25-12 30-2 3 8-6 15-15 12-7-2-7-9-1-11 5-1 8 3 5 6" stroke="#f3dfc0" strokeWidth="4" fill="none" strokeLinecap="round" />
    </>
  ),
  curry: (
    <>
      <circle cx="60" cy="60" r="34" fill="#8d3b12" />
      <circle cx="60" cy="60" r="30" fill="#e58a1f" />
      <path d="M38 58c5-10 17-12 22-5-4 8-15 12-22 5ZM60 74c5-9 16-10 21-3-5 8-15 9-21 3Z" fill="#fbe6bf" />
      <path d="M44 76q8 6 14 2M66 46q7-5 13 0" stroke="#fff1d6" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Leaves />
    </>
  ),
  appam: (
    <>
      {[[48, 50], [73, 58], [52, 75]].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="21" fill="#dfae66" />
          <circle cx={x} cy={y} r="18.500" fill="#fbf3e0" />
          <circle cx={x} cy={y} r="9" fill="#fff" />
        </g>
      ))}
    </>
  ),
  bread: (
    <>
      <circle cx="54" cy="58" r="27" fill="#cf8f3c" />
      <circle cx="54" cy="58" r="24" fill="#f0c883" />
      <path d="M54 58c6-9 17 0 10 10s-26 8-25-9 26-25 36-8" stroke="#c98638" strokeWidth="2.500" fill="none" strokeLinecap="round" />
      <rect x="47" y="50" width="11" height="9" rx="2" fill="#fff6d2" transform="rotate(12 52 54)" />
      <Bowl x={84} y={78} size={13} food="#b5461a" />
    </>
  ),
  rice: (
    <>
      <path d="M31 66c-2-17 13-29 30-28s31 12 29 28-15 21-30 21-27-6-29-21Z" fill="#f3c33c" />
      <path d="M42 56l5 2M54 48l5 1M66 52l4-3M76 62l4 2M48 70l5-2M62 66l5 2M70 76l4-3M56 80l4 1" stroke="#fff3c4" strokeWidth="3" strokeLinecap="round" />
      <g fill="#c4204a"><circle cx="50" cy="62" r="2.600" /><circle cx="70" cy="58" r="2.600" /><circle cx="60" cy="74" r="2.600" /></g>
      <Leaves />
    </>
  ),
  jalebi: (
    <g fill="none" stroke="#f07d13" strokeWidth="5" strokeLinecap="round">
      <path d="M46 48c4-6 12 0 8 6s-18 4-16-7 22-14 28-2-4 25-18 24" />
      <path d="M76 76c4-5 10 0 7 5s-15 3-13-6 18-12 23-1-3 19-14 19" />
      <path d="M46 46c2-3 6-1 6 2" stroke="#ffc06b" strokeWidth="2" />
    </g>
  ),
  momos: (
    <>
      {[[44, 44], [70, 42], [36, 66], [62, 66]].map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <path d="M-15 5C-15-8-7-13 0-13S15-8 15 5 7 13 0 13-15 12-15 5Z" fill="#f6ead3" />
          <path d="M0-12c-2 6-7 10-12 12M0-12c0 6-1 12-3 17M0-12c2 6 5 11 11 13" stroke="#d3b98d" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      ))}
      <Bowl x={82} y={82} size={13} food="#cf2f17" />
    </>
  ),
};

// Every dish is drawn from above, on the same steel plate, with the light from the top left.
export function DishArt({ drawing }: { drawing: DishDrawing }) {
  return (
    <svg viewBox="0 0 120 120" className="block w-full" aria-hidden="true">
      <circle cx="63" cy="66" r="53" fill="#2b0f1e" opacity=".22" />
      <circle cx="60" cy="60" r="54" fill="#dfe3e8" />
      <circle cx="60" cy="60" r="48" fill="#b9c0ca" />
      <circle cx="61" cy="61" r="46.500" fill="#eef0f3" />
      {FOODS[drawing]}
    </svg>
  );
}
