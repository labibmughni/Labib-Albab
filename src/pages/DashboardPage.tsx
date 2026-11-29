import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Edit3,
  Play,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {SportIcon} from '../components/SportIcon';
import type {
  Activity,
  SportType,
  TrackerStatus,
  UserProfile,
} from '../types/activity';
import {
  formatDateTimeId,
  formatDistanceKm,
  formatDuration,
  formatDurationHuman,
  formatPace,
  formatSpeed,
  getGreetingId,
  getSportLabel,
} from '../utils/format';

interface DashboardPageProps {
  profile: UserProfile;
  activities: Activity[];
  selectedSport: SportType;
  trackerStatus: TrackerStatus;
  onSelectSport: (sport: SportType) => void;
  onStartActivity: () => void;
  onOpenActivity: (activityId: string) => void;
  onUpdateWeeklyGoal: (goalKm: number) => void;
}

const SPORTS: SportType[] = ['running', 'walking', 'cycling'];

function getStartOfCurrentWeek(): Date {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun, 1 = Mon
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(now.getDate() + diffToMonday);
  return monday;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  profile,
  activities,
  selectedSport,
  trackerStatus,
  onSelectSport,
  onStartActivity,
  onOpenActivity,
  onUpdateWeeklyGoal,
}) => {
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(profile.weeklyGoalKm));

  const weekData = useMemo(() => {
    const startOfWeek = getStartOfCurrentWeek();
    const dayNames = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    const dailyMeters = new Array<number>(7).fill(0);

    let weeklyDistanceMeters = 0;
    let weeklyDurationSeconds = 0;
    let weeklyCount = 0;

    for (const act of activities) {
      const started = new Date(act.startedAt);
      if (started >= startOfWeek) {
        weeklyDistanceMeters += act.distanceMeters;
        weeklyDurationSeconds += act.durationSeconds;
        weeklyCount += 1;

        const dayIdx = (started.getDay() + 6) % 7; // Mon=0 .. Sun=6
        dailyMeters[dayIdx] += act.distanceMeters;
      }
    }

    const chart = dayNames.map((label, idx) => ({
      day: label,
      km: Number((dailyMeters[idx] / 1000).toFixed(2)),
    }));

    return {
      weeklyDistanceMeters,
      weeklyDurationSeconds,
      weeklyCount,
      chart,
    };
  }, [activities]);

  const weeklyKm = weekData.weeklyDistanceMeters / 1000;
  const goalProgressPct = Math.min(
    100,
    Math.round((weeklyKm / Math.max(1, profile.weeklyGoalKm)) * 100),
  );
  const latestActivity = activities[0] ?? null;

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(goalInput);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 500) {
      return;
    }
    onUpdateWeeklyGoal(Math.round(parsed));
    setEditingGoal(false);
  };

  return (
    <div className="space-y-6">
      {/* Hero Greeting + Start Activity CTA */}
      <section className="rounded-2xl bg-[#141F30] border border-white/[0.08] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#93A2B7]">
              {getGreetingId()}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FB] text-balance">
              {profile.name}
            </h1>
            <p className="text-sm text-[#93A2B7]">
              Siap bergerak hari ini? Pilih olahraga dan rekam aktivitas GPS Anda.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div
              role="group"
              aria-label="Pilih jenis olahraga"
              className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#0B1220] border border-white/[0.07]"
            >
              {SPORTS.map((sport) => {
                const active = selectedSport === sport;
                const locked = trackerStatus !== 'idle';
                return (
                  <button
                    key={sport}
                    type="button"
                    disabled={locked}
                    onClick={() => onSelectSport(sport)}
                    className={`min-h-[44px] px-2 sm:px-3 py-2 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#1B293D] text-[#FF7139]'
                        : 'text-[#93A2B7] hover:text-[#F5F7FB]'
                    } ${locked && !active ? 'opacity-45 cursor-not-allowed' : ''}`}
                  >
                    <SportIcon sport={sport} className="w-3.5 h-3.5 shrink-0" />
                    <span>{getSportLabel(sport)}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onStartActivity}
              className="min-h-[48px] px-5 py-3 rounded-xl bg-[#FF7139] hover:bg-[#ff8352] text-[#0B1220] font-bold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
              <span>
                {trackerStatus === 'idle'
                  ? 'Mulai Aktivitas'
                  : 'Buka Sesi Aktif'}
              </span>
            </button>
          </div>
        </div>
        {trackerStatus !== 'idle' && (
          <p className="mt-3 text-xs text-[#FF7139]">
            Jenis olahraga terkunci selama sesi pelacakan GPS masih berjalan atau dijeda.
          </p>
        )}
      </section>

      {/* Weekly Summary KPIs */}
      <section aria-label="Ringkasan minggu ini" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#141F30] border border-white/[0.07] p-5">
          <p className="text-xs font-medium text-[#93A2B7]">
            Total Jarak Minggu Ini
          </p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#F5F7FB]">
              {formatDistanceKm(weekData.weeklyDistanceMeters)}
            </span>
            <span className="text-sm text-[#93A2B7]">km</span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#141F30] border border-white/[0.07] p-5">
          <p className="text-xs font-medium text-[#93A2B7]">
            Total Aktivitas Minggu Ini
          </p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#F5F7FB]">
              {weekData.weeklyCount}
            </span>
            <span className="text-sm text-[#93A2B7]">sesi</span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#141F30] border border-white/[0.07] p-5">
          <p className="text-xs font-medium text-[#93A2B7]">
            Total Durasi Olahraga
          </p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#F5F7FB]">
              {formatDurationHuman(weekData.weeklyDurationSeconds)}
            </span>
          </div>
        </div>
      </section>

      {/* Weekly Target + Weekly Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-5 rounded-2xl bg-[#141F30] border border-white/[0.07] p-5 flex flex-col justify-between space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F7FB]">
                <Target className="w-4 h-4 text-[#FF7139]" aria-hidden="true" />
                <span>Target Mingguan</span>
              </div>
              <p className="text-xs text-[#93A2B7]">
                Progres jarak Senin – Minggu
              </p>
            </div>
            {!editingGoal && (
              <button
                type="button"
                onClick={() => {
                  setGoalInput(String(profile.weeklyGoalKm));
                  setEditingGoal(true);
                }}
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#1B293D] text-xs font-medium text-[#F5F7FB] hover:bg-white/10 flex items-center gap-1.5 whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ubah Target</span>
              </button>
            )}
          </div>

          {editingGoal ? (
            <form onSubmit={handleSaveGoal} className="space-y-3">
              <label
                htmlFor="dashboard-goal-input"
                className="block text-xs text-[#93A2B7]"
              >
                Target jarak mingguan baru (1 – 500 km)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="dashboard-goal-input"
                  type="number"
                  min={1}
                  max={500}
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#0B1220] border border-white/15 px-3 text-sm font-mono tabular-nums text-[#F5F7FB] focus:outline-none focus:border-[#FF7139]"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 rounded-xl bg-[#FF7139] text-[#0B1220] text-xs font-bold flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Simpan</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono tabular-nums text-xl font-bold text-[#F5F7FB]">
                  {weeklyKm.toFixed(2)} / {profile.weeklyGoalKm} km
                </span>
                <span className="font-mono tabular-nums text-sm font-semibold text-[#52D6A1]">
                  {goalProgressPct}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={goalProgressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Progres target jarak mingguan"
                className="h-3 w-full rounded-full bg-[#0B1220] overflow-hidden"
              >
                <div
                  className="h-full rounded-full bg-[#FF7139] transition-[width] duration-300"
                  style={{width: `${goalProgressPct}%`}}
                />
              </div>
              <p className="text-xs text-[#93A2B7]">
                {weeklyKm >= profile.weeklyGoalKm
                  ? 'Target mingguan tercapai. Pertahankan konsistensi Anda.'
                  : `Tersisa ${Math.max(0, profile.weeklyGoalKm - weeklyKm).toFixed(2)} km lagi untuk mencapai target minggu ini.`}
              </p>
            </div>
          )}
        </section>

        <section className="lg:col-span-7 rounded-2xl bg-[#141F30] border border-white/[0.07] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F7FB]">
              <TrendingUp className="w-4 h-4 text-[#FF7139]" aria-hidden="true" />
              <span>Grafik Aktivitas Mingguan (km)</span>
            </div>
            <span className="text-xs text-[#93A2B7]">Senin – Minggu</span>
          </div>

          {weekData.weeklyCount === 0 ? (
            <div className="h-44 flex flex-col items-center justify-center text-center px-4 rounded-xl bg-[#0B1220]/60">
              <p className="text-sm font-medium text-[#F5F7FB]">
                Belum ada data grafik minggu ini
              </p>
              <p className="text-xs text-[#93A2B7] mt-1 max-w-xs">
                Rekam aktivitas pertama Anda untuk melihat distribusi jarak harian di grafik ini.
              </p>
            </div>
          ) : (
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={weekData.chart}
                  margin={{top: 8, right: 8, left: -20, bottom: 0}}
                >
                  <CartesianGrid
                    stroke="rgba(255,255,255,0.06)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="day"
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
                    cursor={{fill: 'rgba(255,255,255,0.04)'}}
                    contentStyle={{
                      backgroundColor: '#0B1220',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      color: '#F5F7FB',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown) => [`${value} km`, 'Jarak']}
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
          )}
        </section>
      </div>

      {/* Latest Activity Card */}
      <section className="rounded-2xl bg-[#141F30] border border-white/[0.07] p-5">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-base font-bold text-[#F5F7FB]">
            Aktivitas Terakhir
          </h2>
          {latestActivity && (
            <button
              type="button"
              onClick={() => onOpenActivity(latestActivity.id)}
              className="min-h-[40px] px-3 rounded-lg text-xs font-semibold text-[#FF7139] hover:bg-white/5 flex items-center gap-1"
            >
              <span>Lihat Detail</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {latestActivity ? (
          <button
            type="button"
            onClick={() => onOpenActivity(latestActivity.id)}
            className="w-full text-left pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:opacity-90 transition-opacity"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#1B293D] flex items-center justify-center text-[#FF7139] shrink-0">
                <SportIcon sport={latestActivity.sportType} className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#F5F7FB] truncate">
                  {latestActivity.title}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#93A2B7]">
                  <span>{getSportLabel(latestActivity.sportType)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" aria-hidden="true" />
                    {formatDateTimeId(latestActivity.startedAt)}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 sm:gap-6 shrink-0">
              <div>
                <p className="text-[11px] text-[#93A2B7]">Jarak</p>
                <p className="font-mono tabular-nums text-sm font-bold text-[#F5F7FB]">
                  {formatDistanceKm(latestActivity.distanceMeters)} km
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#93A2B7]">Durasi</p>
                <p className="font-mono tabular-nums text-sm font-bold text-[#F5F7FB]">
                  {formatDuration(latestActivity.durationSeconds)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#93A2B7]">
                  {latestActivity.sportType === 'cycling' ? 'Kecepatan' : 'Pace'}
                </p>
                <p className="font-mono tabular-nums text-sm font-bold text-[#F5F7FB]">
                  {latestActivity.sportType === 'cycling'
                    ? `${formatSpeed(latestActivity.averageSpeedKmh)} km/j`
                    : `${formatPace(latestActivity.averagePaceSecondsPerKm)} /km`}
                </p>
              </div>
            </div>
          </button>
        ) : (
          <div className="pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-[#F5F7FB]">
                Belum ada aktivitas tersimpan
              </p>
              <p className="text-xs text-[#93A2B7]">
                Aktivitas olahraga yang Anda rekam dengan GPS akan muncul di sini.
              </p>
            </div>
            <button
              type="button"
              onClick={onStartActivity}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B293D] hover:bg-white/10 text-xs font-semibold text-[#F5F7FB] whitespace-nowrap self-start sm:self-auto"
            >
              Rekam Aktivitas Pertama
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
