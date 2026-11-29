import {useCallback, useEffect, useRef, useState} from 'react';
import type {
  ActivityDraft,
  GpsSignalStatus,
  RoutePoint,
  SportType,
  TrackerStatus,
} from '../types/activity';
import {getDefaultActivityTitle} from '../utils/format';
import {
  MAX_ACCEPTABLE_ACCURACY_METERS,
  calculateAveragePaceSecondsPerKm,
  calculateAverageSpeedKmh,
  evaluateGpsPoint,
  isValidCoordinate,
} from '../utils/geo';

const SIGNAL_LOST_THRESHOLD_MS = 12_000;
const STALE_INITIAL_FIX_MS = 10_000;

export interface GpsTrackerState {
  sportType: SportType;
  status: TrackerStatus;
  gpsStatus: GpsSignalStatus;
  gpsMessage: string;
  currentPosition: RoutePoint | null;
  routePoints: RoutePoint[];
  distanceMeters: number;
  durationSeconds: number;
  currentPaceSecondsPerKm: number | null;
  currentSpeedKmh: number | null;
  rejectedCount: number;
}

export function useGpsTracker(initialSport: SportType = 'running') {
  const [sportType, setSportType] = useState<SportType>(initialSport);
  const [status, setStatus] = useState<TrackerStatus>('idle');
  const [gpsStatus, setGpsStatus] = useState<GpsSignalStatus>(() =>
    typeof navigator !== 'undefined' && 'geolocation' in navigator
      ? 'idle'
      : 'unsupported',
  );
  const [gpsMessage, setGpsMessage] = useState<string>(
    typeof navigator !== 'undefined' && 'geolocation' in navigator
      ? 'Siap meminta izin lokasi GPS perangkat.'
      : 'Browser ini tidak mendukung Geolocation API.',
  );

  const [currentPosition, setCurrentPosition] = useState<RoutePoint | null>(
    null,
  );
  const [routePoints, setRoutePoints] = useState<RoutePoint[]>([]);
  const [distanceMeters, setDistanceMeters] = useState<number>(0);
  const [durationSeconds, setDurationSeconds] = useState<number>(0);
  const [rejectedCount, setRejectedCount] = useState<number>(0);

  const statusRef = useRef<TrackerStatus>(status);
  const sportRef = useRef<SportType>(sportType);
  const watchIdRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<number | null>(null);
  const watchdogIntervalRef = useRef<number | null>(null);

  const accumulatedMsRef = useRef<number>(0);
  const segmentStartMsRef = useRef<number | null>(null);
  const startedAtRef = useRef<string | null>(null);
  const lastFixTimeRef = useRef<number>(0);

  const currentPositionRef = useRef<RoutePoint | null>(null);
  const routePointsRef = useRef<RoutePoint[]>([]);
  const lastAcceptedPointRef = useRef<RoutePoint | null>(null);
  const distanceMetersRef = useRef<number>(0);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    sportRef.current = sportType;
  }, [sportType]);

  const stopTimers = useCallback(() => {
    if (timerIntervalRef.current !== null) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (watchdogIntervalRef.current !== null) {
      window.clearInterval(watchdogIntervalRef.current);
      watchdogIntervalRef.current = null;
    }
  }, []);

  const stopWatch = useCallback(() => {
    if (
      watchIdRef.current !== null &&
      typeof navigator !== 'undefined' &&
      'geolocation' in navigator
    ) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  const syncElapsedSeconds = useCallback(() => {
    const activeSegmentMs =
      segmentStartMsRef.current !== null
        ? Math.max(0, Date.now() - segmentStartMsRef.current)
        : 0;
    const totalSeconds = Math.floor(
      (accumulatedMsRef.current + activeSegmentMs) / 1000,
    );
    setDurationSeconds(totalSeconds);
    return totalSeconds;
  }, []);

  const handlePositionUpdate = useCallback((position: GeolocationPosition) => {
    const now = Date.now();
    lastFixTimeRef.current = now;

    const {latitude, longitude, accuracy} = position.coords;
    if (!isValidCoordinate(latitude, longitude)) {
      return;
    }

    const point: RoutePoint = {
      latitude,
      longitude,
      timestamp:
        Number.isFinite(position.timestamp) && position.timestamp > 0
          ? position.timestamp
          : now,
      accuracy: Number.isFinite(accuracy) && accuracy > 0 ? accuracy : 999,
    };

    currentPositionRef.current = point;
    setCurrentPosition(point);

    if (point.accuracy > MAX_ACCEPTABLE_ACCURACY_METERS) {
      setGpsStatus('weak');
      setGpsMessage(
        `Sinyal GPS lemah (±${Math.round(point.accuracy)} m). Bergerak ke area terbuka untuk akurasi lebih baik.`,
      );
    } else {
      setGpsStatus('ready');
      setGpsMessage(`GPS aktif · akurasi ±${Math.round(point.accuracy)} m`);
    }

    // Do not accumulate points or distance unless actively recording
    if (statusRef.current !== 'recording') {
      return;
    }

    const evaluation = evaluateGpsPoint(
      lastAcceptedPointRef.current,
      point,
      sportRef.current,
    );

    if (!evaluation.accepted) {
      if (
        evaluation.reason === 'poor_accuracy' ||
        evaluation.reason === 'speed_spike'
      ) {
        setRejectedCount((prev) => prev + 1);
      }
      return;
    }

    lastAcceptedPointRef.current = point;
    const nextDistance = distanceMetersRef.current + evaluation.distanceDeltaMeters;
    distanceMetersRef.current = nextDistance;
    setDistanceMeters(nextDistance);

    const nextRoute = [...routePointsRef.current, point];
    routePointsRef.current = nextRoute;
    setRoutePoints(nextRoute);
  }, []);

  const handlePositionError = useCallback((err: GeolocationPositionError) => {
    if (err.code === err.PERMISSION_DENIED) {
      setGpsStatus('denied');
      setGpsMessage(
        'Izin lokasi ditolak. Aktifkan izin lokasi di pengaturan browser untuk merekam rute GPS.',
      );
    } else if (err.code === err.POSITION_UNAVAILABLE) {
      setGpsStatus('signal_lost');
      setGpsMessage('Lokasi perangkat tidak tersedia. Pastikan GPS HP aktif.');
    } else if (err.code === err.TIMEOUT) {
      setGpsStatus('signal_lost');
      setGpsMessage('Waktu pencarian sinyal GPS habis. Mencoba membaca ulang...');
    }
  }, []);

  const startWatch = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsStatus('unsupported');
      setGpsMessage('Browser ini tidak mendukung Geolocation API.');
      return false;
    }

    if (watchIdRef.current !== null) {
      return true;
    }

    setGpsStatus('requesting');
    setGpsMessage('Meminta izin dan mencari sinyal GPS akurat...');

    watchIdRef.current = navigator.geolocation.watchPosition(
      handlePositionUpdate,
      handlePositionError,
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 12000,
      },
    );

    return true;
  }, [handlePositionError, handlePositionUpdate]);

  const checkGps = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsStatus('unsupported');
      setGpsMessage('Browser ini tidak mendukung Geolocation API.');
      return;
    }

    setGpsStatus('requesting');
    setGpsMessage('Memeriksa izin dan mengunci sinyal GPS...');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        handlePositionUpdate(pos);
        startWatch();
      },
      (err) => {
        handlePositionError(err);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 12000,
      },
    );
  }, [handlePositionError, handlePositionUpdate, startWatch]);

  const startTimers = useCallback(() => {
    stopTimers();
    timerIntervalRef.current = window.setInterval(() => {
      if (statusRef.current === 'recording') {
        syncElapsedSeconds();
      }
    }, 1000);

    watchdogIntervalRef.current = window.setInterval(() => {
      if (statusRef.current !== 'recording') return;
      if (
        lastFixTimeRef.current > 0 &&
        Date.now() - lastFixTimeRef.current > SIGNAL_LOST_THRESHOLD_MS
      ) {
        setGpsStatus('signal_lost');
        setGpsMessage(
          'Sinyal GPS terputus sementara. Menunggu koordinat baru dari perangkat...',
        );
      }
    }, 2000);
  }, [stopTimers, syncElapsedSeconds]);

  const start = useCallback(
    (selectedSport?: SportType) => {
      const activeSport = selectedSport ?? sportRef.current;
      if (selectedSport) {
        setSportType(selectedSport);
        sportRef.current = selectedSport;
      }

      if (!startWatch()) {
        return false;
      }

      const now = Date.now();
      accumulatedMsRef.current = 0;
      segmentStartMsRef.current = now;
      startedAtRef.current = new Date(now).toISOString();
      lastFixTimeRef.current = now;
      distanceMetersRef.current = 0;
      setDistanceMeters(0);
      setDurationSeconds(0);
      setRejectedCount(0);

      // Only seed initial point if it is fresh (< 10s) and accurate enough
      const latest = currentPositionRef.current;
      if (
        latest &&
        now - latest.timestamp <= STALE_INITIAL_FIX_MS &&
        latest.accuracy <= MAX_ACCEPTABLE_ACCURACY_METERS
      ) {
        routePointsRef.current = [latest];
        lastAcceptedPointRef.current = latest;
        setRoutePoints([latest]);
      } else {
        routePointsRef.current = [];
        lastAcceptedPointRef.current = null;
        setRoutePoints([]);
      }

      statusRef.current = 'recording';
      setStatus('recording');
      startTimers();
      return true;
    },
    [startTimers, startWatch],
  );

  const pause = useCallback(() => {
    if (statusRef.current !== 'recording') return;
    if (segmentStartMsRef.current !== null) {
      accumulatedMsRef.current += Math.max(
        0,
        Date.now() - segmentStartMsRef.current,
      );
      segmentStartMsRef.current = null;
    }
    syncElapsedSeconds();
    statusRef.current = 'paused';
    setStatus('paused');
  }, [syncElapsedSeconds]);

  const resume = useCallback(() => {
    if (statusRef.current !== 'paused') return;
    // Reset anchor & fix timestamp so pause movement never creates distance jumps or false signal loss
    lastAcceptedPointRef.current = null;
    lastFixTimeRef.current = Date.now();
    segmentStartMsRef.current = Date.now();
    statusRef.current = 'recording';
    setStatus('recording');
    startWatch();
    syncElapsedSeconds();
  }, [startWatch, syncElapsedSeconds]);

  const finish = useCallback((): ActivityDraft => {
    if (statusRef.current === 'recording' && segmentStartMsRef.current !== null) {
      accumulatedMsRef.current += Math.max(
        0,
        Date.now() - segmentStartMsRef.current,
      );
      segmentStartMsRef.current = null;
    }

    const finalDurationSeconds = Math.floor(accumulatedMsRef.current / 1000);
    const finalDistanceMeters = distanceMetersRef.current;
    const finalPoints = routePointsRef.current.map((pt) => ({...pt}));
    const startedAt = startedAtRef.current ?? new Date().toISOString();
    const finishedAt = new Date().toISOString();
    const activeSport = sportRef.current;

    stopTimers();
    stopWatch();

    statusRef.current = 'idle';
    setStatus('idle');
    setGpsStatus('idle');
    setGpsMessage('Sesi selesai. GPS dihentikan.');

    accumulatedMsRef.current = 0;
    segmentStartMsRef.current = null;
    startedAtRef.current = null;
    routePointsRef.current = [];
    lastAcceptedPointRef.current = null;
    distanceMetersRef.current = 0;
    setRoutePoints([]);
    setDistanceMeters(0);
    setDurationSeconds(0);
    setRejectedCount(0);

    return {
      sportType: activeSport,
      title: getDefaultActivityTitle(activeSport, new Date(startedAt)),
      distanceMeters: finalDistanceMeters,
      durationSeconds: finalDurationSeconds,
      averagePaceSecondsPerKm: calculateAveragePaceSecondsPerKm(
        finalDistanceMeters,
        finalDurationSeconds,
      ),
      averageSpeedKmh: calculateAverageSpeedKmh(
        finalDistanceMeters,
        finalDurationSeconds,
      ),
      startedAt,
      finishedAt,
      routePoints: finalPoints,
    };
  }, [stopTimers, stopWatch]);

  const updateSport = useCallback((nextSport: SportType) => {
    if (statusRef.current !== 'idle') return;
    setSportType(nextSport);
    sportRef.current = nextSport;
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        statusRef.current === 'recording'
      ) {
        syncElapsedSeconds();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [syncElapsedSeconds]);

  useEffect(() => {
    return () => {
      stopTimers();
      stopWatch();
    };
  }, [stopTimers, stopWatch]);

  const currentPaceSecondsPerKm = calculateAveragePaceSecondsPerKm(
    distanceMeters,
    durationSeconds,
  );
  const currentSpeedKmh = calculateAverageSpeedKmh(
    distanceMeters,
    durationSeconds,
  );

  return {
    sportType,
    status,
    gpsStatus,
    gpsMessage,
    currentPosition,
    routePoints,
    distanceMeters,
    durationSeconds,
    currentPaceSecondsPerKm,
    currentSpeedKmh,
    rejectedCount,
    updateSport,
    checkGps,
    start,
    pause,
    resume,
    finish,
  };
}
