// Ours first, so MapLibre's own stylesheet still wins where the two disagree, as it always has.
import './BoardMap.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import * as maplibre from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { useEffect, useRef, useState } from 'react';
import type { Place } from '../../lib/place';
import type { Result } from '../../lib/search';
import { baseMap, START } from './baseMap';
import { MapLegend } from './MapLegend';
import { addPinLayers, outlinePin, pinSource, toPins, watchPins } from './pins';

maplibre.setWorkerUrl(new URL(workerUrl, document.baseURI).href);

interface Props {
  /** The facilities to pin. */
  results: Result[];
  /** The searcher's location, shown as a dot. */
  place: Place | null;
  /** The facility whose pin is outlined. */
  selected: string | null;
  /** Called with a facility's id when its pin is clicked. */
  onPick?: (facilityId: string) => void;
  /** The short map on a facility page: no legend, no clustering, and it scrolls with the page. */
  small?: boolean;
}

/**
 * A map of facilities. It always comes with a list of the same facilities, for anyone who can't use a map.
 * Load it through ./lazy, not directly.
 */
export default function BoardMap({ results, place, selected, onPick, small }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibre.Map | null>(null);
  const youMarker = useRef<maplibre.Marker | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  // Create the map once, and remove it when the component goes away.
  useEffect(() => {
    let created: maplibre.Map;
    try {
      created = new maplibre.Map({
        container: box.current!,
        style: baseMap,
        center: START,
        zoom: 9.5,
        minZoom: 6,
        maxZoom: 16,
        attributionControl: { compact: true },
        cooperativeGestures: small,
        dragRotate: false,
        pitchWithRotate: false,
      });
    } catch {
      // Usually a browser without WebGL.
      setFailed(true);
      return;
    }
    map.current = created;
    created.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');
    created.touchZoomRotate.disableRotation();
    created.on('load', () => {
      addPinLayers(created, !small);
      setReady(true);
    });
    watchPins(created, onPick);
    return () => {
      created.remove();
      map.current = null;
    };
  }, [onPick, small]);

  // Keep the pins in step with the results.
  useEffect(() => {
    if (ready && map.current) pinSource(map.current)?.setData(toPins(results));
  }, [ready, results]);

  // Reframe when the set of places changes, not on every minute's refresh.
  const frame = `${results
    .map((r) => r.facility.id)
    .sort()
    .join()}|${place?.label ?? ''}|${place?.lat ?? ''}`;
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    youMarker.current?.remove();
    if (place) {
      const dot = document.createElement('div');
      dot.className = 'you-marker';
      dot.title = `Near ${place.label}`;
      youMarker.current = new maplibre.Marker({ element: dot })
        .setLngLat([place.lng, place.lat])
        .addTo(m);
      m.jumpTo({ center: [place.lng, place.lat], zoom: 11.3 });
      return;
    }
    // Out-of-county sites would zoom the county out of view, so frame the local ones when there are any.
    const local = results.filter((r) => !r.facility.outOfCounty);
    const bounds = new maplibre.LngLatBounds();
    for (const { facility } of local.length ? local : results) {
      if (facility.lat != null && facility.lng != null) bounds.extend([facility.lng, facility.lat]);
    }
    if (!bounds.isEmpty())
      m.fitBounds(bounds, { padding: 44, maxZoom: small ? 13 : 12.5, animate: false });
    // `frame` stands in for results and place.
  }, [ready, frame]);

  useEffect(() => {
    if (ready && map.current) outlinePin(map.current, selected);
  }, [ready, selected]);

  if (failed) {
    return (
      <div className="map">
        <p className="map-note">The map can’t load in this browser. The list has every facility.</p>
      </div>
    );
  }
  return (
    <div className={`map-box${small ? ' small' : ''}`}>
      <div
        ref={box}
        className={`map${small ? ' small' : ''}`}
        role="region"
        aria-label={
          small ? 'Map of this facility' : 'Map of facilities. The list has the same facilities.'
        }
      />
      {!small && <MapLegend />}
    </div>
  );
}
