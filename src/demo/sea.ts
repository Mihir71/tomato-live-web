import type { Place } from './cities.ts';

const ARABIAN_SEA = { south: 13, west: 64, sizeDegrees: 5 };

// Nobody else who uses the server has a restaurant here, so riders at such a place get nobody else's orders.
export function randomPlaceAtSea(): Place {
  return {
    lat: ARABIAN_SEA.south + Math.random() * ARABIAN_SEA.sizeDegrees,
    lng: ARABIAN_SEA.west + Math.random() * ARABIAN_SEA.sizeDegrees,
  };
}
