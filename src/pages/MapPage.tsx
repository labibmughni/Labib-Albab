import React, {useMemo, useState} from 'react';
import {
  Calendar,
  Crosshair,
  MapPin,
  Navigation,
  Route,
} from 'lucide-react';
import {RouteMap} from '../components/RouteMap';
import {SportIcon} from '../components/SportIcon';
import type {Activity, RoutePoint, SportType} from '../types/activity';
import {
  formatDateTimeId,
  formatDistanceKm,
  formatDuration,
  getSportLabel,
} from '../utils/format';

interface MapPageProps {
  activities: Activity[];
  currentPosition: RoutePoint | null;
  gpsMessage: string;
  isOnline: boolean;
  onCheckGps: () => void;
  onStartTrack: () => void;
  onOpenActivityDetail: (activityId: string) => void;
}

type SportFilter = 'all' | SportType;

export const MapPage: React.FC<MapPageProps> = ({
  activities,
  currentPosition,
  gpsMessage,
  isOnline,
  onCheckGps,
  onStartTrack,
  onOpenActivityDetail,
}) => {
  const [sportFilter, setSportFilter] = useState<SportFilter>('all');
  const [focusedActivityId, setFocusedActivityId] = useState<string | null>(
    null,
  );

  const activitiesWithRoutes = useMemo(() => {
    return activities.filter((act) => {
      if (act.routePoints.length === 0) return false;
      if (sportFilter !== 'all' && act.sportType !== sportFilter) return false;
      return true;
    });
  }, [activities, sportFilter]);

  const activeRouteActivity = useMemo(() => {
    if (activitiesWithRoutes.length === 0) return null;
    return (
      activitiesWithRoutes.find((a) => a.id === focusedActivityId) ??
      activitiesWithRoutes[0]
    );
  }, [activitiesWithRoutes, focusedActivityId]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F5F7FB]">
            Peta &amp; Rute GPS
          </h1>
          <p className="text-xs sm:text-sm text-[#93A2B7] mt-0.5">
            Pantau posisi Anda atau tinjau kembali rute latihan yang tersimpan.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCheckGps}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#141F30] border border-white/10 hover:bg-[#1B293D] text-xs font-semibold text-[#F5F7FB] flex items-center gap-1.5 whitespace-nowrap"
          >
            <Crosshair className="w-4 h-4 text-[#FF7139]" aria-hidden="true" />
            <span>Lokasi Saya</span>
          </button>
          <button
            type="button"
            onClick={onStartTrack}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FF7139] hover:bg-[#ff8352] text-[#0B1220] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Navigation className="w-4 h-4" aria-hidden="true" />
            <span>Rekam Rute</span>
          </button>
        </div>
      </div>

      {/* Sport Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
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
              onClick={() => {
                setSportFilter(item.id);
                setFocusedActivityId(null);
              }}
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

        <p className="text-xs text-[#93A2B7] flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#FF7139]" aria-hidden="true" />
          <span>{gpsMessage}</span>
        </p>
      </div>

      {/* Map + Saved Routes Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7">
          <RouteMap
            routePoints={activeRouteActivity?.routePoints ?? []}
            currentPosition={activeRouteActivity ? null : currentPosition}
            hideEndpoints={false}
            isOnline={isOnline}
            heightClass="h-72 sm:h-96 lg:min-h-[420px]"
          />
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-[#141F30] border border-white/[0.08] p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#F5F7FB]">
                <Route className="w-4 h-4 text-[#FF7139]" aria-hidden="true" />
                <span>Rute Tersimpan</span>
              </div>
              <span className="font-mono tabular-nums text-xs text-[#93A2B7]">
                {activitiesWithRoutes.length} rute
              </span>
            </div>

            {activitiesWithRoutes.length === 0 ? (
              <div className="rounded-xl bg-[#0B1220]/70 p-5 text-center space-y-2">
                <p className="text-sm font-medium text-[#F5F7FB]">
                  Belum ada rute GPS tersimpan
                </p>
                <p className="text-xs text-[#93A2B7] leading-relaxed">
                  Ketuk Lokasi Saya untuk melihat titik Anda sekarang, atau mulai rekam aktivitas di menu Olahraga.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {activitiesWithRoutes.map((act) => {
                  const isFocused = activeRouteActivity?.id === act.id;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => setFocusedActivityId(act.id)}
                      className={`w-full text-left rounded-xl p-3 border transition-colors flex items-center justify-between gap-3 ${
                        isFocused
                          ? 'bg-[#1B293D] border-[#FF7139]/55'
                          : 'bg-[#0B1220]/60 border-white/[0.06] hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-[#141F30] flex items-center justify-center text-[#FF7139] shrink-0">
                          <SportIcon sport={act.sportType} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-semibold text-[#F5F7FB] truncate">
                            {act.title}
                          </p>
                          <div className="flex items-center gap-1.5 text-[11px] text-[#93A2B7]">
                            <span>{getSportLabel(act.sportType)}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 truncate">
                              <Calendar className="w-3 h-3 shrink-0" aria-hidden="true" />
                              {formatDateTimeId(act.startedAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono tabular-nums text-xs font-bold text-[#F5F7FB]">
                          {formatDistanceKm(act.distanceMeters)} km
                        </p>
                        <p className="font-mono tabular-nums text-[11px] text-[#93A2B7]">
                          {formatDuration(act.durationSeconds)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {activeRouteActivity && (
            <button
              type="button"
              onClick={() => onOpenActivityDetail(activeRouteActivity.id)}
              className="w-full min-h-[44px] rounded-xl bg-[#1B293D] hover:bg-white/10 text-xs font-semibold text-[#F5F7FB] transition-colors"
            >
              Buka Detail Aktivitas Ini
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
