import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Clock3, RefreshCw, UserRound } from 'lucide-react';
import { useStore } from '../store';
import { BookingStatus, formatTime, serviceById, todayISO } from '../data';
import { useI18n } from '../i18n';

const statuses: BookingStatus[] = ['Confirmed', 'In Service', 'Completed', 'Cancelled', 'No-Show'];

export function StaffDashboard({ salonId, staffName }: { salonId: string; staffName: string }) {
  const { bookings, services, specialists, loadManagedBookings, updateBookingStatus, toastApi } = useStore();
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState(todayISO());
  const [filter, setFilter] = useState<'All' | BookingStatus>('All');
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  const reload = async () => {
    setLoading(true);
    try {
      await loadManagedBookings(salonId);
      setError('');
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : t('Unable to load your appointments.');
      setError(message);
      toastApi.toast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void reload(); }, [salonId]);

  const visible = useMemo(() => bookings
    .filter((booking) => booking.date === date && (filter === 'All' || booking.status === filter))
    .sort((a, b) => a.time.localeCompare(b.time)), [bookings, date, filter]);

  const changeStatus = async (bookingId: string, status: BookingStatus) => {
    setSavingId(bookingId);
    try {
      await updateBookingStatus(bookingId, status);
      toastApi.toast(t('Appointment status updated.'));
    } catch {
      toastApi.toast(t('Unable to update appointment status.'), 'error');
      await reload();
    } finally {
      setSavingId(null);
    }
  };

  return (
    <main className="ambient-glow min-h-screen">
      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-6 sm:py-10">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="micro-label text-gold-300">{t('Staff workspace')}</p>
            <h1 className="mt-2 font-display text-3xl text-pearl-50">{t('My Appointments')}</h1>
            <p className="mt-2 flex items-center gap-2 text-sm text-pearl-300"><UserRound size={14}/>{staffName}</p>
          </div>
        </div>

        <section className="glass mb-6 flex flex-wrap items-end gap-4 rounded-2xl p-4 sm:p-5">
          <label className="min-w-[180px] flex-1">
            <span className="micro-label mb-2 block">{t('Appointment date')}</span>
            <input type="date" className="field" value={date} onChange={(event) => setDate(event.target.value)}/>
          </label>
          <label className="min-w-[180px] flex-1">
            <span className="micro-label mb-2 block">{t('Status')}</span>
            <select className="field" value={filter} onChange={(event) => setFilter(event.target.value as 'All' | BookingStatus)}>
              <option value="All">{t('All statuses')}</option>
              {statuses.map((status) => <option key={status} value={status}>{t(status)}</option>)}
            </select>
          </label>
          <button onClick={() => void reload()} disabled={loading} className="btn-ghost flex items-center gap-2 px-4 py-3 text-xs"><RefreshCw size={14}/> {t('Refresh')}</button>
        </section>

        {error && <p role="alert" className="mb-4 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">{error}</p>}
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm text-pearl-300">{visible.length} {t(visible.length === 1 ? 'assigned appointment' : 'assigned appointments')}</p>
          <p className="text-xs text-pearl-500">{t('Only your assigned bookings are shown')}</p>
        </div>

        {loading ? <div className="glass rounded-2xl p-8 text-center text-sm text-pearl-300">{t('Loading your appointments…')}</div>
          : visible.length === 0 ? <div className="glass rounded-2xl p-8 text-center"><CalendarDays className="mx-auto mb-3 text-gold-300" size={24}/><p className="text-pearl-100">{t('No assigned appointments for this date.')}</p></div>
          : <div className="space-y-3">
            {visible.map((booking) => {
              const specialist = specialists.find((item) => item.id === booking.specialistId);
              const names = booking.serviceIds.map((id) => serviceById(id, services)?.name).filter(Boolean).join(', ');
              return <article key={booking.id} className="glass rounded-2xl p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-2 text-sm font-semibold text-pearl-50"><Clock3 size={14} className="text-gold-300"/>{formatTime(booking.time)}</p>
                    <h2 className="mt-2 text-lg font-medium text-pearl-50">{booking.customerName}</h2>
                    <p className="mt-1 text-sm text-pearl-300">{names || t('Appointment')}</p>
                    {booking.customerPhone && <a className="mt-2 inline-block text-xs text-gold-300" href={'tel:' + booking.customerPhone}>{booking.customerPhone}</a>}
                    {booking.notes && <p className="mt-2 text-xs text-pearl-400">{t('Note:')} {booking.notes}</p>}
                    <p className="mt-2 text-xs text-pearl-500">{specialist?.name ?? t('Assigned to you')}</p>
                  </div>
                  <span className="rounded-full border border-gold-400/25 bg-gold-400/10 px-3 py-1 text-xs text-gold-300">{t(booking.status)}</span>
                </div>
                <div className="mt-4 border-t border-white/10 pt-4">
                  <label className="micro-label mb-2 block">{t('Update appointment status')}</label>
                  <select className="field" value={booking.status} disabled={savingId === booking.id || loading} onChange={(event) => void changeStatus(booking.id, event.target.value as BookingStatus)}>
                    {statuses.map((status) => <option key={status} value={status}>{t(status)}</option>)}
                  </select>
                </div>
              </article>;
            })}
          </div>}
      </div>
    </main>
  );
}
