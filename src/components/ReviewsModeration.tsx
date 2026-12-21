import { useCallback, useEffect, useState } from 'react';
import { Check, RefreshCw, Star, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';

type Rating = {
  id: string; booking_id: string; salon_id: string; staff_id: string;
  salon_rating: number; staff_rating: number; review: string | null;
  created_at: string; status: 'pending' | 'approved' | 'rejected';
  bookings?: { customer_name?: string | null; starts_at?: string | null } | null;
};

export function ReviewsModeration({ salonId }: { salonId: string }) {
  const { t, dir } = useI18n();
  const [items, setItems] = useState<Rating[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!supabase) { setError(t('Database is not configured.')); setLoading(false); return; }
    setLoading(true); setError('');
    const { data, error: loadError } = await supabase.from('booking_ratings')
      .select('id,booking_id,salon_id,staff_id,salon_rating,staff_rating,review,created_at,status,bookings(customer_name,starts_at)')
      .eq('salon_id', salonId).eq('status', filter).order('created_at', { ascending: false });
    if (loadError) setError(t('Unable to load reviews.'));
    else setItems((data ?? []) as unknown as Rating[]);
    setLoading(false);
  }, [salonId, filter, t]);

  useEffect(() => { void load(); }, [load]);

  const moderate = async (item: Rating, status: 'approved' | 'rejected') => {
    if (!supabase) return;
    setBusyId(item.id); setError('');
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { setError(t('Please sign in again.')); setBusyId(''); return; }
    const { error: updateError } = await supabase.from('booking_ratings').update({
      status, reviewed_by: auth.user.id, reviewed_at: new Date().toISOString(),
    }).eq('id', item.id).eq('salon_id', salonId);
    if (updateError) setError(t('Unable to update review. Please check owner access.'));
    else await load();
    setBusyId('');
  };

  const stars = (value: number) => <span className="inline-flex items-center gap-1 text-gold-300"><Star size={13} fill="currentColor"/>{value}/5</span>;

  return <section className="glass mt-6 rounded-2xl p-5 sm:p-6" dir={dir}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="font-display text-2xl text-pearl-50">{t('Reviews & Ratings')}</h2><p className="mt-1 text-xs text-pearl-400">{t('Only approved reviews appear publicly. Ratings are moderated separately from their score.')}</p></div>
      <button type="button" onClick={() => void load()} className="btn-ghost flex items-center gap-2 px-3 py-2 text-xs"><RefreshCw size={14}/>{t('Refresh')}</button>
    </div>
    <div className="mt-5 flex flex-wrap gap-2">
      {(['pending','approved','rejected'] as const).map((value) => <button key={value} type="button" onClick={() => setFilter(value)} className={`rounded-full border px-4 py-2 text-xs ${filter === value ? 'border-gold-400 bg-gold-400 text-obsidian-900' : 'border-white/10 bg-white/5 text-pearl-300'}`}>{t(value === 'pending' ? 'Pending approval' : value === 'approved' ? 'Approved' : 'Rejected')}</button>)}
    </div>
    {error && <p role="alert" className="mt-4 rounded-xl border border-rose-400/20 bg-rose-400/5 p-3 text-xs text-rose-200">{error}</p>}
    {loading ? <p className="py-10 text-center text-sm text-pearl-400">{t('Loading reviews…')}</p> : items.length === 0 ? <p className="py-10 text-center text-sm text-pearl-400">{t('No reviews in this section.')}</p> : <div className="mt-4 space-y-3">
      {items.map((item) => <article key={item.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-sm font-semibold text-pearl-50">{item.bookings?.customer_name || t('Customer')}</p><p className="mt-1 text-[11px] text-pearl-500">{new Date(item.created_at).toLocaleString()}</p></div>
          <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] text-pearl-300">{t(item.status === 'pending' ? 'Pending approval' : item.status === 'approved' ? 'Approved' : 'Rejected')}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs"><span>{t('Salon')}: {stars(item.salon_rating)}</span><span>{t('Specialist')}: {stars(item.staff_rating)}</span></div>
        {item.review && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-pearl-200">{item.review}</p>}
        <p className="mt-2 break-all text-[10px] text-pearl-500">{t('Booking reference')}: {item.booking_id}</p>
        {filter === 'pending' && <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" disabled={busyId === item.id} onClick={() => void moderate(item, 'approved')} className="flex items-center gap-2 rounded-full bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300 disabled:opacity-50"><Check size={14}/>{t('Approve & publish')}</button>
          <button type="button" disabled={busyId === item.id} onClick={() => void moderate(item, 'rejected')} className="flex items-center gap-2 rounded-full border border-rose-400/20 px-4 py-2 text-xs font-semibold text-rose-200 disabled:opacity-50"><X size={14}/>{t('Reject')}</button>
        </div>}
      </article>)}
    </div>}
  </section>;
}
