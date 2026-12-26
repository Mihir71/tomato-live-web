import type { CityId } from './cities.ts';
import type { CityRoutes } from './order-demo.ts';
import { createRoute } from './route.ts';
import savedRoutes from './routes.json';

export function loadCityRoutes(cityId: CityId): CityRoutes {
  const { toHome, toRestaurant } = savedRoutes[cityId];
  return { toHome: createRoute(toHome), toRestaurant: toRestaurant.map(createRoute) };
}
