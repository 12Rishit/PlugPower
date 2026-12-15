import { useEffect, useRef, useState } from 'react';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Coordinate } from '../data/tripPlanner';

type Props = {
  label: string;
  selected: Coordinate | null;
  center: Coordinate;
  zoom: number;
  onSelect: (coordinates: Coordinate) => void;
  onClose: () => void;
};

const field = 'mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900';

export default function PlaceMapPicker({ label, selected, center, zoom, onSelect, onClose }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);
  const activeRef = useRef(true);
  const [latitude, setLatitude] = useState(selected ? String(selected[1]) : '');
  const [longitude, setLongitude] = useState(selected ? String(selected[0]) : '');
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tileError, setTileError] = useState(false);
  const lat = latitude.trim() ? Number(latitude) : NaN;
  const lng = longitude.trim() ? Number(longitude) : NaN;
  const valid = Number.isFinite(lat) && lat >= -90 && lat <= 90 &&
    Number.isFinite(lng) && lng >= -180 && lng <= 180;
  const centerLng = center[0];
  const centerLat = center[1];

  useEffect(() => {
    if (!containerRef.current) return;
    activeRef.current = true;
    const map = L.map(containerRef.current).setView([centerLat, centerLng], zoom);
    mapRef.current = map;
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    });
    tiles.on('tileerror', () => setTileError(true));
    tiles.addTo(map);
    map.on('click', (event: L.LeafletMouseEvent) => {
      const point = event.latlng.wrap();
      setLatitude(point.lat.toFixed(6));
      setLongitude(point.lng.toFixed(6));
      setError(null);
    });
    return () => {
      activeRef.current = false;
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [centerLat, centerLng, zoom]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!valid) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    if (!markerRef.current) {
      markerRef.current = L.circleMarker([lat, lng], {
        radius: 9, color: '#ffffff', weight: 3, fillColor: '#15803d', fillOpacity: 1,
      }).addTo(map);
    } else {
      markerRef.current.setLatLng([lat, lng]);
    }
  }, [lat, lng, valid]);

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Location is not supported by this browser.');
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition((position) => {
      if (!activeRef.current) return;
      const { latitude: currentLat, longitude: currentLng } = position.coords;
      setLatitude(currentLat.toFixed(6));
      setLongitude(currentLng.toFixed(6));
      setLocating(false);
      mapRef.current?.setView([currentLat, currentLng], 17);
    }, (locationError) => {
      if (!activeRef.current) return;
      console.error('Location request failed', locationError);
      setLocating(false);
      setError('Could not access your location. Check browser permission or choose a point on the map.');
    }, { timeout: 10000, maximumAge: 60000 });
  };

  return <section className="-mx-9 mt-3 space-y-3 border-y border-gray-200 px-3 py-3 sm:mx-0 sm:rounded-lg sm:border" aria-label={`${label} map picker`}>
    <p className="text-sm text-gray-700">Zoom in and tap a point near a road. Search for a nearby area first to start closer.</p>
    <div ref={containerRef} className="relative z-0 h-80 w-full rounded-lg" aria-label={`${label} map`} />
    {tileError && <p role="alert" className="text-sm text-red-700">Some map tiles could not load. Check your connection or enter coordinates below.</p>}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
      <button type="button" className="rounded-full bg-emerald-700 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
        disabled={!valid} onClick={() => onSelect([lng, lat])}>Use this point</button>
      <button type="button" className="rounded-full bg-gray-100 px-4 py-3 text-sm font-semibold text-gray-700" onClick={onClose}>Cancel</button>
      <button type="button" className="col-span-2 rounded-full bg-gray-100 px-4 py-3 text-sm font-semibold" onClick={useCurrentLocation} disabled={locating}>
        {locating ? 'Finding location…' : 'Use my current location'}
      </button>
    </div>
    <details>
      <summary className="cursor-pointer py-2 text-sm font-medium text-green-700 underline">Enter coordinates manually</summary>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">Latitude
          <input type="number" step="any" min="-90" max="90" value={latitude} className={field}
            onChange={(event) => setLatitude(event.target.value)} />
        </label>
        <label className="text-sm font-medium">Longitude
          <input type="number" step="any" min="-180" max="180" value={longitude} className={field}
            onChange={(event) => setLongitude(event.target.value)} />
        </label>
      </div>
      {!valid && (latitude !== '' || longitude !== '') && <p className="mt-2 text-sm text-red-700">Enter a latitude from -90 to 90 and a longitude from -180 to 180.</p>}
    </details>
    <p className="text-xs text-gray-600">Map tiles come from OpenStreetMap and may not show every address. Your location is requested only if you choose it. Points far from mapped roads may not be routable.</p>
  </section>;
}
