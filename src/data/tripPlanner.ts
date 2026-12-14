import type { Vehicle } from './vehicles';

export type Coordinate = [number, number];
export type RouteStation = {
  id: number;
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  statusType: 'operational' | 'not-operational' | 'unknown';
  connections?: { type: string | null; powerKw: number | null }[];
};
export type Candidate = {
  station: RouteStation;
  progressKm: number;
  distanceFromRouteKm: number;
  drivingDistanceKm: number;
  powerKw: number | null;
  vehiclePowerKw: number | null;
};

const earthKm = 6371;
const radians = (degrees: number) => degrees * Math.PI / 180;

export function distanceKm(a: Coordinate, b: Coordinate): number {
  const lat = radians(b[1] - a[1]);
  const lon = radians(b[0] - a[0]);
  const h = Math.sin(lat / 2) ** 2 + Math.cos(radians(a[1])) *
    Math.cos(radians(b[1])) * Math.sin(lon / 2) ** 2;
  return earthKm * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function routeSamples(route: Coordinate[], spacingKm = 20): Coordinate[] {
  if (route.length < 2) return [];
  const points: Coordinate[] = [route[0]];
  let next = spacingKm;
  let travelled = 0;
  for (let i = 1; i < route.length; i++) {
    const start = route[i - 1];
    const end = route[i];
    const length = distanceKm(start, end);
    while (length > 0 && travelled + length >= next) {
      const ratio = (next - travelled) / length;
      points.push([start[0] + (end[0] - start[0]) * ratio, start[1] + (end[1] - start[1]) * ratio]);
      next += spacingKm;
    }
    travelled += length;
  }
  points.push(route[route.length - 1]);
  return points;
}

export function tripDirectionsUrl(origin: Coordinate, destination: Coordinate, stop: Coordinate): string {
  const latLng = ([lng, lat]: Coordinate) => `${lat},${lng}`;
  const params = new URLSearchParams({
    api: '1', origin: latLng(origin), destination: latLng(destination), waypoints: latLng(stop), travelmode: 'driving',
  });
  return `https://www.google.com/maps/dir/?${params}`;
}

function connectorKind(vehicleConnector: string, stationConnector: string): 'ac' | 'dc' | null {
  const type = stationConnector.toLowerCase().replace(/[^a-z0-9]/g, '');
  const ccs = type.includes('ccs') || type.includes('combo');
  if (vehicleConnector === 'CCS2' && ccs && type.includes('2')) return 'dc';
  if ((vehicleConnector === 'CCS2' || vehicleConnector === 'Type 2') && type.includes('type2') && !ccs) return 'ac';
  if (vehicleConnector === 'Ather Grid' && type.includes('ather')) return 'ac';
  return null;
}

export type ProjectedCandidate = Omit<Candidate, 'drivingDistanceKm'>;

export function matrixDistances(value: unknown, origin: Coordinate, candidates: ProjectedCandidate[]): (number | null)[] {
  if (!value || typeof value !== 'object' || !('distances' in value) || !Array.isArray(value.distances) ||
    !Array.isArray(value.distances[0]) || value.distances[0].length !== candidates.length ||
    !('sources' in value) || !Array.isArray(value.sources) ||
    !('destinations' in value) || !Array.isArray(value.destinations) || value.destinations.length !== candidates.length) {
    throw new Error('Unexpected road-distance response.');
  }
  const coordinate = (location: unknown): Coordinate => {
    if (!Array.isArray(location) || location.length !== 2 ||
      !location.every((n) => typeof n === 'number' && Number.isFinite(n))) throw new Error('Unexpected road-distance response.');
    return [location[0], location[1]];
  };
  const sourceOffset = distanceKm(origin, coordinate(value.sources[0]?.location));
  const destinations = value.destinations;
  return value.distances[0].map((distance: unknown, i: number) => {
    if (distance === null) return null;
    if (typeof distance !== 'number' || !Number.isFinite(distance) || distance < 0) throw new Error('Unexpected road-distance response.');
    const station = candidates[i].station;
    if (station.lng === null || station.lat === null) throw new Error('Station coordinates are missing.');
    return distance + sourceOffset + distanceKm([station.lng, station.lat], coordinate(destinations[i]?.location));
  });
}

export function projectStations(route: Coordinate[], stations: RouteStation[], vehicle: Vehicle): ProjectedCandidate[] {
  if (route.length < 2) return [];
  const lengths = route.slice(1).map((point, i) => distanceKm(route[i], point));
  const candidates: ProjectedCandidate[] = [];
  for (const station of stations) {
    if (typeof station.lat !== 'number' || !Number.isFinite(station.lat) ||
      typeof station.lng !== 'number' || !Number.isFinite(station.lng) ||
      station.statusType === 'not-operational') continue;
    const connections = Array.isArray(station.connections)
      ? station.connections.flatMap((c) => {
        const kind = typeof c.type === 'string' ? connectorKind(vehicle.connector, c.type) : null;
        return kind ? [{ ...c, kind }] : [];
      })
      : [];
    if (!connections?.length) continue;
    let bestDistance = Infinity;
    let bestProgress = 0;
    let progress = 0;
    for (let i = 0; i < lengths.length; i++) {
      const a = route[i];
      const b = route[i + 1];
      const scale = Math.cos(radians(station.lat));
      const dx = (b[0] - a[0]) * scale;
      const dy = b[1] - a[1];
      const denominator = dx * dx + dy * dy;
      const t = denominator ? Math.max(0, Math.min(1, (((station.lng - a[0]) * scale * dx) + (station.lat - a[1]) * dy) / denominator)) : 0;
      const nearest: Coordinate = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const distance = distanceKm([station.lng, station.lat], nearest);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestProgress = progress + lengths[i] * t;
      }
      progress += lengths[i];
    }
    if (bestDistance <= 10) {
      const ranked = connections.map((connection) => {
        const vehiclePower = connection.kind === 'dc' ? vehicle.chargeKwDc : vehicle.chargeKwAc;
        const power = connection.powerKw;
        return { power, vehiclePower: vehiclePower > 0 ? vehiclePower : null,
          effective: power && vehiclePower > 0 ? Math.min(power, vehiclePower) : 0 };
      }).sort((a, b) => b.effective - a.effective);
      candidates.push({ station, progressKm: bestProgress, distanceFromRouteKm: bestDistance,
        powerKw: ranked[0].power, vehiclePowerKw: ranked[0].vehiclePower });
    }
  }
  return candidates.sort((a, b) => a.progressKm - b.progressKm);
}
