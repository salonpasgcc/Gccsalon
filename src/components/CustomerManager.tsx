import { useEffect, useMemo, useState } from 'react';
import { Download, Search, Users } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';

type CustomerRow = { id: string; full_name: string; phone: string; email: string | null; created_at: string };
type BookingRow = { customer_id: string | null; starts_at: string; status: string };

function csvCell(value: unknown) {
  const text = String(value ?? '');
  return '"' + text.replace(/"/g, '""') + '"';
}

export function CustomerManager({ salonId }: { salonId: string }) {
  const { t, dir } = useI18n();
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [bookingRows, setBookingRows] = useState<BookingRow[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) { setError(t('Database is not configured.')); setLoading(false); return; }
      setLoading(true);
      const [customerResult, bookingResult] = await Promise.all([
        supabase.from('customers').select('id,full_name,phone,email,created_at').eq('salon_id', salonId).order('created_at', { ascending: false }),
        supabase.from('bookings').select('customer_id,starts_at,status').eq('salon_id', salonId),
      ]);
      if (!active) return;
      if (customerResult.error || bookingResult.error) {
        setError(customerResult.error?.message || bookingResult.error?.message || t('Unable to load customers.'));
      } else {
        setCustomers((customerResult.data ?? []) as CustomerRow[]);
        setBookingRows((bookingResult.data ?? []) as BookingRow[]);
        setError('');
      }
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [salonId, t]);

  const stats = useMemo(() => {
    const map = new Map<string, { count: number; lastVisit: string }>();
    bookingRows.forEach((booking) => {
      if (!booking.customer_id || booking.status === 'cancelled' || booking.status === 'no_show') return;
      const current = map.get(booking.customer_id) ?? { count: 0, lastVisit: '' };
      current.count += 1;
      if (booking.starts_at > current.lastVisit) current.lastVisit = booking.starts_at;
      map.set(booking.customer_id, current);
    });
    return map;
  }, [bookingRows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return customers.filter((customer) => !q || customer.full_name.toLocaleLowerCase().includes(q) || customer.phone.toLocaleLowerCase().includes(q) || (customer.email ?? '').toLocaleLowerCase().includes(q));
  }, [customers, query]);

  const exportCsv = () => {
    const rows = [
      ['Customer Name', 'Mobile Number', 'Email', 'Total Bookings', 'Last Visit', 'Date Registered'],
      ...filtered.map((customer) => {
        const stat = stats.get(customer.id);
        return [customer.full_name, customer.phone, customer.email ?? '', stat?.count ?? 0, stat?.lastVisit ? new Date(stat.lastVisit).toLocaleDateString('en-CA') : '', new Date(customer.created_at).toLocaleDateString('en-CA')];
      }),
    ];
    const csv = '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'shanel-spa-customers.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-5" dir={dir}>
      <div className="glass rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="micro-label text-gold-300">{t('Customer database')}</p>
            <h2 className="mt-2 font-display text-2xl text-pearl-50">{t('Customers')}</h2>
            <p className="mt-1 text-xs text-pearl-400">{customers.length} {t('Customers')}</p>
          </div>
          <button type="button" onClick={exportCsv} disabled={filtered.length === 0} className="btn-gold flex items-center gap-2 px-4 py-3 text-sm disabled:opacity-50">
            <Download size={16} /> {t('Export Excel CSV')}
          </button>
        </div>
        <div className="relative mt-5">
          <Search size={15} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-pearl-400" />
          <input className="field ps-10" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('Search by name or mobile number…')} />
        </div>
      </div>
      <div className="glass overflow-hidden rounded-2xl">
        {loading ? <p className="px-5 py-12 text-center text-sm text-pearl-400">{t('Loading customers…')}</p>
          : error ? <p className="px-5 py-12 text-center text-sm text-rose-300">{error}</p>
          : filtered.length === 0 ? <p className="px-5 py-12 text-center text-sm text-pearl-400">{t('No customers found.')}</p>
          : <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-start text-sm">
              <thead><tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-pearl-400">
                <th className="px-5 py-4 font-medium">{t('Customer name')}</th><th className="px-5 py-4 font-medium">{t('Mobile number')}</th><th className="px-5 py-4 font-medium">{t('Email')}</th><th className="px-5 py-4 font-medium">{t('Total bookings')}</th><th className="px-5 py-4 font-medium">{t('Last visit')}</th><th className="px-5 py-4 font-medium">{t('Registered')}</th>
              </tr></thead>
              <tbody>{filtered.map((customer) => {
                const stat = stats.get(customer.id);
                return <tr key={customer.id} className="border-b border-white/5">
                  <td className="px-5 py-4 font-medium text-pearl-50">{customer.full_name}</td><td className="px-5 py-4 text-pearl-100" dir="ltr">{customer.phone}</td><td className="px-5 py-4 text-pearl-300">{customer.email || '—'}</td><td className="px-5 py-4 text-pearl-100">{stat?.count ?? 0}</td><td className="px-5 py-4 text-pearl-300">{stat?.lastVisit ? new Date(stat.lastVisit).toLocaleDateString() : '—'}</td><td className="px-5 py-4 text-pearl-300">{new Date(customer.created_at).toLocaleDateString()}</td>
                </tr>;
              })}</tbody>
            </table>
          </div>}
      </div>
    </section>
  );
}
