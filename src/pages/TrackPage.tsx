import React, {useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Crosshair,
  Info,
  Pause,
  Play,
  Radio,
  Save,
  Square,
  Trash2,
  WifiOff,
} from 'lucide-react';
import {RouteMap} from '../components/RouteMap';
import {SportIcon} from '../components/SportIcon';
import type {useGpsTracker} from '../hooks/useGpsTracker';
import type {
  ActivityDraft,
  GpsSignalStatus,
  SportType,
  VisibilityType,
} from '../types/activity';
import {
  formatDateTimeId,
  formatDistanceKm,
  formatDuration,
  formatPace,
  formatSpeed,
  getSportLabel,
  getVisibilityLabel,
} from '../utils/format';

interface TrackPageProps {
  tracker: ReturnType<typeof useGpsTracker>;
  summaryDraft: ActivityDraft | null;
  defaultVisibility: VisibilityType;
  isOnline: boolean;
  onFinishSession: () => void;
  onSaveSummary: (title: string, visibility: VisibilityType) => void;
  onDiscardSummary: () => void;
  onBackToDashboard: () => void;
}

const SPORTS: SportType[] = ['running', 'walking', 'cycling'];
const VISIBILITIES: VisibilityType[] = ['private', 'followers', 'public'];

function getGpsStatusBadgeInfo(gpsStatus: GpsSignalStatus) {
  switch (gpsStatus) {
    case 'ready':
      return {
        label: 'GPS Siap',
        colorClass: 'text-[#52D6A1]',
        icon: CheckCircle2,
      };
    case 'requesting':
      return {
        label: 'Mencari GPS',
        colorClass: 'text-[#FF7139]',
        icon: Radio,
      };
    case 'weak':
      return {
        label: 'Sinyal Lemah',
        colorClass: 'text-[#FF7139]',
        icon: AlertTriangle,
      };
    case 'signal_lost':
      return {
        label: 'Sinyal Hilang',
        colorClass: 'text-[#FF5D68]',
        icon: AlertTriangle,
      };
    case 'denied':
      return {
        label: 'Izin Ditolak',
        colorClass: 'text-[#FF5D68]',
        icon: AlertTriangle,
      };
    case 'unsupported':
      return {
        label: 'Tidak Didukung',
        colorClass: 'text-[#FF5D68]',
        icon: AlertTriangle,
      };
    default:
      return {
        label: 'Menunggu GPS',
        colorClass: 'text-[#93A2B7]',
        icon: Crosshair,
      };
  }
}

