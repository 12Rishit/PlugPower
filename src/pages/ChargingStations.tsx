import { useEffect, useMemo, useRef, useState } from 'react';
import { placeName } from '../data/reverseGeocode';
import {
  Search,
  MapPin,
  Battery,
  Zap,
  Navigation,
  AlertCircle,
  RefreshCw,
  Loader2,
  ExternalLink,
} from 'lucide-react';

export type Station = {
  id: number;
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  types: string[];
  powerKw: number | null;
  totalPoints: number;
  statusType: 'operational' | 'not-operational' | 'unknown';
};

type City = { name: string; lat: number; lng: number };

const cities: City[] = [
  { name: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { name: 'Ahmedabad', lat: 23.0225, lng: 72.5714 },
  { name: 'Bhopal', lat: 23.2599, lng: 77.4126 },
  { name: 'Bhubaneswar', lat: 20.2961, lng: 85.8245 },
  { name: 'Chandigarh', lat: 30.7333, lng: 76.7794 },
  { name: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { name: 'Coimbatore', lat: 11.0168, lng: 76.9558 },
  { name: 'Guwahati', lat: 26.1445, lng: 91.7362 },
  { name: 'Hyderabad', lat: 17.385, lng: 78.4867 },
  { name: 'Indore', lat: 22.7196, lng: 75.8577 },
  { name: 'Jaipur', lat: 26.9124, lng: 75.7873 },
  { name: 'Kochi', lat: 9.9312, lng: 76.2673 },
  { name: 'Kolkata', lat: 22.5726, lng: 88.3639 },
  { name: 'Lucknow', lat: 26.8467, lng: 80.9462 },
  { name: 'Mumbai', lat: 19.076, lng: 72.8777 },
  { name: 'Nagpur', lat: 21.1458, lng: 79.0882 },
  { name: 'New Delhi', lat: 28.6139, lng: 77.209 },
  { name: 'Patna', lat: 25.5941, lng: 85.1376 },
  { name: 'Pune', lat: 18.5204, lng: 73.8567 },
  { name: 'Surat', lat: 21.1702, lng: 72.8311 },
  { name: 'Thiruvananthapuram', lat: 8.5241, lng: 76.9366 },
  { name: 'Visakhapatnam', lat: 17.6868, lng: 83.2185 },
];

const sampleStations: Station[] = [
  {
    id: 1,
    name: 'Tata Power Charging Station',
    address: 'MG Road, Bangalore, Karnataka 560001',
    lat: 12.9716,
    lng: 77.5946,
    types: ['Level 2', 'DC Fast Charging'],
    powerKw: 50,
    totalPoints: 6,
    statusType: 'operational',
  },
  {
    id: 2,
    name: 'EESL Charging Hub',
    address: 'Connaught Place, New Delhi 110001',
    lat: 28.6139,
    lng: 77.209,
    types: ['Level 2', 'CCS2'],
    powerKw: 30,
    totalPoints: 4,
    statusType: 'operational',
  },
  {
    id: 3,
    name: 'Ather Grid',
    address: 'Bandra West, Mumbai, Maharashtra 400050',
    lat: 19.076,
    lng: 72.8777,
    types: ['Level 2', 'DC Fast Charging'],
    powerKw: 60,
    totalPoints: 8,
    statusType: 'operational',
  },
];

function isSampleData(s: Station[]): boolean {
  return s === sampleStations;
}

export default function ChargingStations() {
  const [coords, setCoords] = useState<City>(cities[0]);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [locationName, setLocationName] = useState<string | null>(null);
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [keyMissing, setKeyMissing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [fastOnly, setFastOnly] = useState(false);
  const [activeType, setActiveType] = useState<string | null>(null);
  const requestId = useRef(0);
  const locationRequestId = useRef(0);

  const fetchStations = async (lat: number, lng: number) => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    setKeyMissing(false);
    setStations([]);
    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/stations?lat=${lat}&lng=${lng}&distance=25&maxresults=60`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
      });
      if (id !== requestId.current) return;
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        if (id !== requestId.current) return;
        if (response.status === 503 && body?.error?.includes('key')) {
          setKeyMissing(true);
          setStations(sampleStations);
          return;
        }
        throw new Error(`Request failed (${response.status})`);
      }
      const data = await response.json();
      if (id !== requestId.current) return;
      if (!data || !Array.isArray(data.stations)) {
        throw new Error('Unexpected response');
      }
      setKeyMissing(false);
      setStations(data.stations as Station[]);
    } catch (err) {
      if (id !== requestId.current) return;
      console.error('station fetch failed', err);
      setError('Could not load charging stations. Please try again.');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  };

  useEffect(() => {
    fetchStations(coords.lat, coords.lng);
    return () => { requestId.current += 1; };
  }, [coords]);

  useEffect(() => () => { locationRequestId.current += 1; }, []);

  const selectCity = (name: string) => {
    const city = cities.find((c) => c.name === name);
    if (city) {
      locationRequestId.current += 1;
      setLocating(false);
      setLocationError(null);
      setLocationName(null);
      setCoords(city);
    }
  };

  const useMyLocation = () => {
    setLocationError(null);
    if (!window.isSecureContext) {
      setLocationError('Location requires HTTPS on your phone. Open the secure website, or choose a city.');
      return;
    }
    if (!navigator.geolocation) {
      setLocationError('Your browser does not support location sharing. Please choose a city.');
      return;
    }
    const id = ++locationRequestId.current;
    setLocating(true);
    setLocationName(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (id !== locationRequestId.current) return;
        const { latitude, longitude } = pos.coords;
        setCoords({ name: 'My location', lat: latitude, lng: longitude });
        setLocating(false);
        const url = new URL(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/routing`);
        url.search = new URLSearchParams({ action: 'reverse', lat: String(latitude), lng: String(longitude) }).toString();
        fetch(url, { headers: { Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}` } })
          .then(async (response) => {
            if (!response.ok) throw new Error(`Place lookup failed (${response.status})`);
            const name = placeName(await response.json());
            if (!name) throw new Error('No place name returned');
            if (id === locationRequestId.current) setLocationName(name);
          })
          .catch((error: unknown) => {
            if (id !== locationRequestId.current) return;
            console.error('Reverse geocoding failed', error);
            setLocationError('Your location was found, but its place name is unavailable. Showing stations near your location.');
          });
      },
      (error) => {
        if (id !== locationRequestId.current) return;
        setLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          setLocationError('Location permission was denied. Allow location access in your browser and phone settings, or choose a city.');
        } else if (error.code === error.TIMEOUT) {
          setLocationError('Finding your location timed out. Check that location services are enabled and try again, or choose a city.');
        } else {
          setLocationError('Your location is unavailable. Check your phone location settings and try again, or choose a city.');
        }
      },
      { timeout: 20000, maximumAge: 0 },
    );
  };

  const connectorTypes = useMemo(
    () => [...new Set(stations.flatMap((s) => s.types))].sort().slice(0, 8),
    [stations],
  );

  const filtered = useMemo(
    () =>
      stations.filter((s) => {
        if (fastOnly && !(s.powerKw && s.powerKw >= 50)) return false;
        if (activeType && !s.types.includes(activeType)) return false;
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          if (
            !s.name.toLowerCase().includes(q) &&
            !s.address.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      }),
    [stations, searchQuery, fastOnly, activeType],
  );

  return (
    <main className="min-h-screen bg-slate-50 pt-16">
      {/* Search and Filter Section */}
      <div className="bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Find your next charge</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Charging stations</h1>
            <p className="mt-2 text-sm text-slate-600">Explore nearby listings and check connector details before you go.</p>
          </div>
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="relative flex-1 max-w-lg">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Search className="h-5 w-5 text-gray-400" aria-hidden="true" />
              </div>
              <input
                type="text"
                className="block w-full rounded-full border-0 py-3 pl-10 pr-4 text-gray-900 ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-green-600"
                placeholder="Search by station name or address"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <select
                aria-label="Location"
                value={coords.name}
                onChange={(e) => selectCity(e.target.value)}
                className="min-w-0 max-w-full rounded-full border-0 bg-gray-100 py-3 pl-4 pr-10 text-sm font-medium text-gray-700 focus:ring-2 focus:ring-inset focus:ring-green-600"
              >
                {coords.name === 'My location' && (
                  <option value="My location">My location{locationName ? ` (${locationName})` : ''}</option>
                )}
                {cities.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                onClick={useMyLocation}
                disabled={locating}
                className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-200 disabled:opacity-60"
              >
                {locating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Navigation className="h-4 w-4" />
                )}
                {locating ? 'Locating…' : 'Use my location'}
              </button>
            </div>
          </div>
          {locationError && (
            <p role="alert" className="mt-3 text-sm text-red-700">{locationError}</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={() => setFastOnly((v) => !v)}
              aria-pressed={fastOnly}
              className={`inline-flex min-h-11 items-center gap-1 rounded-full px-4 py-2 text-sm font-medium transition ${
                fastOnly
                  ? 'bg-emerald-700 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Zap className="h-4 w-4" />
              Fast charging (50 kW+)
            </button>
            {connectorTypes.map((type) => (
              <button
                key={type}
                onClick={() => setActiveType(activeType === type ? null : type)}
                aria-pressed={activeType === type}
                className={`inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm font-medium transition ${
                  activeType === type
                    ? 'bg-emerald-700 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
          <p>Live connector availability and power status are unavailable: no operator feed is connected. Listed kW is directory information, not a live reading.</p>
          <button type="button" onClick={() => fetchStations(coords.lat, coords.lng)} disabled={loading} className="inline-flex items-center gap-1 font-semibold underline disabled:opacity-60">
            <RefreshCw className="h-4 w-4" /> Refresh listings
          </button>
        </div>
        {keyMissing && (
          <div className="mb-6 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <p>
              Station listings are not connected yet. Add your free Open Charge
              Map API key as a secret named{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                OPENCHARGEMAP_API_KEY
              </code>{' '}
              in the project's Secrets settings (database icon at the top, then
              Secrets). Sample stations are shown below until then.
            </p>
          </div>
        )}

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="flex items-center gap-3">
              <p>{error}</p>
              <button
                onClick={() => fetchStations(coords.lat, coords.lng)}
                className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1.5 font-medium hover:bg-red-200"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="animate-pulse overflow-hidden rounded-lg bg-white shadow-md"
              >
                <div className="h-48 bg-gray-200" />
                <div className="space-y-3 p-6">
                  <div className="h-5 w-2/3 rounded bg-gray-200" />
                  <div className="h-4 w-1/2 rounded bg-gray-200" />
                  <div className="h-4 w-1/3 rounded bg-gray-200" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-lg bg-white p-12 text-center shadow-sm">
            <MapPin className="mx-auto h-10 w-10 text-gray-300" />
            <h3 className="mt-4 text-lg font-semibold text-gray-900">
              No stations found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Try a different search, remove filters, or pick another city.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((station) => (
              <article
                key={station.id}
                className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-200 hover:shadow-md sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="rounded-2xl bg-emerald-50 p-3 text-emerald-700"><Battery className="h-6 w-6" aria-hidden="true" /></span>
                  <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">Live status unknown</span>
                </div>
                <div className="mt-4 flex flex-1 flex-col">
                  <h2 className="break-words text-lg font-bold leading-snug text-slate-900">
                    {station.name}
                  </h2>
                  <div className="mt-2 flex items-start text-sm leading-6 text-slate-600">
                    <MapPin className="mr-1 mt-0.5 h-4 w-4 shrink-0" />
                    <span className="min-w-0 break-words">{station.address || 'Address not available'}</span>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
                    <div><p className="text-xs text-slate-500">Listed power</p><p className="mt-1 font-semibold text-slate-900">{station.powerKw ? `${station.powerKw} kW` : 'Not available'}</p></div>
                    <div><p className="text-xs text-slate-500">Charging points</p><p className="mt-1 font-semibold text-slate-900">{station.totalPoints}</p></div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {station.types.length > 0 ? (
                      station.types.slice(0, 4).map((type) => (
                        <span
                          key={type}
                          className="inline-flex max-w-full items-center rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700"
                        >
                          <Zap className="mr-1 h-3 w-3" />
                          {type}
                        </span>
                      ))
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-gray-50 px-3 py-1 text-xs font-medium text-gray-600">
                        Connector info unavailable
                      </span>
                    )}
                  </div>
                  <div className="mt-auto pt-5">
                    <p className="mb-3 text-xs leading-5 text-slate-500">Connector availability and live power status are unknown.</p>
                    {station.lat !== null && station.lng !== null && (
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
                      >
                        Directions
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {!isSampleData(stations) && stations.length > 0 && (
          <p className="mt-8 text-center text-xs text-gray-400">
            Station data from Open Charge Map (CC BY 4.0).
          </p>
        )}
      </div>
    </main>
  );
}
