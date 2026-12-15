import { useMemo, useState } from 'react';
import { Battery, AlertTriangle, Check, Zap, ThermometerSun, CloudRain, Car, Gauge, IndianRupee, Clock } from 'lucide-react';
import { vehicles, vehicleById, vehicleLabel, type Vehicle } from '../data/vehicles';

type Weather = 'normal' | 'hot' | 'rainy' | 'cold';
type Traffic = 'light' | 'moderate' | 'heavy';

const weatherFactors: Record<Weather, { factor: number; label: string }> = {
  normal: { factor: 1, label: 'Normal' },
  hot: { factor: 0.88, label: 'Hot (35°C+)' },
  rainy: { factor: 0.92, label: 'Rainy' },
  cold: { factor: 0.85, label: 'Cold (below 10°C)' },
};

const trafficFactors: Record<Traffic, number> = { light: 1, moderate: 0.92, heavy: 0.85 };
const AC_FACTOR = 0.95;

const DEFAULT_PUBLIC_PRICE_INR = '18';

const inputClass =
  'mt-2 block min-h-12 w-full min-w-0 rounded-xl border-0 py-3 pl-3 pr-10 text-gray-900 ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-green-600';

type Result = {
  vehicle: Vehicle;
  batteryPct: number;
  weather: Weather;
  traffic: Traffic;
  acOn: boolean;
  tripKm: number | null;
  rangeKm: number;
  fullChargeCostPublic: number;
  publicPrice: number;
  chargeTimeDcMin: number | null;
};

