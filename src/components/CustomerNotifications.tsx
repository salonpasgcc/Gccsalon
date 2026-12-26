import { useEffect, useMemo, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';

type NotificationRow = {
  id: string;
  booking_id: string;
  event_type: string;
  title_en: string;
  title_ar: string;
  body_en: string;
  body_ar: string;
  created_at: string;
  read_at: string | null;
};

export function CustomerNotifications({ customerEmail, salonId, onOpenVisits }: { customerEmail: string; salonId: string; onOpenVisits: () => void }) {
  const { t, isArabic } = useI18n();
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const unread = useMemo(() => items.filter((item) => !item.read_at).length, [items]);

  useEffect(() => {
    if (!supabase || !customerEmail || !salonId) return;
    let active = true;
    const db = supabase;
    const load = async () => {
      const { data, error } = await db.from('customer_notifications')
        .select('id,booking_id,event_type,title_en,title_ar,body_en,body_ar,created_at,read_at')
        .eq('salon_id', salonId)
        .eq('customer_email', customerEmail.trim().toLowerCase())
        .order('created_at', { ascending: false })
        .limit(30);
      if (!active) return;
      if (!error) setItems((data ?? []) as NotificationRow[]);
      setLoading(false);
    };
    void load();
    const channel = db.channel(`customer-notifications-${salonId}-${customerEmail.toLowerCase()}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'customer_notifications' }, () => { void load(); })
      .subscribe();
    const poll = window.setInterval(() => { void load(); }, 15000);
    return () => { active = false; window.clearInterval(poll); void db.removeChannel(channel); };
  }, [customerEmail, salonId]);

  const markRead = async (id: string) => {
    if (!supabase) return;
    const readAt = new Date().toISOString();
    const { error } = await supabase.from('customer_notifications').update({ read_at: readAt }).eq('id', id);
    if (!error) setItems((current) => current.map((item) => item.id === id ? { ...item, read_at: readAt } : item));
  };

  const markAllRead = async () => {
    if (!supabase || unread === 0) return;
    const readAt = new Date().toISOString();
    const { error } = await supabase.from('customer_notifications').update({ read_at: readAt })
      .eq('salon_id', salonId).eq('customer_email', customerEmail.trim().toLowerCase()).is('read_at', null);
    if (!error) setItems((current) => current.map((item) => item.read_at ? item : { ...item, read_at: readAt }));
  };

  return (
    <div className="relative">
      <button type="button" aria-label={t('Notifications')} aria-expanded={open} onClick={() => setOpen((value) => !value)}
        className="relative rounded-full border border-white/15 p-2.5 text-pearl-100 hover:border-gold-400/60 hover:text-gold-300">
        <Bell size={17} />
        {unread > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-obsidian-900 bg-rose-500 px-1 text-[10px] font-bold leading-none text-white">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && <>
        <button type="button" aria-label={t('Close')} className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} />
        <section dir={isArabic ? 'rtl' : 'ltr'} className="absolute end-0 z-50 mt-3 w-[min(90vw,380px)] overflow-hidden rounded-2xl border border-white/10 bg-obsidian-800 shadow-2xl">
          <header className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div><h3 className="text-sm font-semibold text-pearl-50">{t('Notifications')}</h3><p className="mt-0.5 text-[11px] text-pearl-400">{unread} {t('unread')}</p></div>
            {unread > 0 && <button type="button" onClick={() => void markAllRead()} className="flex items-center gap-1 text-[11px] text-gold-300 hover:text-gold-200"><CheckCheck size={13}/>{t('Mark all as read')}</button>}
          </header>
          <div className="max-h-[min(65vh,440px)] overflow-y-auto">
            {loading ? <p className="px-4 py-8 text-center text-xs text-pearl-400">{t('Loading notifications…')}</p>
              : items.length === 0 ? <p className="px-4 py-8 text-center text-xs text-pearl-400">{t('No notifications yet.')}</p>
              : items.map((item) => <button key={item.id} type="button" onClick={() => { void markRead(item.id); setOpen(false); onOpenVisits(); }}
                className={`block w-full border-b border-white/5 px-4 py-3 text-start transition-colors hover:bg-white/5 ${item.read_at ? 'opacity-70' : 'bg-gold-400/[0.06]'}`}>
                <span className="flex items-start gap-2"><span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.read_at ? 'bg-transparent' : 'bg-rose-500'}`}/><span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-pearl-50">{isArabic ? item.title_ar : item.title_en}</span><span className="mt-1 block text-[11px] leading-relaxed text-pearl-300">{isArabic ? item.body_ar : item.body_en}</span><span className="mt-1.5 block text-[10px] text-pearl-500">{new Intl.DateTimeFormat(isArabic ? 'ar-AE' : 'en-AE', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.created_at))}</span></span></span>
              </button>)}
          </div>
        </section>
      </>}
    </div>
  );
}
