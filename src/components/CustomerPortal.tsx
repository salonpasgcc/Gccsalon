import { useEffect, useMemo, useState } from 'react';
import {
  CalendarPlus, Clock, Instagram, Mail, MapPin, MessageCircle, Phone, Plus, Sparkles, Star, Users,
} from 'lucide-react';
import { useStore } from '../store';
import {
  CATEGORIES, Category, Service, formatPrice,
} from '../data';
import { useBrand } from '../brand';
import { BookingDrawer } from './BookingDrawer';
import { MyBookings } from './MyBookings';
import { useI18n } from '../i18n';
import { supabase } from '../lib/supabase';
import { SalonGalleryShowcase } from './SalonGallery';

type Filter = 'All' | Category;

export function CustomerPortal({ signedIn, authHidden, customerEmail, customerName, customerPhone, onSignIn, onCreateAccount, onOpenVisits, visitsOpen, onCloseVisits, salonId }: { salonId: string | null; signedIn: boolean; authHidden: boolean; customerEmail: string | null; customerName: string; customerPhone: string; onSignIn: () => void; onCreateAccount: () => void; onOpenVisits: () => void; visitsOpen: boolean; onCloseVisits: () => void }) {
  const { services, specialists, toastApi } = useStore();
  const { toast } = toastApi;
  const { settings } = useBrand();
  const { t, isArabic } = useI18n();
  const [filter, setFilter] = useState<Filter>('All');
  const [bookingOpen, setBookingOpen] = useState(false);
  const [preselect, setPreselect] = useState<string | undefined>(undefined);
  const [ratingSummary, setRatingSummary] = useState<{ salonAverage: number | null; salonCount: number; staff: Record<string, { average: number; count: number }> }>({ salonAverage: null, salonCount: 0, staff: {} });

  useEffect(() => {
    if (!salonId || !supabase) return;
    let active = true;
    void supabase.from('public_booking_ratings').select('salon_id,staff_id,salon_rating,staff_rating').eq('salon_id', salonId).then(({ data, error }) => {
      if (!active || error || !data) return;
      const salonTotal = data.reduce((sum, row) => sum + Number(row.salon_rating), 0);
      const staffTotals: Record<string, { total: number; count: number }> = {};
      data.forEach((row) => { const current = staffTotals[row.staff_id] ?? { total: 0, count: 0 }; current.total += Number(row.staff_rating); current.count += 1; staffTotals[row.staff_id] = current; });
      const staff = Object.fromEntries(Object.entries(staffTotals).map(([id, value]) => [id, { average: value.total / value.count, count: value.count }]));
      setRatingSummary({ salonAverage: data.length ? salonTotal / data.length : null, salonCount: data.length, staff });
    });
    return () => { active = false; };
  }, [salonId]);

  const visible = useMemo(
    () => services.filter((s) => s.active && (filter === 'All' || s.category === filter)),
    [services, filter],
  );

  const [pendingIds, setPendingIds] = useState<string[]>([]);

  const quickAdd = (svc: Service) => {
    setPendingIds((p) => [...p, svc.id]);
    toast(`${isArabic && svc.nameAr ? svc.nameAr : t(svc.name)} ${t('added to your booking')}`, 'info');
  };

  const openBooking = (specialistId?: string) => {
    setPreselect(specialistId);
    setBookingOpen(true);
  };

  const openWithPending = () => {
    setPreselect(undefined);
    setBookingOpen(true);
  };

  const rating = ratingSummary.salonAverage === null ? '—' : ratingSummary.salonAverage.toFixed(1);



  const waNumber = settings.whatsapp.replace(/\D/g, '');

  return (
    <div className="ambient-glow" dir={isArabic ? 'rtl' : 'ltr'}>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="h-full w-full bg-[radial-gradient(ellipse_at_top,_rgba(212,175,55,0.16),_transparent_55%)]" />
          <div className="absolute inset-0 bg-gradient-to-b from-obsidian/70 via-obsidian/80 to-obsidian" />
        </div>
        <div className="relative mx-auto max-w-7xl px-6 pb-20 pt-24 sm:pt-32">
          <div className="max-w-2xl animate-fade-up">
            <p className="micro-label text-gold-300">{settings.cityCountry || settings.address}</p>
            <h1 className="mt-4 font-display text-5xl leading-[1.1] text-pearl-50 sm:text-6xl md:text-7xl">
              {settings.salonName}
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-pearl-300 sm:text-lg">
              {isArabic && settings.taglineAr ? settings.taglineAr : settings.tagline}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                onClick={() => openWithPending()}
                className="btn-gold flex items-center gap-2 px-8 py-4 text-sm"
              >
                <CalendarPlus size={16} /> {t('Book Appointment')}
              </button>
              {signedIn ? (
                <button onClick={onOpenVisits} className="btn-ghost px-6 py-4 text-sm">{t('Your Visits')}</button>
              ) : !authHidden ? (
                <div className="flex flex-wrap gap-3"><button onClick={onSignIn} className="btn-ghost px-6 py-4 text-sm">{t('Sign In')}</button><button onClick={onCreateAccount} className="btn-ghost px-6 py-4 text-sm">{t('Create Account')}</button></div>
              ) : null}
            </div>
            {!signedIn && <p className="mt-3 max-w-xl text-xs text-pearl-400">{t('No account needed — enter your contact details to book.')} {t('Optional: Sign in or create an account to keep track of your visits.')}</p>}
          </div>
          <div className="mt-14 grid max-w-2xl grid-cols-3 gap-4 animate-fade-up" style={{ animationDelay: '120ms' }}>
            {[
              { icon: <Star size={16} />, stat: `${rating} / 5`, label: `${t('Client Rating')} (${ratingSummary.salonCount})` },
              { icon: <Users size={16} />, stat: String(specialists.length), label: t('Specialists') },
              { icon: <Sparkles size={16} />, stat: '60 sec', label: t('Instant Booking') },
            ].map((s) => (
              <div key={s.label} className="glass rounded-2xl p-4 sm:p-5">
                <div className="text-gold-300">{s.icon}</div>
                <p className="mt-2 text-xl font-semibold text-pearl-50 sm:text-2xl">{s.stat}</p>
                <p className="micro-label mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SALON PHOTO SHOWCASE */}
      <SalonGalleryShowcase salonId={salonId} />

      {/* SERVICES */}
      <section className="mx-auto max-w-7xl px-6 py-16 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="micro-label text-gold-300">{t('The Menu')}</p>
            <h2 className="mt-2 font-display text-4xl text-pearl-50">{t('Services')}</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['All', ...CATEGORIES] as Filter[]).map((c) => (
              <button
                key={c}
                onClick={() => setFilter(c)}
                className={`rounded-full border px-4 py-2 text-xs font-medium transition-all duration-300 ${
                  filter === c
                    ? 'border-gold-400 bg-gold-400 text-obsidian-900'
                    : 'border-white/10 bg-white/5 text-pearl-300 hover:border-gold-400/50 hover:text-gold-300'
                }`}
              >
                {t(c)}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((svc) => (
            <article
              key={svc.id}
              className="glass group flex flex-col rounded-2xl p-6 transition-all duration-300 hover:border-gold-400/40 hover:shadow-glow-gold"
            >
              <span className="micro-label text-gold-300">{isArabic && svc.categoryAr ? svc.categoryAr : t(svc.category)}</span>
              <h3 className="mt-3 text-lg font-medium text-pearl-50">{isArabic && svc.nameAr ? svc.nameAr : t(svc.name)}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-pearl-300">{isArabic && svc.descriptionAr ? svc.descriptionAr : t(svc.description)}</p>
              <div className="mt-5 flex items-center justify-between">
                <div className="flex items-center gap-3 text-xs text-pearl-300">
                  <span className="flex items-center gap-1">
                    <Clock size={12} /> {svc.durationMin} {t('min')}
                  </span>
                  <span className="flex items-center gap-1">
                    {formatPrice(svc.price, settings.currency)}
                  </span>
                </div>
                <button
                  onClick={() => quickAdd(svc)}
                  className="btn-ghost flex items-center gap-1 px-3 py-1.5 text-xs"
                >
                  <Plus size={13} /> {t('Add')}
                </button>
              </div>
            </article>
          ))}
          {visible.length === 0 && (
            <p className="col-span-full py-12 text-center text-sm text-pearl-400">
              {t('No services in this category yet.')}
            </p>
          )}
        </div>
      </section>

      {/* SPECIALISTS */}
      <section className="mx-auto max-w-7xl px-6 pb-16 sm:pb-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="micro-label text-gold-300">{t('The Artists')}</p>
            <h2 className="mt-2 font-display text-4xl text-pearl-50">{t('Meet Our Specialists')}</h2>
          </div>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {specialists.map((sp) => (
            <article key={sp.id} className="glass overflow-hidden rounded-2xl transition-all duration-300 hover:border-gold-400/40">
              <div className="relative flex h-72 items-center justify-center overflow-hidden bg-black/20 sm:h-80">
                <img
                  src={sp.photo}
                  alt={sp.name}
                  className="h-full w-full object-contain object-center"
                />
                <span
                  className={`absolute right-3 top-3 flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium backdrop-blur-md ${
                    sp.onDuty
                      ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300'
                      : 'border-zinc-400/40 bg-zinc-400/15 text-zinc-300'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full bg-current ${sp.onDuty ? 'animate-pulse-soft' : ''}`} />
                  {sp.onDuty ? t('Available Today') : t('Off Duty')}
                </span>
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-pearl-50">{isArabic && sp.nameAr ? sp.nameAr : sp.name}</h3>
                  <span className="flex items-center gap-1 text-sm text-gold-300">
                    <Star size={13} fill="currentColor" /> {ratingSummary.staff[sp.id] ? `${ratingSummary.staff[sp.id].average.toFixed(1)} (${ratingSummary.staff[sp.id].count})` : '—'}
                  </span>
                </div>
                <p className="text-xs text-pearl-300">{isArabic && sp.roleAr ? sp.roleAr : t(sp.role)}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {sp.specialties.map((s) => (
                    <span key={s} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] text-pearl-300">
                      {s}
                    </span>
                  ))}
                </div>
                <button
                  onClick={() => openBooking(sp.id)}
                  className="btn-gold mt-5 w-full py-2.5 text-sm"
                >
                  {t('Book with')} {(isArabic && sp.nameAr ? sp.nameAr : sp.name).split(' ')[0]}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/10 py-10">
        <div className="mx-auto max-w-7xl space-y-4 px-6 text-xs text-pearl-400">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="flex items-center gap-2">
              <MapPin size={13} /> {settings.address} · {t('Open Tue–Sun,')} {settings.openTime} – {settings.closeTime}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <a href={`tel:${settings.phone}`} className="flex items-center gap-1.5 transition-colors hover:text-gold-300">
                <Phone size={13} /> {settings.phone}
              </a>
              {waNumber && (
                <a
                  href={`https://wa.me/${waNumber}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-emerald-300 transition-colors hover:text-emerald-200"
                >
                  <MessageCircle size={13} /> {t('Chat on WhatsApp')}
                </a>
              )}
              <a href={`mailto:${settings.email}`} className="flex items-center gap-1.5 transition-colors hover:text-gold-300">
                <Mail size={13} /> {settings.email}
              </a>
              {settings.instagram && (
                <a
                  href={`https://instagram.com/${settings.instagram.replace('@', '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 transition-colors hover:text-gold-300"
                >
                  <Instagram size={13} /> {settings.instagram}
                </a>
              )}
            </div>
          </div>
          <p>© {new Date().getFullYear()} {settings.salonName}. {t('All rights reserved.')}</p>
        </div>
      </footer>

      <BookingDrawer
        open={bookingOpen}
        signedIn={signedIn}
        customerEmail={customerEmail ?? ''}
        customerName={customerName}
        customerPhone={customerPhone}
        onClose={() => {
          setBookingOpen(false);
          setPendingIds([]);
        }}
        preselectedSpecialistId={preselect}
        preselectedServiceIds={pendingIds}
      />
      <MyBookings open={visitsOpen && signedIn} onClose={onCloseVisits} />
    </div>
  );
}