export const TrackPage: React.FC<TrackPageProps> = ({
  tracker,
  summaryDraft,
  defaultVisibility,
  isOnline,
  onFinishSession,
  onSaveSummary,
  onDiscardSummary,
  onBackToDashboard,
}) => {
  const [summaryTitle, setSummaryTitle] = useState('');
  const [summaryVisibility, setSummaryVisibility] =
    useState<VisibilityType>(defaultVisibility);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  // Sync draft title whenever summary opens
  React.useEffect(() => {
    if (summaryDraft) {
      setSummaryTitle(summaryDraft.title);
      setSummaryVisibility(defaultVisibility);
      setConfirmDiscard(false);
    }
  }, [summaryDraft, defaultVisibility]);

  if (summaryDraft) {
    const isCycling = summaryDraft.sportType === 'cycling';
    return (
      <div className="space-y-5 max-w-3xl mx-auto">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#52D6A1]">
              Aktivitas Selesai
            </p>
            <h1 className="font-display text-2xl font-bold text-[#F5F7FB]">
              Ringkasan Aktivitas
            </h1>
          </div>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#141F30] border border-white/10 text-xs font-semibold text-[#F5F7FB] hover:bg-[#1B293D] flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Dashboard</span>
          </button>
        </div>

        {/* Owner always sees full unmasked route */}
        <RouteMap
          routePoints={summaryDraft.routePoints}
          hideEndpoints={false}
          isOnline={isOnline}
          heightClass="h-64 sm:h-72"
        />

        <div className="rounded-2xl bg-[#141F30] border border-white/[0.08] p-5 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#F5F7FB]">
              <SportIcon
                sport={summaryDraft.sportType}
                className="w-5 h-5 text-[#FF7139]"
              />
              <span>{getSportLabel(summaryDraft.sportType)}</span>
            </div>
            <span className="text-xs text-[#93A2B7]">
              {formatDateTimeId(summaryDraft.startedAt)}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/[0.06]">
            <div>
              <p className="text-xs text-[#93A2B7]">Jarak</p>
              <p className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-[#F5F7FB] mt-1">
                {formatDistanceKm(summaryDraft.distanceMeters)}{' '}
                <span className="text-xs font-normal text-[#93A2B7]">km</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-[#93A2B7]">Durasi</p>
              <p className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-[#F5F7FB] mt-1">
                {formatDuration(summaryDraft.durationSeconds)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#93A2B7]">
                {isCycling ? 'Kecepatan' : 'Pace Rata-rata'}
              </p>
              <p className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-[#F5F7FB] mt-1">
                {isCycling
                  ? formatSpeed(summaryDraft.averageSpeedKmh)
                  : formatPace(summaryDraft.averagePaceSecondsPerKm)}{' '}
                <span className="text-xs font-normal text-[#93A2B7]">
                  {isCycling ? 'km/j' : '/km'}
                </span>
              </p>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-white/[0.06]">
            <div className="space-y-1.5">
              <label
                htmlFor="summary-title-input"
                className="block text-xs font-medium text-[#93A2B7]"
              >
                Judul Aktivitas
              </label>
              <input
                id="summary-title-input"
                type="text"
                maxLength={60}
                value={summaryTitle}
                onChange={(e) => setSummaryTitle(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[#0B1220] border border-white/10 px-3.5 py-2 text-sm text-[#F5F7FB] focus:outline-none focus:border-[#FF7139]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="summary-visibility"
                className="block text-xs font-medium text-[#93A2B7]"
              >
                Visibilitas Aktivitas
              </label>
              <select
                id="summary-visibility"
                value={summaryVisibility}
                onChange={(e) =>
                  setSummaryVisibility(e.target.value as VisibilityType)
                }
                className="w-full min-h-[44px] rounded-xl bg-[#0B1220] border border-white/10 px-3.5 py-2 text-sm text-[#F5F7FB] focus:outline-none focus:border-[#FF7139]"
              >
                {VISIBILITIES.map((v) => (
                  <option key={v} value={v}>
                    {getVisibilityLabel(v)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!isOnline && (
            <div className="flex items-start gap-2.5 rounded-xl bg-[#0B1220] border border-[#FF7139]/35 p-3 text-xs text-[#93A2B7]">
              <WifiOff
                className="w-4 h-4 text-[#FF7139] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                Anda sedang offline. Aktivitas akan disimpan secara lokal dengan status{' '}
                <strong className="text-[#F5F7FB]">Belum Tersinkronisasi</strong> dan tidak diklaim tersimpan di cloud.
              </span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() =>
                onSaveSummary(
                  summaryTitle.trim() || summaryDraft.title,
                  summaryVisibility,
                )
              }
              className="flex-1 min-h-[48px] rounded-xl bg-[#FF7139] hover:bg-[#ff8352] text-[#0B1220] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Simpan Aktivitas</span>
            </button>

            {!confirmDiscard ? (
              <button
                type="button"
                onClick={() => setConfirmDiscard(true)}
                className="min-h-[48px] px-4 rounded-xl border border-white/15 bg-[#1B293D] hover:bg-white/10 text-sm font-medium text-[#FF5D68] flex items-center justify-center gap-2 transition-colors"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Buang</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onDiscardSummary}
                  className="min-h-[48px] px-4 rounded-xl bg-[#FF5D68] text-[#0B1220] text-xs font-bold"
                >
                  Konfirmasi Buang
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDiscard(false)}
                  className="min-h-[48px] px-3 rounded-xl bg-[#1B293D] text-xs font-medium text-[#F5F7FB]"
                >
                  Batal
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const badge = getGpsStatusBadgeInfo(tracker.gpsStatus);
  const BadgeIcon = badge.icon;
  const isCycling = tracker.sportType === 'cycling';
  const isIdle = tracker.status === 'idle';
  const isRecording = tracker.status === 'recording';
  const isPaused = tracker.status === 'paused';

  return (
    <div className="space-y-5">
      {/* Header + Sport Selection */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F5F7FB]">
            GPS Activity Tracker
          </h1>
          <p className="text-xs text-[#93A2B7] mt-0.5">
            Rekam rute secara langsung menggunakan GPS perangkat Anda.
          </p>
        </div>

        <div
          role="group"
          aria-label="Jenis olahraga"
          className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#141F30] border border-white/[0.08]"
        >
          {SPORTS.map((sport) => {
            const active = tracker.sportType === sport;
            return (
              <button
                key={sport}
                type="button"
                disabled={!isIdle}
                onClick={() => tracker.updateSport(sport)}
                className={`min-h-[44px] px-2 sm:px-3.5 py-2 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#FF7139] text-[#0B1220]'
                    : 'text-[#93A2B7] hover:text-[#F5F7FB]'
                } ${!isIdle && !active ? 'opacity-45 cursor-not-allowed' : ''}`}
              >
                <SportIcon sport={sport} className="w-3.5 h-3.5 shrink-0" />
                <span>{getSportLabel(sport)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* GPS Signal Status Bar */}
      <div className="rounded-xl bg-[#141F30] border border-white/[0.07] px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <BadgeIcon
            className={`w-4 h-4 shrink-0 ${badge.colorClass}`}
            aria-hidden="true"
          />
          <span className={`text-xs font-semibold whitespace-nowrap ${badge.colorClass}`}>
            {badge.label}
          </span>
          <span aria-hidden="true" className="text-[#93A2B7]/50">
            ·
          </span>
          <p className="text-xs text-[#93A2B7] truncate">{tracker.gpsMessage}</p>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#93A2B7] shrink-0">
          {tracker.currentPosition && (
            <span className="font-mono tabular-nums">
              ±{Math.round(tracker.currentPosition.accuracy)} m
            </span>
          )}
          {tracker.rejectedCount > 0 && (
            <span className="font-mono tabular-nums">
              Filter: {tracker.rejectedCount} titik tidak akurat
            </span>
          )}
        </div>
      </div>

      {/* Live Map + Telemetry Split on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7">
          <RouteMap
            routePoints={tracker.routePoints}
            currentPosition={tracker.currentPosition}
            hideEndpoints={false}
            isOnline={isOnline}
            heightClass="h-64 sm:h-80 lg:h-full lg:min-h-[360px]"
          />
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-[#141F30] border border-white/[0.08] p-5 flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#93A2B7]">
                Status Sesi:{' '}
                <strong className="text-[#F5F7FB]">
                  {isIdle
                    ? 'Siap Mulai'
                    : isRecording
                      ? 'Merekam'
                      : 'Dijeda'}
                </strong>
              </span>
              <span className="font-mono tabular-nums text-xs text-[#93A2B7]">
                {tracker.routePoints.length} titik GPS
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-white/[0.06]">
              <div>
                <p className="text-xs text-[#93A2B7]">Jarak</p>
                <p className="font-mono tabular-nums text-3xl font-bold text-[#F5F7FB] mt-1">
                  {formatDistanceKm(tracker.distanceMeters)}
                </p>
                <p className="text-xs text-[#93A2B7]">kilometer</p>
              </div>

              <div>
                <p className="text-xs text-[#93A2B7]">Durasi</p>
                <p className="font-mono tabular-nums text-3xl font-bold text-[#F5F7FB] mt-1">
                  {formatDuration(tracker.durationSeconds)}
                </p>
                <p className="text-xs text-[#93A2B7]">
                  {isPaused ? 'timer berhenti' : 'waktu aktif'}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-white/[0.06]">
              <p className="text-xs text-[#93A2B7]">
                {isCycling ? 'Kecepatan Rata-rata' : 'Pace Rata-rata'}
              </p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-mono tabular-nums text-2xl font-bold text-[#FF7139]">
                  {isCycling
                    ? formatSpeed(tracker.currentSpeedKmh)
                    : formatPace(tracker.currentPaceSecondsPerKm)}
                </span>
                <span className="text-xs text-[#93A2B7]">
                  {isCycling ? 'km/jam' : 'menit/km'}
                </span>
              </div>
            </div>
          </div>

          {/* Control Buttons */}
          <div className="space-y-3 pt-2">
            {isIdle && (
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={tracker.checkGps}
                  className="min-h-[48px] px-4 py-3 rounded-xl bg-[#1B293D] hover:bg-white/10 border border-white/10 text-sm font-semibold text-[#F5F7FB] flex items-center justify-center gap-2 transition-colors"
                >
                  <Crosshair className="w-4 h-4 text-[#FF7139]" aria-hidden="true" />
                  <span>Cek GPS</span>
                </button>
                <button
                  type="button"
                  onClick={() => tracker.start()}
                  className="flex-1 min-h-[52px] px-5 py-3 rounded-xl bg-[#FF7139] hover:bg-[#ff8352] text-[#0B1220] text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>Start</span>
                </button>
              </div>
            )}

            {isRecording && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={tracker.pause}
                  className="min-h-[52px] rounded-xl bg-[#1B293D] hover:bg-white/10 border border-white/15 text-[#F5F7FB] text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Pause className="w-4 h-4" aria-hidden="true" />
                  <span>Pause</span>
                </button>
                <button
                  type="button"
                  onClick={onFinishSession}
                  className="min-h-[52px] rounded-xl bg-[#FF5D68] hover:bg-[#ff737d] text-[#0B1220] text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>Finish</span>
                </button>
              </div>
            )}

            {isPaused && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={tracker.resume}
                  className="min-h-[52px] rounded-xl bg-[#52D6A1] hover:bg-[#6be0b2] text-[#0B1220] text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>Resume</span>
                </button>
                <button
                  type="button"
                  onClick={onFinishSession}
                  className="min-h-[52px] rounded-xl bg-[#FF5D68] hover:bg-[#ff737d] text-[#0B1220] text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>Finish</span>
                </button>
              </div>
            )}

            <p className="flex items-start gap-2 text-[11px] text-[#93A2B7] leading-relaxed pt-1">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#93A2B7]" aria-hidden="true" />
              <span>
                Catatan browser seluler: GPS bekerja optimal saat layar aktif atau aplikasi terbuka. Menutup browser sepenuhnya akan menghentikan perekaman GPS.
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
