import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plug, Loader2, AlertCircle, Check, Car, User as UserIcon, Lock, Mail, Phone, AtSign, Globe2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { vehicles, vehicleLabel, type Vehicle } from '../data/vehicles';

type Mode = 'signup' | 'signin';

const inputClass =
  'block w-full rounded-lg border-0 py-2.5 pl-10 pr-3 text-gray-900 ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-green-600';

const iconWrapper = 'pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3';

export default function AuthPage() {
  const { signUp, signIn } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('signup');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  // Sign-up form fields
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [vehicleId, setVehicleId] = useState('');

  const grouped = useMemo(() => {
    const g: Record<Vehicle['type'], Vehicle[]> = {
      car: [],
      scooter: [],
      bike: [],
      rickshaw: [],
    };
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

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'signup') {
      if (!fullName.trim()) return setError('Please enter your full name.');
      if (!username.trim()) return setError('Please choose a username.');
      if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Please enter a valid email address.');
      if (!/^\+?[0-9][0-9\s-]{6,16}$/.test(phone.trim()))
        return setError('Please enter a valid phone number with country code, e.g. +91 98765 43210.');
      if (password.length < 6) return setError('Your password must be at least 6 characters.');
      if (!vehicleId) return setError('Please select your vehicle so we can personalise your experience.');

      setBusy(true);
      const { error: err, confirmationRequired } = await signUp({
        email: email.trim(),
        password,
        fullName: fullName.trim(),
        username: username.trim(),
        phone: phone.trim(),
        vehicleId,
      });
      setBusy(false);
      if (err) {
        setError(err);
        return;
      }
      if (confirmationRequired) setDone(true);
      else navigate('/dashboard', { replace: true });
    } else {
      if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Please enter a valid email address.');
      if (!password) return setError('Please enter your password.');
      setBusy(true);
      const { error: err } = await signIn(email.trim(), password);
      setBusy(false);
      if (err) {
        setError(err);
        return;
      }
      navigate('/dashboard', { replace: true });
    }
  };

  if (done) {
    return (
      <div className="min-h-screen bg-gray-50 pt-24">
        <div className="mx-auto max-w-md px-6 py-16">
          <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
              <Check className="h-6 w-6 text-green-600" />
            </div>
            <h2 className="mt-4 text-xl font-semibold text-gray-900">
              Check your email
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              If your email can be registered, you will receive a confirmation link. Open it to finish signing in, then complete your profile if prompted.
            </p>
            <button type="button" onClick={() => { setDone(false); switchMode('signin'); }} className="mt-5 text-sm font-semibold text-green-700 hover:text-green-600">Go to sign in</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 via-white to-white pt-24">
      <div className="mx-auto max-w-6xl px-6 py-12 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:items-center">
          {/* Left: brand pitch */}
          <div className="hidden lg:block">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-600">
                <Plug className="h-6 w-6 text-white" />
              </div>
              <span className="text-2xl font-semibold text-gray-900">Plug & Power</span>
            </div>
            <h1 className="mt-8 text-4xl font-bold tracking-tight text-gray-900">
              One account.
              <br />
              Every charge, everywhere.
            </h1>
            <p className="mt-4 text-lg leading-8 text-gray-600">
              Built in India, made for the world. Track your charging, save
              favourite stations, and get range plans tuned to your exact
              vehicle — from Tata Nexon EV to Ather 450X.
            </p>
            <ul className="mt-8 space-y-3 text-sm text-gray-600">
              <li className="flex items-center gap-3">
                <Check className="h-5 w-5 text-green-600" />
                Personal dashboard with your charging history
              </li>
              <li className="flex items-center gap-3">
                <Check className="h-5 w-5 text-green-600" />
                Range calculator using your car's real battery and efficiency
              </li>
              <li className="flex items-center gap-3">
                <Check className="h-5 w-5 text-green-600" />
                Live charging stations across India and worldwide
              </li>
            </ul>
          </div>

          {/* Right: form card */}
          <div className="mx-auto w-full max-w-lg">
            <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-gray-100">
              <div className="flex items-center gap-3 lg:hidden">
                <Plug className="h-7 w-7 text-green-600" />
                <span className="text-lg font-semibold text-gray-900">Plug & Power</span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 rounded-full bg-gray-100 p-1">
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className={`rounded-full py-2 text-sm font-semibold transition ${
                    mode === 'signup' ? 'bg-white text-gray-900 shadow' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  Create account
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className={`rounded-full py-2 text-sm font-semibold transition ${
                    mode === 'signin' ? 'bg-white text-gray-900 shadow' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  Sign in
                </button>
              </div>

              {error && (
                <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                {mode === 'signup' ? (
                  <>
                    <div className="relative">
                      <div className={iconWrapper}>
                        <UserIcon className="h-4 w-4 text-gray-400" />
                      </div>
                      <input
                        type="text"
                        required
                        className={inputClass}
                        placeholder="Full name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </div>
                    <div className="relative">
                      <div className={iconWrapper}>
                        <AtSign className="h-4 w-4 text-gray-400" />
                      </div>
                      <input
                        type="text"
                        required
                        className={inputClass}
                        placeholder="Username (e.g. ananya.ev)"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                      />
                    </div>
                  </>
                ) : null}

                <div className="relative">
                  <div className={iconWrapper}>
                    <Mail className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    type="email"
                    required
                    className={inputClass}
                    placeholder="Email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                {mode === 'signup' && (
                  <div className="relative">
                    <div className={iconWrapper}>
                      <Phone className="h-4 w-4 text-gray-400" />
                    </div>
                    <input
                      type="tel"
                      className={inputClass}
                      placeholder="Phone (e.g. +91 98765 43210)"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                )}

                <div className="relative">
                  <div className={iconWrapper}>
                    <Lock className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    type="password"
                    required
                    className={inputClass}
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                {mode === 'signup' && (
                  <div>
                    <label className="mb-1.5 flex items-center gap-2 text-sm font-medium text-gray-900">
                      <Car className="h-4 w-4 text-gray-400" />
                      Select your vehicle
                    </label>
                    <select
                      value={vehicleId}
                      onChange={(e) => setVehicleId(e.target.value)}
                      className="block w-full rounded-lg border-0 py-2.5 pl-3 pr-10 text-gray-900 ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-green-600"
                    >
                      <option value="">Choose your EV…</option>
                      {(Object.keys(grouped) as Vehicle['type'][]).map((type) => (
                        <optgroup key={type} label={typeLabels[type]}>
                          {grouped[type].map((v) => (
                            <option key={v.id} value={v.id}>
                              {vehicleLabel(v)} — {v.rangeKm} km
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    <p className="mt-1.5 flex items-center gap-1 text-xs text-gray-400">
                      <Globe2 className="h-3 w-3" />
                      Global models supported — Indian line-up first
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-green-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-green-500 disabled:opacity-60"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  {mode === 'signup' ? 'Create my account' : 'Sign in'}
                </button>
              </form>

              <p className="mt-4 text-center text-xs text-gray-400">
                {mode === 'signup' ? (
                  <>
                    Already have an account?{' '}
                    <button type="button" onClick={() => switchMode('signin')} className="font-medium text-green-600 hover:text-green-500">
                      Sign in
                    </button>
                  </>
                ) : (
                  <>
                    New to Plug & Power?{' '}
                    <button type="button" onClick={() => switchMode('signup')} className="font-medium text-green-600 hover:text-green-500">
                      Create an account
                    </button>
                  </>
                )}
              </p>
            </div>
            <p className="mt-4 text-center text-xs text-gray-400">
              <Link to="/" className="hover:text-gray-500">Back to home</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
