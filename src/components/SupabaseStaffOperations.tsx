import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Save } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';

type StaffRow = { id: string; display_name: string; display_name_ar: string | null };
type ServiceRow = { id: string; name: string; name_ar: string | null; is_active: boolean };
type HoursRow = { id: string; staff_id: string; weekday: number; start_time: string; end_time: string; is_day_off: boolean };
type DaySchedule = { off: boolean; start: string; end: string };
type TimeOffRow = { id: string; starts_at: string; ends_at: string; reason: string | null };

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DEFAULT_DAY: DaySchedule = { off: false, start: '09:00', end: '18:00' };

export function SupabaseStaffOperations({ salonId, canManageAssignments = true }: { salonId: string; canManageAssignments?: boolean }) {
  const { t, dir, isArabic } = useI18n();
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [selected, setSelected] = useState('');
  const [schedule, setSchedule] = useState<DaySchedule[]>(DAYS.map(() => ({ ...DEFAULT_DAY })));
  const [assigned, setAssigned] = useState<string[]>([]);
  const [timeOff, setTimeOff] = useState<TimeOffRow[]>([]);
  const [timeOffStart, setTimeOffStart] = useState('');
  const [timeOffEnd, setTimeOffEnd] = useState('');
  const [timeOffReason, setTimeOffReason] = useState('');
  const [timeOffSaving, setTimeOffSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const activeServices = useMemo(() => services.filter((service) => service.is_active), [services]);

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!supabase) { setError(t('Supabase is not configured.')); setLoading(false); return; }
      setLoading(true); setError('');
      const [staffResult, serviceResult] = await Promise.all([
        supabase.from('staff').select('id,display_name,display_name_ar').eq('salon_id', salonId).eq('is_active', true).order('display_name'),
        supabase.from('services').select('id,name,name_ar,is_active').eq('salon_id', salonId).order('name'),
      ]);
      if (!alive) return;
      if (staffResult.error || serviceResult.error) {
        setError(t('Unable to load staff operations.'));
      } else {
        const staffRows = (staffResult.data ?? []) as StaffRow[];
        setStaff(staffRows); setServices((serviceResult.data ?? []) as ServiceRow[]);
        setSelected((current) => current || staffRows[0]?.id || '');
      }
      setLoading(false);
    }
    void load();
    return () => { alive = false; };
  }, [salonId, t]);

  useEffect(() => {
    let alive = true;
    async function loadSelected() {
      if (!supabase || !selected) { setSchedule(DAYS.map(() => ({ ...DEFAULT_DAY }))); setAssigned([]); return; }
      const [hoursResult, assignmentResult, timeOffResult] = await Promise.all([
        supabase.from('staff_working_hours').select('id,staff_id,weekday,start_time,end_time,is_day_off').eq('salon_id', salonId).eq('staff_id', selected),
        supabase.from('staff_services').select('service_id').eq('salon_id', salonId).eq('staff_id', selected),
        supabase.from('staff_time_off').select('id,starts_at,ends_at,reason').eq('salon_id', salonId).eq('staff_id', selected).order('starts_at', { ascending: true }),
      ]);
      if (!alive) return;
      if (hoursResult.error || assignmentResult.error || timeOffResult.error) {
        setError(t('Unable to load schedule.'));
        return;
      }
      const next = DAYS.map(() => ({ ...DEFAULT_DAY }));
      for (const row of (hoursResult.data ?? []) as HoursRow[]) {
        next[row.weekday] = { off: row.is_day_off, start: row.start_time.slice(0, 5), end: row.end_time.slice(0, 5) };
      }
      setSchedule(next);
      setAssigned((assignmentResult.data ?? []).map((row: { service_id: string }) => row.service_id));
      setTimeOff((timeOffResult.data ?? []) as TimeOffRow[]);
      setError(''); setMessage('');
    }
    void loadSelected();
    return () => { alive = false; };
  }, [salonId, selected, t]);

  const addTimeOff = async () => {
    if (!supabase || !selected || !timeOffStart || !timeOffEnd) return;
    const start = new Date(timeOffStart);
    const end = new Date(timeOffEnd);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      setError(t('Time off end must be later than its start.'));
      return;
    }
    setTimeOffSaving(true); setError(''); setMessage('');
    const { data, error: insertError } = await supabase.from('staff_time_off').insert({
      salon_id: salonId, staff_id: selected, starts_at: start.toISOString(),
      ends_at: end.toISOString(), reason: timeOffReason.trim() || null,
    }).select('id,starts_at,ends_at,reason').single();
    setTimeOffSaving(false);
    if (insertError) { setError(t('Unable to save staff schedule.')); return; }
    setTimeOff((current) => [...current, data as TimeOffRow].sort((a, b) => a.starts_at.localeCompare(b.starts_at)));
    setTimeOffStart(''); setTimeOffEnd(''); setTimeOffReason('');
    setMessage(t('Time off saved.'));
  };

  const removeTimeOff = async (id: string) => {
    if (!supabase || !selected) return;
    setError(''); setMessage('');
    const { error: deleteError } = await supabase.from('staff_time_off').delete()
      .eq('id', id).eq('salon_id', salonId).eq('staff_id', selected);
    if (deleteError) { setError(t('Unable to save staff schedule.')); return; }
    setTimeOff((current) => current.filter((item) => item.id !== id));
    setMessage(t('Time off removed.'));
  };

  const save = async () => {
    if (!supabase || !selected) return;
    setSaving(true); setError(''); setMessage('');
    try {
      for (const day of schedule) {
        if (!day.off && day.end <= day.start) throw new Error(t('End time must be later than start time for every working day.'));
      }
      const deleteHours = await supabase.from('staff_working_hours').delete().eq('salon_id', salonId).eq('staff_id', selected);
      if (deleteHours.error) throw new Error(t('Unable to save staff schedule.'));
      const rows = schedule.map((day, weekday) => ({
        salon_id: salonId, staff_id: selected, weekday,
        start_time: day.off ? '09:00' : day.start,
        end_time: day.off ? '18:00' : day.end,
        is_day_off: day.off,
      }));
      const insertHours = await supabase.from('staff_working_hours').insert(rows);
      if (insertHours.error) throw new Error(t('Unable to save staff schedule.'));

      if (canManageAssignments) {
        const deleteAssignments = await supabase.from('staff_services').delete().eq('salon_id', salonId).eq('staff_id', selected);
        if (deleteAssignments.error) throw new Error(t('Unable to save staff schedule.'));
        if (assigned.length) {
          const insertAssignments = await supabase.from('staff_services').insert(
            assigned.map((service_id) => ({ salon_id: salonId, staff_id: selected, service_id })),
          );
          if (insertAssignments.error) throw new Error(t('Unable to save staff schedule.'));
        }
      }
      setMessage(canManageAssignments ? t('Schedule and service assignments saved.') : t('Staff working hours and time off saved.'));
    } catch (cause) {
      setError(cause instanceof Error && cause.message === t('End time must be later than start time for every working day.') ? cause.message : t('Unable to save staff schedule.'));
    } finally { setSaving(false); }
  };

  if (loading) return <p dir={dir} className="text-sm text-pearl-400">{t('Loading staff schedules…')}</p>;
  if (!staff.length) return <p dir={dir} className="glass rounded-2xl p-5 text-sm text-pearl-300">{t('Add an active staff member first, then configure their working hours and services here.')}</p>;

  return <section className="space-y-5" dir={dir}>
    <div className="glass rounded-2xl p-5">
      <div className="mb-4 flex items-center gap-2"><CalendarClock size={17} className="text-gold-300"/><h2 className="font-medium text-pearl-50">{t('Staff schedule & service assignments')}</h2></div>
      <label className="block max-w-sm"><span className="micro-label mb-2 block" >{t('Select specialist')}</span><select className="field" value={selected} onChange={(event) => setSelected(event.target.value)}>{staff.map((person) => <option key={person.id} value={person.id}>{isArabic && person.display_name_ar ? person.display_name_ar : person.display_name}</option>)}</select></label>
    </div>
    <div className="glass rounded-2xl p-5">
      <h3 className="mb-4 text-sm font-medium text-pearl-50">{t('Weekly working hours')}</h3>
      <div className="space-y-3">
        {DAYS.map((day, index) => <div key={day} className="grid items-center gap-3 border-b border-white/5 pb-3 sm:grid-cols-[1fr_auto_auto_auto]">
          <span className="text-sm text-pearl-200">{t(day)}</span>
          <label className="flex items-center gap-2 text-xs text-pearl-300"><input type="checkbox" checked={schedule[index].off} onChange={(event) => setSchedule((current) => current.map((item, i) => i === index ? { ...item, off: event.target.checked } : item))}/>{t('Day off')}</label>
          <input aria-label={t(day) + ' ' + t('Start time')} type="time" className="field sm:w-36" disabled={schedule[index].off} value={schedule[index].start} onChange={(event) => setSchedule((current) => current.map((item, i) => i === index ? { ...item, start: event.target.value } : item))}/>
          <input aria-label={t(day) + ' ' + t('End time')} type="time" className="field sm:w-36" disabled={schedule[index].off} value={schedule[index].end} onChange={(event) => setSchedule((current) => current.map((item, i) => i === index ? { ...item, end: event.target.value } : item))}/>
        </div>)}
      </div>
    </div>
    {canManageAssignments && <div className="glass rounded-2xl p-5">
      <h3 className="mb-3 text-sm font-medium text-pearl-50">{t('Services this specialist can perform')}</h3>
      {activeServices.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{activeServices.map((service) => <label key={service.id} className="flex items-center gap-3 rounded-xl border border-white/10 p-3 text-sm text-pearl-200"><input type="checkbox" checked={assigned.includes(service.id)} onChange={(event) => setAssigned((current) => event.target.checked ? [...current, service.id] : current.filter((id) => id !== service.id))}/ >{isArabic && service.name_ar ? service.name_ar : service.name}</label>)}</div> : <p className="text-sm text-pearl-400" >{t('No active services. Add services first.')}</p>}
    </div>}
    <div className="glass rounded-2xl p-5">
      <h3 className="mb-3 text-sm font-medium text-pearl-50">{t('Time off & leave')}</h3>
      <p className="mb-4 text-xs leading-5 text-pearl-400">{t('Add a date and time range when this specialist cannot accept bookings.')}</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block"><span className="micro-label mb-2 block">{t('Starts')}</span><input className="field" type="datetime-local" value={timeOffStart} onChange={(event) => setTimeOffStart(event.target.value)} /></label>
        <label className="block"><span className="micro-label mb-2 block">{t('Ends')}</span><input className="field" type="datetime-local" value={timeOffEnd} onChange={(event) => setTimeOffEnd(event.target.value)} /></label>
        <label className="block"><span className="micro-label mb-2 block">{t('Reason (optional)')}</span><input className="field" value={timeOffReason} onChange={(event) => setTimeOffReason(event.target.value)} maxLength={160} placeholder={t('Annual leave, appointment…')} /></label>
        <div className="flex items-end"><button disabled={timeOffSaving || !timeOffStart || !timeOffEnd} onClick={() => void addTimeOff()} className="btn-gold w-full px-4 py-3 text-sm disabled:opacity-50">{timeOffSaving ? t('Saving…') : t('Add time off')}</button></div>
      </div>
      <div className="mt-4 space-y-2">
        {timeOff.length ? timeOff.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-3">
          <div className="min-w-0 text-xs text-pearl-200">
            <p>{new Date(item.starts_at).toLocaleString(isArabic ? 'ar-AE' : 'en-AE')} – {new Date(item.ends_at).toLocaleString(isArabic ? 'ar-AE' : 'en-AE')}</p>
            {item.reason && <p className="mt-1 text-pearl-400">{item.reason}</p>}
          </div>
          <button onClick={() => void removeTimeOff(item.id)} className="rounded-lg border border-rose-400/30 px-3 py-2 text-xs text-rose-200 hover:bg-rose-400/10">{t('Remove')}</button>
        </div>) : <p className="text-xs text-pearl-400">{t('No time off has been added.')}</p>}
      </div>
    </div>
    {error && <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-xs text-rose-200">{error}</p>}
    {message && <p role="status" className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-xs text-emerald-200">{message}</p>}
    <button disabled={saving || !selected} onClick={() => void save()} className="btn-gold flex items-center gap-2 px-5 py-3 text-sm disabled:opacity-50"><Save size={14}/>{saving ? t('Saving…') : t('Save schedule & assignments')}</button>
  </section>;
}
