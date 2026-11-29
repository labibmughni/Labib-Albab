import type {SportType, VisibilityType} from '../types/activity';

export function formatDistanceKm(meters: number, decimals = 2): string {
  const km = Math.max(0, meters) / 1000;
  return km.toFixed(decimals);
}

export function formatDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function formatDurationHuman(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);

  if (hours > 0 && minutes > 0) {
    return `${hours}j ${minutes}m`;
  }
  if (hours > 0) {
    return `${hours}j`;
  }
  if (minutes > 0) {
    return `${minutes} mnt`;
  }
  return `${safeSeconds} dtk`;
}

export function formatPace(secondsPerKm: number | null): string {
  if (!secondsPerKm || !Number.isFinite(secondsPerKm) || secondsPerKm <= 0) {
    return '--:--';
  }
  const mins = Math.floor(secondsPerKm / 60);
  const secs = Math.round(secondsPerKm % 60);
  if (secs === 60) {
    return `${mins + 1}:00`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatSpeed(speedKmh: number | null): string {
  if (speedKmh === null || !Number.isFinite(speedKmh) || speedKmh <= 0) {
    return '0.0';
  }
  return speedKmh.toFixed(1);
}

export function getSportLabel(sport: SportType): string {
  switch (sport) {
    case 'running':
      return 'Lari';
    case 'walking':
      return 'Jalan Kaki';
    case 'cycling':
      return 'Bersepeda';
  }
}

export function getDefaultActivityTitle(sport: SportType, date = new Date()): string {
  const hour = date.getHours();
  const timeOfDay =
    hour < 11
      ? 'Pagi'
      : hour < 15
        ? 'Siang'
        : hour < 18
          ? 'Sore'
          : 'Malam';

  return `${getSportLabel(sport)} ${timeOfDay}`;
}

export function getVisibilityLabel(visibility: VisibilityType): string {
  switch (visibility) {
    case 'private':
      return 'Privat (Hanya Saya)';
    case 'followers':
      return 'Pengikut (Tahap 2)';
    case 'public':
      return 'Publik (Tahap 2)';
  }
}

export function formatDateTimeId(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '-';
  }
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDateShortId(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '-';
  }
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function getGreetingId(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}
