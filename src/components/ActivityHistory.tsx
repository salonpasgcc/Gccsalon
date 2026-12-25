import { useCallback, useEffect, useState } from 'react';
import { Activity, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';

type ActivityLog = {
  id: number;
  actor_name: string;
  actor_role: string;
  action: 'INSERT' | 'UPDATE' | 'DELETE';
  entity_table: string;
  record_id: string;
  record_label: string | null;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
  created_at: string;
};

function activityRecordLabel(log: ActivityLog, t: (key: string) => string): string {
  if (log.entity_table === 'customers') return t('Customer record');
  if (log.entity_table === 'staff_services') {
    if (log.record_label && log.record_label !== 'staff_services record') return log.record_label;
    const [staffId, serviceId] = log.record_id.split(':');
    const staffRef = staffId ? staffId.slice(0, 8).toUpperCase() : '—';
    const serviceRef = serviceId ? serviceId.slice(0, 8).toUpperCase() : '—';
    return `${t('Staff-service assignment')} · ${t('Staff')} #${staffRef} / ${t('Service')} #${serviceRef}`;
  }
  if (log.record_label && log.record_label !== 'bookings record') return log.record_label;
  if (log.entity_table === 'bookings') return `${t('Booking')} #${log.record_id.slice(0, 8).toUpperCase()}`;
  if (log.entity_table === 'staff') return `${t('Staff record')} #${log.record_id.slice(0, 8).toUpperCase()}`;
  return log.record_label || `${t('Record')} #${log.record_id.slice(0, 8).toUpperCase()}`;
}

function activityActorLabel(log: ActivityLog, t: (key: string) => string): string {
  if (log.actor_role === 'system') return `${t('System')} · ${t('System process')}`;
  if (log.actor_role === 'customer') return t('Customer');
  return log.actor_name || t('Unknown user');
}

function readable(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export function ActivityHistory({ salonId }: { salonId: string }) {
  const { language, t, dir } = useI18n();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!supabase) {
      setError(t('Activity history is unavailable because the database is not configured.'));
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const { data, error: queryError } = await supabase
      .from('activity_logs')
      .select('id,actor_name,actor_role,action,entity_table,record_id,record_label,before_data,after_data,created_at')
      .eq('salon_id', salonId)
      .order('created_at', { ascending: false })
      .limit(100);
    if (queryError) setError(queryError.message);
    else setLogs((data ?? []) as ActivityLog[]);
    setLoading(false);
  }, [salonId, t]);

  useEffect(() => { void load(); }, [load]);

  const dateLocale = language === 'ar' ? 'ar-AE' : 'en-AE';

  return (
    <section className="glass mt-6 rounded-2xl p-5 sm:p-6" dir={dir}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="micro-label text-gold-300">{t('Security & accountability')}</p>
          <h2 className="mt-1 flex items-center gap-2 font-display text-2xl text-pearl-50">
            <Activity size={20} className="text-gold-300" /> {t('Activity History')}
          </h2>
          <p className="mt-1 text-xs text-pearl-400">{t('Latest 100 recorded changes. Entries cannot be edited or deleted.')}</p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className="btn-ghost flex items-center gap-2 px-4 py-2 text-xs disabled:opacity-50">
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> {t('Refresh')}
        </button>
      </div>

      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">{error}</p>}
      {loading ? (
        <p className="py-12 text-center text-sm text-pearl-400">{t('Loading activity history…')}</p>
      ) : !error && logs.length === 0 ? (
        <div className="py-12 text-center">
          <Activity size={26} className="mx-auto text-pearl-500" />
          <p className="mt-3 text-sm text-pearl-300">{t('No activity has been recorded yet.')}</p>
          <p className="mt-1 text-xs text-pearl-500">{t('Changes made after activity logging was enabled will appear here.')}</p>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {logs.map((log) => {
            const before = log.before_data ?? {};
            const after = log.after_data ?? {};
            // Legacy audit rows are append-only. Mask customer identity at read time.
            const privateFields = new Set([
              'customer_name', 'customer_phone', 'customer_email', 'full_name',
              'phone', 'email', 'notes',
              ...(log.entity_table === 'customers' ? ['name', 'display_name'] : []),
            ]);
            const changedFields = log.entity_table === 'customers' ? [] :
              Array.from(new Set([...Object.keys(before), ...Object.keys(after)]))
                .filter((key) => !privateFields.has(key))
                .filter((key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]));
            const actionLabel = log.action === 'INSERT' ? t('Created') : log.action === 'UPDATE' ? t('Updated') : t('Deleted');
            return (
              <article key={log.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${log.action === 'DELETE' ? 'bg-rose-400/10 text-rose-300' : log.action === 'INSERT' ? 'bg-emerald-400/10 text-emerald-300' : 'bg-gold-400/10 text-gold-300'}`}>{actionLabel}</span>
                      <span className="text-xs text-pearl-300">{t(log.entity_table)}</span>
                    </div>
                    <p className="mt-2 truncate text-sm font-medium text-pearl-100">{activityRecordLabel(log, t)}</p>
                    <p className="mt-1 text-xs text-pearl-400">{activityActorLabel(log, t)}{log.actor_role !== 'system' && log.actor_role !== 'customer' ? ` · ${t(log.actor_role === 'staff' ? 'Staff member' : log.actor_role)}` : ''}</p>
                  </div>
                  <time className="shrink-0 text-[11px] text-pearl-500" dateTime={log.created_at}>
                    {new Intl.DateTimeFormat(dateLocale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(log.created_at))}
                  </time>
                </div>
                {log.action === 'UPDATE' && changedFields.length > 0 && (
                  <div className="mt-3 border-t border-white/10 pt-3">
                    <p className="micro-label mb-2">{t('Changed fields')}</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {changedFields.map((field) => (
                        <div key={field} className="min-w-0 rounded-lg bg-black/10 px-3 py-2">
                          <p className="text-[10px] text-pearl-500">{t(field)}</p>
                          <p className="mt-1 break-words text-xs text-pearl-300">
                            <span className="text-rose-300">{readable(before[field])}</span>
                            <span className="px-2 text-pearl-500">→</span>
                            <span className="text-emerald-300">{readable(after[field])}</span>
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
