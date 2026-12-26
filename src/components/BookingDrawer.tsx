import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft, ArrowRight, Calendar, Check, CheckCircle2, Clock, CreditCard,
  NotebookPen, PartyPopper, Phone, Mail, User, Users, Wallet,
} from 'lucide-react';
import { Drawer } from './Drawer';
import { useStore } from '../store';
import {
  Category, bookingDuration, bookingTotal,
  formatPrice, serviceById, shortId, todayISO,
} from '../data';
import { useBrand, withTax } from '../brand';
import { useI18n } from '../i18n';
import { createPublicBooking, fetchPublicAvailability } from '../lib/salon-data';
import { getConfiguredSalonSlug, resolveSalonTenant } from '../lib/tenant';

type Props = {
  open: boolean;
  signedIn: boolean;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  onClose: () => void;
  preselectedSpecialistId?: string;
  preselectedServiceIds?: string[];
};

type PayOption = 'Online' | 'At Salon';

const STEPS = ['Services', 'Specialist', 'Date & Time', 'Details', 'Confirmed'];

function datePartsInTimeZone(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

function todayInTimeZone(timeZone: string): string {
  const parts = datePartsInTimeZone(new Date(), timeZone);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function addCalendarDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return next.toISOString().slice(0, 10);
}

function salonClockTime(iso: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const hour = parts.find((part) => part.type === 'hour')?.value ?? '00';
  const minute = parts.find((part) => part.type === 'minute')?.value ?? '00';
  return `${hour}:${minute}`;
}

function formatSalonTime(iso: string, timeZone: string, isArabic: boolean): string {
  return new Intl.DateTimeFormat(isArabic ? 'ar-AE' : 'en-AE', {
    timeZone, hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(new Date(iso));
}

function formatSalonDate(date: string, timeZone: string, isArabic: boolean): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat(isArabic ? 'ar-AE' : 'en-AE', {
    timeZone, weekday: 'short', month: 'short', day: 'numeric',
  }).format(new Date(Date.UTC(year, month - 1, day, 12)));
}

function getSalonDateButtonParts(date: string, timeZone: string, isArabic: boolean) {
  const [year, month, day] = date.split('-').map(Number);
  const parts = new Intl.DateTimeFormat(isArabic ? 'ar-AE' : 'en-AE', {
    timeZone, weekday: 'short', day: 'numeric',
  }).formatToParts(new Date(Date.UTC(year, month - 1, day, 12)));
  return {
    weekday: parts.find((part) => part.type === 'weekday')?.value ?? '',
    day: parts.find((part) => part.type === 'day')?.value ?? '',
  };
}

function salonWallTimeToIso(date: string, time: string, timeZone: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const target = Date.UTC(year, month - 1, day, hour, minute);
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(target));
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const represented = Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day), Number(values.hour), Number(values.minute));
  return new Date(target - (represented - target)).toISOString();
}

