import React, {useEffect, useState} from 'react';
import {Activity as ActivityIcon, BarChart3, User} from 'lucide-react';
import type {Activity, UserProfile, VisibilityType} from '../types/activity';
import {ActivitiesPage} from './ActivitiesPage';
import {ProfilePage} from './ProfilePage';

export type YouSubTab = 'activities' | 'progress' | 'profile';

interface YouPageProps {
  profile: UserProfile;
  activities: Activity[];
  selectedActivityId: string | null;
  initialSubTab?: YouSubTab;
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
  onSelectActivity: (id: string | null) => void;
  onDeleteActivity: (id: string) => void;
  onUpdateVisibility: (id: string, visibility: VisibilityType) => void;
  onGoToTrack: () => void;
}

export const YouPage: React.FC<YouPageProps> = ({
  profile,
  activities,
  selectedActivityId,
  initialSubTab = 'activities',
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
  onSelectActivity,
  onDeleteActivity,
  onUpdateVisibility,
  onGoToTrack,
}) => {
  const [subTab, setSubTab] = useState<YouSubTab>(initialSubTab);

  useEffect(() => {
    if (selectedActivityId) {
      setSubTab('activities');
    }
  }, [selectedActivityId]);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  return (
    <div className="space-y-6">
      {!selectedActivityId && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#F5F7FB]">
              Anda
            </h1>
            <p className="text-xs sm:text-sm text-[#93A2B7] mt-0.5">
              Riwayat aktivitas, statistik progres, dan profil akun PACEUP Anda.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Bagian Anda"
            className="grid grid-cols-3 p-1 rounded-xl bg-[#141F30] border border-white/[0.08] self-stretch sm:self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'activities'}
              onClick={() => setSubTab('activities')}
              className={`min-h-[42px] px-3 sm:px-4 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                subTab === 'activities'
                  ? 'bg-[#FF7139] text-[#0B1220]'
                  : 'text-[#93A2B7] hover:text-[#F5F7FB]'
              }`}
            >
              <ActivityIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Aktivitas</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'progress'}
              onClick={() => setSubTab('progress')}
              className={`min-h-[42px] px-3 sm:px-4 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                subTab === 'progress'
                  ? 'bg-[#FF7139] text-[#0B1220]'
                  : 'text-[#93A2B7] hover:text-[#F5F7FB]'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Progres</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'profile'}
              onClick={() => setSubTab('profile')}
              className={`min-h-[42px] px-3 sm:px-4 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                subTab === 'profile'
                  ? 'bg-[#FF7139] text-[#0B1220]'
                  : 'text-[#93A2B7] hover:text-[#F5F7FB]'
              }`}
            >
              <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Profil</span>
            </button>
          </div>
        </div>
      )}

      {(subTab === 'activities' || subTab === 'progress') && (
        <ActivitiesPage
          activities={activities}
          selectedActivityId={selectedActivityId}
          isOnline={isOnline}
          controlledSubView={subTab === 'progress' ? 'stats' : 'history'}
          hideHeader
          onSelectActivity={onSelectActivity}
          onDeleteActivity={onDeleteActivity}
          onUpdateVisibility={onUpdateVisibility}
          onGoToTrack={onGoToTrack}
        />
      )}

      {subTab === 'profile' && !selectedActivityId && (
        <ProfilePage
          profile={profile}
          activities={activities}
          isOnline={isOnline}
          isAuthenticated={isAuthenticated}
          authBusy={authBusy}
          pendingSyncCount={pendingSyncCount}
          swOfflineReady={swOfflineReady}
          swUpdateAvailable={swUpdateAvailable}
          onApplyPwaUpdate={onApplyPwaUpdate}
          onGoogleSignIn={onGoogleSignIn}
          onSignOut={onSignOut}
          onSyncPending={onSyncPending}
          onSaveProfile={onSaveProfile}
          onDeleteAccountOrLocalData={onDeleteAccountOrLocalData}
        />
      )}
    </div>
  );
};
