import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BadgeDollarSign, Bell, CalendarCheck, CreditCard, DollarSign, Plus, ReceiptText, Search, Users, Wallet, X,
} from 'lucide-react';
import { useStore } from '../store';
import {
  Booking, BookingStatus, Service, Specialist, bookingTotal, formatDateLabel, formatPrice, formatTime,
  serviceById, todayISO,
} from '../data';
import { PaymentBadge, StatusBadge } from './Badges';
import { Drawer } from './Drawer';
import { WalkInDrawer } from './WalkInDrawer';
import { SupabaseServicesManager, SupabaseStaffManager } from './SupabaseManagement';
import { SalonGalleryManager } from './SalonGallery';
import { SupabaseStaffOperations } from './SupabaseStaffOperations';
import { SettingsPanel } from './SettingsPanel';
import { useBrand } from '../brand';
import { Settings } from '../brand';
import { ActivityHistory } from './ActivityHistory';
import { OwnerUserAccess } from './OwnerUserAccess';
import { ReviewsModeration } from './ReviewsModeration';
import { DailyClosing } from './DailyClosing';
import { CustomerManager } from './CustomerManager';
import { useI18n } from '../i18n';
import { supabase } from '../lib/supabase';
import { listViewedManagedBookingIds, markManagedBookingViewed } from '../lib/admin-data';

type ViewMode = 'list' | 'timeline';
type StatusFilter = 'All' | BookingStatus;
type PayFilter = 'All' | 'Paid' | 'Unpaid';
type PaymentMethodFilter = 'All' | 'Cash' | 'Card';

const STATUS_OPTIONS: BookingStatus[] = ['Confirmed', 'In Service', 'Completed', 'Cancelled', 'No-Show'];

