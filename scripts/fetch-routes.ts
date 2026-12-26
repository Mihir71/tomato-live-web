// Asks a public road service once for the real roads of the demo, and saves them in src/demo/routes.json.
// The page itself never calls that service. Run it again only after changing a place in src/demo/cities.ts.
// Usage: npm run routes
import { writeFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { CITIES, type Place, RIDER_NAMES } from '../src/demo/cities.ts';

const ROAD_SERVICE = 'https://router.project-osrm.org/route/v1/driving';
const PAUSE_MS = 1_100; // the service asks for at most one request per second
const DECIMALS = 5; // about one metre
// Where the riders wait: each a bit farther from the restaurant, in different directions.
const NEAREST_RIDER_KM = 0.7;
const EXTRA_KM_PER_RIDER = 0.25;
const KM_PER_DEGREE = 111;

async function fetchRoute(from: Place, to: Place): Promise<number[][]> {
  const url = `${ROAD_SERVICE}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
  const response = await fetch(url, { headers: { 'user-agent': 'one-time-route-download' } });
  if (!response.ok) throw new Error(`The road service answered ${response.status}`);
  const { routes } = (await response.json()) as { routes: { geometry: { coordinates: number[][] } }[] };
  await sleep(PAUSE_MS);
  return routes[0]!.geometry.coordinates.map((point) => point.map((degrees) => Number(degrees.toFixed(DECIMALS))));
}

function riderStart(restaurant: Place, riderIndex: number): Place {
  const angle = (riderIndex / RIDER_NAMES.length) * 2 * Math.PI;
  const degrees = (NEAREST_RIDER_KM + riderIndex * EXTRA_KM_PER_RIDER) / KM_PER_DEGREE;
  return {
    lat: restaurant.lat + Math.sin(angle) * degrees,
    lng: restaurant.lng + (Math.cos(angle) * degrees) / Math.cos((restaurant.lat * Math.PI) / 180),
  };
}

const cityRoutes: Record<string, { toHome: number[][]; toRestaurant: number[][][] }> = {};
for (const { id, restaurant, home } of CITIES) {
  const toHome = await fetchRoute(restaurant.place, home.place);
  const toRestaurant: number[][][] = [];
  for (const riderIndex of RIDER_NAMES.keys()) {
    toRestaurant.push(await fetchRoute(riderStart(restaurant.place, riderIndex), restaurant.place));
  }
  cityRoutes[id] = { toHome, toRestaurant };
  console.log(`${id}: ${toHome.length} points to the customer`);
}
await writeFile(new URL('../src/demo/routes.json', import.meta.url), JSON.stringify(cityRoutes));
