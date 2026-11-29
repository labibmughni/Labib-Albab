import React from 'react';
import {AlertCircle, CheckCircle2, Info, X} from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export const Toast: React.FC<ToastProps> = ({toast, onDismiss}) => {
  if (!toast) return null;

  const icon =
    toast.variant === 'success' ? (
      <CheckCircle2 className="w-4 h-4 text-[#52D6A1] shrink-0" aria-hidden="true" />
    ) : toast.variant === 'error' ? (
      <AlertCircle className="w-4 h-4 text-[#FF5D68] shrink-0" aria-hidden="true" />
    ) : (
      <Info className="w-4 h-4 text-[#FF7139] shrink-0" aria-hidden="true" />
    );

  const borderClass =
    toast.variant === 'success'
      ? 'border-[#52D6A1]/35'
      : toast.variant === 'error'
        ? 'border-[#FF5D68]/40'
        : 'border-white/15';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-14 lg:top-5 right-4 left-4 sm:left-auto sm:w-96 z-50 pointer-events-none"
    >
      <div
        className={`pointer-events-auto flex items-start gap-3 rounded-xl bg-[#141F30] border ${borderClass} px-4 py-3 shadow-xl`}
      >
        <div className="mt-0.5">{icon}</div>
        <p className="text-sm text-[#F5F7FB] leading-snug flex-1">
          {toast.message}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup notifikasi"
          className="min-h-[32px] min-w-[32px] -mr-1 -mt-1 flex items-center justify-center rounded-lg text-[#93A2B7] hover:text-[#F5F7FB] hover:bg-white/5 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
