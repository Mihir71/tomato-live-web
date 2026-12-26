import { expect, test } from 'vitest';
import { loadCityRoutes } from '../src/demo/city-routes.ts';
import { CITIES, RIDER_NAMES } from '../src/demo/cities.ts';
import { metresBetween } from '../src/demo/route.ts';

// Where someone else is likely to test the same server.
const BIG_CITIES = {
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Delhi: { lat: 28.6139, lng: 77.209 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Hyderabad: { lat: 17.385, lng: 78.4867 },
};
// Dispatch looks 10 km around a restaurant, and a test can be spread over a whole city.
const SAFE_METRES = 100_000;

test.each(CITIES)('riders of $name can never get orders from a big city', ({ id }) => {
  const { toHome, toRestaurant } = loadCityRoutes(id);
  for (const place of [toHome, ...toRestaurant].flatMap(({ points }) => points)) {
    for (const bigCity of Object.values(BIG_CITIES)) expect(metresBetween(place, bigCity)).toBeGreaterThan(SAFE_METRES);
  }
});

test.each(CITIES)('the saved roads of $name begin and end where the demo needs them', ({ id, restaurant, home }) => {
  const SNAP_METRES = 200; // the road service moves a place to the nearest road
  const { toHome, toRestaurant } = loadCityRoutes(id);
  expect(metresBetween(toHome.points[0]!, restaurant.place)).toBeLessThan(SNAP_METRES);
  expect(metresBetween(toHome.points.at(-1)!, home.place)).toBeLessThan(SNAP_METRES);
  expect(toRestaurant).toHaveLength(RIDER_NAMES.length);
  for (const { points } of toRestaurant) expect(metresBetween(points.at(-1)!, restaurant.place)).toBeLessThan(SNAP_METRES);
});
