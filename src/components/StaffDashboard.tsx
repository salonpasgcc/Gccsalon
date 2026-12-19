import { useEffect, useState } from 'react';
import { CalendarDays, LogOut, RefreshCw } from 'lucide-react';
import type { BookingStatus } from '../data';
import { formatDateLabel, formatTime } from '../data';
import { listStaffBookings, listStaffServiceNames, updateManagedBookingStatus, type StaffBooking } from '../lib/admin-data';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';

const STATUS_OPTIONS: BookingStatus[] = ['Confirmed', 'In Service', 'Completed', 'Cancelled', 'No-Show'];

export function StaffDashboard({ salonId }: { salonId: string }) {
  const { t } = useI18n();
  const [bookings, setBookings] = useState<StaffBooking[]>([]);
  const [services, setServices] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const reload = async () => {
    setLoading(true);
    setError('');
    try {
      const [nextBookings, nextServices] = await Promise.all([
        listStaffBookings(salonId),
        listStaffServiceNames(salonId),
      ]);
      setBookings(nextBookings);
      setServices(nextServices);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('Unable to load your appointments.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void reload(); }, [salonId, t]);

  const updateStatus = async (booking: StaffBooking, status: BookingStatus) => {
    setBusyId(booking.id);
    setError('');
    try {
      await updateManagedBookingStatus(salonId, booking.id, status);
      setBookings((current) => current.map((item) => item.id === booking.id ? { ...item, status } : item));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('Unable to update appointment status.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="ambient-glow min-h-[70vh]">
      <div className="mx-auto max-w-5xl px-5 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="micro-label text-gold-300">{t('Team workspace')}</p>
            <h1 className="mt-2 font-display text-3xl text-pearl-50">{t('My Appointments')}</h1>
            <p className="mt-2 text-sm text-pearl-300">{t('Only appointments assigned to your staff profile appear here.')}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => void reload()} disabled={loading} className="btn-ghost flex items-center gap-2 px-4 py-2 text-xs"><RefreshCw size={13}/> {t('Refresh')}</button>
            <button onClick={() => void supabase?.auth.signOut()} className="btn-ghost flex items-center gap-2 px-4 py-2 text-xs"><LogOut size={13}/> {t('Sign out')}</button>
          </div>
        </div>

        {error && <p role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">{error}</p>}

        <section className="mt-7 space-y-3">
          {bookings.map((booking) => {
            const names = booking.serviceIds.map((id) => services.find((service) => service.id === id)?.name).filter(Boolean);
            return (
              <article key={booking.id} className="glass rounded-2xl p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-gold-300"><CalendarDays size={13}/>{formatDateLabel(booking.date)} · {formatTime(booking.time)}</div>
                    <h2 className="mt-2 text-lg font-semibold text-pearl-50">{booking.customerName}</h2>
                    {booking.customerPhone && <p className="mt-1 text-sm text-pearl-300">{booking.customerPhone}</p>}
                    <p className="mt-2 text-sm text-pearl-200">{names.join(', ') || t('Appointment')}</p>
                  </div>
                  <span className="rounded-full border border-gold-400/30 bg-gold-400/10 px-3 py-1 text-xs text-gold-300">{t(booking.status)}</span>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
                  <span className="micro-label mr-1">{t('Update status')}</span>
                  {STATUS_OPTIONS.map((status) => (
                    <button key={status} type="button" disabled={busyId === booking.id || booking.status === status}
                      onClick={() => void updateStatus(booking, status)}
                      className={`rounded-full border px-3 py-1.5 text-xs transition-colors disabled:opacity-40 ${booking.status === status ? 'border-gold-400 bg-gold-400 text-obsidian-900' : 'border-white/15 text-pearl-300 hover:border-gold-400/50 hover:text-gold-300'}`}>
                      {t(status)}
                    </button>
                  ))}
                </div>
              </article>
            );
          })}
          {loading && <p className="py-12 text-center text-sm text-pearl-400">{t('Loading your appointments…')}</p>}
          {!loading && !bookings.length && <div className="glass rounded-2xl p-10 text-center"><CalendarDays className="mx-auto text-gold-300" size={28}/><p className="mt-3 text-pearl-100">{t('No assigned appointments yet.')}</p><p className="mt-1 text-sm text-pearl-400">{t('New bookings assigned to you will appear here.')}</p></div>}
        </section>
      </div>
    </main>
  );
}
