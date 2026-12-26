// The map library is large, so LiveMap loads this file only after the page is visible.
import { setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';

setWorkerUrl(workerUrl);

export { LngLatBounds, Map as MapLibreMap, Marker, NavigationControl } from 'maplibre-gl';
