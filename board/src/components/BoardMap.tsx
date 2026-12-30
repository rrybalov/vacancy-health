import 'maplibre-gl/dist/maplibre-gl.css';
import * as maplibre from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { useEffect, useRef, useState } from 'react';
import type { Result } from '../lib/search';
import type { Place } from './PlaceBar';

maplibre.setWorkerUrl(new URL(workerUrl, document.baseURI).href);

const base = new URL(`${import.meta.env.BASE_URL}map/`, document.baseURI).href;
const file = (name: string) => ({ type: 'geojson' as const, data: `${base}${name}.json` });
const FONT = ['Manrope Variable'];
const PITTSBURGH: [number, number] = [-79.98, 40.44];

// The base map is our own small file, not a tile service, so no outside company sees what anyone searches for.
const style: maplibre.StyleSpecification = {
  version: 8,
  sources: {
    counties: { ...file('counties'), attribution: '© OpenStreetMap contributors, Overture Maps Foundation' },
    water: file('water'), roads: file('roads'), highways: file('highways'), places: file('places'),
  },
  layers: [
    { id: 'land', type: 'background', paint: { 'background-color': '#EDF2F0' } },
    { id: 'county', type: 'fill', source: 'counties', filter: ['==', ['get', 'a'], 1], paint: { 'fill-color': '#FFFFFF' } },
    { id: 'county-lines', type: 'line', source: 'counties', paint: { 'line-color': ['case', ['==', ['get', 'a'], 1], '#4B635C', '#C6D3CE'], 'line-width': ['case', ['==', ['get', 'a'], 1], 1.6, 0.8] } },
    { id: 'water', type: 'fill', source: 'water', paint: { 'fill-color': '#BFE0F2', 'fill-antialias': false } },
    { id: 'secondary', type: 'line', source: 'roads', minzoom: 10.5, filter: ['==', ['get', 'c'], 'secondary'], paint: { 'line-color': '#DCE5E1', 'line-width': ['interpolate', ['linear'], ['zoom'], 10.5, 0.6, 15, 5] } },
    { id: 'primary', type: 'line', source: 'roads', minzoom: 9, filter: ['==', ['get', 'c'], 'primary'], paint: { 'line-color': '#CBD8D3', 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.6, 15, 6] } },
    { id: 'highways', type: 'line', source: 'highways', paint: { 'line-color': '#CBD8D3', 'line-width': 1.2 } },
    { id: 'motorway', type: 'line', source: 'roads', filter: ['==', ['get', 'c'], 'motorway'], paint: { 'line-color': '#B4C6BF', 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 1, 15, 8] } },
    ...([
      ['city', 0, 14, 15], ['big', 0, 12, 13], ['town', 9.5, 24, 12], ['village', 10.5, 24, 12], ['hood', 11.5, 24, 12],
    ] as const).map(([k, min, max, size]) => ({
      id: `label-${k}`, type: 'symbol' as const, source: 'places', minzoom: min, maxzoom: max, filter: ['==', ['get', 'k'], k] as maplibre.FilterSpecification,
      layout: { 'text-field': ['get', 'n'] as maplibre.ExpressionSpecification, 'text-font': FONT, 'text-size': size, 'text-padding': 8 },
      paint: { 'text-color': '#4B635C', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.5 },
    })),
  ],
};

const COLOR = { open: '#0E7356', unknown: '#5F716B', full: '#A8432F' };
const WORD = { open: 'Open', unknown: 'Unknown', full: 'Full' };

function toPins(results: Result[]): GeoJSON.FeatureCollection {
  // Facilities can share a building. Fan those out a little so each keeps its own pin.
  const taken = new Map<string, number>();
  return {
    type: 'FeatureCollection',
    features: results.flatMap((r) => {
      const { id, name, lat, lng } = r.facility;
      if (lat == null || lng == null) return [];
      const spot = `${lat.toFixed(4)},${lng.toFixed(4)}`;
      const n = taken.get(spot) ?? 0;
      taken.set(spot, n + 1);
      const angle = n * 2.4;
      const shift = n ? 0.0006 : 0;
      const count = r.beds || r.intakes;
      return [{
        type: 'Feature' as const,
        properties: { id, name, status: r.status, word: WORD[r.status], text: count ? String(count) : r.status === 'open' ? '✓' : r.status === 'full' ? '0' : '?', open: Number(r.status === 'open') },
        geometry: { type: 'Point' as const, coordinates: [lng + shift * Math.cos(angle), lat + shift * Math.sin(angle)] },
      }];
    }),
  };
}

interface Props { results: Result[]; place: Place | null; selected: string | null; onPick?: (id: string) => void; small?: boolean }

