import type { Place } from '../demo/cities.ts';
import type { Route } from '../demo/route.ts';
import type { MapPin } from './LiveMap.tsx';

const EMPTY_SHARE = 0.18; // free space on each side
const SIZE = 1000;

// The road without streets. It is there at once, while the map loads, and it stays if the map never comes.
export function RoadSketch({ route, pins }: { route: Route; pins: MapPin[] }) {
  const places = [...route.points, ...pins.map(({ place }) => place)];
  const shrink = Math.cos((places[0]!.lat * Math.PI) / 180);
  const west = Math.min(...places.map(({ lng }) => lng));
  const east = Math.max(...places.map(({ lng }) => lng));
  const south = Math.min(...places.map(({ lat }) => lat));
  const north = Math.max(...places.map(({ lat }) => lat));
  const scale = (SIZE * (1 - 2 * EMPTY_SHARE)) / Math.max((east - west) * shrink, north - south);

  const project = ({ lat, lng }: Place) => ({
    x: SIZE / 2 + (lng - (west + east) / 2) * shrink * scale,
    y: SIZE / 2 - (lat - (south + north) / 2) * scale,
  });
  const line = route.points.map(project).map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

  return (
    <div className="@container-size absolute inset-0 grid place-items-center lg:left-110" aria-hidden="true">
      <div className="relative aspect-square w-[min(100cqw,100cqh)]">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="overflow-visible">
          <polyline className="fill-none stroke-tomato stroke-10" strokeLinecap="round" strokeLinejoin="round" points={line} />
        </svg>
        {pins.map(({ id, place, picture }) => {
          const { x, y } = project(place);
          return (
            <div key={id} className="absolute -translate-1/2" style={{ left: `${(x / SIZE) * 100}%`, top: `${(y / SIZE) * 100}%` }}>
              {picture}
            </div>
          );
        })}
      </div>
    </div>
  );
}