export function OwnerDashboard({ salonId, role, permissions }: { salonId: string; role: 'owner' | 'manager' | 'cashier' | 'reception'; permissions: Record<string, boolean> }) {
  const { bookings, services, specialists, setBookingPayment, setBookingStatus, loadManagedBookings, toastApi } = useStore();
  const { t, dir } = useI18n();
  const { toast } = toastApi;
  const { settings } = useBrand();
  const cur = settings.currency;

  const [view, setView] = useState<ViewMode>('list');
  const [tab, setTab] = useState<'bookings' | 'services' | 'staff' | 'schedule' | 'settings' | 'activity' | 'reviews' | 'sales' | 'closing' | 'gallery' | 'access' | 'customers'>(() => role === 'owner' || (role === 'manager' && permissions.schedule_manage === true) ? 'schedule' : 'bookings');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [payFilter, setPayFilter] = useState<PayFilter>('All');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<PaymentMethodFilter>('All');
  const [staffFilter, setStaffFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState(todayISO());
  const [dateEndFilter, setDateEndFilter] = useState(todayISO());
  const [bookingsDateMode, setBookingsDateMode] = useState<'range' | 'upcoming'>('range');
  const monthStart = `${todayISO().slice(0, 7)}-01`;
  const [salesStart, setSalesStart] = useState(monthStart);
  const [salesEnd, setSalesEnd] = useState(todayISO());
  const [salesExpenses, setSalesExpenses] = useState(0);
  const [detail, setDetail] = useState<Booking | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'Cash' | 'Card'>('Cash');
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [settleBooking, setSettleBooking] = useState<Booking | null>(null);
  const [cashReceived, setCashReceived] = useState('');
  const [cashDrawerBalance, setCashDrawerBalance] = useState(0);
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [pendingPaymentsOpen, setPendingPaymentsOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [newBookings, setNewBookings] = useState<Booking[]>([]);
  const [unreadBookingIds, setUnreadBookingIds] = useState<string[]>([]);
  const knownBookingIds = useRef<Set<string> | null>(null);
  const [notificationsReady, setNotificationsReady] = useState(false);
  const [viewedBookingIds, setViewedBookingIds] = useState<Set<string>>(() => new Set());
  const [badgeNow, setBadgeNow] = useState(() => Date.now());
  const isCashier = role === 'cashier' || role === 'reception';
  const can = (permission: string) => role === 'owner' || permissions[permission] === true;

  useEffect(() => {
    let active = true;
    void loadManagedBookings(salonId).then((loaded) => {
      if (!active) return;
      knownBookingIds.current = new Set(loaded.map((booking) => booking.id));
      setNotificationsReady(true);
    }).catch((error: unknown) => {
      toast(error instanceof Error ? error.message : t('Unable to load bookings.'), 'error');
    });
    // Load once per salon session; the store action is intentionally not a reactive dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return () => { active = false; };
  }, [salonId]);

  useEffect(() => {
    let active = true;
    void listViewedManagedBookingIds(salonId).then((ids) => {
      if (active) {
        setViewedBookingIds((current) => new Set([...current, ...ids]));
        setUnreadBookingIds((current) => current.filter((id) => !ids.includes(id)));
      }
    }).catch((error: unknown) => console.error('Unable to load booking view receipts', error));
    return () => { active = false; };
  }, [salonId]);

  useEffect(() => {
    const timer = window.setInterval(() => setBadgeNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!detail) return;
    let active = true;
    void markManagedBookingViewed(salonId, detail.id).then(() => {
      if (active) {
        setViewedBookingIds((current) => new Set(current).add(detail.id));
        setUnreadBookingIds((current) => current.filter((id) => id !== detail.id));
      }
    }).catch((error: unknown) => console.error('Unable to save booking view receipt', error));
    return () => { active = false; };
  }, [detail?.id, salonId]);

  useEffect(() => {
    if (!notificationsReady || !knownBookingIds.current) return;
    const known = knownBookingIds.current;
    const added = bookings.filter((booking) => !known.has(booking.id) && !viewedBookingIds.has(booking.id));
    if (added.length) {
      setNewBookings((current) => [...added.filter((item) => !current.some((existing) => existing.id === item.id)), ...current]);
      setUnreadBookingIds((current) => [...new Set([...current, ...added.map((item) => item.id)])]);
    }
    bookings.forEach((booking) => known.add(booking.id));
  }, [bookings, notificationsReady, viewedBookingIds]);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    const refresh = () => { void loadManagedBookings(salonId).catch(() => undefined); };
    const channel = client.channel(`owner-booking-alerts-${salonId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings', filter: `salon_id=eq.${salonId}` }, refresh)
      .subscribe();
    // Poll frequently as a fallback for sessions where Realtime is unavailable or delayed.
    // Refresh immediately when the tab becomes active again.
    const poll = window.setInterval(refresh, 5000);
    const onFocus = () => refresh();
    const onVisibility = () => { if (document.visibilityState === 'visible') refresh(); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(poll);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      void client.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salonId]);

  const today = todayISO();

  const todays = bookings.filter((b) => b.date === today);
  const activeSpecialists = specialists.filter((s) => s.onDuty).length;
  const pendingPayments = bookings.filter(
    (b) => b.payment === 'Unpaid' && b.status !== 'Cancelled' && b.status !== 'No-Show',
  );
  const revenuePaid = bookings
    .filter((b) => b.payment === 'Paid')
    .reduce((sum, b) => sum + bookingTotal(b, services), 0);
  const revenueUnpaid = pendingPayments.reduce((sum, b) => sum + bookingTotal(b, services), 0);

  const selectedDatePayments = useMemo(() => {
    const paidOnDate = bookings.filter((booking) => booking.payment === 'Paid' && (booking.paymentDate ?? booking.date) >= dateFilter && (booking.paymentDate ?? booking.date) <= dateEndFilter);
    return {
      cash: paidOnDate.filter((booking) => booking.paymentMethod === 'Cash')
        .reduce((sum, booking) => sum + bookingTotal(booking, services), 0),
      card: paidOnDate.filter((booking) => ['Card', 'Visa', 'Mastercard'].includes(booking.paymentMethod))
        .reduce((sum, booking) => sum + bookingTotal(booking, services), 0),
      count: paidOnDate.length,
    };
  }, [bookings, dateFilter, dateEndFilter, services]);


  useEffect(() => {
    let active = true;
    async function loadCashDrawerBalance() {
      if (!supabase) { setCashDrawerBalance(selectedDatePayments.cash); return; }
      const [openingResult, expensesResult] = await Promise.all([
        supabase.from('salon_opening_cash').select('amount').eq('salon_id', salonId).gte('opening_date', dateFilter).lte('opening_date', dateEndFilter),
        supabase.from('salon_expenses').select('amount,payment_method').eq('salon_id', salonId).gte('expense_date', dateFilter).lte('expense_date', dateEndFilter),
      ]);
      if (!active) return;
      if (openingResult.error || expensesResult.error) {
        console.error('Unable to load cash drawer summary', openingResult.error || expensesResult.error);
        setCashDrawerBalance(0);
        return;
      }
      const opening = (openingResult.data ?? []).reduce((sum, row) => sum + Number(row.amount || 0), 0);
      const cashExpenses = (expensesResult.data ?? [])
        .filter((expense) => expense.payment_method === 'cash')
        .reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
      setCashDrawerBalance(opening + selectedDatePayments.cash - cashExpenses);
    }
    void loadCashDrawerBalance();
    return () => { active = false; };
  }, [salonId, dateFilter, dateEndFilter, selectedDatePayments.cash]);

  const salesBookings = useMemo(
    () => bookings.filter((booking) => booking.payment === 'Paid' && (booking.paymentDate ?? booking.date) >= salesStart && (booking.paymentDate ?? booking.date) <= salesEnd),
    [bookings, salesStart, salesEnd],
  );
  const salesSummary = useMemo(() => {
    const total = salesBookings.reduce((sum, booking) => sum + bookingTotal(booking, services), 0);
    const cash = salesBookings.filter((booking) => booking.paymentMethod === 'Cash')
      .reduce((sum, booking) => sum + bookingTotal(booking, services), 0);
    const card = salesBookings.filter((booking) => ['Card', 'Visa', 'Mastercard'].includes(booking.paymentMethod))
      .reduce((sum, booking) => sum + bookingTotal(booking, services), 0);
    const days = new Map<string, { amount: number; count: number }>();
    salesBookings.forEach((booking) => {
      const paymentDate = booking.paymentDate ?? booking.date;
      const current = days.get(paymentDate) ?? { amount: 0, count: 0 };
      current.amount += bookingTotal(booking, services);
      current.count += 1;
      days.set(paymentDate, current);
    });
    return { total, cash, card, count: salesBookings.length, days: [...days.entries()].sort((a, b) => b[0].localeCompare(a[0])) };
  }, [salesBookings, services]);

  useEffect(() => {
    let active = true;
    async function loadSalesExpenses() {
      if (!supabase) { setSalesExpenses(0); return; }
      const { data, error } = await supabase.from('salon_expenses').select('amount')
        .eq('salon_id', salonId).gte('expense_date', salesStart).lte('expense_date', salesEnd);
      if (!active) return;
      if (error) { console.error('Unable to load sales expenses', error); setSalesExpenses(0); return; }
      setSalesExpenses((data ?? []).reduce((sum, expense) => sum + Number(expense.amount || 0), 0));
    }
    void loadSalesExpenses();
    return () => { active = false; };
  }, [salonId, salesStart, salesEnd]);

  const setBookingsPreset = (preset: 'today' | 'yesterday' | '7days' | '30days' | 'month' | 'lastMonth') => {
    const todayDate = todayISO();
    const today = new Date(`${todayDate}T12:00:00`);
    const toISO = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    let start = todayDate;
    let end = todayDate;
    if (preset === 'yesterday') { const day = new Date(today); day.setDate(day.getDate() - 1); start = end = toISO(day); }
    if (preset === '7days' || preset === '30days') { const day = new Date(today); day.setDate(day.getDate() - (preset === '7days' ? 6 : 29)); start = toISO(day); }
    if (preset === 'month') start = `${todayDate.slice(0, 7)}-01`;
    if (preset === 'lastMonth') { const first = new Date(today.getFullYear(), today.getMonth() - 1, 1); const last = new Date(today.getFullYear(), today.getMonth(), 0); start = toISO(first); end = toISO(last); }
    setDateFilter(start);
    setDateEndFilter(end);
    setBookingsDateMode('range');
  };

  const setSalesPreset = (preset: 'today' | 'month') => {
    const todayDate = todayISO();
    setSalesStart(preset === 'today' ? todayDate : `${todayDate.slice(0, 7)}-01`);
    setSalesEnd(todayDate);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings
      .filter((b) => {
        if (bookingsDateMode === 'upcoming' ? b.date < today : (b.date < dateFilter || b.date > dateEndFilter)) return false;
        if (statusFilter !== 'All' && b.status !== statusFilter) return false;
        if (payFilter !== 'All' && b.payment !== payFilter) return false;
        if (paymentMethodFilter === 'Cash' && !(b.payment === 'Paid' && b.paymentMethod === 'Cash')) return false;
        if (paymentMethodFilter === 'Card' && !(b.payment === 'Paid' && ['Card', 'Visa', 'Mastercard'].includes(b.paymentMethod))) return false;
        if (staffFilter !== 'All') {
          if (staffFilter === 'any') {
            if (b.specialistId !== 'any') return false;
          } else if (b.specialistId !== staffFilter) return false;
        }
        if (q) {
          const names = b.serviceIds.map((id) => serviceById(id, services)?.name ?? '').join(' ');
          const hay = `${b.customerName} ${b.customerPhone} ${b.customerEmail} ${names}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  }, [bookings, bookingsDateMode, dateFilter, dateEndFilter, today, statusFilter, payFilter, paymentMethodFilter, staffFilter, query, services]);

  const newBookingIds = useMemo(() => new Set(bookings
    .filter((booking) => booking.createdAt > 0 && badgeNow - booking.createdAt < 60 * 60 * 1000 && !viewedBookingIds.has(booking.id))
    .map((booking) => booking.id)), [bookings, badgeNow, viewedBookingIds]);

  const handleTogglePayment = async (b: Booking, method: 'Cash' | 'Card') => {
    const nextPayment = b.payment === 'Paid' ? 'Unpaid' : 'Paid';
    if (paymentSaving) return;
    setPaymentSaving(true);
    let paymentSaved = false;
    try {
      await setBookingPayment(b.id, nextPayment, method);
      paymentSaved = true;
      setDetail({
        ...b,
        payment: nextPayment,
        paymentMethod: nextPayment === 'Paid' ? method : 'At Salon',
      });
      toast(nextPayment === 'Paid' ? t('Marked as Paid') : t('Marked as Unpaid'));
    } catch {
      if (paymentSaved) {
        setDetail({ ...b, payment: 'Paid', paymentMethod: method });
        toast(t('Unable to update booking status. Please try again.'), 'error');
      } else {
        toast(t('Unable to update payment status. Please try again.'), 'error');
      }
    } finally {
      setPaymentSaving(false);
    }
  };

  const openSettlement = (booking: Booking) => {
    setCashReceived(bookingTotal(booking, services).toFixed(2));
    setSelectedPaymentMethod('Cash');
    setSettleBooking(booking);
  };

  const settlePayment = async () => {
    if (!settleBooking || paymentSaving || settleBooking.payment === 'Paid') return;
    const due = bookingTotal(settleBooking, services);
    const received = Number(cashReceived);
    if (selectedPaymentMethod === 'Cash' && (!Number.isFinite(received) || received < due)) {
      toast(t('Cash received must cover the amount due.'), 'error');
      return;
    }
    setPaymentSaving(true);
    try {
      await setBookingPayment(settleBooking.id, 'Paid', selectedPaymentMethod);
      setDetail((current) => current?.id === settleBooking.id ? { ...current, payment: 'Paid', paymentMethod: selectedPaymentMethod } : current);
      setSettleBooking(null);
      toast(t('Payment recorded successfully.'));
    } catch {
      toast(t('Unable to update payment status. Please try again.'), 'error');
    } finally {
      setPaymentSaving(false);
    }
  };

  const kpis = [
    { icon: <CalendarCheck size={16} />, label: t("Today's Bookings"), value: String(todays.length), sub: `${todays.filter((b) => b.status === 'Confirmed').length} ${t('confirmed')}` },
    { icon: <DollarSign size={16} />, label: t("Today's Revenue"), value: formatPrice(revenuePaid + revenueUnpaid, cur), sub: `${formatPrice(revenuePaid, cur)} ${t('paid')} · ${formatPrice(revenueUnpaid, cur)} ${t('unpaid')}` },
    { icon: <Users size={16} />, label: t('Active Specialists'), value: `${activeSpecialists}/${specialists.length}`, sub: t('on duty now') },
    { icon: <BadgeDollarSign size={16} />, label: t('Pending Payments'), value: String(pendingPayments.length), sub: `${formatPrice(revenueUnpaid, cur)} ${t('outstanding')}` },
  ];

  return (
    <div className="ambient-glow min-h-screen" dir={dir}>
      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="micro-label text-gold-300">{t('Operations Center')}</p>
            <h1 className="mt-2 font-display text-4xl text-pearl-50">{t(isCashier ? 'Receptionist / Cashier Workspace' : 'Owner Dashboard')}</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <button type="button" onClick={() => setNotificationsOpen((open) => !open)} aria-label={t('Booking notifications')} aria-expanded={notificationsOpen} className="relative rounded-xl border border-white/10 bg-white/5 p-3 text-pearl-100 transition hover:border-gold-400/50 hover:text-gold-300">
                <Bell size={19} />
                {unreadBookingIds.length > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-obsidian-900 bg-red-600 px-1 text-[10px] font-bold text-white" aria-label={t('Unread notifications')}>{unreadBookingIds.length > 99 ? '99+' : unreadBookingIds.length}</span>}
              </button>
              {notificationsOpen && <div className="absolute end-0 z-40 mt-2 w-[min(22rem,calc(100vw-3rem))] overflow-hidden rounded-2xl border border-white/10 bg-obsidian-900 shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-3"><p className="text-sm font-semibold text-pearl-50">{t('New bookings')}</p><span className="text-xs text-pearl-400">{unreadBookingIds.length}</span></div>
                {unreadBookingIds.length === 0 ? <p className="px-4 py-6 text-center text-sm text-pearl-400">{t('No new booking notifications.')}</p> : <div className="max-h-80 overflow-y-auto">{newBookings.filter((booking) => unreadBookingIds.includes(booking.id)).slice(0, 20).map((booking) => <button key={booking.id} type="button" onClick={() => { setTab('bookings'); setDateFilter(booking.date); setDateEndFilter(booking.date); setStatusFilter('All'); setDetail(booking); setNotificationsOpen(false); }} className="block w-full border-b border-white/5 px-4 py-3 text-start transition hover:bg-white/5"><span className="block text-sm font-medium text-pearl-50">{booking.customerName || t('New booking')}</span><span className="mt-1 block text-xs text-pearl-400">{formatDateLabel(booking.date)} · {formatTime(booking.time)}</span></button>)}</div>}
              </div>}
            </div>
            {can('bookings_manage') && <button onClick={() => setWalkInOpen(true)} className="btn-gold flex items-center gap-2 px-5 py-3 text-sm"><Plus size={15} /> {t('Add Walk-in')}</button>}
          </div>
        </div>

        {/* KPIs */}
        {!isCashier && <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((k) => (
            <button
              key={k.label}
              type="button"
              onClick={k.label === t('Pending Payments') ? () => setPendingPaymentsOpen(true) : undefined}
              aria-haspopup={k.label === t('Pending Payments') ? 'dialog' : undefined}
              aria-label={k.label === t('Pending Payments') ? t('View pending payments') : undefined}
              className={`glass rounded-2xl p-5 text-start transition-all duration-300 hover:border-gold-400/40 ${k.label === t('Pending Payments') ? 'cursor-pointer focus:outline-none focus:ring-2 focus:ring-gold-400/60' : 'cursor-default'}`}
            >
              <div className="flex items-center justify-between">
                <p className="micro-label">{k.label}</p>
                <span className="text-gold-300">{k.icon}</span>
              </div>
              <p className="mt-3 text-2xl font-semibold text-pearl-50">{k.value}</p>
              <p className="mt-1 text-xs text-pearl-400">{k.sub}</p>
              {k.label === t('Pending Payments') && <p className="mt-3 text-[10px] font-semibold text-gold-300">{t('View pending payments')} →</p>}
            </button>
          ))}
        </div>}

        <nav aria-label={t("Dashboard sections")} className="mt-8 flex flex-wrap gap-2 pb-2">
          {([
            ...(role === 'reception' || role === 'cashier'
              ? [
                  ...(can('bookings_view') ? ['bookings' as const] : []),
                  ...(can('finance_view') ? ['sales' as const] : []),
                  ...(can('daily_closing_manage') ? ['closing' as const] : []),
                  ...(can('schedule_manage') ? ['schedule' as const] : []),
                ]
              : [
                  ...(can('schedule_manage') ? ['schedule' as const] : []),
                  ...(can('bookings_view') ? ['bookings' as const] : []),
                  ...(can('finance_view') ? ['sales' as const] : []),
                  ...(can('daily_closing_manage') ? ['closing' as const] : []),
                ]),
            ...(role === 'owner' ? ['reviews' as const, 'activity' as const] : []),
            ...(can('services_manage') ? ['services' as const] : []),
            ...(can('staff_manage') ? ['staff' as const] : []),
            ...(role === 'owner' ? ['customers' as const] : []),
            ...(role === 'owner' ? ['gallery' as const, 'access' as const, 'settings' as const] : []),
          ] as const).map((tabKey) => (
            <button
              key={tabKey}
              onClick={() => setTab(tabKey)}
              className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-medium capitalize transition-all ${
                tab === tabKey ? 'border-gold-400 bg-gold-400 text-obsidian-900' : 'border-white/10 bg-white/5 text-pearl-300 hover:text-gold-300'
              }`}
            >
              {tabKey === 'settings' ? t('Settings') : tabKey === 'schedule' ? t('Schedule') : tabKey === 'activity' ? t('Activity History') : tabKey === 'reviews' ? t('Reviews & Ratings') : tabKey === 'sales' ? t('Sales & Revenue') : tabKey === 'closing' ? t('Daily Closing') : tabKey === 'gallery' ? t('Salon Gallery') : tabKey === 'access' ? t('User Access') : tabKey === 'customers' ? t('Customers') : t(tabKey)}
            </button>
          ))}
        </nav>

        {tab === 'services' && can('services_manage') && <div className="mt-6"><SupabaseServicesManager salonId={salonId} /></div>}
        {tab === 'staff' && can('staff_manage') && <div className="mt-6"><SupabaseStaffManager salonId={salonId} canManageAccounts={role === 'owner'} /></div>}
        {tab === 'schedule' && can('schedule_manage') && <div className="mt-6"><SupabaseStaffOperations salonId={salonId} canManageAssignments={role === 'owner' || role === 'manager'} /></div>}
        {tab === 'gallery' && role === 'owner' && <div className="mt-6"><SalonGalleryManager salonId={salonId} /></div>}
        {tab === 'settings' && role === 'owner' && <div className="mt-6"><SettingsPanel salonId={salonId} isOwner /></div>}
        {tab === 'reviews' && role === 'owner' && <ReviewsModeration salonId={salonId} />}
        {tab === 'closing' && can('daily_closing_manage') && <DailyClosing salonId={salonId} bookings={bookings} services={services} currency={cur} canClose={role === 'owner'} canOpenCash={can('daily_closing_manage') && (role === 'owner' || role === 'cashier' || role === 'reception')} canManageExpenses={can('expenses_manage')} />}
        {tab === 'activity' && role === 'owner' && <ActivityHistory salonId={salonId} />}
        {tab === 'access' && role === 'owner' && <OwnerUserAccess salonId={salonId} />}
        {tab === 'customers' && role === 'owner' && <div className="mt-6"><CustomerManager salonId={salonId} /></div>}

        {tab === 'sales' && can('finance_view') && (
          <section className="mt-6 space-y-5">
            <div className="glass rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl text-pearl-50">{t('Sales & Revenue')}</h2>
                  <p className="mt-1 text-xs text-pearl-400">{t('Paid bookings grouped by payment date.')}</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setSalesPreset('today')} className="rounded-full border border-white/10 px-3 py-2 text-xs text-pearl-200 hover:border-gold-400/60">{t('Today')}</button>
                  <button type="button" onClick={() => setSalesPreset('month')} className="rounded-full border border-white/10 px-3 py-2 text-xs text-pearl-200 hover:border-gold-400/60">{t('This Month')}</button>
                </div>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <label className="text-xs text-pearl-300">{t('From date')}
                  <input type="date" className="field mt-2" value={salesStart} max={salesEnd} onChange={(event) => setSalesStart(event.target.value)} />
                </label>
                <label className="text-xs text-pearl-300">{t('To date')}
                  <input type="date" className="field mt-2" value={salesEnd} min={salesStart} max={todayISO()} onChange={(event) => setSalesEnd(event.target.value)} />
                </label>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="glass rounded-2xl p-5 sm:col-span-2">
                <p className="micro-label">{t('Total collected')}</p>
                <p className="mt-3 text-3xl font-semibold text-gold-300">{formatPrice(salesSummary.total, cur)}</p>
                <p className="mt-1 text-xs text-pearl-400">{salesSummary.count} {t('paid bookings')}</p>
              </div>
              <div className="glass rounded-2xl p-5">
                <div className="flex items-center gap-2 text-pearl-300"><Wallet size={15} /><p className="micro-label">{t('Cash')}</p></div>
                <p className="mt-3 text-2xl font-semibold text-pearl-50">{formatPrice(salesSummary.cash, cur)}</p>
              </div>
              <div className="glass rounded-2xl p-5">
                <div className="flex items-center gap-2 text-pearl-300"><CreditCard size={15} /><p className="micro-label">{t('Visa / Mastercard')}</p></div>
                <p className="mt-3 text-2xl font-semibold text-pearl-50">{formatPrice(salesSummary.card, cur)}</p>
              </div>
              <div className="glass rounded-2xl p-5">
                <div className="flex items-center gap-2 text-rose-300"><ReceiptText size={15} /><p className="micro-label">{t('Expenses')}</p></div>
                <p className="mt-3 text-2xl font-semibold text-rose-300">{formatPrice(salesExpenses, cur)}</p>
                <p className="mt-1 text-xs text-pearl-400">{t('Total expenses for selected dates')}</p>
              </div>
            </div>
            <div className="glass overflow-hidden rounded-2xl">
              <div className="border-b border-white/10 px-5 py-4">
                <h3 className="text-sm font-semibold text-pearl-50">{t('Daily sales')}</h3>
                <p className="mt-1 text-xs text-pearl-400">{t('Collected payments by payment date')}</p>
              </div>
              {salesSummary.days.length === 0 ? <p className="px-5 py-12 text-center text-sm text-pearl-400">{t('No paid bookings in this date range.')}</p> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[420px] text-start text-sm">
                    <thead><tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-pearl-400"><th className="px-5 py-3 font-medium">{t('Date')}</th><th className="px-5 py-3 font-medium">{t('Paid bookings')}</th><th className="px-5 py-3 text-end font-medium">{t('Collected')}</th></tr></thead>
                    <tbody>{salesSummary.days.map(([date, day]) => <tr key={date} className="border-b border-white/5"><td className="px-5 py-3 text-pearl-100">{formatDateLabel(date)}</td><td className="px-5 py-3 text-pearl-300">{day.count}</td><td className="px-5 py-3 text-end font-medium text-gold-300">{formatPrice(day.amount, cur)}</td></tr>)}</tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="glass overflow-hidden rounded-2xl">
              <div className="border-b border-white/10 px-5 py-4">
                <h3 className="text-sm font-semibold text-pearl-50">{t('Paid booking details')}</h3>
                <p className="mt-1 text-xs text-pearl-400">{t('Compare appointment dates with the dates payments were collected.')}</p>
              </div>
              {salesBookings.length === 0 ? <p className="px-5 py-8 text-center text-sm text-pearl-400">{t('No paid bookings in this date range.')}</p> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-start text-sm">
                    <thead><tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-pearl-400">
                      <th className="px-5 py-3 font-medium">{t('Customer')}</th>
                      <th className="px-5 py-3 font-medium">{t('Appointment Date')}</th>
                      <th className="px-5 py-3 font-medium">{t('Payment Date')}</th>
                      <th className="px-5 py-3 font-medium">{t('Payment method')}</th>
                      <th className="px-5 py-3 text-end font-medium">{t('Amount')}</th>
                    </tr></thead>
                    <tbody>{salesBookings.slice().sort((a, b) => (b.paymentDate ?? b.date).localeCompare(a.paymentDate ?? a.date) || b.time.localeCompare(a.time)).map((booking) => (
                      <tr key={booking.id} className="border-b border-white/5">
                        <td className="px-5 py-3 text-pearl-100">{booking.customerName}</td>
                        <td className="px-5 py-3 text-pearl-300">{formatDateLabel(booking.date)}</td>
                        <td className="px-5 py-3 text-pearl-300">{formatDateLabel(booking.paymentDate ?? booking.date)}</td>
                        <td className="px-5 py-3 text-pearl-300">{t(booking.paymentMethod)}</td>
                        <td className="px-5 py-3 text-end font-medium text-gold-300">{formatPrice(bookingTotal(booking, services), cur)}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
            </div>
            <p className="text-xs text-pearl-500">{t('Older payments without a recorded payment date are grouped by appointment date.')}</p>
          </section>
        )}


        {tab === 'bookings' && (<>
        {/* Filters + view toggle */}
        <div className="glass mt-6 rounded-2xl p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[200px] flex-1">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-pearl-400" />
              <input
                className="field pl-10"
                placeholder={t('Search customer, service, phone…')}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input type="date" className="field w-auto min-w-[150px]" aria-label={t('From date')} value={dateFilter} max={dateEndFilter} disabled={bookingsDateMode === 'upcoming'} onChange={(e) => { setBookingsDateMode('range'); setDateFilter(e.target.value); }} />
              <span className="text-xs text-pearl-400">{t('to')}</span>
              <input type="date" className="field w-auto min-w-[150px]" aria-label={t('To date')} value={dateEndFilter} min={dateFilter} max={todayISO()} disabled={bookingsDateMode === 'upcoming'} onChange={(e) => { setBookingsDateMode('range'); setDateEndFilter(e.target.value); }} />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => setBookingsDateMode('upcoming')} aria-pressed={bookingsDateMode === 'upcoming'} className={`rounded-full border px-2.5 py-2 text-[11px] transition ${bookingsDateMode === 'upcoming' ? 'border-gold-400 bg-gold-400 text-obsidian-900' : 'border-white/10 text-pearl-200 hover:border-gold-400/60 hover:text-gold-300'}`}>{t('Upcoming')}</button>
              {(['today', 'yesterday', '7days', '30days', 'month', 'lastMonth'] as const).map((preset) => (
                <button key={preset} type="button" onClick={() => setBookingsPreset(preset)} className="rounded-full border border-white/10 px-2.5 py-2 text-[11px] text-pearl-200 transition hover:border-gold-400/60 hover:text-gold-300">
                  {t(({ today: 'Today', yesterday: 'Yesterday', '7days': 'Last 7 Days', '30days': 'Last 30 Days', month: 'This Month', lastMonth: 'Last Month' })[preset])}
                </button>
              ))}
            </div>
            <select className="field w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}>
              <option value="All" className="bg-obsidian-800">{t('All Statuses')}</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s} className="bg-obsidian-800">{s}</option>
              ))}
            </select>
            <select className="field w-auto" value={payFilter} onChange={(e) => setPayFilter(e.target.value as PayFilter)}>
              <option value="All" className="bg-obsidian-800">{t('All Payments')}</option>
              <option value="Paid" className="bg-obsidian-800">{t('Paid')}</option>
              <option value="Unpaid" className="bg-obsidian-800">{t('Unpaid')}</option>
            </select>
            <select className="field w-auto" value={paymentMethodFilter} onChange={(e) => setPaymentMethodFilter(e.target.value as PaymentMethodFilter)}>
              <option value="All" className="bg-obsidian-800">{t('All Methods')}</option>
              <option value="Cash" className="bg-obsidian-800">{t('Paid by Cash')}</option>
              <option value="Card" className="bg-obsidian-800">{t('Paid by Card (Visa/Mastercard)')}</option>
            </select>
            <select className="field w-auto" value={staffFilter} onChange={(e) => setStaffFilter(e.target.value)}>
              <option value="All" className="bg-obsidian-800">{t('All Staff')}</option>
              <option value="any" className="bg-obsidian-800">{t('Any Specialist')}</option>
              {specialists.map((s) => (
                <option key={s.id} value={s.id} className="bg-obsidian-800">{s.name}</option>
              ))}
            </select>
            <div className="flex overflow-hidden rounded-xl border border-white/10">
              {(['list', 'timeline'] as ViewMode[]).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`px-4 py-2.5 text-xs font-medium capitalize transition-all ${
                    view === v ? 'bg-gold-400 text-obsidian-900' : 'bg-white/5 text-pearl-300 hover:text-pearl-50'
                  }`}
                >
                  {t(v === 'list' ? 'List view' : 'Timeline view')}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="glass rounded-xl px-4 py-3">
            <p className="micro-label">{t('Cash Payments')}</p>
            <p className="mt-1 text-xl font-semibold text-emerald-300">{formatPrice(selectedDatePayments.cash, cur)}</p>
          </div>
          <div className="glass rounded-xl px-4 py-3">
            <p className="micro-label">{t('Card payments')}</p>
            <p className="mt-1 text-xl font-semibold text-pearl-50">{formatPrice(selectedDatePayments.card, cur)}</p>
          </div>
          <div className="glass rounded-xl px-4 py-3">
            <p className="micro-label">{t('Payments collected')}</p>
            <p className="mt-1 text-xl font-semibold text-gold-300">{formatPrice(selectedDatePayments.cash + selectedDatePayments.card, cur)}</p>
            <p className="mt-1 text-[11px] text-pearl-400">{selectedDatePayments.count} {t('paid bookings')}</p>
          </div>
          <div className="glass rounded-xl px-4 py-3">
            <p className="micro-label">{t('Cash in Drawer')}</p>
            <p className="mt-1 text-xl font-semibold text-emerald-300">{dateFilter === dateEndFilter ? formatPrice(cashDrawerBalance, cur) : '—'}</p>
            <p className="mt-1 text-[11px] text-pearl-400">{dateFilter === dateEndFilter ? t('Opening cash + cash payments − cash expenses') : t('Available for a single date only.')}</p>
          </div>
        </div>

        {/* Content */}
        {view === 'list' ? (
          <ListView
            bookings={filtered}
            newBookingIds={newBookingIds}
            services={services}
            specialists={specialists}
            cur={cur}
            
            onStatus={(b, s) => {
              setBookingStatus(b.id, s);
              toast(`${t('Status set to')} ${t(s)}`);
            }}
            isCashier={!can('bookings_manage')}
            onOpen={(b) => { setSelectedPaymentMethod('Cash'); setDetail(b); }}
            onSettle={openSettlement}
            canSettle={isCashier && can('payments_manage')}
          />
        ) : (
          <TimelineView bookings={filtered} newBookingIds={newBookingIds} specialists={specialists} onOpen={setDetail} />
        )}

        {filtered.length === 0 && (
          <p className="py-16 text-center text-sm text-pearl-400">
            {t('No bookings match these filters on')} {formatDateLabel(dateFilter)}.
          </p>
        )}
        </>)}
      </div>

      {/* Detail drawer */}
      <Drawer open={!!detail} onClose={() => setDetail(null)} title={detail?.customerName ?? ''} subtitle={t('Booking detail')}>
        {detail && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={detail.status} />
              <PaymentBadge payment={detail.payment} />
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-pearl-300">
                {t(detail.source)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <Info label={t('Appointment Date')} value={formatDateLabel(detail.date)} />
              <Info label={t('Payment Date')} value={detail.payment === 'Paid' ? formatDateLabel(detail.paymentDate ?? detail.date) : t('Not paid yet')} />
              <Info label={t('Time')} value={formatTime(detail.time)} />
              <Info label={t('Phone')} value={detail.customerPhone} />
              <Info label={t('Email')} value={detail.customerEmail} />
              <Info label={t('Specialist')} value={(dir === 'rtl' ? detail.specialistNameAr : detail.specialistName) ?? (dir === 'rtl' ? specialists.find((s) => s.id === detail.specialistId)?.nameAr : specialists.find((s) => s.id === detail.specialistId)?.name) ?? t('Any Available')} />
              <Info label={t('Payment method')} value={detail.paymentMethod === 'Cash' || detail.paymentMethod === 'Card' || detail.paymentMethod === 'Visa' || detail.paymentMethod === 'Mastercard' ? `${t('At Salon')} / ${t(detail.paymentMethod)}` : t(detail.paymentMethod)} />
            </div>
            <div>
              <p className="micro-label mb-2">{t('Services')}</p>
              <div className="space-y-2">
                {detail.serviceIds.map((id) => {
                  const svc = serviceById(id, services);
                  return svc ? (
                    <div key={id} className="flex justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm">
                      <span className="text-pearl-100">{svc.name}</span>
                      <span className="text-gold-300">{formatPrice(svc.price, cur)}</span>
                    </div>
                  ) : null;
                })}
                <div className="flex justify-between px-3 pt-1 text-sm font-medium text-pearl-50">
                  <span>{t('Total')}</span>
                  <span className="text-gold-300">{formatPrice(bookingTotal(detail, services), cur)}</span>
                </div>
              </div>
            </div>
            {detail.notes && (
              <div>
                <p className="micro-label mb-2">{t('Notes')}</p>
                <p className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-pearl-200">{detail.notes}</p>
              </div>
            )}
            {can('bookings_manage') && <div>
              <p className="micro-label mb-2">{t('Update status')}</p>
              <div className="flex flex-wrap gap-2">
                {STATUS_OPTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setBookingStatus(detail.id, s);
                      setDetail({ ...detail, status: s });
                      toast(`${t('Status set to')} ${t(s)}`);
                    }}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                      detail.status === s
                        ? 'border-gold-400 bg-gold-400 text-obsidian-900'
                        : 'border-white/15 text-pearl-300 hover:border-gold-400/50 hover:text-gold-300'
                    }`}
                  >
                    {t(s)}
                  </button>
                ))}
              </div>
            </div>}
            {isCashier && can('payments_manage') && (detail.payment === 'Paid' || (detail.payment === 'Unpaid' && detail.paymentMethod === 'At Salon')) && <button type="button" disabled={detail.payment === 'Paid' || paymentSaving} onClick={() => openSettlement(detail)} className={`w-full py-3 text-sm ${detail.payment === 'Paid' ? 'cursor-not-allowed rounded-xl border border-white/10 bg-white/5 font-semibold text-pearl-400 opacity-70' : 'btn-gold'}`}>{detail.payment === 'Paid' ? t('Settled') : t('Settle Payment')}</button>}
            {!isCashier && detail.payment === 'Unpaid' && detail.paymentMethod === 'At Salon' && (
              <div>
                <label className="micro-label mb-2 block" htmlFor="payment-method-collected">{t('Payment received by')}</label>
                <select
                  id="payment-method-collected"
                  value={selectedPaymentMethod}
                  onChange={(e) => setSelectedPaymentMethod(e.target.value as 'Cash' | 'Card')}
                  className="field"
                >
                  <option value="Cash">{t('Cash')}</option>
                  <option value="Card">{t('Visa / Mastercard')}</option>
                </select>
              </div>
            )}
            {!isCashier && can('payments_manage') && (!isCashier || detail.payment !== 'Paid') && <button
              type="button"
              disabled={paymentSaving}
              onClick={() => { void handleTogglePayment(detail, selectedPaymentMethod); }}
              className="btn-gold w-full py-3 text-sm disabled:cursor-not-allowed disabled:opacity-60"
            >
              {paymentSaving ? t('Saving…') : <>{t('Mark as')} {detail.payment === 'Paid' ? t('Unpaid') : t('Paid')}</>}
            </button>}
          </div>
        )}
      </Drawer>

      {settleBooking && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget && !paymentSaving) setSettleBooking(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="settle-payment-title" className="glass-strong w-full max-w-md rounded-3xl border border-white/10 p-5 shadow-2xl sm:p-6">
            <header className="mb-5 flex items-start justify-between gap-3"><div><p className="micro-label text-gold-300">{t('Point of sale')}</p><h2 id="settle-payment-title" className="mt-1 font-display text-2xl text-pearl-50">{t('Settle Payment')}</h2><p className="mt-1 text-sm text-pearl-400">{settleBooking.customerName}</p></div><button type="button" disabled={paymentSaving} onClick={() => setSettleBooking(null)} aria-label={t('Close')} className="rounded-full border border-white/10 p-2 text-pearl-300 hover:text-gold-300"><X size={18}/></button></header>
            <div className="rounded-2xl border border-gold-400/20 bg-gold-400/10 p-4"><p className="micro-label">{t('Amount due')}</p><p className="mt-2 text-3xl font-semibold text-gold-300 tabular-nums">{formatPrice(bookingTotal(settleBooking, services), cur)}</p></div>
            <div className="mt-5"><p className="micro-label mb-2">{t('Payment method')}</p><div className="grid grid-cols-2 gap-2">{(['Cash', 'Card'] as const).map((method) => <button key={method} type="button" onClick={() => setSelectedPaymentMethod(method)} className={selectedPaymentMethod === method ? 'rounded-xl border border-gold-400 bg-gold-400 px-4 py-3 text-sm font-medium text-obsidian-900' : 'rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-pearl-200'}>{method === 'Cash' ? <Wallet className="mr-2 inline" size={16}/> : <CreditCard className="mr-2 inline" size={16}/>}{t(method === 'Cash' ? 'Cash' : 'Visa / Mastercard')}</button>)}</div></div>
            {selectedPaymentMethod === 'Cash' && <div className="mt-5"><label htmlFor="cash-received" className="micro-label mb-2 block">{t('Cash received')}</label><input id="cash-received" type="number" inputMode="decimal" min={bookingTotal(settleBooking, services)} step="0.01" value={cashReceived} onChange={(event) => setCashReceived(event.target.value)} className="field text-xl font-semibold tabular-nums"/><div className="mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3"><span className="text-sm text-pearl-300">{t('Change to return')}</span><strong className={Number(cashReceived) >= bookingTotal(settleBooking, services) ? 'text-xl text-emerald-300 tabular-nums' : 'text-xl text-rose-300 tabular-nums'}>{formatPrice(Math.max(0, (Number(cashReceived) || 0) - bookingTotal(settleBooking, services)), cur)}</strong></div>{Number(cashReceived) < bookingTotal(settleBooking, services) && <p className="mt-2 text-xs text-rose-300">{t('Cash received must cover the amount due.')}</p>}</div>}
            {selectedPaymentMethod === 'Card' && <p className="mt-5 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-pearl-300">{t('Confirm the card payment on your terminal, then record it here.')}</p>}
            <button type="button" disabled={paymentSaving || (selectedPaymentMethod === 'Cash' && (!Number.isFinite(Number(cashReceived)) || Number(cashReceived) < bookingTotal(settleBooking, services)))} onClick={() => { void settlePayment(); }} className="btn-gold mt-5 w-full py-3 text-sm disabled:cursor-not-allowed disabled:opacity-50">{paymentSaving ? t('Saving…') : t('Confirm Payment')}</button><p className="mt-3 text-center text-[11px] text-pearl-500">{t('This records the payment only. Booking status stays unchanged.')}</p>
          </section>
        </div>
      )}

      {pendingPaymentsOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setPendingPaymentsOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="pending-payments-title" className="glass-strong relative max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-3xl border border-white/10 shadow-2xl">
            <header className="flex items-start justify-between border-b border-white/10 px-5 py-4 sm:px-6">
              <div>
                <p className="micro-label text-gold-300">{t('Payment follow-up')}</p>
                <h2 id="pending-payments-title" className="mt-1 font-display text-2xl text-pearl-50">{t('Pending Payments')}</h2>
                <p className="mt-1 text-xs text-pearl-400">{pendingPayments.length} {t('unpaid bookings')} · {formatPrice(revenueUnpaid, cur)} {t('outstanding')}</p>
              </div>
              <button type="button" onClick={() => setPendingPaymentsOpen(false)} aria-label={t('Close')} title={t('Close')} className="rounded-full border border-white/10 p-2 text-pearl-300 transition hover:border-gold-400/50 hover:text-gold-300"><X size={18}/></button>
            </header>
            <div className="max-h-[65vh] overflow-y-auto p-4 sm:p-6">
              {pendingPayments.length === 0 ? (
                <p className="py-10 text-center text-sm text-pearl-400">{t('No pending payments.')}</p>
              ) : (
                <div className="space-y-3">
                  {pendingPayments.slice().sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)).map((booking) => (
                    <button key={booking.id} type="button" onClick={() => { setPendingPaymentsOpen(false); setTab('bookings'); setDateFilter(booking.date); setDateEndFilter(booking.date); setStatusFilter('All'); setPayFilter('All'); setDetail(booking); }} className="w-full rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-start transition hover:border-gold-400/40 hover:bg-white/[0.06]">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-pearl-50">{booking.customerName || t('Customer')}</p>
                          <p className="mt-1 text-xs text-pearl-400">{formatDateLabel(booking.date)} · {formatTime(booking.time)}</p>
                          <p className="mt-2 text-xs text-pearl-300">{booking.serviceIds.map((id) => serviceById(id, services)?.name).filter(Boolean).join(', ') || t('Services')}</p>
                          <p className="mt-1 text-xs text-pearl-400">{t('Specialist')}: {(dir === 'rtl' ? booking.specialistNameAr : booking.specialistName) ?? (dir === 'rtl' ? specialists.find((s) => s.id === booking.specialistId)?.nameAr : specialists.find((s) => s.id === booking.specialistId)?.name) ?? t('Any Available')}</p>
                        </div>
                        <div className="shrink-0 text-end">
                          <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[10px] font-semibold text-amber-300">{t('Unpaid')}</span>
                          <p className="mt-2 font-semibold text-gold-300">{formatPrice(bookingTotal(booking, services), cur)}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <footer className="flex justify-end border-t border-white/10 px-5 py-4">
              <button type="button" onClick={() => setPendingPaymentsOpen(false)} className="btn-ghost px-5 py-2 text-sm">{t('Close')}</button>
            </footer>
          </section>
        </div>
      )}
      {can('bookings_manage') && <WalkInDrawer salonId={salonId} open={walkInOpen} onClose={() => setWalkInOpen(false)} />}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="micro-label">{label}</p>
      <p className="mt-1 text-pearl-100">{value}</p>
    </div>
  );
}