export default function BoardMap({ results, place, selected, onPick, small }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibre.Map | null>(null);
  const you = useRef<maplibre.Marker | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let m: maplibre.Map;
    try {
      m = new maplibre.Map({ container: box.current!, style, center: PITTSBURGH, zoom: 9.5, minZoom: 6, maxZoom: 16, attributionControl: { compact: true }, cooperativeGestures: small, dragRotate: false, pitchWithRotate: false });
    } catch { setFailed(true); return; }
    map.current = m;
    m.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');
    m.touchZoomRotate.disableRotation();
    m.on('load', () => {
      m.addSource('pins', { type: 'geojson', data: toPins([]), cluster: !small, clusterRadius: 34, clusterMaxZoom: 14, clusterProperties: { open: ['+', ['get', 'open']] } });
      m.addLayer({ id: 'clusters', type: 'circle', source: 'pins', filter: ['has', 'point_count'], paint: { 'circle-color': ['case', ['>', ['get', 'open'], 0], '#D2F4E6', '#E0EAE6'], 'circle-stroke-color': ['case', ['>', ['get', 'open'], 0], COLOR.open, COLOR.unknown], 'circle-stroke-width': 2, 'circle-radius': ['step', ['get', 'point_count'], 16, 10, 20, 30, 25] } });
      m.addLayer({ id: 'cluster-text', type: 'symbol', source: 'pins', filter: ['has', 'point_count'], layout: { 'text-field': ['get', 'point_count'], 'text-font': FONT, 'text-size': 14, 'text-allow-overlap': true }, paint: { 'text-color': '#13302A' } });
      m.addLayer({ id: 'pins', type: 'circle', source: 'pins', filter: ['!', ['has', 'point_count']], paint: { 'circle-color': ['match', ['get', 'status'], 'open', COLOR.open, 'full', COLOR.full, COLOR.unknown], 'circle-radius': 13, 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 2 } });
      m.addLayer({ id: 'pin-text', type: 'symbol', source: 'pins', filter: ['!', ['has', 'point_count']], layout: { 'text-field': ['get', 'text'], 'text-font': FONT, 'text-size': 13, 'text-allow-overlap': true }, paint: { 'text-color': '#FFFFFF' } });
      setReady(true);
    });
    const tip = new maplibre.Popup({ closeButton: false, closeOnClick: false, offset: 16 });
    const show = (e: maplibre.MapLayerMouseEvent) => {
      const f = e.features?.[0];
      if (f?.geometry.type !== 'Point') return;
      m.getCanvas().style.cursor = 'pointer';
      tip.setLngLat(f.geometry.coordinates as [number, number]).setText(`${f.properties.name}: ${f.properties.word}`).addTo(m);
    };
    m.on('mouseenter', 'pins', show);
    m.on('mouseleave', 'pins', () => { m.getCanvas().style.cursor = ''; tip.remove(); });
    m.on('mouseenter', 'clusters', () => { m.getCanvas().style.cursor = 'pointer'; });
    m.on('mouseleave', 'clusters', () => { m.getCanvas().style.cursor = ''; });
    m.on('click', 'pins', (e) => { show(e); const id = e.features?.[0]?.properties.id; if (id) onPick?.(id); });
    m.on('click', 'clusters', async (e) => {
      const f = e.features?.[0];
      if (f?.geometry.type !== 'Point') return;
      const zoom = await m.getSource<maplibre.GeoJSONSource>('pins')!.getClusterExpansionZoom(f.properties.cluster_id);
      m.easeTo({ center: f.geometry.coordinates as [number, number], zoom: zoom + 0.3 });
    });
    return () => { m.remove(); map.current = null; };
  }, [onPick, small]);

  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    m.getSource<maplibre.GeoJSONSource>('pins')?.setData(toPins(results));
  }, [ready, results]);

  // Reframe when the set of places changes, not on every minute's refresh.
  const frame = `${results.map((r) => r.facility.id).sort().join()}|${place?.label ?? ''}|${place?.lat ?? ''}`;
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    you.current?.remove();
    if (place) {
      const dot = document.createElement('div');
      dot.className = 'you';
      dot.title = `Near ${place.label}`;
      you.current = new maplibre.Marker({ element: dot }).setLngLat([place.lng, place.lat]).addTo(m);
      m.jumpTo({ center: [place.lng, place.lat], zoom: 11.3 });
      return;
    }
    // Out-of-county sites would zoom the county out of view, so frame the local ones when there are any.
    const local = results.filter((r) => !r.facility.outOfCounty);
    const bounds = new maplibre.LngLatBounds();
    for (const { facility: f } of local.length ? local : results) if (f.lat != null && f.lng != null) bounds.extend([f.lng, f.lat]);
    if (!bounds.isEmpty()) m.fitBounds(bounds, { padding: 44, maxZoom: small ? 13 : 12.5, animate: false });
  }, [ready, frame]);

  useEffect(() => {
    if (ready) map.current?.setPaintProperty('pins', 'circle-stroke-color', ['case', ['==', ['get', 'id'], selected ?? ''], '#FF9A5C', '#FFFFFF']);
  }, [ready, selected]);

  if (failed) return <div className="map"><p className="map-note">The map can’t load in this browser. The list has every facility.</p></div>;
  return (
    <div className={`map-box${small ? ' small' : ''}`}>
      <div ref={box} className={`map${small ? ' small' : ''}`} role="region" aria-label={small ? 'Map of this facility' : 'Map of facilities. The list has the same facilities.'} />
      {!small && <p className="legend"><i className="open" />Open <i className="unknown" />Unknown <i className="full" />Full <span>Number shows open spaces</span></p>}
    </div>
  );
}
