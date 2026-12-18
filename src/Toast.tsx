import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastApi } from './hooks';

const ICONS = {
  success: CheckCircle2,
  info: Info,
  error: AlertCircle,
};

const TINT = {
  success: 'text-emerald-300 border-emerald-400/30',
  info: 'text-gold-300 border-gold-400/30',
  error: 'text-red-300 border-red-400/30',
};

export function ToastStack({ api }: { api: ToastApi }) {
  return (
    <div className="fixed bottom-6 right-6 z-[100] flex w-[calc(100%-3rem)] max-w-sm flex-col gap-3">
      {api.toasts.map((t) => {
        const Icon = ICONS[t.kind];
        return (
          <div
            key={t.id}
            className={`glass-strong pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-glass ${TINT[t.kind]} animate-fade-up`}
          >
            <Icon size={18} className="mt-0.5 shrink-0" />
            <p className="flex-1 text-sm text-pearl-100">{t.message}</p>
            <button
              onClick={() => api.dismiss(t.id)}
              className="text-pearl-400 transition-colors hover:text-pearl-100"
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
