import { ShieldCheck, X } from 'lucide-react';
import { useI18n } from '../i18n';

export function MyBookings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, isArabic } = useI18n();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir={isArabic ? 'rtl' : 'ltr'}>
      <button
        type="button"
        aria-label={t('Close')}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="my-bookings-title"
        className="glass-strong relative w-full max-w-lg rounded-3xl shadow-glass animate-fade-up"
      >
        <header className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div>
            <p className="micro-label">{isArabic ? 'زياراتك' : 'YOUR VISITS'}</p>
            <h2 id="my-bookings-title" className="mt-1 font-display text-2xl text-pearl-50">
              {isArabic ? 'حجوزاتي' : 'My Bookings'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/10 p-2 text-pearl-300 transition-all hover:border-gold-400/60 hover:text-gold-300"
            aria-label={t('Close')}
          >
            <X size={16} />
          </button>
        </header>
        <div className="px-6 py-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold-400/30 bg-gold-400/10">
            <ShieldCheck size={25} className="text-gold-300" />
          </div>
          <h3 className="mt-5 text-lg font-medium text-pearl-50">
            {isArabic ? 'سجل الحجوزات قيد التجهيز' : 'Booking history is being secured'}
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-pearl-300">
            {isArabic
              ? 'لحماية خصوصيتك، سيظهر سجل الحجوزات بعد تفعيل الوصول الآمن عبر البريد الإلكتروني. يرجى الاحتفاظ بمرجع الحجز الموجود في تأكيد الموعد.'
              : 'To protect your privacy, booking history will appear here once secure email-based access is fully enabled. Please keep the booking reference shown on your appointment confirmation.'}
          </p>
        </div>
      </section>
    </div>
  );
}
