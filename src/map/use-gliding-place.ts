import { useEffect, useRef, useState } from 'react';
import type { Place } from '../demo/cities.ts';
import { MOVING_RIDER_REPORTS_EVERY_MS } from '../demo/order-demo.ts';
import { metresAlongRoute, placeOnRoute, type Route } from '../demo/route.ts';

// A little longer than the time between two positions, so the rider does not stop and start.
const GLIDE_MS = MOVING_RIDER_REPORTS_EVERY_MS + 400;

// Positions arrive only every two seconds. This moves the rider along the road from one to the next.
export function useGlidingPlace(route: Route, reported: Place | null): Place | null {
  const [place, setPlace] = useState<Place | null>(null);
  const shown = useRef<{ route: Route; metres: number } | null>(null);

  useEffect(() => {
    if (!reported) return;
    const target = metresAlongRoute(route, reported);
    // On a new road there is nothing to glide from.
    const start = shown.current?.route === route ? shown.current.metres : target;
    const startedAt = performance.now();
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : GLIDE_MS;
    let frame = 0;

    const moveOn = () => {
      const share = duration === 0 ? 1 : Math.min(1, (performance.now() - startedAt) / duration);
      const metres = start + (target - start) * share;
      shown.current = { route, metres };
      setPlace(placeOnRoute(route, metres));
      if (share < 1) frame = requestAnimationFrame(moveOn);
    };
    moveOn();
    return () => cancelAnimationFrame(frame);
  }, [route, reported?.lat, reported?.lng]);

  return reported ? place : null;
}
