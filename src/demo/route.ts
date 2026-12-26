import type { Place } from './cities.ts';

// A road as a line of points. metresAt[n] is how far point n is from the start.
export type Route = { points: Place[]; metresAt: number[]; length: number };

const METRES_PER_DEGREE = 111_195;

// Good enough inside a city: it treats the ground as flat.
export function metresBetween(from: Place, to: Place): number {
  const eastWest = (to.lng - from.lng) * Math.cos((from.lat * Math.PI) / 180);
  return Math.hypot(eastWest, to.lat - from.lat) * METRES_PER_DEGREE;
}

// `coordinates` are [longitude, latitude], as in every map format.
export function createRoute(coordinates: number[][]): Route {
  const points = coordinates.map(([lng, lat]) => ({ lat: lat!, lng: lng! }));
  const metresAt = [0];
  for (const [index, point] of points.slice(1).entries()) {
    metresAt.push(metresAt[index]! + metresBetween(points[index]!, point));
  }
  return { points, metresAt, length: metresAt.at(-1)! };
}

export function placeOnRoute(route: Route, metres: number): Place {
  const next = route.metresAt.findIndex((metresAtPoint) => metresAtPoint >= metres);
  if (next === -1) return route.points.at(-1)!;
  if (next === 0) return route.points[0]!;
  const before = route.points[next - 1]!;
  const after = route.points[next]!;
  const share = (metres - route.metresAt[next - 1]!) / (route.metresAt[next]! - route.metresAt[next - 1]!);
  return { lat: before.lat + (after.lat - before.lat) * share, lng: before.lng + (after.lng - before.lng) * share };
}

// How far along the route the point nearest to `place` is.
export function metresAlongRoute(route: Route, place: Place): number {
  let nearest = { distance: Infinity, metres: 0 };
  for (let index = 1; index < route.points.length; index++) {
    const start = route.points[index - 1]!;
    const end = route.points[index]!;
    const share = shareAlongLine(start, end, place);
    const candidate = { lat: start.lat + (end.lat - start.lat) * share, lng: start.lng + (end.lng - start.lng) * share };
    const distance = metresBetween(candidate, place);
    const metres = route.metresAt[index - 1]! + (route.metresAt[index]! - route.metresAt[index - 1]!) * share;
    if (distance < nearest.distance) nearest = { distance, metres };
  }
  return nearest.metres;
}

// 0 when `place` is beside the start of the line, 1 when it is beside the end.
function shareAlongLine(start: Place, end: Place, place: Place): number {
  const shrink = Math.cos((start.lat * Math.PI) / 180);
  const line = { x: (end.lng - start.lng) * shrink, y: end.lat - start.lat };
  const toPlace = { x: (place.lng - start.lng) * shrink, y: place.lat - start.lat };
  const squaredLength = line.x ** 2 + line.y ** 2;
  if (squaredLength === 0) return 0;
  return Math.min(1, Math.max(0, (line.x * toPlace.x + line.y * toPlace.y) / squaredLength));
}
