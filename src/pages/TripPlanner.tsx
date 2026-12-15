import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { BatteryCharging, Clock3, IndianRupee, MapPinned, Route } from 'lucide-react';
import PlaceMapPicker from '../components/PlaceMapPicker';
import { useAuth, supabase } from '../context/AuthContext';
import { vehicleById, vehicleLabel, vehicles } from '../data/vehicles';
import { matrixDistances, planChargingStops, projectStations, routeSamples, tripDirectionsUrl, type Candidate, type Coordinate, type RouteStation, type StopPlan } from '../data/tripPlanner';

type Place = { label: string; coordinates: Coordinate };
type Trip = { id: string; origin: Place; destination: Place; vehicle_id: string; battery_pct: number };
type Favorite = { station_id: number; name: string; address: string; latitude: number; longitude: number };
type Results = { distance: number; duration: number; candidates: Candidate[]; range: number; reserve: number; cost: number; origin: Coordinate; destination: Coordinate; omitted: number; unavailable: number; plan: StopPlan | null; planOmitted: number; chargeTarget: number; fullRange: number; startingBattery: number };

const field = 'mt-2 block min-h-12 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-2 text-gray-900 focus:border-green-600 focus:outline-none focus:ring-1 focus:ring-green-600';
const button = 'inline-flex min-h-11 items-center justify-center rounded-full bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50';
const endpoint = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`;

function isPlace(value: unknown): value is Place {
  if (!value || typeof value !== 'object') return false;
  const place = value as Partial<Place>;
  return typeof place.label === 'string' && place.label.length > 0 && Array.isArray(place.coordinates) &&
    place.coordinates.length === 2 && place.coordinates.every((v) => typeof v === 'number' && Number.isFinite(v)) &&
    Math.abs(place.coordinates[0]) <= 180 && Math.abs(place.coordinates[1]) <= 90;
}

async function request(path: string, signal?: AbortSignal, body?: unknown): Promise<unknown> {
  const response = await fetch(`${endpoint}/${path}`, {
    signal, method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (response.status === 429) throw new Error('The routing service is busy or its daily limit has been reached. Please try again later.');
  if (!response.ok) throw new Error(`Service request failed (${response.status}). Please try again.`);
  return response.json();
}

function placesFromResponse(value: unknown): Place[] {
  if (!value || typeof value !== 'object' || !('features' in value) || !Array.isArray(value.features)) throw new Error('Unexpected place search response.');
  return value.features.flatMap((feature: { properties?: { label?: unknown }; geometry?: { coordinates?: unknown } }) => {
    const place = { label: feature.properties?.label, coordinates: feature.geometry?.coordinates };
    return isPlace(place) ? [place] : [];
  });
}

function usePlaceSuggestions(text: string, selected: Place | null) {
  const [state, setState] = useState<{ query: string; options: Place[]; loading: boolean; error: string | null }>({
    query: '', options: [], loading: false, error: null,
  });
  const [retry, setRetry] = useState(0);
  const query = text.trim();

  useEffect(() => {
    if (selected || query.length < 3 || query.length > 200) return;

    const controller = new AbortController();
    setState({ query, options: [], loading: true, error: null });
    const timer = window.setTimeout(async () => {
      try {
        const options = placesFromResponse(await request(`routing?action=search&text=${encodeURIComponent(query)}`, controller.signal));
        if (!controller.signal.aborted) setState({ query, options, loading: false, error: null });
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error('Place search failed', err);
        setState({ query, options: [], loading: false, error: 'Could not load suggestions. Please try again.' });
      }
    }, 400);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, selected, retry]);

  const current = !selected && query.length >= 3 && query.length <= 200 && state.query === query
    ? state
    : null;
  return { current, retry: () => setRetry((value) => value + 1) };
}

function routeFromResponse(value: unknown): { points: Coordinate[]; distance: number; duration: number } {
  if (!value || typeof value !== 'object' || !('features' in value) || !Array.isArray(value.features)) throw new Error('Unexpected route response.');
  const feature = value.features[0];
  const coordinates: unknown = feature?.geometry?.coordinates;
  const distance: unknown = feature?.properties?.summary?.distance;
  const duration: unknown = feature?.properties?.summary?.duration;
  if (!Array.isArray(coordinates) || coordinates.length < 2 ||
    !coordinates.every((c) => Array.isArray(c) && c.length >= 2 && c.slice(0, 2).every((n: unknown) => typeof n === 'number' && Number.isFinite(n))) ||
    typeof distance !== 'number' || !Number.isFinite(distance) || distance <= 0 ||
    typeof duration !== 'number' || !Number.isFinite(duration) || duration < 0) throw new Error('Unexpected route response.');
  return { points: coordinates.map((c) => [c[0], c[1]]), distance: distance / 1000, duration: duration / 60 };
}

export default function TripPlanner() {
  const { session, profile } = useAuth();
  const [originText, setOriginText] = useState('');
  const [destinationText, setDestinationText] = useState('');
  const [origin, setOrigin] = useState<Place | null>(null);
  const [destination, setDestination] = useState<Place | null>(null);
  const [mapPicker, setMapPicker] = useState<'origin' | 'destination' | null>(null);
  const originSuggestions = usePlaceSuggestions(originText, origin);
  const destinationSuggestions = usePlaceSuggestions(destinationText, destination);
  const [vehicleId, setVehicleId] = useState('');
  const [battery, setBattery] = useState(80);
  const [chargeTarget, setChargeTarget] = useState(80);
  const [tariff, setTariff] = useState('18');
  const [results, setResults] = useState<Results | null>(null);
  const [saved, setSaved] = useState<Trip[]>([]);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [notificationRegistration, setNotificationRegistration] = useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    if (profile?.vehicle_id && vehicles.some((vehicle) => vehicle.id === profile.vehicle_id)) {
      setVehicleId((current) => current || profile.vehicle_id || '');
    }
  }, [profile?.vehicle_id]);

  useEffect(() => {
    let active = true;
    setSaved([]);
    setFavorites([]);
    if (!session) return;
    const load = async () => {
      const [trips, stations] = await Promise.all([
        supabase.from('saved_trips').select('id,origin,destination,vehicle_id,battery_pct').eq('user_id', session.user.id).order('created_at', { ascending: false }),
        supabase.from('favorite_stations').select('station_id,name,address,latitude,longitude').eq('user_id', session.user.id).order('created_at', { ascending: false }),
      ]);
      if (!active) return;
      if (trips.error || stations.error) {
        console.error('Saved trip data load failed', trips.error, stations.error);
        setError('Could not load saved trips or favourite stations. Check the database setup.');
        return;
      }
      setSaved(trips.data.filter((t) => isPlace(t.origin) && isPlace(t.destination)) as Trip[]);
      setFavorites(stations.data as Favorite[]);
    };
    void load();
    return () => { active = false; };
  }, [session]);

  const calculate = async (event: FormEvent) => {
    event.preventDefault();
    if (mapPicker) { setError('Confirm or cancel the map selection before planning your trip.'); return; }
    const vehicle = vehicles.find((item) => item.id === vehicleId);
    const price = Number(tariff);
    if (!origin || !destination || !vehicle || !tariff.trim() || !Number.isFinite(price) || price < 0 || !Number.isInteger(battery) || battery < 1 || battery > 100 || !Number.isInteger(chargeTarget) || chargeTarget < 11 || chargeTarget > 100) {
      setError('Select both places and a vehicle, and enter a valid battery level, charge target (11–100%) and tariff.'); return;
    }
    setBusy(true); setError(null); setMessage(null); setResults(null);
    try {
      const query = new URLSearchParams({ action: 'route', startLng: String(origin.coordinates[0]), startLat: String(origin.coordinates[1]), endLng: String(destination.coordinates[0]), endLat: String(destination.coordinates[1]) });
      const route = routeFromResponse(await request(`routing?${query}`));
      const samples = routeSamples(route.points);
      if (samples.length > 42) throw new Error('This route is too long to search reliably. Please split it into shorter trips.');
      const stations = new Map<number, RouteStation>();
      for (let i = 0; i < samples.length; i += 4) {
        const responses = await Promise.all(samples.slice(i, i + 4).map(([lng, lat]) =>
          request(`stations?lat=${lat}&lng=${lng}&distance=20&maxresults=100`)));
        for (const data of responses) {
          if (!data || typeof data !== 'object' || !('stations' in data) || !Array.isArray(data.stations)) throw new Error('Unexpected station response.');
          for (const station of data.stations as RouteStation[]) if (station.id) stations.set(station.id, station);
        }
      }
      const fullRange = vehicle.rangeKm * 0.75;
      const range = fullRange * battery / 100;
      const reserve = fullRange * 0.1;
      const allProjected = projectStations(route.points, [...stations.values()], vehicle);
      const projected = allProjected
        .filter((candidate) => candidate.progressKm + candidate.distanceFromRouteKm <= Math.max(0, range - reserve))
        .sort((a, b) => b.progressKm - a.progressKm);
      const selected = projected.slice(0, 100);
      const candidates: Candidate[] = [];
      let unavailable = 0;
      for (let i = 0; i < selected.length; i += 25) {
        const batch = selected.slice(i, i + 25);
        const distances = matrixDistances(await request('routing?action=matrix', undefined, {
          origin: origin.coordinates,
          destinations: batch.map(({ station }) => [station.lng, station.lat]),
        }), origin.coordinates, batch);
        distances.forEach((drivingDistanceKm, index) => {
          if (drivingDistanceKm === null) unavailable++;
          else if (drivingDistanceKm <= Math.max(0, range - reserve)) candidates.push({ ...batch[index], drivingDistanceKm });
        });
      }
      const planCandidates = allProjected.length <= 100 ? allProjected : Array.from({ length: 100 }, (_, i) =>
        allProjected[Math.round(i * (allProjected.length - 1) / 99)]);
      let plan: StopPlan | null = null;
      if (route.distance > range - reserve) {
        plan = await planChargingStops(candidates, planCandidates, destination.coordinates, fullRange * chargeTarget / 100, reserve,
          async (from, targets) => matrixDistances(await request('routing?action=matrix', undefined, {
            origin: from,
            destinations: targets.map(({ station }) => [station.lng, station.lat]),
          }), from, targets));
      }
      const cost = route.distance / (vehicle.rangeKm * 0.75) * vehicle.batteryKwh * price;
      setResults({ distance: route.distance, duration: route.duration, candidates, range, reserve, cost,
        origin: origin.coordinates, destination: destination.coordinates, omitted: projected.length - selected.length, unavailable,
        plan, planOmitted: allProjected.length - planCandidates.length, chargeTarget, fullRange, startingBattery: battery });
      if (notificationRegistration && range - route.distance < reserve && Notification.permission === 'granted') {
        try {
          await notificationRegistration.showNotification('Plug & Power: low estimated range', { body: 'Your trip may need charging. Review the route and reserve before travelling.' });
        } catch (notificationError) {
          console.error('Notification display failed', notificationError);
          setError('The route was calculated, but this browser could not display the notification.');
        }
      }
    } catch (err) {
      console.error('Trip planning failed', err);
      setError(err instanceof Error ? err.message : 'Could not plan this trip.');
    } finally { setBusy(false); }
  };

  const saveTrip = async () => {
    if (!session || !origin || !destination || !vehicleById(vehicleId)) return;
    setBusy(true); setError(null);
    const { data, error: saveError } = await supabase.from('saved_trips').insert({ user_id: session.user.id, origin, destination, vehicle_id: vehicleId, battery_pct: battery }).select('id,origin,destination,vehicle_id,battery_pct').single();
    setBusy(false);
    if (saveError) { console.error('Trip save failed', saveError); setError('Could not save this trip.'); return; }
    setSaved((current) => [data as Trip, ...current]); setMessage('Trip saved.');
  };

  const removeTrip = async (id: string) => {
    if (!session) return;
    const { data, error: deleteError } = await supabase.from('saved_trips').delete().eq('user_id', session.user.id).eq('id', id).select('id').maybeSingle();
    if (deleteError || !data) { console.error('Trip delete failed', deleteError); setError('Could not delete the trip.'); return; }
    setSaved((current) => current.filter((trip) => trip.id !== id));
  };

  const toggleFavorite = async (station: RouteStation) => {
    if (!session || station.lat === null || station.lng === null) return;
    setBusy(true); setError(null);
    const isFavorite = favorites.some((favorite) => favorite.station_id === station.id);
    if (isFavorite) {
      const { data, error: deleteError } = await supabase.from('favorite_stations').delete().eq('user_id', session.user.id).eq('station_id', station.id).select('station_id').maybeSingle();
      if (deleteError || !data) { console.error('Favourite delete failed', deleteError); setError('Could not remove favourite.'); }
      else setFavorites((current) => current.filter((favorite) => favorite.station_id !== station.id));
    } else {
      const favorite = { user_id: session.user.id, station_id: station.id, name: station.name, address: station.address, latitude: station.lat, longitude: station.lng };
      const { error: saveError } = await supabase.from('favorite_stations').insert(favorite);
      if (saveError) { console.error('Favourite save failed', saveError); setError('Could not save favourite.'); }
      else setFavorites((current) => [favorite, ...current]);
    }
    setBusy(false);
  };

  const removeFavorite = async (stationId: number) => {
    if (!session) return;
    setBusy(true); setError(null);
    const { data, error: deleteError } = await supabase.from('favorite_stations').delete().eq('user_id', session.user.id).eq('station_id', stationId).select('station_id').maybeSingle();
    setBusy(false);
    if (deleteError || !data) { console.error('Favourite delete failed', deleteError); setError('Could not remove favourite.'); return; }
    setFavorites((current) => current.filter((favorite) => favorite.station_id !== stationId));
  };

  const enableNotifications = async () => {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) { setError('This browser does not support notifications.'); return; }
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') { setError('Notification permission was not granted.'); return; }
      await navigator.serviceWorker.register('/notification-worker.js');
      const registration = await navigator.serviceWorker.ready;
      setNotificationRegistration(registration);
      setError(null);
      setMessage('Notifications enabled while this page is open.');
    } catch (err) {
      console.error('Notification permission failed', err);
      setError('Could not enable notifications in this browser.');
    }
  };

  const placeInput = (which: 'origin' | 'destination') => {
    const isOrigin = which === 'origin';
    const text = isOrigin ? originText : destinationText;
    const selected = isOrigin ? origin : destination;
    const suggestions = isOrigin ? originSuggestions : destinationSuggestions;
    const options = suggestions.current?.options ?? [];
    return <div>
      <label htmlFor={which} className="font-medium">{isOrigin ? 'Starting place' : 'Destination'}</label>
      <input id={which} className={field} value={text} disabled={busy} maxLength={200} autoComplete="off"
        aria-describedby={`${which}-suggestions-status`} onChange={(e) => {
        setResults(null);
        if (isOrigin) { setOriginText(e.target.value); setOrigin(null); }
        else { setDestinationText(e.target.value); setDestination(null); }
      }} />
      {selected && <p className="mt-1 text-sm text-green-700">Selected: {selected.label}</p>}
      <div id={`${which}-suggestions-status`} role="status" className="mt-1 text-sm text-gray-600">
        {!selected && text.trim().length > 0 && text.trim().length < 3 && 'Type at least 3 characters for suggestions.'}
        {suggestions.current?.loading && 'Searching places…'}
        {suggestions.current?.error && suggestions.current.error}
        {suggestions.current && !suggestions.current.loading && !suggestions.current.error && options.length === 0 && 'No matching places found.'}
      </div>
      {suggestions.current?.error && <button type="button" className="text-sm text-green-700 underline" onClick={suggestions.retry}>Retry place search</button>}
      {options.length > 0 && <ul className="mt-2 space-y-1 rounded-lg border border-gray-200 p-2">
        {options.map((place, i) => <li key={`${place.label}-${i}`}><button type="button" disabled={busy} className="w-full rounded p-2 text-left text-sm hover:bg-gray-100" onClick={() => {
          setResults(null);
          if (isOrigin) { setOrigin(place); setOriginText(place.label); }
          else { setDestination(place); setDestinationText(place.label); }
        }}>{place.label}</button></li>)}
      </ul>}
      <button type="button" disabled={busy} className="mt-2 text-sm font-medium text-green-700 underline disabled:opacity-50"
        aria-expanded={mapPicker === which} onClick={() => setMapPicker(mapPicker === which ? null : which)}>
        {mapPicker === which ? 'Close map' : `Choose ${isOrigin ? 'starting place' : 'destination'} on map`}
      </button>
      {mapPicker === which && <PlaceMapPicker
        label={isOrigin ? 'Starting place' : 'Destination'}
        selected={selected?.coordinates ?? null}
        center={selected?.coordinates ?? (isOrigin ? destination?.coordinates : origin?.coordinates) ?? [79, 22.5]}
        zoom={selected ? 15 : (isOrigin ? destination : origin) ? 13 : 5}
        onClose={() => setMapPicker(null)}
        onSelect={(coordinates) => {
          const label = `Map point (${coordinates[1].toFixed(6)}, ${coordinates[0].toFixed(6)})`;
          const place = { label, coordinates };
          setResults(null);
          setError(null);
          if (isOrigin) { setOrigin(place); setOriginText(label); }
          else { setDestination(place); setDestinationText(label); }
          setMapPicker(null);
        }} />}
    </div>;
  };

  return <main className="min-h-screen bg-gray-50 pt-24">
    <div className="mx-auto max-w-5xl space-y-6 px-4 pb-16 sm:px-6">
      <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Your journey, planned</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Trip planner</h1>
        <p className="mt-2 text-gray-600">Estimate a driving route and find listed chargers near it. Place searches and route coordinates are sent to OpenRouteService; nearby station searches are sent to Open Charge Map.</p></div>
      <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">Estimates are not navigation or a guarantee. Confirm your vehicle connector, station access and operating status with the operator before travelling. Live availability is unavailable; traffic, terrain and charging curves are not included.</p>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      {message && <p role="status" className="rounded-lg bg-green-50 p-3 text-green-700">{message}</p>}
      <form onSubmit={calculate} className="space-y-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <fieldset className="space-y-4">
          <legend className="mb-4 flex items-center gap-3 text-lg font-bold text-slate-900"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-sm text-emerald-800">1</span> Your route</legend>
          {placeInput('origin')}{placeInput('destination')}
        </fieldset>
        <fieldset className="space-y-4 border-t border-slate-100 pt-6">
        <legend className="sr-only">Your vehicle</legend>
        <p aria-hidden="true" className="flex items-center gap-3 text-lg font-bold text-slate-900"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-sm text-emerald-800">2</span> Your vehicle</p>
        <div><label htmlFor="trip-vehicle" className="font-medium">Vehicle</label><select id="trip-vehicle" className={field} disabled={busy} value={vehicleId} onChange={(e) => { setVehicleId(e.target.value); setResults(null); }}>
          <option value="">Choose your vehicle</option>{vehicles.map((v) => <option value={v.id} key={v.id}>{vehicleLabel(v)} ({v.connector})</option>)}
        </select><p className="mt-1 text-xs text-gray-500">The vehicle list is incomplete. Verify the variant and connector with the manufacturer.</p>{profile?.vehicle_id && vehicleById(profile.vehicle_id)?.type === 'rickshaw' && !vehicleId && <p className="mt-1 text-xs text-gray-500">Your saved vehicle is no longer available for trip planning. Please choose a car or two-wheeler.</p>}</div>
          <div><label htmlFor="trip-battery" className="font-medium">Starting battery (%)</label><input id="trip-battery" type="number" min="1" max="100" step="1" className={field} disabled={busy} value={battery} onChange={(e) => { setBattery(Number(e.target.value)); setResults(null); }} /></div>
        </fieldset>
        <fieldset className="space-y-4 border-t border-slate-100 pt-6">
        <legend className="sr-only">Charging preferences</legend>
        <p aria-hidden="true" className="flex items-center gap-3 text-lg font-bold text-slate-900"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-sm text-emerald-800">3</span> Charging preferences</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="trip-tariff" className="font-medium">Estimated public charging price (₹/kWh)</label><input id="trip-tariff" type="number" min="0" step="any" className={field} disabled={busy} value={tariff} onChange={(e) => { setTariff(e.target.value); setResults(null); }} /><p className="mt-1 text-xs text-gray-500">₹18/kWh is an example, not a live price. Enter a known price; fees and charging losses are excluded.</p></div>
          <div><label htmlFor="trip-charge-target" className="font-medium">Charge target at each stop (%)</label><input id="trip-charge-target" type="number" min="11" max="100" step="1" className={field} disabled={busy} value={chargeTarget} onChange={(e) => { setChargeTarget(Number(e.target.value)); setResults(null); }} /><p className="mt-1 text-xs text-gray-500">The estimate keeps a 10% battery reserve.</p></div>
        </div>
        </fieldset>
        <div className="flex flex-wrap gap-3"><button className={`${button} w-full sm:w-auto`} disabled={busy || !!mapPicker}>{busy ? 'Working…' : 'Plan trip'}</button>
          <button type="button" className="min-h-11 rounded-full bg-gray-100 px-4 py-2 text-sm font-semibold" onClick={() => void enableNotifications()} disabled={!!notificationRegistration}> {notificationRegistration ? 'Notifications enabled' : 'Enable low-range notifications'}</button>
        </div>
        <p className="text-xs text-gray-500">Notifications are based on the entered battery level when you plan a trip; they cannot monitor your vehicle or work when this page is closed.</p>
      </form>
      {results && <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Your journey at a glance</p><h2 className="mt-2 text-xl font-bold">Estimated route</h2></div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-emerald-50 p-4"><p className="flex items-center gap-2 text-xs font-medium text-emerald-800"><Route className="h-4 w-4" aria-hidden="true" /> Distance</p><p className="mt-2 text-xl font-bold text-slate-900">{results.distance.toFixed(1)} km</p></div>
          <div className="rounded-xl bg-slate-50 p-4"><p className="flex items-center gap-2 text-xs font-medium text-slate-600"><Clock3 className="h-4 w-4" aria-hidden="true" /> Driving time</p><p className="mt-2 text-xl font-bold text-slate-900">{(results.duration / 60).toFixed(1)} hours</p></div>
          <div className="rounded-xl bg-slate-50 p-4"><p className="flex items-center gap-2 text-xs font-medium text-slate-600"><IndianRupee className="h-4 w-4" aria-hidden="true" /> Energy cost</p><p className="mt-2 text-xl font-bold text-slate-900">₹{results.cost.toFixed(0)} estimated</p></div>
        </div>
        <p>Estimated starting range: {results.range.toFixed(0)} km. {results.distance > results.range - results.reserve ? 'Charging may be needed.' : 'The estimate suggests enough range, but keep a reserve.'}</p>
        <p className="text-sm text-gray-600">Cost assumes the entered price for all route energy, including energy already in the battery. Range uses 75% of the listed vehicle range. Route data © OpenStreetMap contributors via openrouteservice.org.</p>
        {session ? <div><button type="button" className={button} disabled={busy} onClick={() => void saveTrip()}>Save trip</button><p className="mt-1 text-xs text-gray-500">Saved trips include places, vehicle and starting battery; the charge target is not saved.</p></div> : <p><Link className="text-green-700 underline" to="/login">Sign in</Link> to save trips and favourite stations.</p>}
        <h3 className="flex items-center gap-2 text-lg font-semibold"><BatteryCharging className="h-5 w-5 text-emerald-700" aria-hidden="true" /> Suggested charging itinerary</h3>
        <p className="text-sm text-gray-600">Each leg is checked separately using estimated road distance, assuming a {results.chargeTarget}% charge at each stop and a 10% reserve. Roads between stops can differ from the original route. Detours, charging time, availability and actual range can vary; confirm all stops before travelling.</p>
        {!results.plan && <p>No charging stop is suggested by the range estimate. Keep a reserve and check conditions before travelling.</p>}
        {results.plan?.status === 'complete' && <ol className="space-y-3">
          {results.plan.stops.map(({ candidate, legKm }, index) => {
            const station = candidate.station;
            const previous = index === 0 ? results.origin : [
              results.plan!.stops[index - 1].candidate.station.lng!,
              results.plan!.stops[index - 1].candidate.station.lat!,
            ] as Coordinate;
            const arrival = Math.max(0, (index === 0 ? results.startingBattery : results.chargeTarget) - legKm / results.fullRange * 100);
            const params = new URLSearchParams({ api: '1', origin: `${previous[1]},${previous[0]}`, destination: `${station.lat},${station.lng}`, travelmode: 'driving' });
            return <li key={station.id} className="rounded-xl border border-slate-200 border-l-4 border-l-emerald-500 p-4">
              <p className="font-semibold">Stop {index + 1}: {station.name}</p>
              <p className="text-sm text-gray-600">{station.address}</p>
              <p className="mt-2 text-sm">Approximately {legKm.toFixed(1)} km by road from the previous point · estimated arrival {arrival.toFixed(0)}% · {arrival >= results.chargeTarget ? `onward range assumes ${results.chargeTarget}%` : `charge to ${results.chargeTarget}%`}.</p>
              <p className="text-sm">Listed power: {candidate.powerKw ? `${candidate.powerKw} kW` : 'unknown'} · live availability unknown.</p>
              <a className="mt-2 inline-block text-green-700 underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?${params}`}>Directions for this leg</a>
            </li>;
          })}
          <li className="rounded-xl bg-slate-50 p-4">
            <MapPinned className="mr-2 inline h-4 w-4 text-emerald-700" aria-hidden="true" />
            Destination: approximately {results.plan.finalLegKm?.toFixed(1)} km by road from the last stop.
            {(() => {
              const station = results.plan!.stops[results.plan!.stops.length - 1].candidate.station;
              const params = new URLSearchParams({ api: '1', origin: `${station.lat},${station.lng}`, destination: `${results.destination[1]},${results.destination[0]}`, travelmode: 'driving' });
              return <a className="ml-2 text-green-700 underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?${params}`}>Directions to destination</a>;
            })()}
          </li>
        </ol>}
        {results.plan && results.plan.status !== 'complete' && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">A complete charging itinerary could not be verified{results.plan.status === 'limited' ? ' within the search limit' : ''}. This does not prove a route is impossible. Check charging options independently or split the trip.</p>}
        {results.planOmitted > 0 && <p className="text-sm text-amber-800">{results.planOmitted} matching stations were not checked for the itinerary because of the search limit.</p>}
        <h3 className="text-lg font-semibold">Potential first charging stops</h3>
        <p className="text-sm text-gray-600">Stations with a listed matching connector are searched within 10 km of the route. Up to 100 are checked by estimated driving distance from the starting place; the road route to a stop may differ from the original route. Actual range and road access can differ. Data may be incomplete; verify compatibility. Longer trips may need additional stops.</p>
        {results.omitted > 0 && <p className="text-sm text-amber-800">{results.omitted} additional stations were not checked because of the search limit.</p>}
        {results.unavailable > 0 && <p className="text-sm text-amber-800">Road distance was unavailable for {results.unavailable} stations; they are not shown.</p>}
        {!results.candidates.length && <p>No matching stations passed the estimated road-distance check. This does not mean none exist; connector or station data may be missing. Do not rely on this result to travel.</p>}
        {results.candidates.map(({ station, progressKm, distanceFromRouteKm, drivingDistanceKm, powerKw, vehiclePowerKw }) => {
          const vehicle = vehicleById(vehicleId);
          const effectivePower = powerKw && vehiclePowerKw ? Math.min(powerKw, vehiclePowerKw) : null;
          const minutes = vehicle && effectivePower ? Math.ceil(vehicle.batteryKwh * 0.6 / effectivePower * 60) : null;
          return <div key={station.id} className="rounded-lg border border-gray-200 p-4">
            <h4 className="font-semibold">{station.name}</h4><p className="text-sm text-gray-600">{station.address}</p>
            <p className="mt-2 text-sm">Approximately {drivingDistanceKm.toFixed(1)} km by road from start · near km {progressKm.toFixed(0)} of original route · {distanceFromRouteKm.toFixed(1)} km from route as the crow flies · {powerKw ? `${powerKw} kW listed` : 'Power unknown'}</p>
            <p className="text-sm">{minutes ? `Rough 20–80% charge: ${minutes} min at constant power; actual time may be longer.` : 'Charging time unavailable.'} Availability and live status unknown.</p>
            <div className="mt-3 flex flex-wrap gap-3">{station.lat !== null && station.lng !== null && <a className="text-green-700 underline" target="_blank" rel="noreferrer" href={tripDirectionsUrl(results.origin, results.destination, [station.lng, station.lat])}>Directions via station</a>}
              {session && <button type="button" className="text-green-700 underline" disabled={busy} onClick={() => void toggleFavorite(station)}>{favorites.some((f) => f.station_id === station.id) ? 'Remove favourite' : 'Save favourite'}</button>}</div>
          </div>;
        })}
      </section>}
      {session && <section className="grid gap-6 sm:grid-cols-2">
        <div className="rounded-xl bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold">Saved trips</h2>
          {saved.length === 0 && <p className="mt-2 text-sm text-gray-500">No saved trips yet.</p>}
          {saved.map((trip) => <div key={trip.id} className="mt-3 border-t pt-3 text-sm"><p>{trip.origin.label} → {trip.destination.label}</p>
            <button type="button" className="mr-4 mt-2 text-green-700 underline" onClick={() => { const available = vehicles.some((vehicle) => vehicle.id === trip.vehicle_id); setOrigin(trip.origin); setOriginText(trip.origin.label); setDestination(trip.destination); setDestinationText(trip.destination.label); setVehicleId(available ? trip.vehicle_id : ''); setBattery(trip.battery_pct); setResults(null); setError(null); setMessage(available ? null : 'The saved vehicle is no longer available. Choose a car or two-wheeler to plan this trip.'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Load</button>
            <button type="button" className="text-red-700 underline" onClick={() => void removeTrip(trip.id)}>Delete</button></div>)}</div>
        <div className="rounded-xl bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold">Favourite stations</h2>
          {favorites.length === 0 && <p className="mt-2 text-sm text-gray-500">No favourite stations yet.</p>}
          {favorites.map((favorite) => <div key={favorite.station_id} className="mt-3 border-t pt-3 text-sm"><p className="font-medium">{favorite.name}</p><p>{favorite.address}</p>
            <a className="mr-4 text-green-700 underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${favorite.latitude},${favorite.longitude}`}>Directions</a>
            <button type="button" className="text-red-700 underline" disabled={busy} onClick={() => void removeFavorite(favorite.station_id)}>Remove</button></div>)}</div>
      </section>}
    </div>
  </main>;
}
