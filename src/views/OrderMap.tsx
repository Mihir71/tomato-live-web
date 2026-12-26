import { useMemo } from 'react';
import { LiveMap, type MapPin } from '../map/LiveMap.tsx';
import { RoadSketch } from '../map/RoadSketch.tsx';
import { useGlidingPlace } from '../map/use-gliding-place.ts';
import { type Place, RIDER_NAMES } from '../demo/cities.ts';
import type { OrderDemo, OrderDemoState } from '../demo/order-demo.ts';
import { HomeIcon, PotIcon, ScooterIcon } from './Icons.tsx';

export function OrderMap({ demo, state }: { demo: OrderDemo; state: OrderDemoState }) {
  const { restaurant, home } = demo.city;
  const { toHome, toRestaurant } = demo.routes;
  const { riderIndex, offer, update } = state;

  const isRidingToRestaurant = update?.status === 'READY' && riderIndex !== null;
  const hasFood = update?.status === 'PICKED_UP';
  const route = isRidingToRestaurant ? toRestaurant[riderIndex]! : toHome;
  const reported = update?.rider_location ?? null;
  const riderPlace = useGlidingPlace(route, reported);

  const pins: MapPin[] = [
    { id: 'restaurant', place: restaurant.place, picture: <PlacePin kind="restaurant" label={restaurant.name} /> },
  ];
  if (!isRidingToRestaurant) {
    pins.push({ id: 'home', place: home.place, picture: <PlacePin kind="home" label="Your door" /> });
  }
  // Before the food is ready, riders only wait somewhere near the restaurant.
  const isSearching = riderIndex === null && (update?.status === 'ACCEPTED' || update?.status === 'READY');
  if (isSearching) {
    for (const [index, name] of RIDER_NAMES.entries()) {
      const isAsked = offer?.riderIndex === index;
      // A small screen has room for one name only, so the others are dots there.
      const style = isAsked ? 'animate-ask bg-ink px-3 text-white' : 'bg-white max-lg:size-4 max-lg:overflow-hidden max-lg:text-transparent lg:px-3';
      const picture = <span className={`block rounded-full border-2 border-ink text-sm/6 font-semibold ${style}`}>{name}</span>;
      pins.push({ id: name, place: toRestaurant[index]!.points[0]!, picture });
    }
  }
  if (riderPlace) {
    pins.push({ id: 'rider', place: riderPlace, picture: <RiderPin /> });
  }

  // The camera comes closer as the rider comes closer. It moves only when a new position arrives. The rider is then
  // still on the way there, so both places must be in the picture.
  const focus = useMemo((): Place[] => {
    const rider = [reported, riderPlace].filter((place) => place !== null);
    if (hasFood) return [...rider, home.place];
    if (isRidingToRestaurant) return [...rider, restaurant.place];
    if (isSearching) return [restaurant.place, ...toRestaurant.map(({ points }) => points[0]!)];
    return [restaurant.place, home.place];
  }, [reported?.lat, reported?.lng, hasFood, isRidingToRestaurant, isSearching]);

  return <LiveMap isBehindCard credits="Roads: OSRM" route={route} pins={pins} focus={focus} sketch={<RoadSketch route={route} pins={pins} />} />;
}

export function PlacePin({ kind, label }: { kind: 'restaurant' | 'home'; label: string }) {
  return (
    <span className="relative grid justify-items-center">
      <span className={`grid size-11 place-items-center rounded-full border-3 border-white text-white shadow-md ${kind === 'home' ? 'bg-ink' : 'bg-tomato'}`}>
        {kind === 'home' ? <HomeIcon /> : <PotIcon />}
      </span>
      <b className="absolute top-12 rounded-full bg-white px-2.5 text-sm whitespace-nowrap">{label}</b>
    </span>
  );
}

export function RiderPin() {
  return (
    <span className="grid size-14 place-items-center rounded-full border-4 border-white bg-ink shadow-lg">
      <ScooterIcon />
    </span>
  );
}
