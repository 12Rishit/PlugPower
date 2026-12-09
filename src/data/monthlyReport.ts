export type ReportSession = {
  session_date: string;
  duration_min: number;
  energy_kwh: number;
  cost_inr: number;
};

export function monthlyReport(sessions: ReportSession[]) {
  const totals = new Map<string, { count: number; energy: number; duration: number; cost: number }>();
  for (const session of sessions) {
    const month = session.session_date.slice(0, 7);
    const total = totals.get(month) ?? { count: 0, energy: 0, duration: 0, cost: 0 };
    total.count += 1;
    total.energy += Number(session.energy_kwh);
    total.duration += session.duration_min;
    total.cost += Number(session.cost_inr);
    totals.set(month, total);
  }
  return [...totals.entries()].sort(([a], [b]) => b.localeCompare(a));
}
