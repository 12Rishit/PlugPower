import test from 'node:test';
import assert from 'node:assert/strict';
import { monthlyReport } from '../src/data/monthlyReport.ts';

test('groups charging sessions by month, sums values, and sorts newest first', () => {
  assert.deepEqual(monthlyReport([
    { session_date: '2026-11-30', duration_min: 30, energy_kwh: 10, cost_inr: 100 },
    { session_date: '2026-12-01', duration_min: 20, energy_kwh: 4.25, cost_inr: 60 },
    { session_date: '2026-12-31', duration_min: 40, energy_kwh: 5.75, cost_inr: 85 },
  ]), [
    ['2026-12', { count: 2, energy: 10, duration: 60, cost: 145 }],
    ['2026-11', { count: 1, energy: 10, duration: 30, cost: 100 }],
  ]);
});

test('returns no months for an empty history', () => {
  assert.deepEqual(monthlyReport([]), []);
});
