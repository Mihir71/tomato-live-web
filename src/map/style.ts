import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';

// Our own quiet map: only what helps to follow a rider, in the colours of the page.
const GROUND = '#fdf1ec';
const BUILDINGS = '#f8e2da';
const PARKS = '#dcecd2';
const WATER = '#c5e3ec';
const ROADS = '#ffffff';
const ROAD_EDGES = '#efcfc4';
const NAMES = '#8a6470';
const FONT = ['Noto Sans Regular'];

const MAIN_ROADS = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'];
const SMALL_ROADS = ['minor', 'service'];

// A road is drawn as two lines: a wider one for the edge, and a white one on top.
function roadLayer(id: string, classes: string[], color: string, widthAtZoom12: number, widthAtZoom17: number): LayerSpecification {
  return {
    id,
    type: 'line',
    source: 'streets',
    'source-layer': 'transportation',
    filter: ['in', ['get', 'class'], ['literal', classes]],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': color, 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 12, widthAtZoom12, 17, widthAtZoom17] },
  };
}

export const ROUTE_COLOUR = '#df2d16'; // --color-tomato in styles.css

export const MAP_STYLE: StyleSpecification = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: { streets: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
  layers: [
    { id: 'ground', type: 'background', paint: { 'background-color': GROUND } },
    {
      id: 'green',
      type: 'fill',
      source: 'streets',
      'source-layer': 'landcover',
      filter: ['in', ['get', 'class'], ['literal', ['wood', 'grass', 'wetland']]],
      paint: { 'fill-color': PARKS },
    },
    { id: 'parks', type: 'fill', source: 'streets', 'source-layer': 'park', paint: { 'fill-color': PARKS } },
    { id: 'water', type: 'fill', source: 'streets', 'source-layer': 'water', paint: { 'fill-color': WATER } },
    {
      id: 'rivers',
      type: 'line',
      source: 'streets',
      'source-layer': 'waterway',
      paint: { 'line-color': WATER, 'line-width': 2 },
    },
    { id: 'buildings', type: 'fill', source: 'streets', 'source-layer': 'building', minzoom: 14, paint: { 'fill-color': BUILDINGS } },
    roadLayer('small-road-edges', SMALL_ROADS, ROAD_EDGES, 0.8, 13),
    roadLayer('main-road-edges', MAIN_ROADS, ROAD_EDGES, 3.2, 25),
    roadLayer('small-roads', SMALL_ROADS, ROADS, 0.4, 11),
    roadLayer('main-roads', MAIN_ROADS, ROADS, 2.2, 22),
    {
      id: 'railways',
      type: 'line',
      source: 'streets',
      'source-layer': 'transportation',
      filter: ['==', ['get', 'class'], 'rail'],
      paint: { 'line-color': ROAD_EDGES, 'line-width': 1.5, 'line-dasharray': [4, 3] },
    },
    {
      id: 'road-names',
      type: 'symbol',
      source: 'streets',
      'source-layer': 'transportation_name',
      minzoom: 14,
      layout: { 'symbol-placement': 'line', 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']], 'text-font': FONT, 'text-size': 11 },
      paint: { 'text-color': NAMES, 'text-halo-color': ROADS, 'text-halo-width': 1.5 },
    },
    {
      id: 'area-names',
      type: 'symbol',
      source: 'streets',
      'source-layer': 'place',
      filter: ['in', ['get', 'class'], ['literal', ['suburb', 'neighbourhood', 'quarter', 'village', 'town']]],
      layout: { 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']], 'text-font': FONT, 'text-size': 13, 'text-max-width': 8 },
      paint: { 'text-color': NAMES, 'text-halo-color': GROUND, 'text-halo-width': 2 },
    },
  ],
};
