import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock3, CreditCard, LoaderCircle, ShieldCheck, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatMoney, useBrand } from '../brand';
import { useI18n } from '../i18n';
import { BookingRatingPanel } from './BookingRatingPanel';

type BookingRow = {
  id: string;
  starts_at: string;
  ends_at: string;
  status: string;
  payment_status: string;
  payment_method: string;
  total: number | string;
  customer_name: string;
  staff_id: string;
  salon_id: string;
};
type ServiceLine = { booking_id: string; service_name: string; duration_minutes: number; unit_price: number | string };
type StaffRow = { id: string; display_name: string; display_name_ar: string | null };

export function MyBookings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, isArabic } = useI18n();
  const { settings } = useBrand();
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [lines, setLines] = useState<ServiceLine[]>([]);
  const [staffNames, setStaffNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'upcoming' | 'history'>('upcoming');
  const [ratedIds, setRatedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!open || !supabase) return;
    let active = true;
    setLoading(true);
    setError('');
    setBookings([]);
    setLines([]);
    setStaffNames({});
    setRatedIds(new Set());
    void (async () => {
      try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user?.email || !userData.user.email_confirmed_at) {
        if (active) { setError(t('Please sign in with your verified email to view your visits.')); setLoading(false); }
        return;
      }
      const { data, error: bookingError } = await supabase
        .from('bookings')
        .select('id,starts_at,ends_at,status,payment_status,payment_method,total,customer_name,staff_id,salon_id')
        .order('starts_at', { ascending: false });
      if (bookingError) {
        if (active) { setError(t('Unable to load your appointments.')); setLoading(false); }
        return;
      }
      const rows = (data ?? []) as BookingRow[];
      const ids = rows.map((row) => row.id);
      const staffIds = [...new Set(rows.map((row) => row.staff_id))];
      const [serviceResult, staffResult, ratingResult] = await Promise.all([
        ids.length ? supabase.from('booking_services').select('booking_id,service_name,duration_minutes,unit_price').in('booking_id', ids) : Promise.resolve({ data: [], error: null }),
        staffIds.length ? supabase.from('staff').select('id,display_name,display_name_ar').in('id', staffIds) : Promise.resolve({ data: [], error: null }),
        ids.length ? supabase.from('booking_ratings').select('booking_id').in('booking_id', ids) : Promise.resolve({ data: [], error: null }),
      ]);
      if (!active) return;
      if (serviceResult.error) setError(t('Unable to load your appointments.'));
      else setLines((serviceResult.data ?? []) as ServiceLine[]);
      if (!staffResult.error) {
        const names: Record<string, string> = {};
        ((staffResult.data ?? []) as StaffRow[]).forEach((person) => { names[person.id] = isArabic && person.display_name_ar ? person.display_name_ar : person.display_name; });
        setStaffNames(names);
      }
      setRatedIds(new Set((ratingResult.data ?? []).map((rating: { booking_id: string }) => rating.booking_id)));
      setBookings(rows);
      setLoading(false);
      } catch {
        if (active) {
          setError(t('Unable to load your appointments.'));
          setLoading(false);
        }
      }
    })();
    return () => { active = false; };
  }, [open, isArabic, t]);

  const grouped = (bookingId: string) => lines.filter((line) => line.booking_id === bookingId);
  const statusLabel = (status: string) => t(status.charAt(0).toUpperCase() + status.slice(1).toLowerCase());
  const paymentLabel = (status: string) => status === 'paid' ? t('Paid') : t('Payment pending');
  const dateTime = (value: string) => new Intl.DateTimeFormat(isArabic ? 'ar' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  const { upcoming, history } = useMemo(() => { const now = Date.now(); const next: BookingRow[] = []; const past: BookingRow[] = []; for (const booking of bookings) { const cancelled = ['cancelled', 'canceled', 'no-show'].includes(booking.status.toLowerCase()); if (new Date(booking.starts_at).getTime() >= now && !cancelled) next.push(booking); else past.push(booking); } next.sort((a,b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()); past.sort((a,b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime()); return { upcoming: next, history: past }; }, [bookings]);
  const visibleBookings = activeTab === 'upcoming' ? upcoming : history;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir={isArabic ? 'rtl' : 'ltr'}>
      <button type="button" aria-label={t('Close')} className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <section role="dialog" aria-modal="true" aria-labelledby="my-bookings-title" className="glass-strong relative flex max-h-[85vh] w-full max-w-2xl flex-col rounded-3xl shadow-glass animate-fade-up">
        <header className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div>
            <p className="micro-label text-gold-300">{t('Your Visits')}</p>
            <h2 id="my-bookings-title" className="mt-1 font-display text-2xl text-pearl-50">{t('My Bookings')}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full border border-white/10 p-2 text-pearl-300 transition-all hover:border-gold-400/60 hover:text-gold-300" aria-label={t('Close')}><X size={16}/></button>
        </header>
        <div className="overflow-y-auto px-5 py-5 sm:px-6">
          {loading ? (
            <div className="flex items-center justify-center gap-3 py-14 text-sm text-pearl-300"><LoaderCircle className="animate-spin" size={18}/>{t('Loading your visits…')}</div>
          ) : error ? (
            <div role="alert" className="rounded-2xl border border-rose-300/20 bg-rose-300/5 p-5 text-sm text-rose-100">{error}</div>
          ) : bookings.length === 0 ? (
            <div className="py-12 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold-400/30 bg-gold-400/10"><ShieldCheck size={25} className="text-gold-300"/></div>
              <h3 className="mt-5 text-lg font-medium text-pearl-50">{t('No bookings yet.')}</h3>
              <p className="mt-2 text-sm text-pearl-300">{t('Your confirmed appointments will appear here.')}</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-black/10 p-1.5" role="tablist" aria-label={t('Booking categories')}>
                <button type="button" role="tab" aria-selected={activeTab === 'upcoming'} onClick={() => setActiveTab('upcoming')} className={activeTab === 'upcoming' ? 'rounded-xl bg-gold-400 px-3 py-3 text-sm font-medium text-obsidian-950 shadow-lg' : 'rounded-xl px-3 py-3 text-sm font-medium text-pearl-300 hover:bg-white/5'}>{t('Upcoming')} <span className="ms-1 opacity-75">({upcoming.length})</span></button>
                <button type="button" role="tab" aria-selected={activeTab === 'history'} onClick={() => setActiveTab('history')} className={activeTab === 'history' ? 'rounded-xl bg-gold-400 px-3 py-3 text-sm font-medium text-obsidian-950 shadow-lg' : 'rounded-xl px-3 py-3 text-sm font-medium text-pearl-300 hover:bg-white/5'}>{t('History')} <span className="ms-1 opacity-75">({history.length})</span></button>
              </div>
              {visibleBookings.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.025] py-10 text-center">
                  <CalendarDays size={24} className="mx-auto text-gold-300"/>
                  <p className="mt-3 text-sm font-medium text-pearl-100">{activeTab === 'upcoming' ? t('No upcoming appointments.') : t('No appointment history yet.')}</p>
                  <p className="mt-1 text-xs text-pearl-400">{activeTab === 'upcoming' ? t('Your new confirmed bookings will appear here.') : t('Completed and past appointments will appear here.')}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {visibleBookings.map((booking) => {
                    const services = grouped(booking.id);
                    return (
                      <article key={booking.id} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div><p className="micro-label text-gold-300">{t('Appointment')}</p><p className="mt-1 font-semibold text-pearl-50">{dateTime(booking.starts_at)}</p></div>
                          <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-pearl-200">{statusLabel(booking.status)}</span>
                        </div>
                        <div className="mt-4 space-y-2">
                          {services.map((line, index) => <div key={booking.id + line.service_name + index} className="flex items-center justify-between gap-3 text-sm"><span className="text-pearl-200">{line.service_name}<span className="ms-2 text-xs text-pearl-400">{line.duration_minutes} {t('min')}</span></span><span className="text-pearl-300">{formatMoney(Number(line.unit_price), settings.currency)}</span></div>)}
                        </div>
                        <div className="mt-4 grid grid-cols-1 gap-2 border-t border-white/10 pt-4 text-xs text-pearl-300 sm:grid-cols-2">
                          <div className="flex items-center gap-2"><CalendarDays size={14}/>{t('Specialist')}: {staffNames[booking.staff_id] ?? t('Assigned specialist')}</div>
                          <div className="flex items-center gap-2"><Clock3 size={14}/>{dateTime(booking.ends_at)}</div>
                          <div className="flex items-center gap-2"><CreditCard size={14}/>{paymentLabel(booking.payment_status)}</div>
                          <div className="flex items-center gap-2"><CheckCircle2 size={14}/>{t('Total')}: <strong className="text-gold-300">{formatMoney(Number(booking.total), settings.currency)}</strong></div>
                        </div>
                        {booking.status.toLowerCase() === 'completed' && <BookingRatingPanel bookingId={booking.id} salonId={booking.salon_id} staffId={booking.staff_id} alreadyRated={ratedIds.has(booking.id)} onSaved={() => setRatedIds((previous) => new Set(previous).add(booking.id))}/>}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
