import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import {FirebaseProvider} from './contexts/FirebaseContext.tsx';
import './index.css';
import {
  notifySwNeedRefresh,
  notifySwOfflineReady,
} from './services/pwaEvents.ts';

if ('serviceWorker' in navigator) {
  const updateSW = registerSW({
    immediate: true,
    onOfflineReady() {
      notifySwOfflineReady();
    },
    onNeedRefresh() {
      notifySwNeedRefresh(updateSW);
    },
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <FirebaseProvider>
        <App />
      </FirebaseProvider>
    </ErrorBoundary>
  </StrictMode>,
);