export function BookingDrawer({ open, signedIn, customerEmail, customerName, customerPhone, onClose, preselectedSpecialistId, preselectedServiceIds }: Props) {
  const { services, specialists, catalogueStatus, addBooking, isSlotTaken, toastApi } = useStore();
  const { toast } = toastApi;
  const { settings, logoSrc } = useBrand();
  const { t, isArabic } = useI18n();
  const cur = settings.currency;
  // Never offer guessed local slots: booking availability must come from the database.


  const [step, setStep] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [specialistId, setSpecialistId] = useState<string | null>(preselectedSpecialistId ?? null);
  const [date, setDate] = useState(todayISO());
  const [salonTimeZone, setSalonTimeZone] = useState('Asia/Dubai');
  const [time, setTime] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [pay, setPay] = useState<PayOption>('At Salon');
  const [confirmed, setConfirmed] = useState<{ id: string; specialist: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [availableSlots, setAvailableSlots] = useState<{ time: string; label: string; staffId: string }[]>([]);
  const [availableDateStatus, setAvailableDateStatus] = useState<Record<string, boolean | null>>({});
  const [dateAvailabilityLoading, setDateAvailabilityLoading] = useState(false);
  const [availabilityLoaded, setAvailabilityLoaded] = useState(false);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
  const [slotStaffId, setSlotStaffId] = useState<string | null>(null);
  const slots = availabilityLoaded ? availableSlots.map((slot) => slot.time) : [];

  useEffect(() => {
    if (!open) return;
    if (signedIn && customerEmail) setEmail(customerEmail);
    setName(signedIn ? customerName.trim() : '');
    setPhone(signedIn ? customerPhone.trim() : '');
    if (preselectedSpecialistId) setSpecialistId(preselectedSpecialistId);
    if (preselectedServiceIds?.length) {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...preselectedServiceIds])));
    }
    let active = true;
    void resolveSalonTenant().then((tenant) => {
      if (active && tenant?.timezone) {
        setSalonTimeZone(tenant.timezone);
        setDate(todayInTimeZone(tenant.timezone));
      }
    }).catch(() => undefined);
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, signedIn, customerEmail, customerName, customerPhone, preselectedSpecialistId, preselectedServiceIds]);

  useEffect(() => {
    if (!open || step !== 2 || selectedIds.length === 0 || catalogueStatus !== 'ready') return;
    let active = true;
    setAvailabilityLoading(true);
    setAvailabilityLoaded(false);
    setAvailabilityError('');
    setAvailableSlots([]);
    setTime(null);
    setSlotStaffId(null);
    void (async () => {
      try {
        const salonSlug = getConfiguredSalonSlug();
        if (!salonSlug) {
          if (active) setAvailabilityError(t('Unable to load available times.'));
          return;
        }
        const tenant = await resolveSalonTenant();
        if (!tenant) throw new Error('Unable to load available times.');
        const rows = await fetchPublicAvailability({
          salonSlug, serviceIds: selectedIds, date, staffId: specialistId,
        });
        if (!active) return;
        setAvailableSlots(rows.map((row) => ({
          // Keep a machine-safe 24-hour value for booking; use a separate localized label for display.
          time: salonClockTime(row.startsAt, tenant.timezone),
          label: formatSalonTime(row.startsAt, tenant.timezone, isArabic),
          staffId: row.staffId,
        })));
        setAvailabilityLoaded(true);
      } catch {
        if (active) setAvailabilityError(t('Unable to load available times.'));
      } finally {
        if (active) setAvailabilityLoading(false);
      }
    })();
    return () => { active = false; };
  }, [open, step, selectedIds, date, specialistId, catalogueStatus, t, isArabic]);

  const total = useMemo(
    () => withTax(bookingTotal({ serviceIds: selectedIds }, services), settings),
    [selectedIds, services, settings],
  );
  const subtotal = useMemo(
    () => bookingTotal({ serviceIds: selectedIds }, services),
    [selectedIds, services],
  );
  const taxAmount = total - subtotal;
  const duration = useMemo(
    () => bookingDuration({ serviceIds: selectedIds }, services),
    [selectedIds, services],
  );

  const eligible = useMemo(() => {
    const cats = new Set<Category>(
      selectedIds
        .map((id) => serviceById(id, services)?.category)
        .filter(Boolean) as Category[],
    );
    const matching = specialists.filter((s) =>
      selectedIds.length === 0
        ? true
        : [...cats].some((c) => s.specialties.some((sp) => sp.toLowerCase() === c.toLowerCase()) || s.role.toLowerCase().includes(c.split(' ')[0].toLowerCase())),
    );
    return matching.length > 0 ? matching : specialists;
  }, [selectedIds, services, specialists]);

  const reset = () => {
    setStep(0);
    setSelectedIds([]);
    setSpecialistId(null);
    setDate(todayInTimeZone(salonTimeZone));
    setTime(null);
    setName('');
    setPhone('');
    setEmail('');
    setNotes('');
    setPay('At Salon');
    setConfirmed(null);
  };

  const close = () => {
    onClose();
    if (confirmed) reset();
  };

  const toggleService = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const pickSpecialist = (id: string | null) => setSpecialistId(id);

  const confirm = async () => {
    if (submitting || !time) return;
    const normalizedEmail = email.trim().toLowerCase();
    if (!name.trim() || !phone.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || phone.replace(/\D/g, '').length < 7) {
      toast(t('Please enter your name, a valid mobile number, and a valid email address.'), 'error');
      return;
    }
    setSubmitting(true);
    try {
      const salonSlug = getConfiguredSalonSlug();
      const tenant = await resolveSalonTenant();
      if (!salonSlug || !tenant) throw new Error('Unable to confirm this booking. Please try again.');
      const bookingId = await createPublicBooking({
        salonSlug, staffId: specialistId ?? slotStaffId, fallbackStaffIds: eligible.map((person) => person.id), serviceIds: selectedIds,
        startsAt: salonWallTimeToIso(date, time, tenant.timezone),
        customerName: name.trim(), customerPhone: phone.trim(),
        customerEmail: normalizedEmail, notes: notes.trim() || undefined,
      });
      const specialist = specialistId ? specialists.find((s) => s.id === specialistId) : undefined;
      const assigned = specialist ? (isArabic && specialist.nameAr ? specialist.nameAr : specialist.name) : t('Any Available Specialist');
      addBooking({
        id: bookingId, serviceIds: selectedIds, specialistId: specialistId ?? 'any', date,
        time: formatSalonTime(salonWallTimeToIso(date, time, tenant.timezone), tenant.timezone, isArabic),
        customerName: name.trim(), customerPhone: phone.trim(), customerEmail: normalizedEmail,
        notes: notes.trim() || undefined, paymentMethod: 'At Salon', payment: 'Unpaid', source: 'Online',
        subtotal, taxAmount, total,
      });
      setConfirmed({ id: bookingId, specialist: assigned });
      setStep(4);
      toast(t('Booking confirmed!'));
    } catch {
      toast(t('Unable to confirm this booking. Please try again.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const payChoices: { key: PayOption; title: string; desc: string; icon: React.ReactNode; enabled: boolean }[] = [
    {
      key: 'Online',
      title: 'Card / Apple Pay (not configured)',
      desc: 'Secure instant payment. Reserved instantly.',
      icon: <CreditCard size={16} />,
      enabled: false,
    },
    {
      key: 'At Salon',
      title: 'Pay at Salon',
      desc: 'Settle in person on the day of your visit.',
      icon: <Wallet size={16} />,
      enabled: settings.paySalon,
    },
  ];

  const canNext =
    step === 0
      ? catalogueStatus === 'ready' && selectedIds.length > 0
      : step === 1
        ? true
        : step === 2
          ? !!time
          : step === 3
            ? name.trim().length > 0 && phone.replace(/\D/g, '').length >= 7 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
            : true;

  const goNext = () => {
    if (step === 3) { void confirm(); return; }
    if (step < 4) setStep(step + 1);
  };
  const goBack = () => setStep((s) => Math.max(0, s - 1));

  const dates = useMemo(() => {
    const firstDay = todayInTimeZone(salonTimeZone);
    return Array.from({ length: 14 }, (_, i) => addCalendarDays(firstDay, i));
  }, [salonTimeZone]);

  // Pre-check all visible dates so customers can distinguish bookable days before selecting one.
  // A null status means the check failed; keep that date selectable rather than hiding valid availability.
  useEffect(() => {
    if (!open || step !== 2 || selectedIds.length === 0 || catalogueStatus !== 'ready') return;
    let active = true;
    setDateAvailabilityLoading(true);
    setAvailableDateStatus({});
    void (async () => {
      try {
        const salonSlug = getConfiguredSalonSlug();
        if (!salonSlug) throw new Error('Salon is unavailable');
        const results = await Promise.allSettled(dates.map((day) =>
          fetchPublicAvailability({ salonSlug, serviceIds: selectedIds, date: day, staffId: specialistId }),
        ));
        if (!active) return;
        const status: Record<string, boolean | null> = {};
        results.forEach((result, index) => {
          status[dates[index]] = result.status === 'fulfilled' ? result.value.length > 0 : null;
        });
        setAvailableDateStatus(status);
      } finally {
        if (active) setDateAvailabilityLoading(false);
      }
    })();
    return () => { active = false; };
  }, [open, step, selectedIds, specialistId, catalogueStatus, dates]);

  useEffect(() => {
    if (pay === 'Online' && !settings.payCard) setPay('At Salon');
    if (pay === 'At Salon' && !settings.paySalon && settings.payCard) setPay('Online');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.payCard, settings.paySalon]);

  return (
    <Drawer
      open={open}
      onClose={close}
      title={confirmed ? t('Appointment Pass') : t('Reserve Your Ritual')}
      subtitle={`${t('Step')} ${step + 1} ${t('of')} 5 — ${t(STEPS[step])}`}
      wide
      footer={
        confirmed ? (
          <div className="flex justify-end">
            <button onClick={close} className="btn-gold px-6 py-3 text-sm">
              Done
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm">
              <span className="text-pearl-400">{t('Total')}</span>{' '}
              <span className="font-semibold text-gold-300">{formatPrice(total, cur)}</span>{' '}
              <span className="text-pearl-400">· {duration} min</span>
            </div>
            <div className="flex gap-3">
              {step > 0 && (
                <button onClick={goBack} className="btn-ghost flex items-center gap-2 px-5 py-3 text-sm">
                  <ArrowLeft size={15} /> {t('Back')}
                </button>
              )}
              <button
                onClick={goNext}
                disabled={!canNext || submitting}
                className="btn-gold flex items-center gap-2 px-6 py-3 text-sm"
              >
                {submitting ? t('Booking…') : step === 3 ? (signedIn ? t('Confirm Booking') : t('Book as Guest')) : t('Continue')}{' '}
                {step === 3 ? <Check size={15} /> : <ArrowRight size={15} />}
              </button>
            </div>
          </div>
        )
      }
    >
      <div dir={isArabic ? 'rtl' : 'ltr'}>
      {/* progress dots */}
      {!confirmed && (
        <div className="mb-8 flex items-center gap-2">
          {STEPS.slice(0, 4).map((label, i) => (
            <div key={label} className="flex flex-1 flex-col gap-2">
              <div
                className={`h-1 rounded-full transition-all duration-500 ${
                  i < step ? 'bg-gold-400' : i === step ? 'bg-gold-300' : 'bg-white/10'
                }`}
              />
              <span className={`micro-label ${i <= step ? 'text-gold-300' : ''}`}>{t(label)}</span>
            </div>
          ))}
        </div>
      )}

      {step === 0 && catalogueStatus === 'loading' && <p className="py-8 text-center text-sm text-pearl-300">{t('Loading services…')}</p>}
      {step === 0 && catalogueStatus === 'error' && <p role="alert" className="py-8 text-center text-sm text-rose-300">{t('Unable to load salon services. Please refresh and try again.')}</p>}
      {step === 0 && catalogueStatus === 'ready' && (
        <div className="space-y-3">
          {services.filter((s) => s.active).map((svc) => {
            const picked = selectedIds.includes(svc.id);
            return (
              <button
                key={svc.id}
                onClick={() => toggleService(svc.id)}
                className={`flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition-all duration-300 ${
                  picked
                    ? 'border-gold-400/60 bg-gold-400/10'
                    : 'border-white/10 bg-white/5 hover:border-white/25'
                }`}
              >
                <div
                  className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    picked ? 'border-gold-400 bg-gold-400 text-obsidian-900' : 'border-white/30'
                  }`}
                >
                  {picked && <Check size={12} />}
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-medium text-pearl-50">{isArabic && svc.nameAr ? svc.nameAr : t(svc.name)}</h4>
                    <span className="text-sm font-semibold text-gold-300">{formatPrice(svc.price, cur)}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-pearl-300">{isArabic && svc.descriptionAr ? svc.descriptionAr : t(svc.description)}</p>
                  <div className="mt-2 flex items-center gap-3 text-[11px] text-pearl-400">
                    <span className="flex items-center gap-1">
                      <Clock size={11} /> {svc.durationMin} {t('min')}
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5">
                      {isArabic && svc.categoryAr ? svc.categoryAr : t(svc.category)}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {step === 1 && (
        <div className="space-y-3">
          <button
            onClick={() => pickSpecialist(null)}
            className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all ${
              specialistId === null
                ? 'border-gold-400/60 bg-gold-400/10'
                : 'border-white/10 bg-white/5 hover:border-white/25'
            }`}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-gold-400/40 bg-gold-400/10">
              <Users size={20} className="text-gold-300" />
            </div>
            <div>
              <h4 className="font-medium text-pearl-50">{t('Any Available Specialist')}</h4>
              <p className="text-xs text-pearl-300">{t('Fastest option — we assign the best match.')}</p>
            </div>
          </button>
          {specialists
            .filter((s) => eligible.some((e) => e.id === s.id))
            .map((sp) => {
              const picked = specialistId === sp.id;
              return (
                <button
                  key={sp.id}
                  onClick={() => pickSpecialist(sp.id)}
                  disabled={!sp.onDuty}
                  className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all disabled:opacity-40 ${
                    picked
                      ? 'border-gold-400/60 bg-gold-400/10'
                      : 'border-white/10 bg-white/5 hover:border-white/25'
                  }`}
                >
                  <img src={sp.photo} alt={sp.name} className="h-12 w-12 rounded-full object-cover" />
                  <div className="flex-1">
                    <h4 className="font-medium text-pearl-50">{isArabic && sp.nameAr ? sp.nameAr : sp.name}</h4>
                    <p className="text-xs text-pearl-300">
                      {isArabic && sp.roleAr ? sp.roleAr : t(sp.role)} · ★ {sp.rating.toFixed(1)}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-1 text-[10px] font-medium ${
                      sp.onDuty
                        ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
                        : 'border-zinc-400/30 bg-zinc-400/10 text-zinc-300'
                    }`}
                  >
                    {sp.onDuty ? t('Available') : t('Off')}
                  </span>
                </button>
              );
            })}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-8">
          <div>
            <p className="micro-label mb-3 flex items-center gap-2">
              <Calendar size={12} /> {t('Choose a date')}
            </p>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {dates.map((d) => {
                const { weekday: w, day } = getSalonDateButtonParts(d, salonTimeZone, isArabic);
                const isSel = d === date;
                const dateStatus = availableDateStatus[d];
                const unavailable = dateStatus === false;
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={unavailable}
                    aria-label={`${w} ${day}${unavailable ? ` — ${t('No availability')}` : dateStatus === true ? ` — ${t('Available')}` : ''}`}
                    title={unavailable ? t('No availability') : dateStatus === true ? t('Available') : ''}
                    onClick={() => { if (!unavailable) setDate(d); }}
                    className={`relative flex min-w-[72px] flex-col items-center rounded-2xl border px-3 py-3 transition-all ${
                      isSel
                        ? 'border-gold-400 bg-gold-400 text-obsidian-900'
                        : unavailable
                          ? 'cursor-not-allowed border-white/5 bg-white/[0.02] text-pearl-400/30'
                          : 'border-white/10 bg-white/5 text-pearl-100 hover:border-white/25'
                    }`}
                  >
                    <span className="text-[10px] uppercase tracking-wider opacity-70">{w}</span>
                    <span className={`mt-1 text-lg font-semibold ${unavailable ? 'line-through' : ''}`}>{day}</span>
                    <span className={`mt-1 h-1.5 w-1.5 rounded-full ${unavailable ? 'bg-white/15' : dateStatus === true ? 'bg-emerald-400' : 'bg-white/20'}`} />
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] text-pearl-400">
              {dateAvailabilityLoading ? t('Checking dates…') : t('Green dot: available · Faded dates: fully booked or unavailable.')}
            </p>
          </div>
          <div>
            <p className="micro-label mb-3 flex items-center gap-2">
              <Clock size={12} /> {t('Choose a time')}
            </p>
            {availabilityLoading && <p className="mb-3 text-xs text-pearl-400">{t('Checking availability…')}</p>}
            {availabilityError && <p role="alert" className="mb-3 text-xs text-rose-300">{availabilityError}</p>}
            {availabilityLoaded && availableSlots.length === 0 && <p className="mb-3 text-xs text-pearl-400">{t('No available times for this date.')}</p>}
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {slots.map((t) => {
                const liveSlot = availableSlots.find((slot) => slot.time === t);
                const taken = availabilityLoaded ? !liveSlot : specialistId ? isSlotTaken(date, t, specialistId) : false;
                const sel = time === t;
                return (
                  <button
                    key={t}
                    disabled={taken}
                    onClick={() => { setTime(t); setSlotStaffId(liveSlot?.staffId ?? null); }}
                    className={`rounded-xl border px-2 py-2.5 text-xs font-medium transition-all ${
                      taken
                        ? 'cursor-not-allowed border-white/5 bg-white/[0.02] text-pearl-400/40 line-through'
                        : sel
                          ? 'border-gold-400 bg-gold-400 text-obsidian-900'
                          : 'border-white/10 bg-white/5 text-pearl-100 hover:border-gold-400/50 hover:text-gold-300'
                    }`}
                  >
                    {liveSlot?.label ?? t}
                  </button>
                );
              })}
            </div>
            {specialistId && (
              <p className="mt-3 text-xs text-pearl-400">
                {t('Times are shown in the salon local time')} ({salonTimeZone}). {t('Slots are filtered for the selected specialist. Choose “Any Available Specialist” to see all openings.')}
              </p>
            )}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("Full name")} icon={<User size={14} />}>
              <input
                className="field"
                placeholder={t('Full name')}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Field label={t("Phone")} icon={<Phone size={14} />}>
              <input
                className="field"
                placeholder="+971 50 123 4567"
                type="tel"
                autoComplete="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </Field>
          </div>
          <Field label={t("Email")} icon={<Mail size={14} />}>
            <input
              className="field"
              type="email"
              placeholder="jane@example.com"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              readOnly={signedIn && Boolean(customerEmail)}
            />
          </Field>
          <Field label={t("Notes (optional)")} icon={<NotebookPen size={14} />}>
            <textarea
              className="field min-h-[84px] resize-none"
              placeholder="Allergies, style references, accessibility needs…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>
          <div>
            <p className="micro-label mb-3">{t('Payment option')}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {payChoices
                .filter((opt) => opt.enabled)
                .map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => setPay(opt.key)}
                    className={`rounded-2xl border p-4 text-left transition-all ${
                      pay === opt.key
                        ? 'border-gold-400/60 bg-gold-400/10'
                        : 'border-white/10 bg-white/5 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-pearl-50">
                      <span className="text-gold-300">{opt.icon}</span>
                      <span className="text-sm font-medium">{opt.title}</span>
                    </div>
                    <p className="mt-1 text-xs text-pearl-300">{opt.desc}</p>
                  </button>
                ))}
            </div>
            {settings.payInstallment && (
              <p className="text-xs text-pearl-400">
                Tabby / Tamara installments and bank transfer accepted — arrange at the salon.
              </p>
            )}
          </div>
        </div>
      )}

      {step === 4 && confirmed && (
        <div className="animate-fade-up space-y-6 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-gold-400/40 bg-gold-400/10 shadow-glow-gold">
            <PartyPopper size={32} className="text-gold-300" />
          </div>
          <div>
            <h3 className="font-display text-3xl text-pearl-50">{t('You\'re booked')}, {name.split(' ')[0]}.</h3>
            <p className="mt-1 text-sm text-pearl-300">{t('Your booking is confirmed.')} {email}</p>
          </div>
          <div className="mx-auto max-w-sm rounded-2xl border border-gold-400/30 bg-gradient-to-br from-gold-400/10 to-transparent p-6 text-left">
            <div className="flex items-center gap-3">
              {logoSrc ? (
                <img src={logoSrc} alt="" className="h-8 w-auto rounded object-contain" />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-gold-400/40 text-xs font-display text-gold-300">
                  {settings.salonName.trim().charAt(0).toUpperCase() || 'L'}
                </span>
              )}
              <div>
                <p className="micro-label text-gold-300">{isArabic && settings.salonNameAr ? settings.salonNameAr : settings.salonName}</p>
                <p className="text-[10px] uppercase tracking-[0.2em] text-pearl-400">{t('Digital Appointment Pass')}</p>
              </div>
            </div>
            <p className="mt-2 font-mono text-2xl tracking-widest text-pearl-50">
              LM-{shortId(confirmed.id)}
            </p>
            <div className="mt-4 space-y-2 border-t border-white/10 pt-4 text-sm">
              {selectedIds.map((id) => {
                const svc = serviceById(id, services);
                return svc ? (
                  <div key={id} className="flex justify-between text-pearl-100">
                    <span>{isArabic && svc.nameAr ? svc.nameAr : t(svc.name)}</span>
                    <span className="text-pearl-300">{svc.durationMin} min</span>
                  </div>
                ) : null;
              })}
              {settings.taxEnabled && (
                <div className="flex justify-between text-pearl-300">
                  <span>{t('Subtotal')}</span>
                  <span>{formatPrice(subtotal, cur)}</span>
                </div>
              )}
              {settings.taxEnabled && (
                <div className="flex justify-between text-pearl-300">
                  <span>VAT ({settings.taxPercent}%)</span>
                  <span>{formatPrice(taxAmount, cur)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-white/10 pt-2 font-medium text-pearl-50">
                <span>{t('Total')}</span>
                <span className="text-gold-300">{formatPrice(total, cur)}</span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-left text-xs">
              <div>
                <p className="micro-label">{t('Specialist')}</p>
                <p className="mt-1 text-pearl-100">{confirmed.specialist}</p>
              </div>
              <div>
                <p className="micro-label">{t('When')}</p>
                <p className="mt-1 text-pearl-100">
                  {date && time ? `${formatSalonDate(date, salonTimeZone, isArabic)} · ${formatSalonTime(salonWallTimeToIso(date, time, salonTimeZone), salonTimeZone, isArabic)}` : '—'}
                </p>
              </div>
              <div>
                <p className="micro-label">{t('Payment')}</p>
                <p className="mt-1 flex items-center gap-1 text-pearl-100">
                  <CheckCircle2 size={12} className="text-emerald-300" />
                  {pay === 'Online' ? t('Payment pending') : t('Due at Salon')}
                </p>
              </div>
              <div>
                <p className="micro-label">{t('Status')}</p>
                <p className="mt-1 text-pearl-100">{t('Confirmed')}</p>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </Drawer>
  );
}

function Field({
  label,
  icon,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="micro-label mb-2 flex items-center gap-2">
        {icon} {label}
      </span>
      {children}
    </label>
  );
}