function ListView({
  bookings, newBookingIds, services, specialists, cur, onStatus, onOpen, onSettle, canSettle, isCashier,
}: {
  bookings: Booking[];
  newBookingIds: Set<string>;
  services: Service[];
  specialists: Specialist[];
  cur: Settings['currency'];
  onStatus: (b: Booking, s: BookingStatus) => void;
  onOpen: (b: Booking) => void;
  onSettle: (b: Booking) => void;
  canSettle: boolean;
  isCashier: boolean;
}) {
  const { t, dir } = useI18n();
  return (
    <div className="glass mt-6 overflow-x-auto rounded-2xl" dir={dir}>
      <table className="w-full min-w-[900px] text-start text-sm">
        <thead>
          <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.18em] text-pearl-400">
            <th className="px-5 py-4 font-semibold">{t('Time')}</th>
            <th className="px-5 py-4 font-semibold">{t('Customer')}</th>
            <th className="px-5 py-4 font-semibold">{t('Services')}</th>
            <th className="px-5 py-4 font-semibold">{t('Assigned Staff')}</th>
            <th className="px-5 py-4 font-semibold">{t('Total')}</th>
            <th className="px-5 py-4 font-semibold">{t('Status')}</th>
            <th className="px-5 py-4 font-semibold">{t('Payment')}</th>
            <th className="px-5 py-4" />
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => (
            <tr key={b.id} className="border-b border-white/5 transition-colors hover:bg-white/[0.03]">
              <td className="px-5 py-4 text-pearl-100">{formatTime(b.time)}</td>
              <td className="px-5 py-4">
                <button onClick={() => onOpen(b)} className="inline-flex flex-wrap items-center gap-2 text-start font-medium text-pearl-50 transition-colors hover:text-gold-300">
                  <span>{b.customerName}</span>
                  {newBookingIds.has(b.id) && <span className="rounded-full border border-rose-400/30 bg-rose-500/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-rose-300">{t('New')}</span>}
                </button>
              </td>
              <td className="max-w-[220px] px-5 py-4 text-pearl-300">
                {b.serviceIds.map((id) => serviceById(id, services)?.name).filter(Boolean).join(', ')}
              </td>
              <td className="px-5 py-4 text-pearl-300">
                {(dir === 'rtl' ? b.specialistNameAr : b.specialistName) ?? (dir === 'rtl' ? specialists.find((s) => s.id === b.specialistId)?.nameAr : specialists.find((s) => s.id === b.specialistId)?.name) ?? t('Any Available')}
              </td>
              <td className="px-5 py-4 font-medium text-gold-300">{formatPrice(bookingTotal(b, services), cur)}</td>
              <td className="px-5 py-4">
                {isCashier ? <StatusBadge status={b.status} /> : <select
                  value={b.status}
                  onChange={(e) => onStatus(b, e.target.value as BookingStatus)}
                  className="rounded-lg border border-white/10 bg-obsidian-800 px-2 py-1 text-xs text-pearl-100 outline-none focus:border-gold-400/60"
                >
                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{t(s)}</option>)}
                </select>}
              </td>
              <td className="px-5 py-4">
                <button
                  onClick={() => onOpen(b)}
                  className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-all ${
                    b.payment === 'Paid'
                      ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300 hover:border-emerald-400/60'
                      : 'border-amber-400/30 bg-amber-400/10 text-amber-300 hover:border-amber-400/60'
                  }`}
                >
                  {t(b.payment === 'Paid' ? 'Paid' : 'Unpaid')}
                </button>
              </td>
              <td className="px-5 py-4 text-right"><div className="flex items-center justify-end gap-3">
                {canSettle && (b.payment === 'Paid' || (b.payment === 'Unpaid' && b.status !== 'Cancelled' && b.status !== 'No-Show')) && <button type="button" disabled={b.payment === 'Paid'} onClick={() => onSettle(b)} className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${b.payment === 'Paid' ? 'cursor-not-allowed border border-white/10 bg-white/5 text-pearl-400 opacity-70' : 'bg-gold-400 text-obsidian-900 hover:bg-gold-300'}`}>{t(b.payment === 'Paid' ? 'Settled' : 'Settle')}</button>}
                <button onClick={() => onOpen(b)} className="text-xs text-pearl-300 underline-offset-4 hover:text-gold-300 hover:underline">{t('Details')}</button>
              </div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TimelineView({
  bookings, newBookingIds, specialists, onOpen,
}: {
  bookings: Booking[];
  newBookingIds: Set<string>;
  specialists: { id: string; name: string; onDuty: boolean }[];
  onOpen: (b: Booking) => void;
}) {
  const { t, dir } = useI18n();
  // A single chronological lane keeps every staff member's bookings visible
  // without hiding columns beyond the horizontal viewport.
  const hours = [...new Set([
    ...Array.from({ length: 10 }, (_, index) => String(index + 9).padStart(2, '0')),
    ...bookings.map((booking) => booking.time.slice(0, 2)),
  ])].sort((a, b) => Number(a) - Number(b));

  return (
    <div className="glass mt-6 rounded-2xl p-4 sm:p-5" dir={dir}>
      <div className="space-y-3">
        {hours.map((hour) => {
          const slotBookings = bookings
            .filter((booking) => booking.time.slice(0, 2) === hour)
            .sort((a, b) => a.time.localeCompare(b.time));
          return (
            <div key={hour} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 border-b border-white/5 pb-3 last:border-0">
              <div className="pt-2 text-xs font-medium text-pearl-400">{formatTime(`${hour}:00`)}</div>
              <div className="flex min-w-0 flex-wrap gap-2">
                {slotBookings.length > 0 ? slotBookings.map((booking) => {
                  const staffName = booking.specialistName
                    ?? specialists.find((specialist) => specialist.id === booking.specialistId)?.name
                    ?? t('Any Available');
                  return (
                    <button
                      key={booking.id}
                      type="button"
                      onClick={() => onOpen(booking)}
                      className="min-w-[220px] flex-1 rounded-xl border border-gold-400/30 bg-gold-400/10 px-3 py-3 text-start transition-all hover:border-gold-400/70 hover:bg-gold-400/15"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2"><p className="text-sm font-medium text-pearl-50">{booking.customerName}</p>{newBookingIds.has(booking.id) && <span className="rounded-full border border-rose-400/30 bg-rose-500/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-rose-300">{t('New')}</span>}</div>
                        <span className="text-[10px] text-gold-300">{formatTime(booking.time)}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-pearl-300">{staffName}</p>
                      <p className="mt-1 text-[10px] text-pearl-400">
                        {booking.serviceIds.length} {t('services')} · {t(booking.status)} · {t(booking.payment)}
                      </p>
                    </button>
                  );
                }) : (
                  <div className="h-10 flex-1 rounded-xl border border-dashed border-white/5" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
