import type {RoutePoint, SportType} from '../types/activity';

export const MAX_ACCEPTABLE_ACCURACY_METERS = 40;

const EARTH_RADIUS_METERS = 6_371_000;

const MAX_SPEED_MPS_BY_SPORT: Record<SportType, number> = {
  walking: 4.2, // ~15.1 km/h
  running: 8.5, // ~30.6 km/h
  cycling: 22.0, // ~79.2 km/h
};

export function isValidCoordinate(latitude: number, longitude: number): boolean {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return false;
  }
  if (latitude === 0 && longitude === 0) {
    return false;
  }
  return latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
}

export function haversineDistanceMeters(
  a: Pick<RoutePoint, 'latitude' | 'longitude'>,
  b: Pick<RoutePoint, 'latitude' | 'longitude'>,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);

  const h =
    sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return EARTH_RADIUS_METERS * c;
}

export interface GpsEvaluationResult {
  accepted: boolean;
  distanceDeltaMeters: number;
  reason?: 'invalid_coord' | 'poor_accuracy' | 'invalid_time' | 'stationary_jitter' | 'stationary_drift' | 'speed_spike';
}

export function evaluateGpsPoint(
  previousPoint: RoutePoint | null,
  nextPoint: RoutePoint,
  sportType: SportType,
): GpsEvaluationResult {
  if (!isValidCoordinate(nextPoint.latitude, nextPoint.longitude)) {
    return {accepted: false, distanceDeltaMeters: 0, reason: 'invalid_coord'};
  }

  if (
    !Number.isFinite(nextPoint.accuracy) ||
    nextPoint.accuracy <= 0 ||
    nextPoint.accuracy > MAX_ACCEPTABLE_ACCURACY_METERS
  ) {
    return {accepted: false, distanceDeltaMeters: 0, reason: 'poor_accuracy'};
  }

  if (!previousPoint) {
    return {accepted: true, distanceDeltaMeters: 0};
  }

  const elapsedSeconds = (nextPoint.timestamp - previousPoint.timestamp) / 1000;
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) {
    return {accepted: false, distanceDeltaMeters: 0, reason: 'invalid_time'};
  }

  const distance = haversineDistanceMeters(previousPoint, nextPoint);

  // Filter stationary GPS jitter scaled by reported accuracy (4m - 12m)
  const minJitterMeters = Math.max(4, Math.min(12, nextPoint.accuracy * 0.45));
  if (distance < minJitterMeters) {
    return {accepted: false, distanceDeltaMeters: 0, reason: 'stationary_jitter'};
  }

  const speedMps = distance / elapsedSeconds;

  // Reject slow stationary drift when speed is essentially zero
  if (speedMps < 0.35 && distance < 12) {
    return {accepted: false, distanceDeltaMeters: 0, reason: 'stationary_drift'};
  }

  // Reject impossible teleportation spikes
  const maxAllowedSpeed = MAX_SPEED_MPS_BY_SPORT[sportType];
  if (speedMps > maxAllowedSpeed || (distance > 180 && elapsedSeconds < 3)) {
    return {accepted: false, distanceDeltaMeters: 0, reason: 'speed_spike'};
  }

  return {accepted: true, distanceDeltaMeters: distance};
}

export function calculateAveragePaceSecondsPerKm(
  distanceMeters: number,
  durationSeconds: number,
): number | null {
  if (distanceMeters < 20 || durationSeconds <= 0) {
    return null;
  }
  const km = distanceMeters / 1000;
  const pace = durationSeconds / km;
  if (!Number.isFinite(pace) || pace <= 0 || pace > 3600) {
    return null;
  }
  return Math.round(pace);
}

export function calculateAverageSpeedKmh(
  distanceMeters: number,
  durationSeconds: number,
): number | null {
  if (distanceMeters < 10 || durationSeconds <= 0) {
    return null;
  }
  const km = distanceMeters / 1000;
  const hours = durationSeconds / 3600;
  const speed = km / hours;
  if (!Number.isFinite(speed) || speed <= 0) {
    return null;
  }
  return Number(speed.toFixed(1));
}

/**
 * Menghasilkan salinan koordinat rute yang aman untuk dibagikan ke publik/pengguna lain
 * dengan menyamarkan ±150m dari titik awal dan akhir tanpa mengubah data asli pemilik.
 */
export function getPublicSafeRoutePoints(
  points: readonly RoutePoint[],
  trimMeters = 150,
): RoutePoint[] {
  if (points.length < 4) {
    return [];
  }

  const cumulative: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    cumulative.push(
      cumulative[i - 1] + haversineDistanceMeters(points[i - 1], points[i]),
    );
  }

  const totalDistance = cumulative[cumulative.length - 1];
  if (totalDistance <= trimMeters * 2.2) {
    return [];
  }

  const minAllowed = trimMeters;
  const maxAllowed = totalDistance - trimMeters;

  return points
    .filter((_, idx) => cumulative[idx] >= minAllowed && cumulative[idx] <= maxAllowed)
    .map((pt) => ({...pt}));
}
