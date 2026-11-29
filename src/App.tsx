import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AppShell} from './components/AppShell';
import {Toast, type ToastMessage, type ToastVariant} from './components/Toast';
import {WelcomeScreen} from './components/WelcomeScreen';
import {useFirebaseAuth} from './contexts/FirebaseContext';
import {useGpsTracker} from './hooks/useGpsTracker';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {CommunityPage} from './pages/CommunityPage';
import {DashboardPage} from './pages/DashboardPage';
import {MapPage} from './pages/MapPage';
import {TrackPage} from './pages/TrackPage';
import {YouPage, type YouSubTab} from './pages/YouPage';
import {
  createActivityInFirestore,
  deleteActivityInFirestore,
  deleteAllUserCloudData,
  ensureUserDocuments,
  subscribeToUserActivities,
  subscribeToUserProfile,
  updateActivityVisibilityInFirestore,
  updateUserProfileInFirestore,
} from './services/firebaseStore';
import {getUserFacingFirestoreMessage} from './services/firestoreError';
import {
  clearAllLocalData,
  createActivityId,
  loadActivities,
  loadProfile,
  saveActivities,
  saveProfile,
} from './services/localStore';
import {
  PWA_NEED_REFRESH_EVENT,
  PWA_OFFLINE_READY_EVENT,
  applyPwaUpdate,
  getPwaSwState,
} from './services/pwaEvents';
import type {
  Activity,
  ActivityDraft,
  NavTab,
  UserProfile,
  VisibilityType,
} from './types/activity';

function getInitialTabFromUrl(): NavTab {
  if (typeof window === 'undefined') return 'home';
  const param = new URLSearchParams(window.location.search).get('tab');
  switch (param) {
    case 'home':
    case 'dashboard':
      return 'home';
    case 'map':
      return 'map';
    case 'record':
    case 'track':
      return 'record';
    case 'groups':
    case 'community':
      return 'groups';
    case 'you':
    case 'activities':
    case 'profile':
      return 'you';
    default:
      return 'home';
  }
}

