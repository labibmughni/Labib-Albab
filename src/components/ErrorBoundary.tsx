import React from 'react';
import {AlertTriangle, RotateCcw} from 'lucide-react';
import {getUserFacingFirestoreMessage} from '../services/firestoreError';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false, error: null};
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {hasError: true, error};
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('PACEUP ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      const friendly = getUserFacingFirestoreMessage(this.state.error);
      return (
        <div className="min-h-screen bg-[#0B1220] text-[#F5F7FB] flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#141F30] border border-[#FF5D68]/35 p-6 space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#FF5D68]/15 text-[#FF5D68] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl font-bold text-[#F5F7FB]">
              Terjadi Gangguan Aplikasi
            </h1>
            <p className="text-xs sm:text-sm text-[#93A2B7] leading-relaxed break-words">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] rounded-xl bg-[#FF7139] hover:bg-[#ff8352] text-[#0B1220] text-sm font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Muat Ulang Aplikasi</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
