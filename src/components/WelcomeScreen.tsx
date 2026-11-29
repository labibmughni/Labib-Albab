import React, {useState} from 'react';
import {ArrowRight, Cloud, Loader2, MapPin, ShieldCheck, Timer} from 'lucide-react';
import type {UserProfile} from '../types/activity';

interface WelcomeScreenProps {
  initialProfile: UserProfile;
  authBusy: boolean;
  onGoogleSignIn: () => Promise<void>;
  onCompleteLocal: (updated: UserProfile) => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  initialProfile,
  authBusy,
  onGoogleSignIn,
  onCompleteLocal,
}) => {
  const [name, setName] = useState(
    initialProfile.name === 'Atlet PACEUP' ? '' : initialProfile.name,
  );
  const [goalKm, setGoalKm] = useState(String(initialProfile.weeklyGoalKm));
  const [error, setError] = useState('');

  const handleSubmitLocal = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim() || 'Atlet PACEUP';
    const parsedGoal = Number(goalKm);
    if (!Number.isFinite(parsedGoal) || parsedGoal < 1 || parsedGoal > 500) {
      setError('Masukkan target jarak mingguan antara 1 hingga 500 km.');
      return;
    }

    const cleanUsername =
      trimmedName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '') || 'paceup_athlete';

    onCompleteLocal({
      ...initialProfile,
      name: trimmedName,
      username: cleanUsername,
      weeklyGoalKm: Math.round(parsedGoal),
      onboarded: true,
    });
  };

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F5F7FB] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-6">
          <div className="flex items-center gap-3">
            <img
              src="/icon.svg"
              alt="Logo PACEUP"
              className="w-11 h-11 rounded-xl shrink-0"
            />
            <div>
              <span className="font-display text-2xl font-extrabold tracking-tight text-[#F5F7FB]">
                PACEUP
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F7FB] leading-tight text-balance">
              Move More. Track Better. Grow Together.
            </h1>
            <p className="text-sm sm:text-base text-[#93A2B7] leading-relaxed">
              Rekam lari, jalan kaki, dan bersepeda dengan GPS akurat, peta rute, dan sinkronisasi aman ke Cloud Firestore.
            </p>
          </div>

          <div className="space-y-3 pt-2 border-t border-white/[0.07]">
            <div className="flex items-center gap-3 text-sm text-[#F5F7FB]">
              <MapPin className="w-4 h-4 text-[#FF7139] shrink-0" aria-hidden="true" />
              <span>Pelacakan GPS nyata &amp; peta rute OpenStreetMap</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-[#F5F7FB]">
              <Timer className="w-4 h-4 text-[#52D6A1] shrink-0" aria-hidden="true" />
              <span>Hitung jarak, durasi, pace, dan kecepatan otomatis</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-[#F5F7FB]">
              <Cloud className="w-4 h-4 text-[#FF7139] shrink-0" aria-hidden="true" />
              <span>Login Google &amp; simpan riwayat aktivitas ke Firebase</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-[#F5F7FB]">
              <ShieldCheck className="w-4 h-4 text-[#93A2B7] shrink-0" aria-hidden="true" />
              <span>PWA siap instal dengan cadangan penyimpanan offline</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-2xl bg-[#141F30] border border-white/[0.08] p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#F5F7FB]">
                Masuk dengan Akun Google
              </h2>
              <p className="text-xs text-[#93A2B7] mt-1">
                Sinkronkan riwayat aktivitas dan profil Anda secara aman di Cloud Firestore.
              </p>
            </div>

            <button
              type="button"
              disabled={authBusy}
              onClick={() => void onGoogleSignIn()}
              className="w-full min-h-[48px] rounded-xl bg-[#FF7139] hover:bg-[#ff8352] disabled:opacity-60 text-[#0B1220] font-bold text-sm flex items-center justify-center gap-2.5 transition-colors"
            >
              {authBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Menghubungkan ke Google...</span>
                </>
              ) : (
                <>
                  <Cloud className="w-4 h-4" aria-hidden="true" />
                  <span>Masuk dengan Google</span>
                </>
              )}
            </button>
          </div>

          <form
            onSubmit={handleSubmitLocal}
            className="rounded-2xl bg-[#141F30] border border-white/[0.08] p-6 space-y-4"
          >
            <div>
              <h3 className="text-sm font-bold text-[#F5F7FB]">
                Atau Lanjutkan Mode Lokal
              </h3>
              <p className="text-xs text-[#93A2B7] mt-0.5">
                Anda tetap dapat menghubungkan akun Google kapan saja melalui halaman Profil.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="welcome-name"
                  className="block text-xs font-medium text-[#F5F7FB]"
                >
                  Nama Panggilan
                </label>
                <input
                  id="welcome-name"
                  type="text"
                  maxLength={40}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Raka"
                  className="w-full min-h-[44px] rounded-xl bg-[#0B1220] border border-white/10 px-3.5 py-2 text-sm text-[#F5F7FB] placeholder:text-[#93A2B7]/60 focus:outline-none focus:border-[#FF7139]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="welcome-goal"
                  className="block text-xs font-medium text-[#F5F7FB]"
                >
                  Target Mingguan (km)
                </label>
                <input
                  id="welcome-goal"
                  type="number"
                  min={1}
                  max={500}
                  value={goalKm}
                  onChange={(e) => {
                    setGoalKm(e.target.value);
                    setError('');
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-[#0B1220] border border-white/10 px-3.5 py-2 text-sm font-mono tabular-nums text-[#F5F7FB] focus:outline-none focus:border-[#FF7139]"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs text-[#FF5D68]" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-[#1B293D] hover:bg-white/10 text-[#F5F7FB] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <span>Lanjutkan Mode Lokal</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