export default function App() {
  const isOnline = useOnlineStatus();
  const {
    user,
    authReady,
    authBusy,
    signInWithGoogle,
    signOutUser,
    deleteCurrentAuthUser,
  } = useFirebaseAuth();

  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [localActivities, setLocalActivities] = useState<Activity[]>(() =>
    loadActivities(),
  );
  const [cloudActivities, setCloudActivities] = useState<Activity[]>([]);
  const [firestoreError, setFirestoreError] = useState<Error | null>(null);

  const [activeTab, setActiveTab] = useState<NavTab>(() =>
    getInitialTabFromUrl(),
  );
  const [youSubTab, setYouSubTab] = useState<YouSubTab>('activities');
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(
    null,
  );
  const [summaryDraft, setSummaryDraft] = useState<ActivityDraft | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [swOfflineReady, setSwOfflineReady] = useState<boolean>(
    () => getPwaSwState().offlineReady,
  );
  const [swUpdateAvailable, setSwUpdateAvailable] = useState<boolean>(
    () => getPwaSwState().needRefresh,
  );

  const syncingPendingRef = useRef(false);
  const tracker = useGpsTracker('running');

  if (firestoreError) {
    throw firestoreError;
  }

  const showToast = useCallback(
    (message: string, variant: ToastVariant = 'info') => {
      setToast({
        id: String(Date.now()),
        message,
        variant,
      });
    },
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const handleOfflineReady = () => {
      setSwOfflineReady(true);
      showToast('App shell offline siap digunakan.', 'success');
    };
    const handleNeedRefresh = () => {
      setSwUpdateAvailable(true);
      showToast(
        'Pembaruan aplikasi tersedia. Buka Anda → Profil untuk memperbarui.',
        'info',
      );
    };

    window.addEventListener(PWA_OFFLINE_READY_EVENT, handleOfflineReady);
    window.addEventListener(PWA_NEED_REFRESH_EVENT, handleNeedRefresh);
    return () => {
      window.removeEventListener(PWA_OFFLINE_READY_EVENT, handleOfflineReady);
      window.removeEventListener(PWA_NEED_REFRESH_EVENT, handleNeedRefresh);
    };
  }, [showToast]);

  // Attach Firestore listeners ONLY when auth is ready and user is authenticated
  useEffect(() => {
    if (!authReady || !user) {
      setCloudActivities([]);
      return;
    }

    let unsubProfile: (() => void) | null = null;
    let unsubActivities: (() => void) | null = null;
    let cancelled = false;

    const initCloud = async () => {
      try {
        const initialCloudProfile = await ensureUserDocuments(
          user,
          loadProfile(),
        );
        if (cancelled) return;
        setProfile(initialCloudProfile);
        saveProfile(initialCloudProfile);

        unsubProfile = subscribeToUserProfile(
          user.uid,
          user.email ?? undefined,
          (nextProfile) => {
            setProfile(nextProfile);
            saveProfile(nextProfile);
          },
          (err) => setFirestoreError(err),
        );

        unsubActivities = subscribeToUserActivities(
          user.uid,
          (nextCloud) => {
            setCloudActivities(nextCloud);
          },
          (err) => setFirestoreError(err),
        );
      } catch (err) {
        if (!cancelled) {
          showToast(getUserFacingFirestoreMessage(err), 'error');
        }
      }
    };

    void initCloud();

    return () => {
      cancelled = true;
      unsubProfile?.();
      unsubActivities?.();
    };
  }, [authReady, user, showToast]);

  const pendingLocalActivities = useMemo(() => {
    if (!user) return localActivities;
    const cloudIds = new Set(cloudActivities.map((a) => a.id));
    return localActivities.filter(
      (a) => a.syncStatus !== 'synced' && !cloudIds.has(a.id),
    );
  }, [user, localActivities, cloudActivities]);

  const activities = useMemo(() => {
    if (!user) {
      return localActivities;
    }
    const merged = [...pendingLocalActivities, ...cloudActivities];
    merged.sort(
      (a, b) =>
        new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
    );
    return merged;
  }, [user, localActivities, pendingLocalActivities, cloudActivities]);

  const syncPendingToCloud = useCallback(async () => {
    if (!user || !isOnline || syncingPendingRef.current) return;
    if (pendingLocalActivities.length === 0) return;

    syncingPendingRef.current = true;
    let syncedCount = 0;
    try {
      const updatedLocal = [...localActivities];
      for (const act of pendingLocalActivities) {
        await createActivityInFirestore(user.uid, act);
        syncedCount += 1;
        const idx = updatedLocal.findIndex((item) => item.id === act.id);
        if (idx >= 0) {
          updatedLocal[idx] = {
            ...updatedLocal[idx],
            userId: user.uid,
            syncStatus: 'synced',
          };
        }
      }
      setLocalActivities(updatedLocal);
      saveActivities(updatedLocal);
      if (syncedCount > 0) {
        showToast(
          `${syncedCount} aktivitas lokal berhasil disinkronkan ke Cloud Firestore.`,
          'success',
        );
      }
    } catch (err) {
      showToast(getUserFacingFirestoreMessage(err), 'error');
    } finally {
      syncingPendingRef.current = false;
    }
  }, [user, isOnline, pendingLocalActivities, localActivities, showToast]);

  useEffect(() => {
    if (user && isOnline && pendingLocalActivities.length > 0) {
      void syncPendingToCloud();
    }
  }, [user, isOnline, pendingLocalActivities.length, syncPendingToCloud]);

  const handleGoogleSignIn = async () => {
    try {
      const signedInUser = await signInWithGoogle();
      if (signedInUser) {
        showToast(
          `Berhasil masuk sebagai ${signedInUser.displayName || signedInUser.email || 'Pengguna Google'}.`,
          'success',
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user')) {
        showToast('Login Google dibatalkan.', 'info');
      } else {
        showToast(
          'Gagal masuk dengan Google. Periksa koneksi atau pengaturan popup browser.',
          'error',
        );
      }
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      clearAllLocalData();
      setCloudActivities([]);
      setLocalActivities([]);
      setProfile(loadProfile());
      setSelectedActivityId(null);
      setActiveTab('home');
      showToast('Anda telah keluar dari akun Google.', 'info');
    } catch {
      showToast('Gagal keluar dari akun.', 'error');
    }
  };

  const handleCompleteOnboardingLocal = (updatedProfile: UserProfile) => {
    const result = saveProfile(updatedProfile);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    setProfile(updatedProfile);
    showToast(`Selamat datang di PACEUP, ${updatedProfile.name}!`, 'success');
  };

  const handleUpdateWeeklyGoal = async (goalKm: number) => {
    const updated: UserProfile = {
      ...profile,
      weeklyGoalKm: goalKm,
    };
    const localResult = saveProfile(updated);
    if (!localResult.ok) {
      showToast(localResult.error, 'error');
      return;
    }
    setProfile(updated);

    if (user && isOnline) {
      try {
        await updateUserProfileInFirestore(user.uid, updated);
      } catch (err) {
        showToast(getUserFacingFirestoreMessage(err), 'error');
        return;
      }
    }
    showToast(`Target mingguan diperbarui ke ${goalKm} km.`, 'success');
  };

  const handleSaveProfile = async (updated: UserProfile) => {
    const localResult = saveProfile(updated);
    if (!localResult.ok) {
      showToast(localResult.error, 'error');
      return;
    }
    setProfile(updated);

    if (user && isOnline) {
      try {
        await updateUserProfileInFirestore(user.uid, updated);
        showToast('Profil dan privasi diperbarui di Cloud Firestore.', 'success');
      } catch (err) {
        showToast(getUserFacingFirestoreMessage(err), 'error');
      }
      return;
    }

    showToast('Profil dan pengaturan privasi disimpan lokal.', 'success');
  };

  const handleStartFromDashboard = () => {
    setSummaryDraft(null);
    setActiveTab('record');
  };

  const handleFinishSession = () => {
    const draft = tracker.finish();
    setSummaryDraft(draft);
    showToast('Sesi GPS dihentikan. Periksa ringkasan aktivitas Anda.', 'info');
  };

  const handleSaveSummary = async (
    title: string,
    visibility: VisibilityType,
  ) => {
    if (!summaryDraft) return;
    const nowIso = new Date().toISOString();
    const canWriteCloud = Boolean(user && isOnline);
    const newActivity: Activity = {
      id: createActivityId(),
      userId: user ? user.uid : profile.id,
      sportType: summaryDraft.sportType,
      title,
      distanceMeters: summaryDraft.distanceMeters,
      durationSeconds: summaryDraft.durationSeconds,
      averagePaceSecondsPerKm: summaryDraft.averagePaceSecondsPerKm,
      averageSpeedKmh: summaryDraft.averageSpeedKmh,
      startedAt: summaryDraft.startedAt,
      finishedAt: summaryDraft.finishedAt,
      createdAt: nowIso,
      visibility,
      routePoints: summaryDraft.routePoints,
      syncStatus: canWriteCloud ? 'synced' : user ? 'pending_sync' : 'local_only',
      schemaVersion: 1,
    };

    if (canWriteCloud && user) {
      try {
        await createActivityInFirestore(user.uid, newActivity);
        setSummaryDraft(null);
        setYouSubTab('activities');
        setSelectedActivityId(newActivity.id);
        setActiveTab('you');
        showToast('Aktivitas berhasil disimpan ke Cloud Firestore.', 'success');
        return;
      } catch (err) {
        newActivity.syncStatus = 'pending_sync';
        showToast(getUserFacingFirestoreMessage(err), 'error');
      }
    }

    const nextLocal = [newActivity, ...localActivities];
    const result = saveActivities(nextLocal);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }

    setLocalActivities(nextLocal);
    setSummaryDraft(null);
    setYouSubTab('activities');
    setSelectedActivityId(newActivity.id);
    setActiveTab('you');
    showToast(
      user && !isOnline
        ? 'Anda sedang offline. Aktivitas disimpan lokal (status: Belum Tersinkronisasi).'
        : 'Aktivitas berhasil disimpan secara lokal di perangkat.',
      'success',
    );
  };

  const handleDiscardSummary = () => {
    setSummaryDraft(null);
    showToast('Ringkasan sesi dibuang.', 'info');
  };

  const handleDeleteActivity = async (id: string) => {
    const isCloudItem = cloudActivities.some((a) => a.id === id);
    if (user && isCloudItem) {
      if (!isOnline) {
        showToast(
          'Tidak dapat menghapus aktivitas cloud saat offline.',
          'error',
        );
        return;
      }
      try {
        await deleteActivityInFirestore(id);
      } catch (err) {
        showToast(getUserFacingFirestoreMessage(err), 'error');
        return;
      }
    }

    const nextLocal = localActivities.filter((a) => a.id !== id);
    const result = saveActivities(nextLocal);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    setLocalActivities(nextLocal);
    if (selectedActivityId === id) {
      setSelectedActivityId(null);
    }
    showToast('Aktivitas berhasil dihapus.', 'info');
  };

  const handleUpdateActivityVisibility = async (
    id: string,
    visibility: VisibilityType,
  ) => {
    const isCloudItem = cloudActivities.some((a) => a.id === id);
    if (user && isCloudItem) {
      if (!isOnline) {
        showToast(
          'Tidak dapat mengubah privasi aktivitas cloud saat offline.',
          'error',
        );
        return;
      }
      try {
        await updateActivityVisibilityInFirestore(id, visibility);
      } catch (err) {
        showToast(getUserFacingFirestoreMessage(err), 'error');
        return;
      }
    }

    const nextLocal = localActivities.map((act) =>
      act.id === id ? {...act, visibility} : act,
    );
    saveActivities(nextLocal);
    setLocalActivities(nextLocal);
    showToast('Visibilitas aktivitas diperbarui.', 'success');
  };

  const handleDeleteAccountOrLocalData = async () => {
    if (user) {
      if (!isOnline) {
        showToast('Penghapusan akun membutuhkan koneksi internet.', 'error');
        return;
      }
      try {
        const cloudIds = cloudActivities.map((a) => a.id);
        await deleteAllUserCloudData(user.uid, cloudIds);
        await deleteCurrentAuthUser();
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('requires-recent-login')) {
          showToast(
            'Demi keamanan, silakan keluar lalu masuk kembali dengan Google sebelum menghapus akun.',
            'error',
          );
          return;
        }
        showToast(getUserFacingFirestoreMessage(err), 'error');
        return;
      }
    }

    const result = clearAllLocalData();
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    setCloudActivities([]);
    setLocalActivities([]);
    setProfile(loadProfile());
    setSelectedActivityId(null);
    setSummaryDraft(null);
    setActiveTab('home');
    showToast(
      user
        ? 'Akun dan seluruh data Cloud Firestore telah dihapus.'
        : 'Seluruh data lokal telah dihapus.',
      'info',
    );
  };

  const handleOpenActivityDetail = (activityId: string) => {
    setYouSubTab('activities');
    setSelectedActivityId(activityId);
    setActiveTab('you');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B1220] text-[#F5F7FB] flex flex-col items-center justify-center gap-3 p-4">
        <img
          src="/icon.svg"
          alt="Logo PACEUP"
          className="w-12 h-12 rounded-2xl"
        />
        <p className="text-sm font-medium text-[#93A2B7]">
          Memuat PACEUP...
        </p>
      </div>
    );
  }

  if (!user && !profile.onboarded) {
    return (
      <>
        <Toast toast={toast} onDismiss={() => setToast(null)} />
        <WelcomeScreen
          initialProfile={profile}
          authBusy={authBusy}
          onGoogleSignIn={handleGoogleSignIn}
          onCompleteLocal={handleCompleteOnboardingLocal}
        />
      </>
    );
  }

  return (
    <>
      <Toast toast={toast} onDismiss={() => setToast(null)} />
      <AppShell
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'you') {
            setSelectedActivityId(null);
          }
        }}
        isOnline={isOnline}
        isAuthenticated={Boolean(user)}
        trackerStatus={tracker.status}
        trackerDurationSeconds={tracker.durationSeconds}
        trackerDistanceMeters={tracker.distanceMeters}
      >
        {activeTab === 'home' && (
          <DashboardPage
            profile={profile}
            activities={activities}
            selectedSport={tracker.sportType}
            trackerStatus={tracker.status}
            onSelectSport={tracker.updateSport}
            onStartActivity={handleStartFromDashboard}
            onOpenActivity={handleOpenActivityDetail}
            onUpdateWeeklyGoal={(km) => void handleUpdateWeeklyGoal(km)}
          />
        )}

        {activeTab === 'map' && (
          <MapPage
            activities={activities}
            currentPosition={tracker.currentPosition}
            gpsMessage={tracker.gpsMessage}
            isOnline={isOnline}
            onCheckGps={tracker.checkGps}
            onStartTrack={() => setActiveTab('record')}
            onOpenActivityDetail={handleOpenActivityDetail}
          />
        )}

        {activeTab === 'record' && (
          <TrackPage
            tracker={tracker}
            summaryDraft={summaryDraft}
            defaultVisibility={profile.defaultVisibility}
            isOnline={isOnline}
            onFinishSession={handleFinishSession}
            onSaveSummary={(title, vis) => void handleSaveSummary(title, vis)}
            onDiscardSummary={handleDiscardSummary}
            onBackToDashboard={() => setActiveTab('home')}
          />
        )}

        {activeTab === 'groups' && (
          <CommunityPage
            activitiesCount={activities.length}
            defaultVisibility={profile.defaultVisibility}
            isAuthenticated={Boolean(user)}
            onGoToTrack={() => setActiveTab('record')}
          />
        )}

        {activeTab === 'you' && (
          <YouPage
            profile={profile}
            activities={activities}
            selectedActivityId={selectedActivityId}
            initialSubTab={youSubTab}
            isOnline={isOnline}
            isAuthenticated={Boolean(user)}
            authBusy={authBusy}
            pendingSyncCount={user ? pendingLocalActivities.length : 0}
            swOfflineReady={swOfflineReady}
            swUpdateAvailable={swUpdateAvailable}
            onApplyPwaUpdate={() => void applyPwaUpdate()}
            onGoogleSignIn={handleGoogleSignIn}
            onSignOut={handleSignOut}
            onSyncPending={syncPendingToCloud}
            onSaveProfile={(updated) => void handleSaveProfile(updated)}
            onDeleteAccountOrLocalData={handleDeleteAccountOrLocalData}
            onSelectActivity={setSelectedActivityId}
            onDeleteActivity={(id) => void handleDeleteActivity(id)}
            onUpdateVisibility={(id, vis) =>
              void handleUpdateActivityVisibility(id, vis)
            }
            onGoToTrack={() => setActiveTab('record')}
          />
        )}
      </AppShell>
    </>
  );
}
