import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export const ToastContainer: React.FC<{
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div
      className="fixed top-4 right-4 z-[70] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium shadow-lg border transition-all ${
            t.type === 'success'
              ? 'bg-[#E5F6EE] text-[#28634B] border-[#3E8E6E]/25 dark:bg-[#1E352B] dark:text-[#A4E8C9] dark:border-[#7EDAB2]/25'
              : t.type === 'error'
              ? 'bg-[#FCE9EE] text-[#8E2F44] border-[#B84A62]/25 dark:bg-[#3A1E26] dark:text-[#F5B0BF] dark:border-[#F28FA4]/25'
              : 'bg-[#FFFCFF] text-[#514466] border-[#514466]/15 dark:bg-[#2C243D] dark:text-[#F5F0FC] dark:border-[#C8B6E8]/20'
          }`}
        >
          {t.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          {t.type === 'error' && <AlertTriangle className="h-4 w-4 shrink-0" />}
          {t.type === 'info' && <Info className="h-4 w-4 shrink-0" />}
          <span className="flex-1">{t.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100 p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

export interface ConfirmState {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => Promise<void> | void;
  onConfirm: () => Promise<void> | void;
}

export const ConfirmModal: React.FC<{
  state: ConfirmState | null;
  onClose: () => void;
}> = ({ state, onClose }) => {
  if (!state) return null;
  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-[#171320]/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#FFFCFF] dark:bg-[#221C30] p-6 shadow-2xl border border-[#514466]/12 dark:border-[#C8B6E8]/15">
        <h3
          id="confirm-modal-title"
          className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC]"
        >
          {state.title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#75658E] dark:text-[#BEB2D4]">
          {state.message}
        </p>

        {state.secondaryActionLabel && state.onSecondaryAction && (
          <button
            type="button"
            onClick={async () => {
              await state.onSecondaryAction?.();
            }}
            className="mt-4 w-full rounded-xl border border-[#A58BCB]/40 bg-[#F3EDFA] dark:bg-[#2C243D] py-2.5 px-4 text-sm font-semibold text-[#514466] dark:text-[#F5F0FC] transition hover:bg-[#EAE0F6] dark:hover:bg-[#352C49] min-h-[44px]"
          >
            {state.secondaryActionLabel}
          </button>
        )}

        <div className="mt-5 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#75658E] dark:text-[#BEB2D4] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D] transition min-h-[44px]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={async () => {
              await state.onConfirm();
              onClose();
            }}
            className={`rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition min-h-[44px] ${
              state.danger
                ? 'bg-[#C4556E] hover:bg-[#AA425A]'
                : 'bg-[#A58BCB] hover:bg-[#8E72B8]'
            }`}
          >
            {state.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const EmptyStateCard: React.FC<{
  imageSrc: string;
  imageAlt: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ imageSrc, imageAlt, title, description, actionLabel, onAction }) => (
  <div className="kawaii-card flex flex-col items-center justify-center text-center px-6 py-10">
    <div className="h-32 w-32 rounded-3xl overflow-hidden bg-[#F3EDFA] dark:bg-[#2C243D] mb-4 flex items-center justify-center">
      <img
        src={imageSrc}
        alt={imageAlt}
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover"
      />
    </div>
    <h3 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC]">
      {title}
    </h3>
    <p className="mt-1.5 max-w-sm text-sm text-[#75658E] dark:text-[#BEB2D4]">
      {description}
    </p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-5 rounded-xl bg-[#A58BCB] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#8E72B8] active:scale-[0.98] min-h-[44px]"
      >
        {actionLabel}
      </button>
    )}
  </div>
);
