import { expect, test } from 'vitest';
import { createRoute, metresAlongRoute, metresBetween, placeOnRoute } from '../src/demo/route.ts';

// One corner: north, then east. The repeated point is there because real roads have them.
const CORNER = createRoute([[77, 12], [77, 12.01], [77, 12.01], [77.01, 12.01]]);

test('a degree of latitude is about 111 km', () => {
  expect(metresBetween({ lat: 12, lng: 77 }, { lat: 13, lng: 77 })).toBeCloseTo(111_195, -1);
});

test('places before the start and after the end stay on the road', () => {
  expect(placeOnRoute(CORNER, -5)).toEqual({ lat: 12, lng: 77 });
  expect(placeOnRoute(CORNER, 0)).toEqual({ lat: 12, lng: 77 });
  expect(placeOnRoute(CORNER, CORNER.length + 5)).toEqual({ lat: 12.01, lng: 77.01 });
});

test('a place on the road is found again, also beside the repeated point', () => {
  for (const share of [0, 0.1, 0.5, 0.505, 0.9, 1]) {
    const metres = share * CORNER.length;
    expect(metresAlongRoute(CORNER, placeOnRoute(CORNER, metres))).toBeCloseTo(metres, 3);
  }
});

test('a position beside the road is moved to the nearest point of the road', () => {
  const place = placeOnRoute(CORNER, metresAlongRoute(CORNER, { lat: 12.005, lng: 77.001 }));
  expect(place.lng).toBeCloseTo(77, 9);
  expect(place.lat).toBeCloseTo(12.005, 9);
});
