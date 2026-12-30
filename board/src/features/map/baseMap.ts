import type { ExpressionSpecification, FilterSpecification, StyleSpecification } from 'maplibre-gl';

/**
 * The base map: county outlines, water, main roads and place names.
 * It is drawn from our own small files in public/map, not a tile service,
 * so no outside company sees what anyone searches for.
 */

const folder = new URL(`${import.meta.env.BASE_URL}map/`, document.baseURI).href;
const file = (name: string) => ({ type: 'geojson' as const, data: `${folder}${name}.json` });

/** The one font the map draws its labels with. */
export const MAP_FONT = ['Manrope Variable'];

/** Where the map points before it has anything to show: downtown Pittsburgh, as [longitude, latitude]. */
export const START: [number, number] = [-79.98, 40.44];

/** In the map files, "a" is 1 for Allegheny County and "c" is the class of road. */
const isAllegheny: ExpressionSpecification = ['==', ['get', 'a'], 1];
const roadClass = (name: string): FilterSpecification => ['==', ['get', 'c'], name];

/** Place names: kind, the zoom range each kind shows in, and its text size. */
const PLACE_LABELS = [
  ['city', 0, 14, 13],
  ['big', 0, 12, 12],
  ['town', 9.5, 24, 11],
  ['village', 10.5, 24, 11],
  ['hood', 11.5, 24, 11],
] as const;

export const baseMap: StyleSpecification = {
  version: 8,
  sources: {
    counties: {
      ...file('counties'),
      attribution: '© OpenStreetMap contributors, Overture Maps Foundation',
    },
    water: file('water'),
    roads: file('roads'),
    highways: file('highways'),
    places: file('places'),
  },
  layers: [
    { id: 'land', type: 'background', paint: { 'background-color': '#EDF2F0' } },
    {
      id: 'county',
      type: 'fill',
      source: 'counties',
      filter: isAllegheny,
      paint: { 'fill-color': '#FFFFFF' },
    },
    {
      id: 'county-lines',
      type: 'line',
      source: 'counties',
      paint: {
        'line-color': ['case', isAllegheny, '#4B635C', '#C6D3CE'],
        'line-width': ['case', isAllegheny, 1.6, 0.8],
      },
    },
    {
      id: 'water',
      type: 'fill',
      source: 'water',
      paint: { 'fill-color': '#BFE0F2', 'fill-antialias': false },
    },
    {
      id: 'secondary',
      type: 'line',
      source: 'roads',
      minzoom: 10.5,
      filter: roadClass('secondary'),
      paint: {
        'line-color': '#DCE5E1',
        'line-width': ['interpolate', ['linear'], ['zoom'], 10.5, 0.6, 15, 5],
      },
    },
    {
      id: 'primary',
      type: 'line',
      source: 'roads',
      minzoom: 9,
      filter: roadClass('primary'),
      paint: {
        'line-color': '#CBD8D3',
        'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.6, 15, 6],
      },
    },
    {
      id: 'highways',
      type: 'line',
      source: 'highways',
      paint: { 'line-color': '#CBD8D3', 'line-width': 1.2 },
    },
    {
      id: 'motorway',
      type: 'line',
      source: 'roads',
      filter: roadClass('motorway'),
      paint: {
        'line-color': '#B4C6BF',
        'line-width': ['interpolate', ['linear'], ['zoom'], 7, 1, 15, 8],
      },
    },
    ...PLACE_LABELS.map(([kind, minzoom, maxzoom, size]) => ({
      id: `label-${kind}`,
      type: 'symbol' as const,
      source: 'places',
      minzoom,
      maxzoom,
      filter: ['==', ['get', 'k'], kind] as FilterSpecification,
      layout: {
        'text-field': ['get', 'n'] as ExpressionSpecification,
        'text-font': MAP_FONT,
        'text-size': size,
        'text-padding': 8,
      },
      paint: { 'text-color': '#4B635C', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.5 },
    })),
  ],
};
