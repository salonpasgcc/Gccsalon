import { useCallback, useEffect, useState } from 'react';
import { Activity, CalendarDays, Camera, ClipboardList, DollarSign, Eye, LogOut, RefreshCw, Settings, Star, Users, Wallet } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';

type Row = Record<string, unknown>;
type Tab = 'schedule' | 'bookings' | 'sales' | 'closing' | 'reviews' | 'activity' | 'services' | 'staff' | 'customers' | 'gallery' | 'settings';

const TABS: { id: Tab; label: string; icon: typeof CalendarDays }[] = [
  { id: 'schedule', label: 'Schedule', icon: CalendarDays },
  { id: 'bookings', label: 'Bookings', icon: ClipboardList },
  { id: 'sales', label: 'Sales & Revenue', icon: DollarSign },
  { id: 'closing', label: 'Daily Closing', icon: Wallet },
  { id: 'reviews', label: 'Reviews & Ratings', icon: Star },
  { id: 'activity', label: 'Activity History', icon: Activity },
  { id: 'services', label: 'Services', icon: ClipboardList },
  { id: 'staff', label: 'Staff', icon: Users },
  { id: 'customers', label: 'Customer Summary', icon: Users },
  { id: 'gallery', label: 'Salon Gallery', icon: Camera },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function text(row: Row, key: string) {
  const value = row[key];
  return value === null || value === undefined || value === '' ? '—' : String(value);
}
function dateTime(value: unknown) {
  if (!value) return '—';
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}
function money(value: unknown, currency: string) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'AED', maximumFractionDigits: 2 }).format(Number(value || 0));
}

function ReadOnlyTable({ rows, columns, empty }: { rows: Row[]; columns: { key: string; label: string; format?: (row: Row) => string }[]; empty: string }) {
  return <div className="glass overflow-x-auto rounded-2xl"><table className="w-full min-w-[620px] text-start text-sm">
    <thead><tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-pearl-400">{columns.map(c => <th key={c.key} className="px-4 py-3 font-semibold">{c.label}</th>)}</tr></thead>
    <tbody>{rows.length ? rows.map((row, i) => <tr key={i} className="border-b border-white/5 last:border-0">{columns.map(c => <td key={c.key} className="px-4 py-3 text-pearl-200">{c.format ? c.format(row) : text(row,c.key)}</td>)}</tr>) : <tr><td colSpan={columns.length} className="px-4 py-10 text-center text-pearl-400">{empty}</td></tr>}</tbody>
  </table></div>;
}