export default function BatteryCalculator() {
  const [vehicleId, setVehicleId] = useState('');
  const [batteryPct, setBatteryPct] = useState(80);
  const [weather, setWeather] = useState<Weather>('normal');
  const [traffic, setTraffic] = useState<Traffic>('moderate');
  const [acOn, setAcOn] = useState(true);
  const [tripDistance, setTripDistance] = useState('');
  const [publicPrice, setPublicPrice] = useState(DEFAULT_PUBLIC_PRICE_INR);
  const [result, setResult] = useState<Result | null>(null);
  const price = Number(publicPrice);
  const selectedVehicle = vehicleById(vehicleId);
  const validPrice = publicPrice.trim() !== '' && Number.isFinite(price) && price >= 0 &&
    (!selectedVehicle || Number.isFinite(price * selectedVehicle.batteryKwh));

  const grouped = useMemo(() => {
    const g: Record<Vehicle['type'], Vehicle[]> = { car: [], scooter: [], bike: [], rickshaw: [] };
    for (const v of vehicles) g[v.type].push(v);
    for (const key of Object.keys(g) as Vehicle['type'][]) {
      g[key].sort((a, b) => vehicleLabel(a).localeCompare(vehicleLabel(b)));
    }
    return g;
  }, []);

  const typeLabels: Record<Vehicle['type'], string> = {
    car: 'Cars',
    scooter: 'Scooters',
    bike: 'Bikes',
    rickshaw: 'Auto Rickshaws',
  };

  const calculate = () => {
    const vehicle = selectedVehicle;
    if (!vehicle || !validPrice) return;

    const wf = weatherFactors[weather].factor;
    const rangeKm = vehicle.rangeKm * (batteryPct / 100) * wf * trafficFactors[traffic] *
      (acOn && vehicle.type === 'car' ? AC_FACTOR : 1);

    const fullChargeCostPublic = Math.round(vehicle.batteryKwh * price);
    const chargeTimeDcMin =
      vehicle.chargeKwDc !== null && vehicle.chargeKwDc > 0
        ? Math.round(((vehicle.batteryKwh * 0.8) / vehicle.chargeKwDc) * 60) // 0–80% on DC
        : null;

    setResult({ vehicle, batteryPct, weather, traffic, acOn, tripKm: tripDistance === '' ? null : Number(tripDistance), rangeKm, fullChargeCostPublic, publicPrice: price, chargeTimeDcMin });
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Know before you go</p>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            EV Range Calculator
          </h2>
          <p className="mt-4 text-lg leading-8 text-gray-600">
            Built on India's EV line-up — cars, scooters and bikes — with
            battery sizes, an editable public charging price,
            and selected traffic and weather conditions. Works for global models too.
          </p>
          <p className="mt-3 text-sm text-gray-600">The vehicle list is incomplete. Verify your exact variant and charging details before travelling.</p>
        </div>

        <div className="mt-10 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          {/* Inputs */}
          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <div className="space-y-6">
              <div><h3 className="text-lg font-bold text-slate-900">Your vehicle</h3><p className="mt-1 text-sm text-slate-500">Start with your vehicle and current battery level.</p></div>
              <div>
                <label htmlFor="vehicle" className="flex items-center gap-2 text-sm font-medium text-gray-900">
                  <Car className="h-4 w-4 text-gray-400" />
                  Select your vehicle
                </label>
                <select id="vehicle" value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} className={inputClass}>
                  <option value="">Choose a vehicle…</option>
                  {(Object.keys(grouped) as Vehicle['type'][]).filter((type) => grouped[type].length > 0).map((type) => (
                    <optgroup key={type} label={typeLabels[type]}>
                      {grouped[type].map((v) => (
                        <option key={v.id} value={v.id}>
                          {vehicleLabel(v)} — {v.batteryKwh} kWh, {v.rangeKm} km
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="battery" className="block text-sm font-medium text-gray-900">
                  Current battery level
                </label>
                <div className="mt-3 flex items-center gap-4">
                  <Battery
                    className={`h-6 w-6 shrink-0 ${
                      batteryPct > 60 ? 'text-green-600' : batteryPct > 20 ? 'text-yellow-500' : 'text-red-500'
                    }`}
                  />
                  <input
                    type="range"
                    id="battery"
                    min="5"
                    max="100"
                    value={batteryPct}
                    onChange={(e) => setBatteryPct(Number(e.target.value))}
                    className="h-2 flex-1 cursor-pointer appearance-none rounded-lg bg-gray-200 accent-green-600"
                  />
                  <span className="w-12 text-right text-sm font-semibold text-gray-900">{batteryPct}%</span>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-6">
                <h3 className="mb-4 text-lg font-bold text-slate-900">Driving conditions</h3>
                <span className="block text-sm font-medium text-gray-900">Weather conditions</span>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {(
                    [
                      { id: 'normal', icon: Zap },
                      { id: 'hot', icon: ThermometerSun },
                      { id: 'rainy', icon: CloudRain },
                      { id: 'cold', icon: AlertTriangle },
                    ] as { id: Weather; icon: typeof Zap }[]
                  ).map(({ id, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={weather === id}
                      onClick={() => setWeather(id)}
                      className={`flex flex-col items-center gap-1.5 rounded-lg border p-3 text-xs font-medium transition sm:text-sm ${
                        weather === id
                          ? 'border-green-600 bg-green-50 text-green-700'
                          : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      {weatherFactors[id].label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="traffic" className="block text-sm font-medium text-gray-900">Traffic conditions</label>
                <select id="traffic" value={traffic} onChange={(e) => setTraffic(e.target.value as Traffic)} className={inputClass}>
                  <option value="light">Light</option>
                  <option value="moderate">Moderate</option>
                  <option value="heavy">Heavy / stop-and-go</option>
                </select>
              </div>

              <div>
                <label htmlFor="trip-distance" className="block text-sm font-medium text-gray-900">Trip distance in km (optional)</label>
                <input id="trip-distance" type="number" min="0" step="any" value={tripDistance} onChange={(e) => setTripDistance(e.target.value)} className={inputClass} />
              </div>

              <div className="border-t border-slate-100 pt-6">
                <h3 className="mb-4 text-lg font-bold text-slate-900">Charging estimate</h3>
                <label htmlFor="public-price" className="block text-sm font-medium text-gray-900">Public charging price (₹/kWh)</label>
                <input id="public-price" type="number" min="0" step="any" value={publicPrice}
                  onChange={(e) => setPublicPrice(e.target.value)} aria-invalid={!validPrice} aria-describedby="public-price-help"
                  className={inputClass} />
                <p id="public-price-help" className="mt-2 text-xs text-gray-500">₹18/kWh is an example estimate, not a live or location-specific price. Enter the station's price if known. Fees and charging losses are not included.</p>
                {!validPrice && <p role="alert" className="mt-1 text-sm text-red-700">Enter a valid non-negative price.</p>}
              </div>

              {vehicleById(vehicleId)?.type === 'car' && (
                <label className="flex items-center gap-3 text-sm text-gray-900">
                  <input
                    type="checkbox"
                    checked={acOn}
                    onChange={(e) => setAcOn(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-600"
                  />
                  Air conditioning on
                </label>
              )}

              <button
                onClick={calculate}
                disabled={!vehicleId || !validPrice || (tripDistance !== '' && (!Number.isFinite(Number(tripDistance)) || Number(tripDistance) < 0))}
                className="w-full rounded-full bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Calculate range
              </button>
            </div>
          </div>

          {/* Results */}
          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Your estimate</p>
            <h3 className="mt-2 text-xl font-bold text-gray-900">Results</h3>
            {result && <p className="mt-1 text-xs text-gray-500">Results use the inputs from the last calculation.</p>}

            {result ? (
              <div className="mt-6 space-y-5">
                <div className="rounded-xl bg-gradient-to-br from-green-50 to-emerald-100 p-6 text-center">
                  <p className="text-sm font-medium text-green-700">Estimated range from {result.batteryPct}%</p>
                  <p className="mt-2 text-5xl font-bold text-green-800">{Math.round(result.rangeKm)} km</p>
                  <p className="mt-2 text-xs text-green-600">
                    {vehicleLabel(result.vehicle)} · {weatherFactors[result.weather].label}
                    {' conditions'} · {result.traffic} traffic
                    {result.vehicle.type === 'car' ? (result.acOn ? ' · AC on' : ' · AC off') : ''}
                  </p>
                  <p className="mt-2 text-xs text-green-700">Approximate only: actual range varies with speed, terrain, battery health and driving. Allow a safety margin.</p>
                  {result.tripKm !== null && <p className="mt-3 text-sm font-medium">{result.tripKm <= result.rangeKm ? 'Trip distance is within the estimated range; allow a reserve.' : 'Trip distance exceeds the estimated range; plan a charging stop.'}</p>}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 sm:col-span-2">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                      <IndianRupee className="h-3.5 w-3.5" /> Estimated public charging cost
                    </p>
                    <p className="mt-2 break-all text-3xl font-bold text-emerald-900">₹{result.fullChargeCostPublic}</p>
                    <p className="mt-1 text-xs text-emerald-800">0–100% at ₹{result.publicPrice}/kWh; excludes fees and losses.</p>
                  </div>
                  <div className="rounded-lg border border-gray-100 p-4">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                      <Gauge className="h-3.5 w-3.5" /> Battery capacity
                    </p>
                    <p className="mt-1 text-xl font-semibold text-gray-900">{result.vehicle.batteryKwh} kWh</p>
                    <p className="text-xs text-gray-400">{result.vehicle.connector} connector</p>
                  </div>
                  <div className="rounded-lg border border-gray-100 p-4">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                      <Clock className="h-3.5 w-3.5" /> DC fast charge 0–80%
                    </p>
                    <p className="mt-1 text-xl font-semibold text-gray-900">
                      {result.chargeTimeDcMin !== null ? `${result.chargeTimeDcMin} min` : result.vehicle.chargeKwDc === 0 ? 'AC only' : 'Unknown'}
                    </p>
                    <p className="text-xs text-gray-400">
                      {result.vehicle.chargeKwDc === null ? 'DC charging details unavailable' : result.vehicle.chargeKwDc > 0 ? `${result.vehicle.chargeKwDc} kW peak` : 'No DC charging'}
                    </p>
                  </div>
                </div>

                {result.rangeKm < 40 && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    Range below 40 km — plan a charge stop soon.
                  </div>
                )}
                {result.rangeKm >= 40 && (
                  <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                    <Check className="mt-0.5 h-4 w-4 shrink-0" />
                    Compare stations on the Charging Stations page and allow a reserve when planning top-ups.
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-64 flex-col items-center justify-center py-12 text-center text-gray-400">
                <Gauge className="h-10 w-10" />
                <p className="mt-3 max-w-xs text-sm">
                  Pick your vehicle and battery level, then calculate to see your
                  real-world range and charging costs.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
