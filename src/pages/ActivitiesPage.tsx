import React, {useMemo, useState} from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  Eye,
  Trash2,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {RouteMap} from '../components/RouteMap';
import {SportIcon} from '../components/SportIcon';
import type {Activity, SportType, VisibilityType} from '../types/activity';
import {
  formatDateTimeId,
  formatDistanceKm,
  formatDuration,
  formatDurationHuman,
  formatPace,
  formatSpeed,
  getSportLabel,
  getVisibilityLabel,
} from '../utils/format';

interface ActivitiesPageProps {
  activities: Activity[];
  selectedActivityId: string | null;
  isOnline: boolean;
  controlledSubView?: SubView;
  hideHeader?: boolean;
  onSelectActivity: (id: string | null) => void;
  onDeleteActivity: (id: string) => void;
  onUpdateVisibility: (id: string, visibility: VisibilityType) => void;
  onGoToTrack: () => void;
}

type SubView = 'history' | 'stats';
type SportFilter = 'all' | SportType;
type DateFilter = 'all' | '7d' | '30d';

export const ActivitiesPage: React.FC<ActivitiesPageProps> = ({
  activities,
  selectedActivityId,
  isOnline,
  controlledSubView,
  hideHeader = false,
  onSelectActivity,
  onDeleteActivity,
  onUpdateVisibility,
  onGoToTrack,
}) => {
  const [internalSubView, setInternalSubView] = useState<SubView>('history');
  const subView = controlledSubView ?? internalSubView;
  const setSubView = setInternalSubView;
  const [sportFilter, setSportFilter] = useState<SportFilter>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const selectedActivity = useMemo(
    () => activities.find((a) => a.id === selectedActivityId) ?? null,
    [activities, selectedActivityId],
  );

  const filteredActivities = useMemo(() => {
    const now = Date.now();
    const cutoffMs =
      dateFilter === '7d'
        ? 7 * 24 * 60 * 60 * 1000
        : dateFilter === '30d'
          ? 30 * 24 * 60 * 60 * 1000
          : null;

    return activities.filter((act) => {
      if (sportFilter !== 'all' && act.sportType !== sportFilter) {
        return false;
      }
      if (cutoffMs !== null) {
        const startedMs = new Date(act.startedAt).getTime();
        if (now - startedMs > cutoffMs) {
          return false;
        }
      }
      return true;
    });
  }, [activities, sportFilter, dateFilter]);

  const stats = useMemo(() => {
    const totalMeters = activities.reduce((sum, a) => sum + a.distanceMeters, 0);
    const totalSeconds = activities.reduce((sum, a) => sum + a.durationSeconds, 0);
    const totalSessions = activities.length;
    const avgDistanceMeters = totalSessions > 0 ? totalMeters / totalSessions : 0;

    // Last 7 days daily breakdown
    const last7Days: {label: string; km: number}[] = [];
    for (let i = 6; i >= 0; i--) {
      const dayDate = new Date();
      dayDate.setHours(0, 0, 0, 0);
      dayDate.setDate(dayDate.getDate() - i);
      const nextDay = new Date(dayDate);
      nextDay.setDate(dayDate.getDate() + 1);

      const dayMeters = activities
        .filter((a) => {
          const t = new Date(a.startedAt).getTime();
          return t >= dayDate.getTime() && t < nextDay.getTime();
        })
        .reduce((sum, a) => sum + a.distanceMeters, 0);

      last7Days.push({
        label: new Intl.DateTimeFormat('id-ID', {weekday: 'short'}).format(dayDate),
        km: Number((dayMeters / 1000).toFixed(2)),
      });
    }

    // Last 4 weeks breakdown (monthly trend)
    const last4Weeks: {label: string; km: number}[] = [];
    for (let w = 3; w >= 0; w--) {
      const end = new Date();
      end.setHours(23, 59, 59, 999);
      end.setDate(end.getDate() - w * 7);
      const start = new Date(end);
      start.setDate(end.getDate() - 6);
      start.setHours(0, 0, 0, 0);

      const weekMeters = activities
        .filter((a) => {
          const t = new Date(a.startedAt).getTime();
          return t >= start.getTime() && t <= end.getTime();
        })
        .reduce((sum, a) => sum + a.distanceMeters, 0);

      last4Weeks.push({
        label: `Mg ${4 - w}`,
        km: Number((weekMeters / 1000).toFixed(2)),
      });
    }

    return {
      totalMeters,
      totalSeconds,
      totalSessions,
      avgDistanceMeters,
      last7Days,
      last4Weeks,
    };
  }, [activities]);

  // Activity Detail View
  if (selectedActivity) {
    const isCycling = selectedActivity.sportType === 'cycling';
    return (
      <div className="space-y-5 max-w-4xl mx-auto">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setConfirmDeleteId(null);
              onSelectActivity(null);
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#141F30] border border-white/10 text-xs font-semibold text-[#F5F7FB] hover:bg-[#1B293D] flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kembali ke Riwayat</span>
          </button>

          {confirmDeleteId !== selectedActivity.id ? (
            <button
              type="button"
              onClick={() => setConfirmDeleteId(selectedActivity.id)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#FF5D68]/35 bg-[#141F30] text-xs font-semibold text-[#FF5D68] hover:bg-[#FF5D68]/10 flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Hapus</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onDeleteActivity(selectedActivity.id);
                  setConfirmDeleteId(null);
                }}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#FF5D68] text-[#0B1220] text-xs font-bold"
              >
                Konfirmasi Hapus
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="min-h-[44px] px-3 rounded-xl bg-[#1B293D] text-xs font-medium text-[#F5F7FB]"
              >
                Batal
              </button>
            </div>
          )}
        </div>

        {/* Owner always views complete unmasked route */}
        <RouteMap
          routePoints={selectedActivity.routePoints}
          hideEndpoints={false}
          isOnline={isOnline}
          heightClass="h-64 sm:h-80"
        />

        <div className="rounded-2xl bg-[#141F30] border border-white/[0.08] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#1B293D] flex items-center justify-center text-[#FF7139] shrink-0">
                <SportIcon sport={selectedActivity.sportType} className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-display text-xl font-bold text-[#F5F7FB]">
                  {selectedActivity.title}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#93A2B7]">
                  <span>{getSportLabel(selectedActivity.sportType)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDateTimeId(selectedActivity.startedAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {selectedActivity.syncStatus === 'synced'
                      ? 'Tersinkronisasi Cloud'
                      : selectedActivity.syncStatus === 'pending_sync'
                        ? 'Lokal (Belum Tersinkronisasi)'
                        : 'Tersimpan Lokal'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-white/[0.06]">
            <div>
              <p className="text-xs text-[#93A2B7]">Jarak</p>
              <p className="font-mono tabular-nums text-xl font-bold text-[#F5F7FB] mt-1">
                {formatDistanceKm(selectedActivity.distanceMeters)} km
              </p>
            </div>
            <div>
              <p className="text-xs text-[#93A2B7]">Durasi</p>
              <p className="font-mono tabular-nums text-xl font-bold text-[#F5F7FB] mt-1">
                {formatDuration(selectedActivity.durationSeconds)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#93A2B7]">
                {isCycling ? 'Kecepatan Rata-rata' : 'Pace Rata-rata'}
              </p>
              <p className="font-mono tabular-nums text-xl font-bold text-[#FF7139] mt-1">
                {isCycling
                  ? `${formatSpeed(selectedActivity.averageSpeedKmh)} km/j`
                  : `${formatPace(selectedActivity.averagePaceSecondsPerKm)} /km`}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#93A2B7]">Titik GPS</p>
              <p className="font-mono tabular-nums text-xl font-bold text-[#F5F7FB] mt-1">
                {selectedActivity.routePoints.length}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#93A2B7]">
              <Eye className="w-4 h-4 text-[#FF7139]" aria-hidden="true" />
              <span>Pengaturan Visibilitas Aktivitas</span>
            </div>
            <select
              aria-label="Visibilitas aktivitas"
              value={selectedActivity.visibility}
              onChange={(e) =>
                onUpdateVisibility(
                  selectedActivity.id,
                  e.target.value as VisibilityType,
                )
              }
              className="min-h-[44px] rounded-xl bg-[#0B1220] border border-white/10 px-3.5 py-2 text-xs font-medium text-[#F5F7FB] focus:outline-none focus:border-[#FF7139]"
            >
              <option value="private">{getVisibilityLabel('private')}</option>
              <option value="followers">{getVisibilityLabel('followers')}</option>
              <option value="public">{getVisibilityLabel('public')}</option>
            </select>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!hideHeader && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#F5F7FB]">
              Aktivitas &amp; Statistik
            </h1>
            <p className="text-xs text-[#93A2B7] mt-0.5">
              Riwayat latihan tersimpan lokal dan grafik perkembangan Anda.
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#141F30] border border-white/[0.08] self-start">
            <button
              type="button"
              onClick={() => setSubView('history')}
              className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                subView === 'history'
                  ? 'bg-[#FF7139] text-[#0B1220]'
                  : 'text-[#93A2B7] hover:text-[#F5F7FB]'
              }`}
            >
              Riwayat ({activities.length})
            </button>
            <button
              type="button"
              onClick={() => setSubView('stats')}
              className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                subView === 'stats'
                  ? 'bg-[#FF7139] text-[#0B1220]'
                  : 'text-[#93A2B7] hover:text-[#F5F7FB]'
              }`}
            >
              Statistik
            </button>
          </div>
        </div>
      )}

      {subView === 'history' ? (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  {id: 'all', label: 'Semua'},
                  {id: 'running', label: 'Lari'},
                  {id: 'walking', label: 'Jalan Kaki'},
                  {id: 'cycling', label: 'Bersepeda'},
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSportFilter(item.id)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                    sportFilter === item.id
                      ? 'bg-[#FF7139] text-[#0B1220] font-semibold'
                      : 'bg-[#141F30] border border-white/[0.08] text-[#93A2B7] hover:text-[#F5F7FB]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  {id: 'all', label: 'Semua Waktu'},
                  {id: '7d', label: '7 Hari'},
                  {id: '30d', label: '30 Hari'},
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDateFilter(item.id)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                    dateFilter === item.id
                      ? 'bg-[#1B293D] text-[#F5F7FB] border border-[#FF7139]/45'
                      : 'bg-[#141F30] border border-white/[0.08] text-[#93A2B7] hover:text-[#F5F7FB]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {filteredActivities.length === 0 ? (
            <div className="rounded-2xl bg-[#141F30] border border-white/[0.07] p-8 text-center space-y-3">
              <p className="text-base font-semibold text-[#F5F7FB]">
                {activities.length === 0
                  ? 'Belum ada riwayat aktivitas'
                  : 'Tidak ada aktivitas yang cocok dengan filter'}
              </p>
              <p className="text-xs text-[#93A2B7] max-w-sm mx-auto">
                {activities.length === 0
                  ? 'Mulai rekam lari, jalan kaki, atau bersepeda untuk menyimpan riwayat aktivitas pertama Anda.'
                  : 'Ubah filter jenis olahraga atau rentang tanggal untuk melihat aktivitas lainnya.'}
              </p>
              {activities.length === 0 && (
                <button
                  type="button"
                  onClick={onGoToTrack}
                  className="mt-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FF7139] text-[#0B1220] text-xs font-bold inline-flex items-center justify-center"
                >
                  Buka GPS Tracker
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredActivities.map((act) => {
                const isCycling = act.sportType === 'cycling';
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => onSelectActivity(act.id)}
                    className="w-full text-left rounded-2xl bg-[#141F30] border border-white/[0.07] hover:border-white/20 p-4 sm:p-5 transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#1B293D] flex items-center justify-center text-[#FF7139] shrink-0">
                        <SportIcon sport={act.sportType} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#F5F7FB] truncate">
                          {act.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#93A2B7]">
                          <span>{getSportLabel(act.sportType)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" aria-hidden="true" />
                            {formatDateTimeId(act.startedAt)}
                          </span>
                          {act.syncStatus === 'pending_sync' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#FF7139]">
                                Belum Tersinkronisasi
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-white/[0.06]">
                      <div className="grid grid-cols-3 gap-3 sm:gap-5 flex-1 sm:flex-initial">
                        <div>
                          <p className="text-[11px] text-[#93A2B7]">Jarak</p>
                          <p className="font-mono tabular-nums text-xs sm:text-sm font-bold text-[#F5F7FB]">
                            {formatDistanceKm(act.distanceMeters)} km
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-[#93A2B7]">Durasi</p>
                          <p className="font-mono tabular-nums text-xs sm:text-sm font-bold text-[#F5F7FB]">
                            {formatDuration(act.durationSeconds)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-[#93A2B7]">
                            {isCycling ? 'Kecepatan' : 'Pace'}
                          </p>
                          <p className="font-mono tabular-nums text-xs sm:text-sm font-bold text-[#F5F7FB]">
                            {isCycling
                              ? `${formatSpeed(act.averageSpeedKmh)} km/j`
                              : `${formatPace(act.averagePaceSecondsPerKm)}`}
                          </p>
                        </div>
                      </div>
                      <ChevronRight
                        className="w-4 h-4 text-[#93A2B7] shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Lifetime KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-[#141F30] border border-white/[0.07] p-4 sm:p-5">
              <p className="text-xs text-[#93A2B7]">Total Jarak</p>
              <p className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-[#F5F7FB] mt-1.5">
                {formatDistanceKm(stats.totalMeters)} km
              </p>
            </div>
            <div className="rounded-2xl bg-[#141F30] border border-white/[0.07] p-4 sm:p-5">
              <p className="text-xs text-[#93A2B7]">Total Durasi</p>
              <p className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-[#F5F7FB] mt-1.5">
                {formatDurationHuman(stats.totalSeconds)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#141F30] border border-white/[0.07] p-4 sm:p-5">
              <p className="text-xs text-[#93A2B7]">Total Sesi</p>
              <p className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-[#F5F7FB] mt-1.5">
                {stats.totalSessions}
              </p>
            </div>
            <div className="rounded-2xl bg-[#141F30] border border-white/[0.07] p-4 sm:p-5">
              <p className="text-xs text-[#93A2B7]">Rata-rata Jarak</p>
              <p className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-[#F5F7FB] mt-1.5">
                {formatDistanceKm(stats.avgDistanceMeters)} km
              </p>
            </div>
          </div>

          {activities.length === 0 ? (
            <div className="rounded-2xl bg-[#141F30] border border-white/[0.07] p-8 text-center space-y-2">
              <p className="text-base font-semibold text-[#F5F7FB]">
                Statistik belum tersedia
              </p>
              <p className="text-xs text-[#93A2B7]">
                Grafik mingguan dan bulanan akan terisi otomatis setelah Anda menyimpan aktivitas latihan.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-[#141F30] border border-white/[0.07] p-5 space-y-4">
                <h2 className="text-sm font-bold text-[#F5F7FB]">
                  Aktivitas 7 Hari Terakhir (km)
                </h2>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={stats.last7Days}
                      margin={{top: 8, right: 8, left: -20, bottom: 0}}
                    >
                      <CartesianGrid
                        stroke="rgba(255,255,255,0.06)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="label"
                        stroke="#93A2B7"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        stroke="#93A2B7"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0B1220',
                          border: '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '12px',
                          color: '#F5F7FB',
                          fontSize: '12px',
                        }}
                        formatter={(v: unknown) => [`${v} km`, 'Jarak']}
                      />
                      <Bar
                        dataKey="km"
                        fill="#FF7139"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={36}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl bg-[#141F30] border border-white/[0.07] p-5 space-y-4">
                <h2 className="text-sm font-bold text-[#F5F7FB]">
                  Tren Bulanan — 4 Minggu Terakhir (km)
                </h2>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={stats.last4Weeks}
                      margin={{top: 8, right: 8, left: -20, bottom: 0}}
                    >
                      <CartesianGrid
                        stroke="rgba(255,255,255,0.06)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="label"
                        stroke="#93A2B7"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        stroke="#93A2B7"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0B1220',
                          border: '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '12px',
                          color: '#F5F7FB',
                          fontSize: '12px',
                        }}
                        formatter={(v: unknown) => [`${v} km`, 'Jarak']}
                      />
                      <Area
                        type="monotone"
                        dataKey="km"
                        stroke="#52D6A1"
                        strokeWidth={2.5}
                        fill="#52D6A1"
                        fillOpacity={0.18}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
