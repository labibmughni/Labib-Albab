import React, {useState} from 'react';
import {Download, Share, Smartphone, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  showManualHint?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  showManualHint = false,
}) => {
  const {isInstallable, isInstalled, isIOS, isAndroid, install} =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (showManualHint) {
      return (
        <p className="text-sm text-[#52D6A1] flex items-center gap-2">
          <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Aplikasi berjalan dalam mode PWA terinstal.</span>
        </p>
      );
    }
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          compact
            ? 'min-h-[40px] px-3 py-1.5 rounded-lg bg-[#FF7139] hover:bg-[#ff8352] text-[#0B1220] text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0'
            : 'min-h-[44px] w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#FF7139] hover:bg-[#ff8352] text-[#0B1220] text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap'
        }
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{compact ? 'Install' : 'Install Aplikasi PACEUP'}</span>
      </button>
    );
  }

  if (isIOS || showManualHint) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={
            compact
              ? 'min-h-[40px] px-3 py-1.5 rounded-lg border border-white/15 bg-[#1B293D] text-[#F5F7FB] text-xs font-medium flex items-center gap-1.5 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0'
              : 'min-h-[44px] w-full sm:w-auto px-4 py-2.5 rounded-xl border border-white/15 bg-[#1B293D] text-[#F5F7FB] text-sm font-medium flex items-center justify-center gap-2 hover:bg-white/10 transition-colors whitespace-nowrap'
          }
        >
          <Download className="w-4 h-4 text-[#FF7139] shrink-0" aria-hidden="true" />
          <span>{isIOS ? 'Cara Install iOS' : 'Panduan Install PWA'}</span>
        </button>

        {showGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-guide-title"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          >
            <div className="w-full max-w-md rounded-2xl bg-[#141F30] border border-white/10 p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-4">
                <h3
                  id="pwa-guide-title"
                  className="text-lg font-bold text-[#F5F7FB]"
                >
                  {isIOS
                    ? 'Install PACEUP di iPhone / iPad'
                    : 'Install PACEUP ke Layar Utama'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Tutup panduan"
                  className="min-h-[40px] min-w-[40px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-[#93A2B7] hover:text-[#F5F7FB] hover:bg-white/5"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {isIOS ? (
                <ol className="mt-4 space-y-3 text-sm text-[#93A2B7] leading-relaxed">
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-[#FF7139] font-semibold">1.</span>
                    <span>
                      Buka aplikasi ini di browser <strong className="text-[#F5F7FB]">Safari</strong>, lalu ketuk ikon{' '}
                      <span className="inline-flex items-center gap-1 text-[#F5F7FB] font-medium">
                        <Share className="w-3.5 h-3.5" aria-hidden="true" /> Share
                      </span>{' '}
                      di bilah bawah atau atas Safari.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-[#FF7139] font-semibold">2.</span>
                    <span>
                      Gulir ke bawah dan pilih <strong className="text-[#F5F7FB]">Add to Home Screen</strong> (Tambahkan ke Layar Utama).
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-[#FF7139] font-semibold">3.</span>
                    <span>
                      Ketuk <strong className="text-[#F5F7FB]">Add</strong> di sudut kanan atas untuk membuka PACEUP sebagai aplikasi penuh.
                    </span>
                  </li>
                </ol>
              ) : (
                <ol className="mt-4 space-y-3 text-sm text-[#93A2B7] leading-relaxed">
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-[#FF7139] font-semibold">1.</span>
                    <span>
                      Di {isAndroid ? 'Chrome Android' : 'browser Chrome / Edge'}, ketuk ikon menu browser (<strong className="text-[#F5F7FB]">⋮</strong>) di pojok kanan atas.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-[#FF7139] font-semibold">2.</span>
                    <span>
                      Pilih <strong className="text-[#F5F7FB]">Install app</strong> atau <strong className="text-[#F5F7FB]">Add to Home screen</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-[#FF7139] font-semibold">3.</span>
                    <span>
                      Setelah terinstal, ikon PACEUP muncul di layar utama HP dan app shell tetap dapat dibuka saat offline.
                    </span>
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-6 w-full min-h-[44px] rounded-xl bg-[#1B293D] hover:bg-white/10 text-[#F5F7FB] text-sm font-semibold transition-colors"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
