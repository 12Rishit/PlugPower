import test from 'node:test';
import assert from 'node:assert/strict';
import { distanceKm, matrixDistances, planChargingStops, projectStations, routeSamples, tripDirectionsUrl } from '../src/data/tripPlanner.ts';
import { vehicles, vehicleById } from '../src/data/vehicles.ts';

const vehicle = { connector: 'CCS2', chargeKwAc: 7.2, chargeKwDc: 50 };
const route = [[77, 12], [77.5, 12]];
const station = (id, lng, type, status = 'unknown') => ({
  id, name: `Station ${id}`, address: '', lat: 12, lng,
  statusType: status, connections: [{ type, powerKw: 50 }],
});

test('excludes auto-rickshaws from choices while preserving saved vehicle lookups', () => {
  assert.ok(vehicles.every((item) => item.type !== 'rickshaw'));
  assert.equal(vehicleById('mahindra-treo')?.name, 'Treo Zor');
  assert.equal(vehicleById('piaggio-ape-e')?.name, 'Ape E-Xtra');
  assert.equal(vehicleById('yatri-e-p1')?.name, 'E-P1');
});

test('matches CCS2 vehicles to Type 2 AC and uses the matching connection power', () => {
  const stations = [
    { ...station(1, 77.2, 'Type 2 (Socket Only)'), connections: [{ type: 'Type 2 (Socket Only)', powerKw: 22 }] },
    { ...station(2, 77.3, 'CCS (Type 2)'), connections: [
      { type: 'Type 2', powerKw: 22 }, { type: 'CCS (Type 2)', powerKw: 50 },
    ] },
  ];
  const result = projectStations(route, stations, vehicle);
  assert.deepEqual(result.map((candidate) => [candidate.powerKw, candidate.vehiclePowerKw]), [[22, 7.2], [50, 50]]);
  assert.deepEqual(projectStations(route, [station(3, 77.2, 'CCS (Type 2)')], { ...vehicle, connector: 'Type 2' }), []);
});

test('does not invent vehicle charging power when it is unknown', () => {
  const result = projectStations(route, [station(1, 77.2, 'CCS (Type 2)')], { ...vehicle, chargeKwDc: null });
  assert.equal(result[0].vehiclePowerKw, null);
  assert.deepEqual(projectStations(route, [station(1, 77.2, 'CCS (Type 2)')], { ...vehicle, connector: 'Unknown' }), []);
});

test('reads road distance and treats unavailable routes separately', () => {
  const candidates = projectStations(route, [station(1, 77.2, 'CCS Type 2'), station(2, 77.3, 'CCS Type 2')], vehicle);
  const result = matrixDistances({
    distances: [[45, null]], sources: [{ location: route[0] }],
    destinations: [{ location: [77.2, 12] }, null],
  }, route[0], candidates);
  assert.deepEqual(result, [45, null]);
  assert.throws(() => matrixDistances({ distances: [[1]] }, route[0], candidates), /Unexpected road-distance/);
});

test('directions include the selected origin, destination, and charger waypoint', () => {
  const params = new URL(tripDirectionsUrl([77, 12], [78, 13], [77.5, 12.5])).searchParams;
  assert.equal(params.get('origin'), '12,77');
  assert.equal(params.get('destination'), '13,78');
  assert.equal(params.get('waypoints'), '12.5,77.5');
});

test('samples route geometry rather than just its endpoints', () => {
  const points = routeSamples(route, 20);
  assert.ok(points.length >= 4);
  assert.ok(distanceKm(points[0], points[1]) <= 20.1);
  assert.deepEqual(points.at(-1), route.at(-1));
});

test('only includes nearby stations with a matching connector', () => {
  const stations = [
    station(1, 77.2, 'CCS (Type 2)'),
    station(2, 77.3, 'CCS (Type 1)'),
    station(3, 77.4, 'CCS (Type 2)', 'not-operational'),
    { ...station(4, 77.2, 'CCS (Type 2)'), lat: 15 },
    { ...station(5, 77.2, 'CCS (Type 2)'), connections: undefined },
  ];
  const result = projectStations(route, stations, vehicle);
  assert.deepEqual(result.map((candidate) => candidate.station.id), [1]);
  assert.ok(result[0].progressKm > 20);
  assert.ok(result[0].distanceFromRouteKm < 0.1);
});

test('finds a multi-stop chain using road distances and the chosen charge target', async () => {
  const candidates = projectStations([[77, 12], [80, 12]], [
    station(1, 77.5, 'CCS (Type 2)'),
    station(2, 78, 'CCS (Type 2)'),
    station(3, 78.5, 'CCS (Type 2)'),
  ], vehicle);
  const first = [{ ...candidates[0], drivingDistanceKm: 70 }];
  const calls = [];
  const lookup = async (origin, targets) => {
    calls.push(targets.length);
    return targets.map(({ station: target }) =>
      target.id === -1 ? (origin[0] === 78.5 ? 70 : 200) :
      target.lng - origin[0] <= 0.5 ? 70 : 150);
  };
  const plan = await planChargingStops(first, candidates, [80, 12], 100, 10, lookup);
  assert.equal(plan.status, 'complete');
  assert.deepEqual(plan.stops.map(({ candidate }) => candidate.station.id), [1, 2, 3]);
  assert.equal(plan.finalLegKm, 70);
  assert.ok(calls.every((count) => count <= 25));
  assert.equal((await planChargingStops(first, candidates, [80, 12], 75, 10, lookup)).status, 'incomplete');
});

test('does not claim a route if road distances are unavailable or invalid', async () => {
  const candidates = projectStations([[77, 12], [78, 12]], [station(1, 77.5, 'CCS (Type 2)')], vehicle);
  const first = [{ ...candidates[0], drivingDistanceKm: 50 }];
  assert.equal((await planChargingStops(first, candidates, [78, 12], 100, 10, async () => [null])).status, 'incomplete');
  await assert.rejects(planChargingStops(first, candidates, [78, 12], 100, 10, async () => []), /Unexpected road-distance/);
  await assert.rejects(planChargingStops(first, candidates, [78, 12], 100, 10, async () => [-1]), /Unexpected road-distance/);
});

test('enforces the reserve exactly and reports bounded searches', async () => {
  const candidates = projectStations([[77, 12], [80, 12]], [station(1, 77.5, 'CCS (Type 2)')], vehicle);
  const first = [{ ...candidates[0], drivingDistanceKm: 50 }];
  assert.equal((await planChargingStops(first, candidates, [80, 12], 100, 10, async () => [90])).status, 'complete');
  assert.equal((await planChargingStops(first, candidates, [80, 12], 100, 10, async () => [90.01])).status, 'incomplete');
  const many = Array.from({ length: 13 }, (_, i) => ({
    ...first[0], station: { ...first[0].station, id: i + 1 },
  }));
  assert.equal((await planChargingStops(many, [], [80, 12], 100, 10, async () => [null])).status, 'limited');
});
