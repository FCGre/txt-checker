import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { Messages } from '../i18n';

export type ToastTone = 'info' | 'success' | 'error';

export interface ToastMessage {
  id: number;
  tone: ToastTone;
  text: string;
}

interface ToastHostProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
  t: Messages;
}

const TONE_CLASSES: Record<ToastTone, string> = {
  info: 'border-[#0067C0]/30 text-[#1A1A1A] dark:border-[#4CC2FF]/35 dark:text-[#F0F4F8]',
  success:
    'border-[#0F7B0F]/35 text-[#0B5A0B] dark:border-[#6CCB5F]/40 dark:text-[#B8F2AF]',
  error:
    'border-[#C42B1C]/35 text-[#8A1C1C] dark:border-[#FF99A4]/40 dark:text-[#FFD1D6]',
};

export const ToastHost: React.FC<ToastHostProps> = ({
  toast,
  onDismiss,
  t,
}) => {
  if (!toast) return null;

  const Icon =
    toast.tone === 'success'
      ? CheckCircle2
      : toast.tone === 'error'
        ? AlertCircle
        : Info;

  return (
    <div
      role={toast.tone === 'error' ? 'alert' : 'status'}
      aria-live="polite"
      className="pointer-events-none fixed start-4 bottom-4 z-50 flex max-w-sm justify-start"
    >
      <div
        className={`winui-acrylic winui-popover pointer-events-auto flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${TONE_CLASSES[toast.tone]}`}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="leading-5">{toast.text}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t.dismissToastAria}
          className="ms-1 cursor-pointer rounded p-0.5 opacity-70 transition-opacity hover:opacity-100"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