export function DemoViewerDashboard({ salonId, salonName }: { salonId: string; salonName: string }) {
  const { t, dir } = useI18n();
  const [tab, setTab] = useState<Tab>('schedule');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [settings, setSettings] = useState<Row | null>(null);
  const [bookings, setBookings] = useState<Row[]>([]);
  const [services, setServices] = useState<Row[]>([]);
  const [staff, setStaff] = useState<Row[]>([]);
  const [finance, setFinance] = useState<Row[]>([]);
  const [expenses, setExpenses] = useState<Row[]>([]);
  const [closings, setClosings] = useState<Row[]>([]);
  const [reviews, setReviews] = useState<Row[]>([]);
  const [activity, setActivity] = useState<Row[]>([]);
  const [gallery, setGallery] = useState<Row[]>([]);
  const [customerCount, setCustomerCount] = useState(0);

  const load = useCallback(async () => {
    if (!supabase) { setError(t('Supabase is not configured.')); setLoading(false); return; }
    setLoading(true); setError('');
    const results = await Promise.all([
      supabase.from('demo_viewer_dashboard_settings').select('*').eq('salon_id', salonId).maybeSingle(),
      supabase.from('demo_viewer_dashboard_bookings').select('*').eq('salon_id', salonId).order('starts_at', { ascending: false }).limit(300),
      supabase.from('demo_viewer_dashboard_services').select('*').eq('salon_id', salonId).order('name'),
      supabase.from('demo_viewer_dashboard_staff').select('*').eq('salon_id', salonId).order('display_name'),
      supabase.from('demo_viewer_dashboard_finance').select('*').eq('salon_id', salonId).order('payment_date', { ascending: false }).limit(1000),
      supabase.from('demo_viewer_dashboard_expenses').select('*').eq('salon_id', salonId).order('expense_date', { ascending: false }).limit(500),
      supabase.from('demo_viewer_dashboard_closings').select('*').eq('salon_id', salonId).order('closing_date', { ascending: false }).limit(120),
      supabase.from('demo_viewer_dashboard_reviews').select('*').eq('salon_id', salonId).order('created_at', { ascending: false }).limit(200),
      supabase.from('demo_viewer_dashboard_activity').select('*').eq('salon_id', salonId).order('created_at', { ascending: false }).limit(100),
      supabase.from('demo_viewer_dashboard_customer_summary').select('*').eq('salon_id', salonId).maybeSingle(),
      supabase.from('demo_viewer_dashboard_gallery').select('*').eq('salon_id', salonId).order('sort_order'),
    ]);
    const failed = results.find(r => r.error);
    if (failed?.error) setError(failed.error.message);
    const rows = (index: number) => ((results[index] as { data: Row[] | Row | null }).data);
    setSettings((rows(0) as Row | null) ?? null);
    setBookings((rows(1) as Row[]) ?? []);
    setServices((rows(2) as Row[]) ?? []);
    setStaff((rows(3) as Row[]) ?? []);
    setFinance((rows(4) as Row[]) ?? []);
    setExpenses((rows(5) as Row[]) ?? []);
    setClosings((rows(6) as Row[]) ?? []);
    setReviews((rows(7) as Row[]) ?? []);
    setActivity((rows(8) as Row[]) ?? []);
    setCustomerCount(Number((rows(9) as Row | null)?.customer_count ?? 0));
    setGallery((rows(10) as Row[]) ?? []);
    setLoading(false);
  }, [salonId, t]);

  useEffect(() => { void load(); }, [load]);

  const currency = String(settings?.currency ?? 'AED');
  const cash = finance.filter(r => String(r.payment_method).toLowerCase().includes('cash')).reduce((sum,r) => sum + Number(r.amount || 0),0);
  const card = finance.filter(r => ['card','visa','mastercard'].some(v => String(r.payment_method).toLowerCase().includes(v))).reduce((sum,r) => sum + Number(r.amount || 0),0);
  const total = finance.reduce((sum,r) => sum + Number(r.amount || 0),0);
  const expenseTotal = expenses.reduce((sum,r) => sum + Number(r.amount || 0),0);
  const columnsForBookings = [
    { key: 'starts_at', label: t('Date / Time'), format: (r: Row) => dateTime(r.starts_at) },
    { key: 'customer_label', label: t('Customer') },
    { key: 'services', label: t('Services') },
    { key: 'staff_name', label: t('Assigned Staff') },
    { key: 'total', label: t('Total'), format: (r: Row) => money(r.total,currency) },
    { key: 'status', label: t('Status') },
    { key: 'payment_status', label: t('Payment') },
  ];

  return <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6" dir={dir}>
    <header className="glass mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
      <div><div className="flex items-center gap-2 text-gold-300"><Eye size={15}/><span className="micro-label">{t('Buyer Demo · Read Only')}</span></div><h1 className="mt-2 font-display text-2xl text-pearl-50">{salonName}</h1><p className="mt-1 text-xs text-pearl-400">{t('View-only access. Editing and management actions are disabled.')}</p></div>
      <div className="flex items-center gap-2"><button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-xs text-pearl-200 hover:border-gold-400/40 disabled:opacity-50"><RefreshCw size={14}/>{t('Refresh')}</button><button type="button" onClick={() => void supabase?.auth.signOut({ scope: 'local' })} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-xs text-pearl-200 hover:border-rose-400/40"><LogOut size={14}/>{t('Logout')}</button></div>
    </header>
    <nav className="mb-5 flex gap-2 overflow-x-auto pb-2">{TABS.map(item => { const Icon=item.icon; return <button key={item.id} type="button" onClick={() => setTab(item.id)} className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs transition ${tab===item.id?'border-gold-400/50 bg-gold-400/10 text-gold-300':'border-white/10 text-pearl-300 hover:bg-white/5'}`}><Icon size={14}/>{t(item.label)}</button>; })}</nav>
    {error && <p role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/5 p-3 text-xs text-rose-200">{error}</p>}
    {loading ? <div className="glass rounded-2xl p-10 text-center text-pearl-300">{t('Loading read-only demo data…')}</div> : <>
      {tab==='schedule' && <><div className="mb-4 grid gap-3 sm:grid-cols-3"><Metric label={t('Appointments loaded')} value={String(bookings.length)}/><Metric label={t('Active Staff')} value={String(staff.filter(s=>s.is_active===true).length)}/><Metric label={t('Active Services')} value={String(services.filter(s=>s.is_active===true).length)}/></div><ReadOnlyTable rows={bookings} columns={columnsForBookings} empty={t('No appointments to display.')}/></>}
      {tab==='bookings' && <ReadOnlyTable rows={bookings} columns={columnsForBookings} empty={t('No bookings to display.')}/>}
      {tab==='sales' && <><div className="mb-4 grid gap-3 sm:grid-cols-3"><Metric label={t('Total Collected')} value={money(total,currency)}/><Metric label={t('Cash')} value={money(cash,currency)}/><Metric label={t('Card')} value={money(card,currency)}/></div><div className="mb-4"><Metric label={t('Recorded Expenses')} value={money(expenseTotal,currency)}/></div><ReadOnlyTable rows={finance} columns={[{key:'payment_date',label:t('Payment Date')},{key:'payment_method',label:t('Payment Method')},{key:'amount',label:t('Amount'),format:r=>money(r.amount,currency)}]} empty={t('No sales records to display.')}/></>}
      {tab==='closing' && <><div className="mb-4"><Metric label={t('Closing Records')} value={String(closings.length)}/></div><ReadOnlyTable rows={closings} columns={[{key:'closing_date',label:t('Date')},{key:'opening_cash',label:t('Opening Cash'),format:r=>money(r.opening_cash,currency)},{key:'cash_collected',label:t('Cash Collected'),format:r=>money(r.cash_collected,currency)},{key:'card_collected',label:t('Card Collected'),format:r=>money(r.card_collected,currency)},{key:'total_expenses',label:t('Expenses'),format:r=>money(r.total_expenses,currency)},{key:'expected_cash',label:t('Expected Cash'),format:r=>money(r.expected_cash,currency)},{key:'actual_cash',label:t('Actual Cash'),format:r=>money(r.actual_cash,currency)},{key:'cash_difference',label:t('Difference'),format:r=>money(r.cash_difference,currency)}]} empty={t('No daily closing records to display.')}/></>}
      {tab==='reviews' && <ReadOnlyTable rows={reviews} columns={[{key:'created_at',label:t('Date'),format:r=>dateTime(r.created_at)},{key:'salon_rating',label:t('Salon Rating')},{key:'staff_rating',label:t('Staff Rating')},{key:'staff_name',label:t('Staff')},{key:'status',label:t('Status')}]} empty={t('No reviews to display.')}/>}
      {tab==='activity' && <ReadOnlyTable rows={activity} columns={[{key:'created_at',label:t('Date / Time'),format:r=>dateTime(r.created_at)},{key:'actor_role',label:t('Role')},{key:'action',label:t('Action')},{key:'entity_table',label:t('Area')}]} empty={t('No activity records to display.')}/>}
      {tab==='services' && <ReadOnlyTable rows={services} columns={[{key:'name',label:t('Service')},{key:'category',label:t('Category')},{key:'duration_minutes',label:t('Duration'),format:r=>`${text(r,'duration_minutes')} min`},{key:'price',label:t('Price'),format:r=>money(r.price,currency)},{key:'is_active',label:t('Active'),format:r=>r.is_active===true?t('Yes'):t('No')}]} empty={t('No services to display.')}/>}
      {tab==='staff' && <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{staff.map((person,i)=><article key={i} className="glass flex items-center gap-3 rounded-2xl p-4">{person.avatar_url ? <img src={String(person.avatar_url)} alt="" className="h-12 w-12 rounded-full object-cover"/> : <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-pearl-300"><Users size={18}/></div>}<div className="min-w-0"><p className="font-medium text-pearl-50">{text(person,'display_name')}</p><p className="text-xs text-pearl-400">{text(person,'role_title')}</p><p className="mt-1 text-[11px] text-gold-300">{person.is_active===true?t('Active'):t('Inactive')} · ★ {text(person,'rating')}</p></div></article>)}</div>}
      {tab==='customers' && <Metric label={t('Total Customer Profiles')} value={String(customerCount)} detail={t('Personal customer details are hidden in buyer demo mode.')}/>}
      {tab==='gallery' && <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{gallery.map((photo,i)=><figure key={i} className="glass overflow-hidden rounded-2xl"><img src={String(photo.image_url)} alt={text(photo,'title')} className="aspect-[4/3] w-full object-cover"/><figcaption className="p-3 text-sm text-pearl-200">{text(photo,'title')}</figcaption></figure>)}</div>}
      {tab==='settings' && <div className="glass grid gap-4 rounded-2xl p-5 sm:grid-cols-2">{[['Salon Name','name'],['Salon Name (Arabic)','name_ar'],['City','city'],['Country','country'],['Currency','currency'],['Timezone','timezone'],['Opening Time','opening_time'],['Closing Time','closing_time'],['VAT Enabled','vat_enabled'],['VAT Percent','vat_percent'],['Pay at Salon','pay_at_salon_enabled'],['Card Payments','card_enabled']].map(([label,key])=><div key={key}><p className="micro-label">{t(label)}</p><p className="mt-1 text-sm text-pearl-100">{text(settings ?? {},key)}</p></div>)}</div>}
    </>}
    <p className="mt-6 flex items-center gap-2 text-[11px] text-pearl-500"><Eye size={13}/>{t('Read-only demo account · No create, edit, delete, payment, or settings actions.')}</p>
  </main>;
}

function Metric({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return <section className="glass rounded-2xl p-5"><p className="micro-label">{label}</p><p className="mt-2 font-display text-2xl text-gold-300">{value}</p>{detail && <p className="mt-2 text-xs text-pearl-400">{detail}</p>}</section>;
}
