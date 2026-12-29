import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { CreditCard, DollarSign, LockKeyhole, Plus, ReceiptText } from 'lucide-react';
import type { Booking } from '../data';
import { bookingTotal, formatPrice, todayISO } from '../data';
import type { CurrencyCode } from '../data';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';

type Expense = {
  id: string;
  expense_date: string;
  category: string;
  description: string;
  amount: number;
  payment_method: 'cash' | 'card' | 'bank_transfer';
  created_at: string;
};
type OpeningCash = { id: string; amount: number; opened_by: string; opened_at: string };
type Closing = {
  id: string;
  opening_cash: number;
  cash_collected: number;
  card_collected: number;
  cash_expenses: number;
  card_expenses: number;
  total_expenses: number;
  expected_cash: number;
  actual_cash: number;
  cash_difference: number;
  net_sales: number;
  notes: string | null;
  closed_at: string;
};

const CATEGORIES = ['Rent', 'Salaries', 'Supplies', 'Utilities', 'Maintenance', 'Marketing', 'Transport', 'Other'];

function dateInZone(timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const fields = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return fields.year + '-' + fields.month + '-' + fields.day;
}

export function DailyClosing({ salonId, bookings, services, currency, canClose, canOpenCash, canManageExpenses }: {
  salonId: string;
  bookings: Booking[];
  services: Parameters<typeof bookingTotal>[1];
  currency: CurrencyCode;
  canClose: boolean;
  canOpenCash: boolean;
  canManageExpenses: boolean;
}) {
  const { t, dir } = useI18n();
  const [date, setDate] = useState(todayISO());
  const [timezone, setTimezone] = useState('Asia/Dubai');
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [closing, setClosing] = useState<Closing | null>(null);
  const [openingRecord, setOpeningRecord] = useState<OpeningCash | null>(null);
  const [savingOpening, setSavingOpening] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingExpense, setSavingExpense] = useState(false);
  const [savingClosing, setSavingClosing] = useState(false);
  const [category, setCategory] = useState('Supplies');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseMethod, setExpenseMethod] = useState<'cash' | 'card' | 'bank_transfer'>('cash');
  const [openingCash, setOpeningCash] = useState('0');
  const [actualCash, setActualCash] = useState('');
  const [closingNotes, setClosingNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!supabase) return;
    void supabase.from('salons').select('timezone').eq('id', salonId).single().then(({ data }) => {
      if (active && data?.timezone) {
        setTimezone(data.timezone);
        setDate(dateInZone(data.timezone));
      }
    });
    return () => { active = false; };
  }, [salonId]);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) { setError(t('Database is not configured.')); setLoading(false); return; }
      setLoading(true);
      setError('');
      setExpenses([]);
      setClosing(null);
      setOpeningRecord(null);
      const expenseResult = await supabase.from('salon_expenses')
        .select('id,expense_date,category,description,amount,payment_method,created_at')
        .eq('salon_id', salonId).eq('expense_date', date).order('created_at', { ascending: false });
      if (!active) return;
      if (expenseResult.error) {
        setError(t('Unable to load expenses.'));
        setLoading(false);
        return;
      }
      setExpenses((expenseResult.data ?? []) as Expense[]);
      const openingResult = await supabase.from('salon_opening_cash').select('id,amount,opened_by,opened_at').eq('salon_id', salonId).eq('opening_date', date).maybeSingle();
      if (!active) return;
      if (openingResult.error) setError(t('Unable to load opening cash.'));
      else {
        const record = (openingResult.data as OpeningCash | null) ?? null;
        setOpeningRecord(record);
        if (record) setOpeningCash(String(record.amount));
      }
      {
        const closingResult = await supabase.from('daily_closings').select('*')
          .eq('salon_id', salonId).eq('closing_date', date).maybeSingle();
        if (!active) return;
        if (closingResult.error) setError(t('Unable to load daily closing.'));
        setClosing((closingResult.data as Closing | null) ?? null);
      }
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [salonId, date, t]);

  const collections = useMemo(() => {
    const paid = bookings.filter((booking) => booking.payment === 'Paid' && (booking.paymentDate ?? booking.date) === date);
    const cash = paid.filter((booking) => booking.paymentMethod === 'Cash')
      .reduce((sum, booking) => sum + bookingTotal(booking, services), 0);
    const card = paid.filter((booking) => ['Card', 'Visa', 'Mastercard', 'Online'].includes(booking.paymentMethod))
      .reduce((sum, booking) => sum + bookingTotal(booking, services), 0);
    return { cash, card, total: cash + card, count: paid.length };
  }, [bookings, date, services]);

  const previousAppointmentPayments = useMemo(
    () => bookings.filter((booking) => booking.payment === 'Paid' && !!booking.paymentDate && booking.paymentDate === date && booking.date < date),
    [bookings, date],
  );

  const expenseTotals = useMemo(() => expenses.reduce((totals, expense) => {
    const value = Number(expense.amount);
    totals.total += value;
    if (expense.payment_method === 'cash') totals.cash += value;
    else totals.card += value;
    return totals;
  }, { cash: 0, card: 0, total: 0 }), [expenses]);

  const expectedCash = Number(openingCash || 0) + collections.cash - expenseTotals.cash;
  const netSales = collections.total - expenseTotals.total;

  const addExpense = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || savingExpense || closing) return;
    const value = Number(amount);
    if (!description.trim() || !Number.isFinite(value) || value <= 0) {
      setError(t('Enter an expense description and a valid amount.'));
      return;
    }
    setSavingExpense(true);
    setError('');
    const { data, error: insertError } = await supabase.from('salon_expenses').insert({
      salon_id: salonId, expense_date: date, category, description: description.trim(),
      amount: value, payment_method: expenseMethod,
    }).select('id,expense_date,category,description,amount,payment_method,created_at').single();
    if (insertError) setError(t('Unable to save expense.'));
    else {
      setExpenses((current) => [data as Expense, ...current]);
      setDescription('');
      setAmount('');
    }
    setSavingExpense(false);
  };

  const saveOpeningCash = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || savingOpening || openingRecord || closing || !canOpenCash) return;
    const value = Number(openingCash);
    if (!Number.isFinite(value) || value < 0 || openingCash.trim() === '') { setError(t('Enter a valid opening cash amount.')); return; }
    setSavingOpening(true); setError('');
    try {
      const { data, error: insertError } = await supabase.from('salon_opening_cash').insert({ salon_id: salonId, opening_date: date, amount: value, opened_by: (await supabase.auth.getUser()).data.user?.id }).select('id,amount,opened_by,opened_at').single();
      if (insertError) throw insertError;
      const record = data as OpeningCash; setOpeningRecord(record); setOpeningCash(String(record.amount));
    } catch (cause) { console.error('Opening cash save failed:', cause); setError(t('Unable to save opening cash. It may already have been recorded for this date.')); }
    finally { setSavingOpening(false); }
  };

  const closeDay = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || savingClosing || closing) return;
    const opening = Number(openingCash);
    const actual = Number(actualCash);
    if (!Number.isFinite(opening) || opening < 0 || actualCash.trim() === '' || !Number.isFinite(actual) || actual < 0) {
      setError(t('Enter valid opening and counted cash amounts.'));
      return;
    }
    setSavingClosing(true);
    setError('');
    try {
      const { data, error: closeError } = await supabase.rpc('close_salon_day', {
        p_salon_id: salonId, p_closing_date: date, p_opening_cash: opening,
        p_actual_cash: actual, p_notes: closingNotes.trim() || null,
      });
      if (closeError) {
        console.error('Daily closing confirmation failed:', closeError);
        setError(`${t('Unable to confirm daily closing.')} ${closeError.code ? `[${closeError.code}] ` : ''}${closeError.message}`);
      } else if (!data) {
        setError(t('Unable to confirm daily closing.'));
      } else {
        setClosing(data as Closing);
      }
    } catch (closeError) {
      console.error('Unexpected daily closing confirmation error:', closeError);
      setError(t('Unable to confirm daily closing.'));
    } finally {
      setSavingClosing(false);
    }
  };

  const summary = closing ?? null;

  return (
    <section className="mt-6 space-y-5" dir={dir}>
      <div className="glass rounded-2xl p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="micro-label text-gold-300">{t('End-of-day register')}</p>
            <h2 className="mt-1 font-display text-2xl text-pearl-50">{t('Daily expenses & closing')}</h2>
            <p className="mt-1 text-xs text-pearl-400">{t('All dates and transaction cutoffs use the salon timezone.')}: {timezone}</p>
          </div>
          <label className="text-xs text-pearl-300">{t('Closing date')}
            <input type="date" className="field mt-2" value={date} onChange={(event) => setDate(event.target.value)} />
          </label>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass rounded-xl p-4"><div className="flex items-center gap-2 text-pearl-300"><DollarSign size={15}/><p className="micro-label">{t('Cash collected')}</p></div><p className="mt-2 text-xl font-semibold text-emerald-300">{formatPrice(summary ? Number(summary.cash_collected) : collections.cash, currency)}</p></div>
        <div className="glass rounded-xl p-4"><div className="flex items-center gap-2 text-pearl-300"><CreditCard size={15}/><p className="micro-label">{t('Card collected')}</p></div><p className="mt-2 text-xl font-semibold text-pearl-50">{formatPrice(summary ? Number(summary.card_collected) : collections.card, currency)}</p></div>
        <div className="glass rounded-xl p-4"><p className="micro-label">{t('Cash expenses')}</p><p className="mt-2 text-xl font-semibold text-rose-300">{formatPrice(summary ? Number(summary.cash_expenses) : expenseTotals.cash, currency)}</p></div>
        <div className="glass rounded-xl p-4"><p className="micro-label">{t('Card / bank expenses')}</p><p className="mt-2 text-xl font-semibold text-rose-300">{formatPrice(summary ? Number(summary.card_expenses) : expenseTotals.card, currency)}</p></div>
        <div className="glass rounded-xl p-4"><p className="micro-label">{t('Total expenses')}</p><p className="mt-2 text-xl font-semibold text-rose-300">{formatPrice(summary ? Number(summary.total_expenses) : expenseTotals.total, currency)}</p></div>
        <div className="glass rounded-xl p-4"><p className="micro-label">{t('Net sales after expenses')}</p><p className="mt-2 text-xl font-semibold text-gold-300">{formatPrice(summary ? Number(summary.net_sales) : netSales, currency)}</p></div>
      </div>

      {previousAppointmentPayments.length > 0 && <div className="glass rounded-2xl p-5">
        <div className="mb-3">
          <h3 className="font-semibold text-pearl-50">{t('Payments for Previous Appointments')}</h3>
          <p className="mt-1 text-xs text-pearl-400">{t('These payments were collected today for appointments on earlier dates.')}</p>
        </div>
        <div className="space-y-2">
          {previousAppointmentPayments.map((booking) => <div key={booking.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-pearl-50">{booking.customerName || t('Customer')}</p>
              <p className="mt-1 text-xs text-pearl-400">{t('Payment for appointment')}: {new Date(`${booking.date}T12:00:00`).toLocaleDateString()}</p>
              <p className="mt-1 text-xs text-pearl-400">{t('Payment method')}: {t(booking.paymentMethod === 'Cash' ? 'Cash' : booking.paymentMethod === 'Online' ? 'Online' : 'Card')}</p>
            </div>
            <p className="shrink-0 text-sm font-semibold text-gold-300">{formatPrice(bookingTotal(booking, services), currency)}</p>
          </div>)}
        </div>
      </div>}

      {error && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p>}

      {canOpenCash && <div className="glass rounded-2xl p-5">
        <h3 className="mb-3 font-semibold text-pearl-50">{t('Morning opening cash')}</h3>
        {openingRecord ? <div className="space-y-2"><p className="text-2xl font-semibold text-emerald-300">{formatPrice(Number(openingRecord.amount), currency)}</p><p className="text-xs text-pearl-400">{t('Opening cash saved and locked for this date.')}</p><p className="text-xs text-pearl-500">{t('Saved at')}: {new Date(openingRecord.opened_at).toLocaleString()}</p></div> : closing ? <p className="text-sm text-pearl-300">{t('This day is closed.')}</p> : <form className="flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={(event) => { void saveOpeningCash(event); }}>
          <label className="flex-1 text-xs text-pearl-300">{t('Starting cash float')}<input className="field mt-2" type="number" min="0" step="0.01" value={openingCash} onChange={(event) => setOpeningCash(event.target.value)} /></label>
          <button type="submit" disabled={savingOpening || loading} className="btn-gold px-5 py-3 text-sm disabled:opacity-50">{savingOpening ? t('Saving…') : t('Save opening cash')}</button>
        </form>}
      </div>}

      {canManageExpenses && <div className="grid gap-5 lg:grid-cols-2">
        <div className="glass rounded-2xl p-5">
          <div className="mb-4 flex items-center gap-2"><ReceiptText size={17} className="text-gold-300"/><h3 className="font-semibold text-pearl-50">{t('Record an expense')}</h3></div>
          {closing ? <p className="text-sm text-pearl-300">{t('This day is closed. Expenses are locked.')}</p> : (
            <form className="space-y-3" onSubmit={(event) => { void addExpense(event); }}>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs text-pearl-300">{t('Expense category')}
                  <select className="field mt-2" value={category} onChange={(event) => setCategory(event.target.value)}>{CATEGORIES.map((item) => <option key={item} value={item}>{t(item)}</option>)}</select>
                </label>
                <label className="text-xs text-pearl-300">{t('Amount')}
                  <input className="field mt-2" type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" />
                </label>
              </div>
              <label className="block text-xs text-pearl-300">{t('Description')}
                <input className="field mt-2" value={description} onChange={(event) => setDescription(event.target.value)} placeholder={t('What was this expense for?')} />
              </label>
              <label className="block text-xs text-pearl-300">{t('Paid using')}
                <select className="field mt-2" value={expenseMethod} onChange={(event) => setExpenseMethod(event.target.value as typeof expenseMethod)}>
                  <option value="cash">{t('Cash')}</option><option value="card">{t('Card')}</option><option value="bank_transfer">{t('Bank transfer')}</option>
                </select>
              </label>
              <button type="submit" disabled={savingExpense || loading || !!closing} className="btn-gold flex w-full items-center justify-center gap-2 py-3 text-sm disabled:opacity-50"><Plus size={15}/>{savingExpense ? t('Saving…') : t('Add expense')}</button>
            </form>
          )}
        </div>

        <div className="glass rounded-2xl p-5">
          <h3 className="mb-4 font-semibold text-pearl-50">{t('Expense log')}</h3>
          {loading ? <p className="py-6 text-center text-sm text-pearl-400">{t('Loading expenses…')}</p> : expenses.length === 0 ? <p className="py-6 text-center text-sm text-pearl-400">{t('No expenses recorded for this date.')}</p> : (
            <div className="max-h-80 space-y-2 overflow-y-auto">
              {expenses.map((expense) => <div key={expense.id} className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3"><div className="min-w-0"><p className="text-sm font-medium text-pearl-100">{expense.description}</p><p className="mt-1 text-xs text-pearl-400">{t(expense.category)} · {t(expense.payment_method === 'cash' ? 'Cash' : expense.payment_method === 'card' ? 'Card' : 'Bank transfer')}</p></div><p className="shrink-0 text-sm font-medium text-rose-300">{formatPrice(Number(expense.amount), currency)}</p></div>)}
            </div>
          )}
        </div>
      </div>}

      {canClose && <div className="glass rounded-2xl p-5">
        <div className="mb-4 flex items-center gap-2"><LockKeyhole size={17} className="text-gold-300"/><h3 className="font-semibold text-pearl-50">{t('Cash reconciliation & daily closing')}</h3></div>
        {closing ? (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div><p className="micro-label">{t('Opening cash')}</p><p className="mt-1 text-lg text-pearl-50">{formatPrice(Number(closing.opening_cash), currency)}</p></div>
              <div><p className="micro-label">{t('Expected cash in drawer')}</p><p className="mt-1 text-lg text-pearl-50">{formatPrice(Number(closing.expected_cash), currency)}</p></div>
              <div><p className="micro-label">{t('Actual cash counted')}</p><p className="mt-1 text-lg text-pearl-50">{formatPrice(Number(closing.actual_cash), currency)}</p></div>
              <div><p className="micro-label">{t('Cash difference')}</p><p className={`mt-1 text-lg font-semibold ${Number(closing.cash_difference) === 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{formatPrice(Number(closing.cash_difference), currency)}</p></div>
            </div>
            <p className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">{t('Daily closing confirmed and locked.')}</p>
            {closing.notes && <p className="text-sm text-pearl-300">{t('Notes')}: {closing.notes}</p>}
            <p className="text-xs text-pearl-500">{t('Closed at')}: {new Date(closing.closed_at).toLocaleString()}</p>
          </div>
        ) : (
          <form className="space-y-3" onSubmit={(event) => { void closeDay(event); }}>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs text-pearl-300">{t('Opening cash')}
                <input className="field mt-2" type="number" min="0" step="0.01" value={openingCash} onChange={(event) => setOpeningCash(event.target.value)} />
              </label>
              <label className="text-xs text-pearl-300">{t('Actual cash counted')}
                <input className="field mt-2" type="number" min="0" step="0.01" value={actualCash} onChange={(event) => setActualCash(event.target.value)} placeholder="0.00" />
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><p className="micro-label">{t('Expected cash in drawer')}</p><p className="mt-1 text-lg font-semibold text-gold-300">{formatPrice(expectedCash, currency)}</p><p className="mt-1 text-xs text-pearl-500">{t('Opening cash + cash collected − cash expenses')}</p></div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><p className="micro-label">{t('Cash difference')}</p><p className="mt-1 text-lg font-semibold text-pearl-50">{actualCash === '' ? '—' : formatPrice(Number(actualCash) - expectedCash, currency)}</p></div>
            </div>
            <label className="block text-xs text-pearl-300">{t('Closing notes')}
              <textarea className="field mt-2 min-h-20" value={closingNotes} onChange={(event) => setClosingNotes(event.target.value)} placeholder={t('Optional closing notes')} />
            </label>
            <button type="submit" disabled={savingClosing || loading || !!closing} className="btn-gold flex w-full items-center justify-center gap-2 py-3 text-sm disabled:opacity-50"><LockKeyhole size={15}/>{savingClosing ? t('Confirming closing…') : t('Confirm & lock daily closing')}</button>
            <p className="text-xs text-pearl-500">{t('After confirmation, expense records for this date cannot be changed.')}</p>
          </form>
        )}
      </div>}
    </section>
  );
}
