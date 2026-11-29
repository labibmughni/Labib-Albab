export type SwUpdateHandler = (reloadPage?: boolean) => Promise<void>;

let pendingUpdateHandler: SwUpdateHandler | null = null;
let offlineReadyFlag = false;
let needRefreshFlag = false;

export const PWA_OFFLINE_READY_EVENT = 'paceup:sw-offline-ready';
export const PWA_NEED_REFRESH_EVENT = 'paceup:sw-need-refresh';

export function notifySwOfflineReady(): void {
  offlineReadyFlag = true;
  window.dispatchEvent(new CustomEvent(PWA_OFFLINE_READY_EVENT));
}

export function notifySwNeedRefresh(updater: SwUpdateHandler): void {
  needRefreshFlag = true;
  pendingUpdateHandler = updater;
  window.dispatchEvent(new CustomEvent(PWA_NEED_REFRESH_EVENT));
}

export function getPwaSwState() {
  return {
    offlineReady: offlineReadyFlag,
    needRefresh: needRefreshFlag,
  };
}

export async function applyPwaUpdate(): Promise<void> {
  if (pendingUpdateHandler) {
    await pendingUpdateHandler(true);
  } else {
    window.location.reload();
  }
}
