import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Battery,
  MapPin,
  User,
  LogOut,
  Loader2,
  Car,
  Pencil,
  Check,
  X,
  Gauge,
  PlugZap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { vehicles, vehicleById, vehicleLabel } from '../data/vehicles';
import Tracking from '../components/Tracking';
import ProfileSetup from '../components/ProfileSetup';

export default function UserDashboard() {
  const { session, profile, loading, profileLoading, profileError, signOut, createProfile, updateProfile } = useAuth();
  const [editingVehicle, setEditingVehicle] = useState(false);
  const [newVehicleId, setNewVehicleId] = useState('');
  const [savingVehicle, setSavingVehicle] = useState(false);
  const [vehicleError, setVehicleError] = useState<string | null>(null);

  if (loading || (session && profileLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 pt-16">
        <Loader2 className="h-8 w-8 animate-spin text-green-600" />
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (!profile) {
    return <ProfileSetup
      metadata={session.user.user_metadata}
      initialError={profileError}
      createProfile={createProfile}
      signOut={signOut}
    />;
  }

  const vehicle = vehicleById(profile?.vehicle_id);
  const firstName = profile?.full_name?.split(' ')[0] ?? 'there';

  const saveVehicle = async () => {
    if (!newVehicleId) return;
    setSavingVehicle(true);
    setVehicleError(null);
    const { error } = await updateProfile({ vehicle_id: newVehicleId });
    setSavingVehicle(false);
    if (error) {
      setVehicleError(error);
      return;
    }

    setEditingVehicle(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Profile header */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-600">
                <User className="h-6 w-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  Welcome back, {firstName}!
                </h2>
                <p className="text-sm text-gray-500">{session.user.email}</p>
              </div>
            </div>
            <button
              onClick={() => signOut()}
              className="inline-flex items-center gap-2 self-start rounded-full px-4 py-2 text-sm font-medium text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Main column */}
          <div className="space-y-8 lg:col-span-2">
            {/* My vehicle */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
                  <Car className="h-5 w-5 text-green-600" />
                  My Vehicle
                </h3>
                {!editingVehicle && (
                  <button
                    onClick={() => {
                      setNewVehicleId(vehicles.some((v) => v.id === profile?.vehicle_id) ? profile?.vehicle_id ?? '' : '');
                      setEditingVehicle(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-gray-200"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Change
                  </button>
                )}
              </div>
              {editingVehicle ? (
                <div className="mt-4 space-y-3">
                  <select
                    value={newVehicleId}
                    onChange={(e) => setNewVehicleId(e.target.value)}
                    className="block w-full rounded-lg border-0 py-2.5 pl-3 pr-10 text-gray-900 ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-green-600"
                  >
                    <option value="">Choose your EV…</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {vehicleLabel(v)} — {v.rangeKm} km
                      </option>
                    ))}
                  </select>
                  {vehicle?.type === 'rickshaw' && !newVehicleId && <p className="text-sm text-gray-500">Choose a car or two-wheeler to replace your previously saved vehicle.</p>}
                  {vehicleError && <p className="text-sm text-red-600">{vehicleError}</p>}
                  <div className="flex gap-2">
                    <button
                      onClick={saveVehicle}
                      disabled={savingVehicle || !newVehicleId}
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                    >
                      {savingVehicle ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                      Save
                    </button>
                    <button
                      onClick={() => setEditingVehicle(false)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
                    >
                      <X className="h-4 w-4" />
                      Cancel
                    </button>
                  </div>
                </div>
              ) : vehicle ? (
                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="rounded-lg bg-gray-50 p-4">
                    <p className="text-xs font-medium text-gray-500">Model</p>
                    <p className="mt-1 text-sm font-semibold text-gray-900">{vehicleLabel(vehicle)}</p>
                  </div>
                  <div className="rounded-lg bg-gray-50 p-4">
                    <p className="flex items-center gap-1 text-xs font-medium text-gray-500">
                      <Battery className="h-3 w-3" /> Battery
                    </p>
                    <p className="mt-1 text-sm font-semibold text-gray-900">{vehicle.batteryKwh} kWh</p>
                  </div>
                  <div className="rounded-lg bg-gray-50 p-4">
                    <p className="flex items-center gap-1 text-xs font-medium text-gray-500">
                      <Gauge className="h-3 w-3" /> Full range
                    </p>
                    <p className="mt-1 text-sm font-semibold text-gray-900">{vehicle.rangeKm} km</p>
                  </div>
                  <div className="rounded-lg bg-gray-50 p-4">
                    <p className="flex items-center gap-1 text-xs font-medium text-gray-500">
                      <PlugZap className="h-3 w-3" /> Fast charge
                    </p>
                    <p className="mt-1 text-sm font-semibold text-gray-900">
                      {vehicle.chargeKwDc !== null && vehicle.chargeKwDc > 0 ? `${vehicle.chargeKwDc} kW DC` : vehicle.chargeKwAc !== null && vehicle.chargeKwAc > 0 ? `${vehicle.chargeKwAc} kW AC` : 'Unknown'}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-sm text-gray-500">
                  No vehicle selected yet. Pick yours to personalise range estimates.
                </p>
              )}
            </div>

            <Tracking key={session.user.id} userId={session.user.id} />
          </div>

          {/* Sidebar */}
          <div className="space-y-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="mb-4 text-lg font-semibold text-gray-900">Account Details</h3>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-gray-500">Name</dt>
                  <dd className="font-medium text-gray-900">{profile?.full_name ?? '—'}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-gray-500">Username</dt>
                  <dd className="font-medium text-gray-900">@{profile?.username ?? '—'}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-gray-500">Phone</dt>
                  <dd className="font-medium text-gray-900">{profile?.phone ?? '—'}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-gray-500">Vehicle</dt>
                  <dd className="font-medium text-gray-900">{vehicle ? vehicleLabel(vehicle) : '—'}</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-lg bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-lg font-semibold text-gray-900">Quick Links</h3>
              <div className="space-y-2 text-sm">
                <a href="/stations" className="flex items-center gap-2 rounded-lg px-3 py-2 text-gray-700 transition hover:bg-gray-50">
                  <MapPin className="h-4 w-4 text-green-600" />
                  Find charging stations
                </a>
                <a href="/calculator" className="flex items-center gap-2 rounded-lg px-3 py-2 text-gray-700 transition hover:bg-gray-50">
                  <Battery className="h-4 w-4 text-green-600" />
                  Plan a trip with range calculator
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
