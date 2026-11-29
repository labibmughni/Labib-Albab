import React from 'react';
import {
  CircleDot,
  Cloud,
  Home,
  Map as MapIcon,
  User,
  Users,
  WifiOff,
} from 'lucide-react';
import type {NavTab, TrackerStatus} from '../types/activity';
import {formatDuration} from '../utils/format';
import {PWAInstallButton} from './PWAInstallButton';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isOnline: boolean;
  isAuthenticated: boolean;
  trackerStatus: TrackerStatus;
  trackerDurationSeconds: number;
  trackerDistanceMeters: number;
  children: React.ReactNode;
}

const NAV_ITEMS: {id: NavTab; label: string; icon: React.ComponentType<{className?: string}>}[] = [
  {id: 'home', label: 'Home', icon: Home},
  {id: 'map', label: 'Peta', icon: MapIcon},
  {id: 'record', label: 'Olahraga', icon: CircleDot},
  {id: 'groups', label: 'Grup', icon: Users},
  {id: 'you', label: 'Anda', icon: User},
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  isOnline,
  isAuthenticated,
  trackerStatus,
  trackerDurationSeconds,
  trackerDistanceMeters,
  children,
}) => {
  const showFloatingSessionBar =
    trackerStatus !== 'idle' && activeTab !== 'record';

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F5F7FB] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-[#141F30] border-r border-white/[0.07] p-5 justify-between">
        <div className="space-y-7">
          <div className="flex items-center gap-3 px-1">
            <img
              src="/icon.svg"
              alt="Logo PACEUP"
              className="w-9 h-9 rounded-xl shrink-0"
            />
            <span className="font-display text-xl font-extrabold tracking-tight text-[#F5F7FB] whitespace-nowrap">
              PACEUP
            </span>
          </div>

          <nav aria-label="Navigasi utama" className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#FF7139]/15 text-[#FF7139]'
                      : 'text-[#93A2B7] hover:text-[#F5F7FB] hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {showFloatingSessionBar && (
            <button
              type="button"
              onClick={() => onSelectTab('record')}
              className="w-full text-left rounded-xl bg-[#1B293D] border border-[#FF7139]/40 p-3.5 hover:bg-[#1B293D]/80 transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-[#FF7139]">
                <span>
                  {trackerStatus === 'recording'
                    ? 'Sesi Aktif Berjalan'
                    : 'Sesi Dijeda'}
                </span>
                <span>Buka</span>
              </div>
              <div className="mt-1.5 font-mono tabular-nums text-sm text-[#F5F7FB]">
                {formatDuration(trackerDurationSeconds)} ·{' '}
                {(trackerDistanceMeters / 1000).toFixed(2)} km
              </div>
            </button>
          )}
        </div>

        <div className="space-y-3 pt-4 border-t border-white/[0.07]">
          {!isOnline ? (
            <div className="flex items-center gap-2 text-xs text-[#FF7139] px-1">
              <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Mode Offline (Lokal)</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-[#93A2B7] px-1">
              <Cloud
                className={`w-4 h-4 shrink-0 ${
                  isAuthenticated ? 'text-[#52D6A1]' : 'text-[#93A2B7]'
                }`}
                aria-hidden="true"
              />
              <span>
                {isAuthenticated ? 'Cloud Firestore Aktif' : 'Penyimpanan Lokal'}
              </span>
            </div>
          )}
          <PWAInstallButton showManualHint />
          <p className="text-[11px] text-[#93A2B7] px-1">
            Move More. Track Better. Grow Together.
          </p>
        </div>
      </aside>

      {/* Mobile Compact Header (< 52px to stay well under 15% sticky budget) */}
      <header className="lg:hidden sticky top-0 z-30 h-12 px-4 bg-[#0B1220]/90 backdrop-blur-md border-b border-white/[0.07] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icon.svg"
            alt="Logo PACEUP"
            className="w-7 h-7 rounded-lg shrink-0"
          />
          <span className="font-display text-base font-extrabold tracking-tight text-[#F5F7FB] whitespace-nowrap shrink-0">
            PACEUP
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isOnline && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#FF7139] whitespace-nowrap">
              <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Offline</span>
            </span>
          )}
          <PWAInstallButton compact />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pb-20 lg:pb-8">
        {showFloatingSessionBar && (
          <div className="lg:hidden px-4 pt-3">
            <button
              type="button"
              onClick={() => onSelectTab('record')}
              className="w-full min-h-[44px] rounded-xl bg-[#141F30] border border-[#FF7139]/45 px-3.5 py-2 flex items-center justify-between gap-3 text-left"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    trackerStatus === 'recording'
                      ? 'bg-[#52D6A1]'
                      : 'bg-[#FF7139]'
                  }`}
                />
                <span className="text-xs font-semibold text-[#F5F7FB] truncate">
                  {trackerStatus === 'recording'
                    ? 'Rekaman GPS Aktif'
                    : 'Rekaman GPS Dijeda'}
                </span>
              </div>
              <span className="font-mono tabular-nums text-xs text-[#FF7139] font-semibold shrink-0">
                {formatDuration(trackerDurationSeconds)} ·{' '}
                {(trackerDistanceMeters / 1000).toFixed(2)} km
              </span>
            </button>
          </div>
        )}

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation (5 items fit cleanly from 360px+) */}
      <nav
        aria-label="Navigasi bawah"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#141F30]/95 backdrop-blur-md border-t border-white/[0.08] pb-safe"
      >
        <div className="grid grid-cols-5 h-15 items-center max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const isRecordTab = item.id === 'record';
            const isTrackActive = isRecordTab && trackerStatus !== 'idle';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 px-1 transition-colors ${
                  isActive
                    ? 'text-[#FF7139]'
                    : isRecordTab
                      ? 'text-[#F5F7FB] hover:text-[#FF7139]'
                      : 'text-[#93A2B7] hover:text-[#F5F7FB]'
                }`}
              >
                <div className="relative">
                  <Icon
                    className={isRecordTab ? 'w-5 h-5 text-[#FF7139]' : 'w-5 h-5'}
                    aria-hidden="true"
                  />
                  {isTrackActive && (
                    <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-[#52D6A1]" />
                  )}
                </div>
                <span className="text-[10px] font-medium leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
