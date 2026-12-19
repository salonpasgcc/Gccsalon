import { CalendarDays, Clock, User, X } from 'lucide-react';
import { useStore } from '../store';
import { useBrand } from '../brand';
import {
  bookingTotal, formatDateLabel, formatPrice, formatTime, serviceById, shortId, specialistById,
} from '../data';
import { PaymentBadge, StatusBadge } from './Badges';
import { useI18n } from '../i18n';

export function MyBookings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { bookings, services, specialists } = useStore();
  const { settings } = useBrand();
  const { t, isArabic } = useI18n();
  const cur = settings.currency;

  if (!open) return null;

  const recent = [...bookings].sort((a, b) => b.createdAt - a.createdAt).slice(0, 12);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir={isArabic ? "rtl" : "ltr"}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className="glass-strong relative w-full max-w-lg rounded-3xl shadow-glass animate-fade-up">
        <header className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div>
            <p className="micro-label">{t('Your visits')}</p>
            <h2 className="mt-1 font-display text-2xl text-pearl-50">{t('My Bookings')}</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-full border border-white/10 p-2 text-pearl-300 transition-all hover:border-gold-400/60 hover:text-gold-300"
            aria-label={t("Close")}
          >
            <X size={16} />
          </button>
        </header>
        <div className="max-h-[60vh] space-y-3 overflow-y-auto px-6 py-5">
          {recent.length === 0 && (
            <p className="py-8 text-center text-sm text-pearl-400">{t('No bookings yet.')}</p>
          )}
          {recent.map((b) => {
            const sp = specialists.find((person) => person.id === b.specialistId) ?? specialistById(b.specialistId);
            return (
              <div key={b.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-pearl-50">
                      {b.serviceIds
                        .map((id) => serviceById(id, services)?.name ? t((isArabic && serviceById(id, services)!.nameAr ? serviceById(id, services)!.nameAr! : serviceById(id, services)!.name)) : undefined)
                        .filter(Boolean)
                        .join(' + ')}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-pearl-300">
                      <span className="flex items-center gap-1">
                        <CalendarDays size={12} /> {formatDateLabel(b.date)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={12} /> {formatTime(b.time)}
                      </span>
                      <span className="flex items-center gap-1">
                        <User size={12} /> {sp ? (isArabic && sp.nameAr ? sp.nameAr : sp.name) : t('Any Specialist')}
                      </span>
                    </p>
                  </div>
                  <span className="font-mono text-[10px] text-pearl-400">LM-{shortId(b.id)}</span>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div className="flex gap-2">
                    <StatusBadge status={b.status} />
                    <PaymentBadge payment={b.payment} />
                  </div>
                  <span className="text-sm font-semibold text-gold-300">
                    {formatPrice(bookingTotal(b, services), cur)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
