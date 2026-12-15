import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import type { PostgrestSingleResponse } from '@supabase/supabase-js';
import { supabase } from '../context/AuthContext';
import { monthlyReport } from '../data/monthlyReport';

type ChargingSession = {
  id: string;
  station: string;
  session_date: string;
  duration_min: number;
  energy_kwh: number;
  cost_inr: number;
};

type BenefitStatus = 'applied' | 'approved' | 'received' | 'rejected';
type Benefit = {
  id: string;
  description: string;
  record_date: string;
  amount_inr: number;
  status: BenefitStatus;
};

const fieldClass = 'mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-green-600 focus:outline-none focus:ring-1 focus:ring-green-600';
const buttonClass = 'rounded-full bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60';
const money = (amount: number) => `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const statuses: BenefitStatus[] = ['applied', 'approved', 'received', 'rejected'];

export default function Tracking({ userId }: { userId: string }) {
  const [sessions, setSessions] = useState<ChargingSession[]>([]);
  const [benefits, setBenefits] = useState<Benefit[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadFailed(false);
    setError(null);
    setSessions([]);
    setBenefits([]);
    const load = async () => {
      const sessionRows: ChargingSession[] = [];
      const benefitRows: Benefit[] = [];
      let offset = 0;
      const pageSize = 500;
      let sessionsDone = false;
      let benefitsDone = false;
      while (!sessionsDone || !benefitsDone) {
        const [sessionResult, benefitResult]: [PostgrestSingleResponse<ChargingSession[]> | null, PostgrestSingleResponse<Benefit[]> | null] = await Promise.all([
          sessionsDone ? null : supabase.from('charging_sessions').select('id, station, session_date, duration_min, energy_kwh, cost_inr').eq('user_id', userId).order('session_date', { ascending: false }).order('id').range(offset, offset + pageSize - 1).returns<ChargingSession[]>(),
          benefitsDone ? null : supabase.from('fame_benefits').select('id, description, record_date, amount_inr, status').eq('user_id', userId).order('record_date', { ascending: false }).order('id').range(offset, offset + pageSize - 1).returns<Benefit[]>(),
        ]);
        if (!active) return;
        if (sessionResult?.error || benefitResult?.error) {
          console.error('Tracking data load failed', sessionResult?.error, benefitResult?.error);
          setError('Could not load tracking data. Please check the database setup and reload the page.');
          setLoadFailed(true);
          setLoading(false);
          return;
        }
        if (sessionResult) {
          sessionRows.push(...sessionResult.data);
          sessionsDone = sessionResult.data.length < pageSize;
        }
        if (benefitResult) {
          benefitRows.push(...benefitResult.data);
          benefitsDone = benefitResult.data.length < pageSize;
        }
        offset += pageSize;
      }
      if (!active) return;
      setSessions(sessionRows);
      setBenefits(benefitRows);
      setLoading(false);
    };
    void load();
    return () => { active = false; };
  }, [userId]);

  const monthly = useMemo(() => monthlyReport(sessions), [sessions]);

  const addSession = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const station = String(data.get('station') ?? '').trim();
    if (!station) { setError('Enter a station name.'); return; }
    setBusy(true);
    setError(null);
    const { data: row, error: insertError } = await supabase.from('charging_sessions').insert({
      user_id: userId,
      station,
      session_date: data.get('session_date'),
      duration_min: Number(data.get('duration_min')),
      energy_kwh: Number(data.get('energy_kwh')),
      cost_inr: Number(data.get('cost_inr')),
    }).select('id, station, session_date, duration_min, energy_kwh, cost_inr').single();
    setBusy(false);
    if (insertError) {
      console.error('Session save failed', insertError);
      setError('Could not save the charging session. Please check your entries and try again.');
      return;
    }
    setSessions((current) => [row as ChargingSession, ...current].sort((a, b) => b.session_date.localeCompare(a.session_date)));
    form.reset();
  };

  const addBenefit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const description = String(data.get('description') ?? '').trim();
    if (!description) { setError('Enter a benefit description.'); return; }
    setBusy(true);
    setError(null);
    const { data: row, error: insertError } = await supabase.from('fame_benefits').insert({
      user_id: userId,
      description,
      record_date: data.get('record_date'),
      amount_inr: Number(data.get('amount_inr')),
      status: data.get('status'),
    }).select('id, description, record_date, amount_inr, status').single();
    setBusy(false);
    if (insertError) {
      console.error('Benefit save failed', insertError);
      setError('Could not save the benefit. Please check your entries and try again.');
      return;
    }
    setBenefits((current) => [row as Benefit, ...current].sort((a, b) => b.record_date.localeCompare(a.record_date)));
    form.reset();
  };

  const changeStatus = async (id: string, status: BenefitStatus) => {
    setBusy(true);
    setError(null);
    const { data, error: updateError } = await supabase.from('fame_benefits').update({ status }).eq('user_id', userId).eq('id', id).select('id').single();
    setBusy(false);
    if (updateError || !data) {
      console.error('Benefit update failed', updateError);
      setError('Could not update the benefit status. Please try again.');
      return;
    }
    setBenefits((current) => current.map((benefit) => benefit.id === id ? { ...benefit, status } : benefit));
  };

  const remove = async (table: 'charging_sessions' | 'fame_benefits', id: string) => {
    if (!window.confirm('Delete this record?')) return;
    setBusy(true);
    setError(null);
    const { data, error: deleteError } = await supabase.from(table).delete().eq('user_id', userId).eq('id', id).select('id').single();
    setBusy(false);
    if (deleteError || !data) {
      console.error('Record deletion failed', deleteError);
      setError('Could not delete the record. Please try again.');
      return;
    }
    if (table === 'charging_sessions') setSessions((current) => current.filter((item) => item.id !== id));
    else setBenefits((current) => current.filter((item) => item.id !== id));
  };

  if (loading) return <div className="rounded-lg bg-white p-6"><Loader2 className="h-6 w-6 animate-spin text-green-600" aria-label="Loading tracking data" /></div>;
  if (loadFailed) return <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>;

  return (
    <div className="space-y-8">
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      <section id="usage" className="scroll-mt-24 rounded-lg bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900">Charging history &amp; monthly analytics</h3>
        <p className="mt-1 text-sm text-gray-500">Manually log your sessions. Reports are based only on your entries.</p>
        <form onSubmit={addSession} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Station<input className={fieldClass} name="station" maxLength={200} required /></label>
          <label className="text-sm font-medium">Date<input className={fieldClass} name="session_date" type="date" required /></label>
          <label className="text-sm font-medium">Duration (minutes)<input className={fieldClass} name="duration_min" type="number" min="1" max="10080" step="1" required /></label>
          <label className="text-sm font-medium">Energy (kWh)<input className={fieldClass} name="energy_kwh" type="number" min="0.01" max="99999999.99" step="0.01" required /></label>
          <label className="text-sm font-medium">Cost (₹)<input className={fieldClass} name="cost_inr" type="number" min="0" max="9999999999.99" step="0.01" required /></label>
          <div className="flex items-end"><button className={buttonClass} disabled={busy}>Add session</button></div>
        </form>
        <h4 className="mt-8 font-semibold">Monthly report</h4>
        {monthly.length === 0 ? <p className="mt-3 text-sm text-gray-500">No charging sessions recorded yet.</p> : (
          <div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm">
            <thead><tr className="border-b text-gray-500"><th className="p-2">Month</th><th className="p-2">Sessions</th><th className="p-2">Energy</th><th className="p-2">Time</th><th className="p-2">Spent</th></tr></thead>
            <tbody>{monthly.map(([month, total]) => <tr key={month} className="border-b"><td className="p-2">{month}</td><td className="p-2">{total.count}</td><td className="p-2">{total.energy.toFixed(2)} kWh</td><td className="p-2">{total.duration} min</td><td className="p-2">{money(total.cost)}</td></tr>)}</tbody>
          </table></div>
        )}
        {sessions.length > 0 && <><h4 className="mt-8 font-semibold">Recorded sessions</h4><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm">
          <thead><tr className="border-b text-gray-500"><th className="p-2">Date</th><th className="p-2">Station</th><th className="p-2">Duration</th><th className="p-2">Energy</th><th className="p-2">Cost</th><th className="p-2"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{sessions.map((item) => <tr key={item.id} className="border-b"><td className="whitespace-nowrap p-2">{item.session_date}</td><td className="p-2">{item.station}</td><td className="p-2">{item.duration_min} min</td><td className="p-2">{item.energy_kwh} kWh</td><td className="p-2">{money(Number(item.cost_inr))}</td><td className="p-2"><button type="button" disabled={busy} onClick={() => remove('charging_sessions', item.id)} aria-label={`Delete session at ${item.station} on ${item.session_date}`} className="text-red-700 underline disabled:opacity-60">Delete</button></td></tr>)}</tbody>
        </table></div></>}
      </section>

      <section id="benefits" className="scroll-mt-24 rounded-lg bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900">FAME II benefits tracker</h3>
        <p className="mt-1 text-sm text-gray-500">Record benefits you have applied for or received. Entries are self-reported; this does not verify eligibility, scheme status, or payments.</p>
        <form onSubmit={addBenefit} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Benefit description<input className={fieldClass} name="description" maxLength={200} required /></label>
          <label className="text-sm font-medium">Record date<input className={fieldClass} name="record_date" type="date" required /></label>
          <label className="text-sm font-medium">Amount (₹)<input className={fieldClass} name="amount_inr" type="number" min="0" max="9999999999.99" step="0.01" required /></label>
          <label className="text-sm font-medium">Status<select className={fieldClass} name="status">{statuses.map((status) => <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}</select></label>
          <div><button className={buttonClass} disabled={busy}>Add benefit</button></div>
        </form>
        <p className="mt-6 text-sm font-medium">Recorded as received: {money(benefits.filter((b) => b.status === 'received').reduce((sum, b) => sum + Number(b.amount_inr), 0))}</p>
        {benefits.length === 0 ? <p className="mt-3 text-sm text-gray-500">No benefits recorded yet.</p> : <div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm">
          <thead><tr className="border-b text-gray-500"><th className="p-2">Date</th><th className="p-2">Description</th><th className="p-2">Amount</th><th className="p-2">Status</th><th className="p-2"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{benefits.map((item) => <tr key={item.id} className="border-b"><td className="whitespace-nowrap p-2">{item.record_date}</td><td className="p-2">{item.description}</td><td className="p-2">{money(Number(item.amount_inr))}</td><td className="p-2"><select aria-label={`Status for ${item.description}`} value={item.status} disabled={busy} onChange={(event) => changeStatus(item.id, event.target.value as BenefitStatus)} className="rounded border border-gray-300 p-1">{statuses.map((status) => <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}</select></td><td className="p-2"><button type="button" disabled={busy} onClick={() => remove('fame_benefits', item.id)} aria-label={`Delete benefit ${item.description}`} className="text-red-700 underline disabled:opacity-60">Delete</button></td></tr>)}</tbody>
        </table></div>}
      </section>
    </div>
  );
}
