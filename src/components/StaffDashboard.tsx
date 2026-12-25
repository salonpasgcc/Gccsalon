import { FormEvent, useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, KeyRound, LayoutList, LogOut, RefreshCw, Columns3 } from 'lucide-react';
import type { BookingStatus } from '../data';
import { formatDateLabel, formatTime } from '../data';
import { listStaffTeamCalendar, updateManagedBookingStatus, type StaffBooking } from '../lib/admin-data';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';

const STATUS_OPTIONS: BookingStatus[] = ['Confirmed', 'In Service', 'Completed', 'Cancelled', 'No-Show'];
const SALON_TIME_ZONE = 'Asia/Dubai';
function todayInSalon() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: SALON_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return values.year + '-' + values.month + '-' + values.day;
}
function shiftDay(day: string, amount: number) {
  const [year, month, date] = day.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, date + amount));
  return next.toISOString().slice(0, 10);
}

export function StaffDashboard({ salonId }: { salonId: string }) {
  const { t, isArabic } = useI18n();
  const [bookings, setBookings] = useState<StaffBooking[]>([]);
  const [selectedDay, setSelectedDay] = useState(todayInSalon);
  const [view, setView] = useState<'list' | 'timeline'>('list');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);

  const reload = async () => {
    setLoading(true);
    setError('');
    try {
      const nextBookings = await listStaffTeamCalendar(salonId, selectedDay);
      setBookings(nextBookings);
    } catch {
      setError(t('Unable to load your appointments.'));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void reload(); }, [salonId, selectedDay, t]);

  const grouped = useMemo(() => {
    const map = new Map<string, StaffBooking[]>();
    bookings.forEach(booking => map.set(booking.specialistId, [...(map.get(booking.specialistId) ?? []), booking]));
    return [...map.entries()].map(([id, items]) => ({ id, name: isArabic ? (items[0].specialistNameAr || items[0].specialistName) : items[0].specialistName, items }));
  }, [bookings, isArabic]);

  const handleSignOut = async () => {
    if (!supabase) return;
    const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
    if (signOutError) setError(t('Unable to sign out. Please try again.'));
  };
  const changeOwnPassword = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || newPassword.length < 8) { setError(t('Password must be at least 8 characters.')); return; }
    setPasswordBusy(true); setError(''); setPasswordMessage('');
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword, data: { staff_password_set: true, must_change_password: false } });
      if (updateError) throw updateError;
      setNewPassword('');
      setPasswordMessage(t('Your password has been changed successfully.'));
    } catch { setError(t('Unable to change your password. Please try again.')); }
    finally { setPasswordBusy(false); }
  };
  const updateStatus = async (booking: StaffBooking, status: BookingStatus) => {
    if (!booking.isOwnBooking) return;
    setBusyId(booking.id); setError('');
    try {
      await updateManagedBookingStatus(salonId, booking.id, status);
      setBookings(current => current.map(item => item.id === booking.id ? { ...item, status } : item));
    } catch { setError(t('Unable to update appointment status.')); }
    finally { setBusyId(null); }
  };

  const renderBooking = (booking: StaffBooking) => (
    <article key={booking.id} className="glass rounded-2xl p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-gold-300">
            <span className="font-semibold tabular-nums">{formatTime(booking.time)} – {formatTime(booking.endTime)}</span>
            <span>·</span><span>{isArabic ? (booking.specialistNameAr || booking.specialistName) : booking.specialistName}</span>
          </div>
          <h3 className="mt-2 text-base font-semibold text-pearl-50">{booking.customerName}</h3>
          <p className="mt-1 text-sm text-pearl-200">{(isArabic ? booking.serviceNamesAr : booking.serviceNames).join(', ') || t('Appointment')}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className="rounded-full border border-gold-400/30 bg-gold-400/10 px-3 py-1 text-xs text-gold-300">{t(booking.status)}</span>
          <span className="text-[10px] text-pearl-400">{booking.isOwnBooking ? t('Your booking') : t('Read only')}</span>
        </div>
      </div>
      {booking.isOwnBooking && <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
        <span className="micro-label mr-1">{t('Update status')}</span>
        {STATUS_OPTIONS.map(status => <button key={status} type="button" disabled={busyId === booking.id || booking.status === status}
          onClick={() => void updateStatus(booking, status)}
          className={`rounded-full border px-3 py-1.5 text-xs transition-colors disabled:opacity-40 ${booking.status === status ? 'border-gold-400 bg-gold-400 text-obsidian-900' : 'border-white/15 text-pearl-300 hover:border-gold-400/50 hover:text-gold-300'}`}>{t(status)}</button>)}
      </div>}
    </article>
  );

  return (
    <main className="ambient-glow min-h-[70vh]">
      <div className="mx-auto max-w-6xl px-5 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="micro-label text-gold-300">{t('Team workspace')}</p>
            <h1 className="mt-2 font-display text-3xl text-pearl-50">{t('Team Calendar')}</h1>
            <p className="mt-2 text-sm text-pearl-300">{t('View the team schedule. Other specialists’ appointments are read-only.')}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => void reload()} disabled={loading} className="btn-ghost flex items-center gap-2 px-4 py-2 text-xs"><RefreshCw size={13}/>{t('Refresh')}</button>
            <button onClick={() => void handleSignOut()} className="btn-ghost flex items-center gap-2 px-4 py-2 text-xs"><LogOut size={13}/>{t('Sign out')}</button>
          </div>
        </div>

        {error && <p role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">{error}</p>}
        <section className="glass mt-6 rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button aria-label={t('Previous day')} onClick={() => setSelectedDay(day => shiftDay(day, -1))} className="btn-ghost p-2"><ChevronLeft size={17}/></button>
              <button onClick={() => setSelectedDay(todayInSalon())} className="btn-ghost px-3 py-2 text-xs">{t('Today')}</button>
              <button aria-label={t('Next day')} onClick={() => setSelectedDay(day => shiftDay(day, 1))} className="btn-ghost p-2"><ChevronRight size={17}/></button>
              <strong className="ml-2 text-sm text-pearl-50">{formatDateLabel(selectedDay)}</strong>
            </div>
            <div className="flex rounded-xl border border-white/10 p-1">
              <button onClick={() => setView('list')} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${view === 'list' ? 'bg-gold-400 text-obsidian-900' : 'text-pearl-300'}`}><LayoutList size={14}/>{t('List View')}</button>
              <button onClick={() => setView('timeline')} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${view === 'timeline' ? 'bg-gold-400 text-obsidian-900' : 'text-pearl-300'}`}><Columns3 size={14}/>{t('Timeline View')}</button>
            </div>
          </div>
          <p className="mt-3 text-xs text-pearl-400">{t('All times are shown in the salon timezone (Asia/Dubai).')}</p>
        </section>

        {loading && <p className="py-12 text-center text-sm text-pearl-400">{t('Loading team calendar…')}</p>}
        {!loading && !bookings.length && <div className="glass mt-5 rounded-2xl p-10 text-center"><CalendarDays className="mx-auto text-gold-300" size={28}/><p className="mt-3 text-pearl-100">{t('No team appointments for this day.')}</p></div>}

        {!loading && bookings.length > 0 && view === 'list' && <section className="mt-5 space-y-3">{bookings.map(renderBooking)}</section>}
        {!loading && bookings.length > 0 && view === 'timeline' && <section className="mt-5 overflow-x-auto pb-3">
          <div className="flex min-w-max gap-3">
            {grouped.map(group => <div key={group.id} className="w-80 space-y-3">
              <div className="sticky top-0 rounded-xl border border-gold-400/20 bg-obsidian-900/95 p-3 text-sm font-semibold text-gold-300">{group.name}<span className="ml-2 text-xs text-pearl-400">({group.items.length})</span></div>
              {group.items.map(renderBooking)}
            </div>)}
          </div>
        </section>}

        <form onSubmit={changeOwnPassword} className="glass mt-8 rounded-2xl p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-pearl-50"><KeyRound size={15}/>{t('Change password')}</h2>
          <p className="mt-1 text-xs text-pearl-400">{t('You can change your password whenever you need.')}</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row"><input type="password" minLength={8} required autoComplete="new-password" className="field flex-1" placeholder={t('New password (at least 8 characters)')} value={newPassword} onChange={e=>setNewPassword(e.target.value)}/><button disabled={passwordBusy} className="btn-gold px-4 py-2 text-xs">{passwordBusy?t('Please wait…'):t('Update password')}</button></div>
          {passwordMessage && <p role="status" className="mt-2 text-xs text-emerald-300">{passwordMessage}</p>}
        </form>
      </div>
    </main>
  );
}
