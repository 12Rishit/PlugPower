import { useState, type FormEvent } from 'react';
import { vehicles, vehicleById, vehicleLabel } from '../data/vehicles';

export default function ProfileSetup({
  metadata,
  initialError,
  createProfile,
  signOut,
}: {
  metadata: Record<string, unknown>;
  initialError: string | null;
  createProfile: (input: { full_name: string; username: string; phone: string | null; vehicle_id: string | null }) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}) {
  const [fullName, setFullName] = useState(typeof metadata.full_name === 'string' ? metadata.full_name : '');
  const [username, setUsername] = useState(typeof metadata.username === 'string' ? metadata.username : '');
  const [phone, setPhone] = useState(typeof metadata.phone === 'string' ? metadata.phone : '');
  const [vehicleId, setVehicleId] = useState(typeof metadata.vehicle_id === 'string' ? metadata.vehicle_id : '');
  const legacyVehicle = vehicleById(vehicleId);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!fullName.trim() || !username.trim()) {
      setError('Enter your name and username.');
      return;
    }
    setBusy(true);
    setError(null);
    const result = await createProfile({
      full_name: fullName.trim(),
      username: username.trim(),
      phone: phone.trim() || null,
      vehicle_id: vehicleId || null,
    });
    setBusy(false);
    if (result.error) setError(result.error);
  };

  const inputClass = 'mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-green-600 focus:outline-none focus:ring-1 focus:ring-green-600';
  return (
    <div className="min-h-screen bg-gray-50 px-6 pb-12 pt-28">
      <div className="mx-auto max-w-lg rounded-lg bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold">Complete your profile</h2>
        {(error || initialError) && <p role="alert" className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{error || initialError}</p>}
        <form onSubmit={submit} className="mt-5 space-y-4">
          <label className="block text-sm font-medium">Full name<input className={inputClass} value={fullName} onChange={(event) => setFullName(event.target.value)} required /></label>
          <label className="block text-sm font-medium">Username<input className={inputClass} value={username} onChange={(event) => setUsername(event.target.value)} required /></label>
          <label className="block text-sm font-medium">Phone (optional)<input className={inputClass} value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
          <label className="block text-sm font-medium">Vehicle (optional)<select className={inputClass} value={vehicleId} onChange={(event) => setVehicleId(event.target.value)}><option value="">Choose your EV</option>{legacyVehicle?.type === 'rickshaw' && <option value={legacyVehicle.id} disabled>{vehicleLabel(legacyVehicle)} (previously saved)</option>}{vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicleLabel(vehicle)}</option>)}</select></label>
          <div className="flex items-center gap-4">
            <button disabled={busy} className="rounded-full bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">{busy ? 'Saving…' : 'Save profile'}</button>
            <button type="button" onClick={() => signOut()} className="text-sm text-gray-600 underline">Sign out</button>
          </div>
        </form>
      </div>
    </div>
  );
}
