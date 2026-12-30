import * as maplibre from 'maplibre-gl';
import type { Result } from '../../lib/search';
import { MAP_FONT } from './baseMap';

/** Pin colors. They match --open, --unknown and --full in styles/tokens.css, which color the legend. */
const COLOR = { open: '#0E7356', unknown: '#5F716B', full: '#A8432F' };
/** Matches --open-bg, the fill of every open count. */
const OPEN_FILL = '#DDF5EA';
const WORD = { open: 'Open', unknown: 'Unknown', full: 'Full' };
const SELECTED = '#13302A';

/** What a pin says: the open count when there is one, otherwise a mark for its status. */
function pinText(result: Result): string {
  const count = result.beds || result.intakes;
  if (count) return String(count);
  return result.status === 'open' ? '✓' : result.status === 'full' ? '0' : '?';
}

/** One pin per facility that has a location. */
export function toPins(results: Result[]): GeoJSON.FeatureCollection {
  // Facilities can share a building. Fan those out a little so each keeps its own pin.
  const taken = new Map<string, number>();
  return {
    type: 'FeatureCollection',
    features: results.flatMap((result) => {
      const { id, name, lat, lng } = result.facility;
      if (lat == null || lng == null) return [];
      const spot = `${lat.toFixed(4)},${lng.toFixed(4)}`;
      const n = taken.get(spot) ?? 0;
      taken.set(spot, n + 1);
      const angle = n * 2.4;
      const shift = n ? 0.0006 : 0;
      return [
        {
          type: 'Feature' as const,
          properties: {
            id,
            name,
            status: result.status,
            word: WORD[result.status],
            text: pinText(result),
            open: Number(result.status === 'open'),
          },
          geometry: {
            type: 'Point' as const,
            coordinates: [lng + shift * Math.cos(angle), lat + shift * Math.sin(angle)],
          },
        },
      ];
    }),
  };
}

/** The pins source, as MapLibre types it. */
export const pinSource = (map: maplibre.Map) => map.getSource<maplibre.GeoJSONSource>('pins');

/**
 * Adds the pins to a loaded map, empty to start. Zoomed out, nearby pins gather into one circle
 * that shows how many there are, pale green when any of them is open.
 */
export function addPinLayers(map: maplibre.Map, cluster: boolean) {
  const isCluster: maplibre.FilterSpecification = ['has', 'point_count'];
  const isPin: maplibre.FilterSpecification = ['!', ['has', 'point_count']];
  const anyOpen: maplibre.ExpressionSpecification = ['>', ['get', 'open'], 0];

  map.addSource('pins', {
    type: 'geojson',
    data: toPins([]),
    cluster,
    clusterRadius: 26,
    clusterMaxZoom: 14,
    clusterProperties: { open: ['+', ['get', 'open']] },
  });
  map.addLayer({
    id: 'clusters',
    type: 'circle',
    source: 'pins',
    filter: isCluster,
    paint: {
      'circle-color': ['case', anyOpen, OPEN_FILL, '#E0EAE6'],
      'circle-stroke-color': ['case', anyOpen, COLOR.open, COLOR.unknown],
      'circle-stroke-width': 2,
      'circle-radius': ['step', ['get', 'point_count'], 12, 10, 15, 30, 19],
    },
  });
  map.addLayer({
    id: 'cluster-text',
    type: 'symbol',
    source: 'pins',
    filter: isCluster,
    layout: {
      'text-field': ['get', 'point_count'],
      'text-font': MAP_FONT,
      'text-size': 12,
      'text-allow-overlap': true,
    },
    paint: { 'text-color': ['case', anyOpen, COLOR.open, SELECTED] },
  });
  map.addLayer({
    id: 'pins',
    type: 'circle',
    source: 'pins',
    filter: isPin,
    paint: {
      'circle-color': [
        'match',
        ['get', 'status'],
        'open',
        COLOR.open,
        'full',
        COLOR.full,
        COLOR.unknown,
      ],
      'circle-radius': 10,
      'circle-stroke-color': '#FFFFFF',
      'circle-stroke-width': 2,
    },
  });
  map.addLayer({
    id: 'pin-text',
    type: 'symbol',
    source: 'pins',
    filter: isPin,
    layout: {
      'text-field': ['get', 'text'],
      'text-font': MAP_FONT,
      'text-size': 11,
      'text-allow-overlap': true,
    },
    paint: { 'text-color': '#FFFFFF' },
  });
}

/** Outlines one pin in the darkest green, or none. It matches the outline on the picked card. */
export function outlinePin(map: maplibre.Map, facilityId: string | null) {
  map.setPaintProperty('pins', 'circle-stroke-color', [
    'case',
    ['==', ['get', 'id'], facilityId ?? ''],
    SELECTED,
    '#FFFFFF',
  ]);
}

/** How long the name stays after the pointer leaves a pin, so the pointer can reach it. */
const TIP_LINGERS_MS = 300;

/**
 * Pointing at a pin shows the facility's name and status. The name stays while the pointer is on it,
 * and Escape hides it (WCAG 1.4.13). Clicking a pin picks it, clicking a cluster zooms in until it
 * comes apart, and clicking an empty spot centers the map there, so nobody has to drag (WCAG 2.5.7).
 */
export function watchPins(map: maplibre.Map, onPick?: (facilityId: string) => void) {
  const tip = new maplibre.Popup({ closeButton: false, closeOnClick: false, offset: 12 });
  let hiding = 0;
  const setCursor = (cursor: string) => {
    map.getCanvas().style.cursor = cursor;
  };
  const hideTip = () => {
    clearTimeout(hiding);
    tip.remove();
  };
  const hideOnEscape = (e: KeyboardEvent) => {
    if (e.key === 'Escape') hideTip();
  };
  const showTip = (e: maplibre.MapLayerMouseEvent) => {
    const pin = e.features?.[0];
    if (pin?.geometry.type !== 'Point') return;
    clearTimeout(hiding);
    setCursor('pointer');
    tip
      .setLngLat(pin.geometry.coordinates as [number, number])
      .setText(`${pin.properties.name}: ${pin.properties.word}`)
      .addTo(map);
    const box = tip.getElement();
    // Mouse events, like the map's own, so they arrive in the same order as its "left the pin".
    box.onmouseenter = () => clearTimeout(hiding);
    box.onmouseleave = hideTip;
  };

  document.addEventListener('keydown', hideOnEscape);
  map.on('remove', () => {
    clearTimeout(hiding);
    document.removeEventListener('keydown', hideOnEscape);
  });
  map.on('mouseenter', 'pins', showTip);
  map.on('mouseleave', 'pins', () => {
    setCursor('');
    hiding = window.setTimeout(hideTip, TIP_LINGERS_MS);
  });
  map.on('click', 'pins', (e) => {
    showTip(e);
    const id = e.features?.[0]?.properties.id;
    if (id) onPick?.(id);
  });
  map.on('click', (e) => {
    const onSomething = map.queryRenderedFeatures(e.point, { layers: ['pins', 'clusters'] });
    if (!onSomething.length) map.easeTo({ center: e.lngLat });
  });

  map.on('mouseenter', 'clusters', () => setCursor('pointer'));
  map.on('mouseleave', 'clusters', () => setCursor(''));
  map.on('click', 'clusters', async (e) => {
    const cluster = e.features?.[0];
    if (cluster?.geometry.type !== 'Point') return;
    const zoom = await pinSource(map)!.getClusterExpansionZoom(cluster.properties.cluster_id);
    map.easeTo({ center: cluster.geometry.coordinates as [number, number], zoom: zoom + 0.3 });
  });
}
