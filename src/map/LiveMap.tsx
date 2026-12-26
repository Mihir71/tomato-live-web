import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Place } from '../demo/cities.ts';
import type { Route } from '../demo/route.ts';
import { MAP_STYLE, ROUTE_COLOUR } from './style.ts';

type MapLibrary = typeof import('./maplibre.ts');
type LoadedMap = { map: MapLibreMap; library: MapLibrary };

export type MapPin = { id: string; place: Place; picture: ReactNode };

type Props = {
  route?: Route;
  pins: MapPin[];
  focus: Place[];
  sketch: ReactNode;
  credits?: string;
  // The customer's card lies over the left side of the map on wide screens.
  isBehindCard?: boolean;
  // With this, people can move the map and choose a place by clicking on it.
  onPick?: (place: Place) => void;
};

const ROUTE_SOURCE = 'route';
const MAX_ZOOM = 16.5;
const CAMERA_MS = 1_800;
// Room for the labels of the pins and, at the bottom, for the map credits.
const PADDING = { top: 50, bottom: 110, left: 60, right: 60 };

// On a wide screen (Tailwind's lg), the card is 5vw from the edge and 400 wide.
const isWide = () => matchMedia('(width >= 64rem)').matches;
const widthBehindCard = () => 0.05 * window.innerWidth + 400;

const toLngLat = ({ lng, lat }: Place): [number, number] => [lng, lat];

const routeLine = (route: Route | undefined) => ({
  type: 'Feature' as const,
  properties: {},
  geometry: { type: 'LineString' as const, coordinates: route?.points.map(toLngLat) ?? [] },
});

// Draws streets, the road of the rider and the pins, and keeps `focus` in view.
// Until the map has loaded, or if it never does, `sketch` is there instead.
export function LiveMap({ route, pins, focus, sketch, credits, isBehindCard = false, onPick }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState<LoadedMap | null>(null);
  const canPick = onPick !== undefined;

  useEffect(() => {
    let map: MapLibreMap | undefined;
    let isGone = false;
    const load = async () => {
      const library = await import('./maplibre.ts');
      if (isGone) return;
      map = new library.MapLibreMap({
        container: container.current!,
        style: MAP_STYLE,
        center: toLngLat(focus[0]!),
        zoom: 13,
        interactive: canPick,
        cooperativeGestures: canPick, // so scrolling the page never gets stuck in the map
        attributionControl: { customAttribution: credits ?? [] },
      });
      if (canPick) map.addControl(new library.NavigationControl({ showCompass: false }));
      map.once('load', () => {
        map!.addSource(ROUTE_SOURCE, { type: 'geojson', data: routeLine(route) });
        map!.addLayer({
          id: ROUTE_SOURCE,
          type: 'line',
          source: ROUTE_SOURCE,
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': ROUTE_COLOUR, 'line-width': 5, 'line-opacity': 0.85 },
        });
        // On a narrow map the credits would cover the pins, so they start folded behind their button.
        if (!isWide()) map!.getContainer().querySelector<HTMLElement>('.maplibregl-ctrl-attrib-button')?.click();
        setLoaded({ map: map!, library });
      });
    };
    load().catch((error: Error) => console.warn(`The map is not available: ${error.message}`));
    return () => {
      isGone = true;
      map?.remove();
    };
    // Only once: the effects below bring later changes to the map.
  }, []);

  useEffect(() => {
    loaded?.map.getSource<GeoJSONSource>(ROUTE_SOURCE)?.setData(routeLine(route));
  }, [loaded, route]);

  useEffect(() => {
    if (!loaded || !onPick) return;
    const clicks = loaded.map.on('click', ({ lngLat }) => {
      const { lat, lng } = lngLat.wrap(); // zoomed far out, the map shows the world more than once
      onPick({ lat, lng });
    });
    return () => clicks.unsubscribe();
  }, [loaded, onPick]);

  useEffect(() => {
    if (!loaded) return;
    const { map, library } = loaded;
    const bounds = new library.LngLatBounds();
    for (const place of focus) bounds.extend(toLngLat(place));
    map.fitBounds(bounds, {
      padding: isBehindCard && isWide() ? { ...PADDING, left: widthBehindCard() + PADDING.left } : PADDING,
      maxZoom: MAX_ZOOM,
      duration: CAMERA_MS,
    });
  }, [loaded, focus, isBehindCard]);

  return (
    <>
      {!loaded && sketch}
      <div className={`absolute inset-0 transition-opacity duration-500 max-lg:bottom-6 ${loaded ? '' : 'opacity-0'}`}>
        <div ref={container} className="h-full" />
        {loaded && pins.map((pin) => <Pin key={pin.id} loaded={loaded} place={pin.place} picture={pin.picture} />)}
      </div>
    </>
  );
}

function Pin({ loaded: { map, library }, place, picture }: { loaded: LoadedMap; place: Place; picture: ReactNode }) {
  const [element] = useState(() => document.createElement('div'));
  const [marker] = useState(() => new library.Marker({ element }).setLngLat(toLngLat(place)));

  useEffect(() => {
    marker.addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, marker]);
  useEffect(() => {
    marker.setLngLat(toLngLat(place));
  }, [marker, place]);

  return createPortal(picture, element);
}
