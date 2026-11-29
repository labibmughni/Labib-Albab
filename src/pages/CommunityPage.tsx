import React from 'react';
import {Award, Cloud, Lock, MessageSquare, Shield, Trophy, Users} from 'lucide-react';
import type {VisibilityType} from '../types/activity';
import {getVisibilityLabel} from '../utils/format';

interface CommunityPageProps {
  activitiesCount: number;
  defaultVisibility: VisibilityType;
  isAuthenticated: boolean;
  onGoToTrack: () => void;
}

export const CommunityPage: React.FC<CommunityPageProps> = ({
  activitiesCount,
  defaultVisibility,
  isAuthenticated,
  onGoToTrack,
}) => {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#F5F7FB]">
          Grup &amp; Komunitas
        </h1>
        <p className="text-xs sm:text-sm text-[#93A2B7] mt-1">
          Autentikasi Google dan penyimpanan pribadi Cloud Firestore sudah aktif; fitur klub, tantangan, dan feed sosial disiapkan untuk tahap berikutnya tanpa data sosial palsu.
        </p>
      </div>

      <section className="rounded-2xl bg-[#141F30] border border-white/[0.08] p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#1B293D] flex items-center justify-center text-[#FF7139] shrink-0">
            {isAuthenticated ? (
              <Cloud className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Users className="w-5 h-5" aria-hidden="true" />
            )}
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#F5F7FB]">
              {isAuthenticated
                ? 'Akun Cloud Aktif (Tahap 2)'
                : 'Mode Lokal Aktif (Belum Masuk Google)'}
            </h2>
            <p className="text-xs sm:text-sm text-[#93A2B7] leading-relaxed">
              Saat ini Anda memiliki{' '}
              <strong className="text-[#F5F7FB] font-mono tabular-nums">
                {activitiesCount}
              </strong>{' '}
              aktivitas dengan privasi default{' '}
              <strong className="text-[#F5F7FB]">
                {getVisibilityLabel(defaultVisibility)}
              </strong>
              . Seluruh data aktivitas Anda terlindungi aturan keamanan pemilik di Cloud Firestore.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#52D6A1]">
            <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Perlindungan privasi rute (±150 m titik awal &amp; akhir) siap diterapkan saat fitur feed publik dibuka.
            </span>
          </div>
          <button
            type="button"
            onClick={onGoToTrack}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FF7139] hover:bg-[#ff8352] text-[#0B1220] text-xs font-bold whitespace-nowrap"
          >
            Rekam Aktivitas Sekarang
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#141F30] border border-white/[0.07] p-5 space-y-3">
          <div className="flex items-center gap-2.5 text-sm font-bold text-[#F5F7FB]">
            <MessageSquare className="w-4 h-4 text-[#FF7139]" aria-hidden="true" />
            <span>Fitur Sosial Berikutnya</span>
          </div>
          <ul className="space-y-2 text-xs text-[#93A2B7] leading-relaxed">
            <li>· Activity Feed komunitas nyata dari Cloud Firestore</li>
            <li>· Sistem Follow dan Unfollow antar pengguna</li>
            <li>· Kudos dan komentar pada aktivitas publik/pengikut</li>
            <li>· Proyeksi rute publik tanpa koordinat area rumah</li>
          </ul>
        </div>

        <div className="rounded-2xl bg-[#141F30] border border-white/[0.07] p-5 space-y-3">
          <div className="flex items-center gap-2.5 text-sm font-bold text-[#F5F7FB]">
            <Trophy className="w-4 h-4 text-[#52D6A1]" aria-hidden="true" />
            <span>Tantangan &amp; Papan Peringkat</span>
          </div>
          <ul className="space-y-2 text-xs text-[#93A2B7] leading-relaxed">
            <li>· Tantangan target jarak mingguan dan bulanan</li>
            <li>· Papan peringkat komunitas berdasarkan aktivitas sah</li>
            <li>· Pencapaian pengguna dan lencana konsistensi</li>
          </ul>
        </div>
      </section>

      <div className="flex items-center gap-2 text-xs text-[#93A2B7] px-1">
        <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>
          PACEUP tidak pernah menampilkan feed komunitas palsu atau membagikan lokasi real-time Anda secara otomatis.
        </span>
        <Award className="w-3.5 h-3.5 shrink-0 hidden sm:inline" aria-hidden="true" />
      </div>
    </div>
  );
};
