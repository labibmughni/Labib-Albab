import React, {useEffect, useMemo, useState} from 'react';
import {
  Check,
  Cloud,
  Database,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {PWAInstallButton} from '../components/PWAInstallButton';
import {usePWAInstall} from '../hooks/usePWAInstall';
import type {Activity, UserProfile, VisibilityType} from '../types/activity';
import {
  formatDateShortId,
  formatDistanceKm,
  formatDurationHuman,
  getVisibilityLabel,
} from '../utils/format';

interface ProfilePageProps {
  profile: UserProfile;
  activities: Activity[];
  isOnline: boolean;
  isAuthenticated: boolean;
  authBusy: boolean;
  pendingSyncCount: number;
  swOfflineReady: boolean;
  swUpdateAvailable: boolean;
  onApplyPwaUpdate: () => void;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSyncPending: () => Promise<void>;
  onSaveProfile: (updated: UserProfile) => void;
  onDeleteAccountOrLocalData: () => Promise<void>;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  profile,
  activities,
  isOnline,
  isAuthenticated,
  authBusy,
  pendingSyncCount,
  swOfflineReady,
  swUpdateAvailable,
  onApplyPwaUpdate,
  onGoogleSignIn,
  onSignOut,
  onSyncPending,
  onSaveProfile,
  onDeleteAccountOrLocalData,
}) => {
  const {isInstalled} = usePWAInstall();
  const [name, setName] = useState(profile.name);
  const [username, setUsername] = useState(profile.username);
  const [weeklyGoalKm, setWeeklyGoalKm] = useState(
    String(profile.weeklyGoalKm),
  );
  const [defaultVisibility, setDefaultVisibility] = useState<VisibilityType>(
    profile.defaultVisibility,
  );
  const [confirmReset, setConfirmReset] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);

  useEffect(() => {
    setName(profile.name);
    setUsername(profile.username);
    setWeeklyGoalKm(String(profile.weeklyGoalKm));
    setDefaultVisibility(profile.defaultVisibility);
    setAvatarBroken(false);
  }, [profile]);

  const lifetime = useMemo(() => {
    const totalMeters = activities.reduce((s, a) => s + a.distanceMeters, 0);
    const totalSeconds = activities.reduce((s, a) => s + a.durationSeconds, 0);
    return {
      count: activities.length,
      totalMeters,
      totalSeconds,
    };
  }, [activities]);

  const initials =
    profile.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'PU';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedGoal = Number(weeklyGoalKm);
    const validGoal =
      Number.isFinite(parsedGoal) && parsedGoal >= 1 && parsedGoal <= 500
        ? Math.round(parsedGoal)
        : profile.weeklyGoalKm;

    const cleanUsername =
      username
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_+|_+$/g, '') || profile.username;

    onSaveProfile({
      ...profile,
      name: name.trim().slice(0, 60) || profile.name,
      username: cleanUsername.length >= 3 ? cleanUsername.slice(0, 30) : `${cleanUsername}_user`.slice(0, 30),
      weeklyGoalKm: validGoal,
      defaultVisibility,
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header Summary Card */}
      <section className="rounded-2xl bg-[#141F30] border border-white/[0.08] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            {profile.photoURL && !avatarBroken ? (
              <img
                src={profile.photoURL}
                alt={`Foto profil ${profile.name}`}
                referrerPolicy="no-referrer"
                onError={() => setAvatarBroken(true)}
                className="w-14 h-14 rounded-2xl object-cover border border-white/10 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-[#FF7139] text-[#0B1220] font-display text-xl font-extrabold flex items-center justify-center shrink-0">
                {initials}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#F5F7FB] truncate">
                {profile.name}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#93A2B7]">
                <span>@{profile.username}</span>
                <span aria-hidden="true">·</span>
                <span>Bergabung {formatDateShortId(profile.joinedAt)}</span>
              </div>
              {isAuthenticated && profile.email && (
                <p className="mt-1 text-xs text-[#93A2B7] truncate">
                  {profile.email} (privat)
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 sm:gap-6 pt-4 sm:pt-0 border-t sm:border-t-0 border-white/[0.06]">
            <div>
              <p className="text-[11px] text-[#93A2B7]">Aktivitas</p>
              <p className="font-mono tabular-nums text-base sm:text-lg font-bold text-[#F5F7FB]">
                {lifetime.count}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#93A2B7]">Total Jarak</p>
              <p className="font-mono tabular-nums text-base sm:text-lg font-bold text-[#F5F7FB]">
                {formatDistanceKm(lifetime.totalMeters)} km
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#93A2B7]">Total Durasi</p>
              <p className="font-mono tabular-nums text-base sm:text-lg font-bold text-[#F5F7FB]">
                {formatDurationHuman(lifetime.totalSeconds)}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Edit Profile & Privacy Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-2xl bg-[#141F30] border border-white/[0.08] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-[#F5F7FB]">
            <UserCheck className="w-4 h-4 text-[#FF7139]" aria-hidden="true" />
            <span>Edit Profil &amp; Privasi</span>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="profile-name"
              className="block text-xs font-medium text-[#93A2B7]"
            >
              Nama Tampilan
            </label>
            <input
              id="profile-name"
              type="text"
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#0B1220] border border-white/10 px-3.5 py-2 text-sm text-[#F5F7FB] focus:outline-none focus:border-[#FF7139]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="profile-username"
                className="block text-xs font-medium text-[#93A2B7]"
              >
                Username
              </label>
              <input
                id="profile-username"
                type="text"
                maxLength={30}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[#0B1220] border border-white/10 px-3.5 py-2 text-sm text-[#F5F7FB] focus:outline-none focus:border-[#FF7139]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-goal"
                className="block text-xs font-medium text-[#93A2B7]"
              >
                Target Mingguan (km)
              </label>
              <input
                id="profile-goal"
                type="number"
                min={1}
                max={500}
                value={weeklyGoalKm}
                onChange={(e) => setWeeklyGoalKm(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[#0B1220] border border-white/10 px-3.5 py-2 text-sm font-mono tabular-nums text-[#F5F7FB] focus:outline-none focus:border-[#FF7139]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="profile-visibility"
              className="block text-xs font-medium text-[#93A2B7]"
            >
              Privasi Aktivitas Default
            </label>
            <select
              id="profile-visibility"
              value={defaultVisibility}
              onChange={(e) =>
                setDefaultVisibility(e.target.value as VisibilityType)
              }
              className="w-full min-h-[44px] rounded-xl bg-[#0B1220] border border-white/10 px-3.5 py-2 text-sm text-[#F5F7FB] focus:outline-none focus:border-[#FF7139]"
            >
              <option value="private">{getVisibilityLabel('private')}</option>
              <option value="followers">{getVisibilityLabel('followers')}</option>
              <option value="public">{getVisibilityLabel('public')}</option>
            </select>
            <p className="text-[11px] text-[#93A2B7] leading-relaxed pt-1">
              Data koordinat rute asli tetap tersimpan utuh untuk Anda. Penyamaran ±150 m di titik awal &amp; akhir hanya diterapkan saat rute ditampilkan ke pengguna lain.
            </p>
          </div>

          <button
            type="submit"
            className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FF7139] hover:bg-[#ff8352] text-[#0B1220] text-sm font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Simpan Perubahan</span>
          </button>
        </form>

        {/* Cloud Auth, PWA & Data Management */}
        <div className="lg:col-span-5 space-y-5">
          {/* Firebase Auth & Cloud Sync Card */}
          <section className="rounded-2xl bg-[#141F30] border border-white/[0.08] p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#F5F7FB]">
              <Cloud className="w-4 h-4 text-[#FF7139]" aria-hidden="true" />
              <span>Akun &amp; Sinkronisasi Cloud</span>
            </div>

            {isAuthenticated ? (
              <div className="space-y-3">
                <p className="text-xs text-[#52D6A1]">
                  Terhubung ke Firebase Authentication &amp; Cloud Firestore.
                </p>

                {pendingSyncCount > 0 && (
                  <div className="rounded-xl bg-[#0B1220] border border-[#FF7139]/35 p-3 space-y-2">
                    <p className="text-xs text-[#F5F7FB]">
                      Ada{' '}
                      <strong className="font-mono tabular-nums text-[#FF7139]">
                        {pendingSyncCount}
                      </strong>{' '}
                      aktivitas lokal yang belum tersinkronisasi ke cloud.
                    </p>
                    <button
                      type="button"
                      disabled={!isOnline}
                      onClick={() => void onSyncPending()}
                      className="min-h-[40px] w-full rounded-lg bg-[#FF7139] disabled:opacity-50 text-[#0B1220] text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sinkronkan Sekarang</span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void onSignOut()}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-[#1B293D] hover:bg-white/10 text-xs font-semibold text-[#F5F7FB] flex items-center justify-center gap-2 transition-colors"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Keluar (Logout)</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[#93A2B7] leading-relaxed">
                  Masuk dengan Google untuk menyimpan aktivitas Anda ke Cloud Firestore dan mengaksesnya dari perangkat lain.
                </p>
                <button
                  type="button"
                  disabled={authBusy || !isOnline}
                  onClick={() => void onGoogleSignIn()}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-[#FF7139] hover:bg-[#ff8352] disabled:opacity-55 text-[#0B1220] text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  {authBusy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Menghubungkan...</span>
                    </>
                  ) : (
                    <>
                      <Cloud className="w-4 h-4" aria-hidden="true" />
                      <span>Masuk dengan Google</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </section>

          {/* PWA Status Card */}
          <section className="rounded-2xl bg-[#141F30] border border-white/[0.08] p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#F5F7FB]">
              <Smartphone className="w-4 h-4 text-[#FF7139]" aria-hidden="true" />
              <span>Aplikasi PWA &amp; Status Perangkat</span>
            </div>

            <div className="space-y-2.5 text-xs text-[#93A2B7]">
              <div className="flex items-center gap-2">
                {isOnline ? (
                  <>
                    <Wifi className="w-4 h-4 text-[#52D6A1] shrink-0" aria-hidden="true" />
                    <span className="text-[#F5F7FB]">Koneksi Online</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-4 h-4 text-[#FF7139] shrink-0" aria-hidden="true" />
                    <span className="text-[#FF7139]">
                      Mode Offline — App Shell &amp; Riwayat Lokal Aktif
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-[#93A2B7] shrink-0" aria-hidden="true" />
                <span>
                  Penyimpanan:{' '}
                  <strong className="text-[#F5F7FB]">
                    {isAuthenticated ? 'Cloud Firestore + Cache Lokal' : 'Lokal Perangkat'}
                  </strong>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#52D6A1] shrink-0" aria-hidden="true" />
                <span>Koordinat GPS hanya direkam setelah izin Anda</span>
              </div>

              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#93A2B7] shrink-0" aria-hidden="true" />
                <span>
                  Mode Aplikasi:{' '}
                  <strong className="text-[#F5F7FB]">
                    {isInstalled ? 'Standalone PWA' : 'Browser Web'}
                  </strong>{' '}
                  · Service Worker:{' '}
                  <strong className="text-[#F5F7FB]">
                    {swOfflineReady || 'serviceWorker' in navigator
                      ? 'Aktif (App Shell Offline)'
                      : 'Tidak Didukung'}
                  </strong>
                </span>
              </div>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <PWAInstallButton showManualHint />
              {swUpdateAvailable && (
                <button
                  type="button"
                  onClick={onApplyPwaUpdate}
                  className="min-h-[44px] w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#52D6A1] hover:bg-[#6be0b2] text-[#0B1220] text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>Perbarui Versi PWA</span>
                </button>
              )}
            </div>
          </section>

          {/* Account / Local Data Deletion Card */}
          <section className="rounded-2xl bg-[#141F30] border border-white/[0.08] p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#F5F7FB]">
              {isAuthenticated ? 'Hapus Akun & Data Cloud' : 'Kelola Data Lokal'}
            </h2>
            <p className="text-xs text-[#93A2B7] leading-relaxed">
              {isAuthenticated
                ? 'Menghapus akun akan menghapus seluruh riwayat aktivitas, profil Cloud Firestore, dan data lokal Anda secara permanen.'
                : 'Seluruh riwayat aktivitas dan profil mode lokal tersimpan di penyimpanan browser perangkat Anda.'}
            </p>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full min-h-[44px] px-4 rounded-xl border border-[#FF5D68]/35 bg-[#0B1220] hover:bg-[#FF5D68]/10 text-xs font-semibold text-[#FF5D68] flex items-center justify-center gap-2 transition-colors"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isAuthenticated ? 'Hapus Akun & Data' : 'Hapus Semua Data Lokal'}
                </span>
              </button>
            ) : (
              <div className="space-y-2 pt-1">
                <p className="text-xs text-[#FF5D68] font-medium">
                  Semua data akan dihapus permanen dan tidak bisa dikembalikan. Lanjutkan?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void onDeleteAccountOrLocalData();
                      setConfirmReset(false);
                    }}
                    className="flex-1 min-h-[44px] rounded-xl bg-[#FF5D68] text-[#0B1220] text-xs font-bold"
                  >
                    Ya, Hapus Semua
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 min-h-[44px] rounded-xl bg-[#1B293D] text-xs font-medium text-[#F5F7FB]"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
