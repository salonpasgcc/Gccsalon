import { useCallback, useEffect, useMemo, useState } from 'react';
import { LockKeyhole, RotateCcw, Save, Search, ShieldCheck, Users } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';

type PermissionKey =
  | 'bookings_view' | 'bookings_manage' | 'payments_manage' | 'schedule_manage'
  | 'services_manage' | 'staff_manage' | 'customers_manage' | 'finance_view'
  | 'expenses_manage' | 'daily_closing_manage' | 'reviews_manage'
  | 'activity_view' | 'settings_manage' | 'gallery_manage';

type AccessUser = {
  user_id: string;
  full_name: string;
  email: string | null;
  role: 'owner' | 'manager' | 'reception' | 'cashier' | 'staff';
  is_active: boolean;
  is_owner: boolean;
  staff_id: string | null;
  permission_overrides: Partial<Record<PermissionKey, boolean>>;
  default_permissions: Record<PermissionKey, boolean>;
};

const groups: { title: string; permissions: { key: PermissionKey; label: string }[] }[] = [
  { title: 'Bookings & Front Desk', permissions: [
    { key: 'bookings_view', label: 'View bookings' },
    { key: 'bookings_manage', label: 'Create and manage bookings' },
    { key: 'payments_manage', label: 'Record payments' },
    { key: 'customers_manage', label: 'Manage customer records' },
  ] },
  { title: 'Team & Services', permissions: [
    { key: 'schedule_manage', label: 'Manage staff schedules and time off' },
    { key: 'staff_manage', label: 'Manage staff profiles' },
    { key: 'services_manage', label: 'Manage services and prices' },
  ] },
  { title: 'Finance', permissions: [
    { key: 'finance_view', label: 'View sales and revenue' },
    { key: 'expenses_manage', label: 'Manage expenses' },
    { key: 'daily_closing_manage', label: 'Access daily closing and opening cash' },
  ] },
  { title: 'Administration', permissions: [
    { key: 'reviews_manage', label: 'Moderate reviews and ratings' },
    { key: 'activity_view', label: 'View activity history' },
    { key: 'settings_manage', label: 'Manage salon settings' },
    { key: 'gallery_manage', label: 'Manage salon gallery' },
  ] },
];

type Props = { salonId: string };
const ownerOnlyPermissions: PermissionKey[] = ['reviews_manage', 'activity_view', 'settings_manage', 'gallery_manage'];

export function OwnerUserAccess({ salonId }: Props) {
  const { t, dir } = useI18n();
  const [users, setUsers] = useState<AccessUser[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Partial<Record<PermissionKey, boolean>>>>({});
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadUsers = useCallback(async () => {
    if (!supabase) { setError(t('Supabase is not configured.')); setLoading(false); return; }
    setLoading(true);
    setError('');
    try {
      const { data, error: loadError } = await supabase.rpc('get_salon_access_users', { p_salon_id: salonId });
      if (loadError) throw loadError;
      const rows = (data ?? []) as AccessUser[];
      setUsers(rows);
      setDrafts(Object.fromEntries(rows.map((row) => [row.user_id, { ...row.permission_overrides }])));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('Unable to load user access.'));
    } finally {
      setLoading(false);
    }
  }, [salonId, t]);

  useEffect(() => { void loadUsers(); }, [loadUsers]);

  const visibleUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((user) => {
      if (roleFilter !== 'all' && user.role !== roleFilter) return false;
      if (!q) return true;
      return [user.full_name, user.email ?? '', user.role].some((value) => value.toLowerCase().includes(q));
    });
  }, [users, search, roleFilter]);

  const isAllowed = (user: AccessUser, key: PermissionKey) => {
    if (user.is_owner) return true;
    const override = drafts[user.user_id]?.[key];
    return override === undefined ? Boolean(user.default_permissions[key]) : override;
  };

  const setPermission = (user: AccessUser, key: PermissionKey, checked: boolean) => {
    if (user.is_owner || user.role === 'staff' || ownerOnlyPermissions.includes(key)) return;
    setDrafts((current) => {
      const next = { ...(current[user.user_id] ?? {}) };
      if (checked === Boolean(user.default_permissions[key])) delete next[key];
      else next[key] = checked;
      return { ...current, [user.user_id]: next };
    });
    setMessage('');
  };

  const resetDefaults = (user: AccessUser) => {
    if (user.is_owner || user.role === 'staff') return;
    setDrafts((current) => ({ ...current, [user.user_id]: {} }));
    setMessage('');
  };

  const hasChanges = (user: AccessUser) => {
    const current = drafts[user.user_id] ?? {};
    const original = user.permission_overrides ?? {};
    const keys = new Set([...Object.keys(current), ...Object.keys(original)]);
    return [...keys].some((key) => current[key as PermissionKey] !== original[key as PermissionKey]);
  };

  const save = async (user: AccessUser) => {
    if (!supabase || user.is_owner || user.role === 'staff') return;
    setSavingId(user.user_id);
    setError('');
    setMessage('');
    try {
      const { error: saveError } = await supabase.rpc('set_salon_member_permission_overrides', {
        p_salon_id: salonId,
        p_user_id: user.user_id,
        p_overrides: drafts[user.user_id] ?? {},
      });
      if (saveError) throw saveError;
      setMessage(t('Permissions saved. Changes are enforced by the database and recorded in Activity History.'));
      await loadUsers();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('Unable to save permissions.'));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <section className="glass mt-6 rounded-2xl p-5 sm:p-6" dir={dir}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-gold-300"><ShieldCheck size={18}/><p className="micro-label">{t('Owner controls')}</p></div>
          <h2 className="mt-2 font-display text-2xl text-pearl-50">{t('User Access & Permissions')}</h2>
          <p className="mt-1 max-w-3xl text-xs leading-5 text-pearl-400">{t('Manage each team member’s access. Role defaults are applied automatically; individual changes override those defaults. Owner access is always full and locked.')}</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-pearl-300">
          <Users size={15}/>{users.length} {t('users')}
        </div>
      </div>

      {error && <p role="alert" className="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-xs text-rose-200">{error}</p>}
      {message && <p role="status" className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-3 text-xs text-emerald-200">{message}</p>}

      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_190px]">
        <label className="relative block">
          <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-pearl-500"/>
          <input className="field ps-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('Search name, email or role')}/>
        </label>
        <select className="field" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
          <option value="all">{t('All roles')}</option>
          <option value="owner">{t('Owner')}</option>
          <option value="manager">{t('Manager')}</option>
          <option value="reception">{t('Reception')}</option>
          <option value="cashier">{t('Cashier')}</option>
          <option value="staff">{t('Service Staff')}</option>
        </select>
      </div>

      {loading ? <p className="py-10 text-center text-sm text-pearl-400">{t('Loading user access…')}</p> : visibleUsers.length === 0 ? (
        <p className="py-10 text-center text-sm text-pearl-400">{t('No users match this search.')}</p>
      ) : (
        <div className="mt-5 space-y-4">
          {visibleUsers.map((user) => (
            <article key={user.user_id} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025]">
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-pearl-50">{user.full_name}</p>
                    {user.is_owner && <span className="rounded-full border border-gold-400/30 bg-gold-400/10 px-2.5 py-1 text-[10px] font-semibold text-gold-300">{t('Full access')}</span>}
                    {!user.is_owner && <span className={`rounded-full border px-2.5 py-1 text-[10px] ${user.is_active ? 'border-emerald-400/20 bg-emerald-400/5 text-emerald-300' : 'border-white/10 bg-white/5 text-pearl-400'}`}>{t(user.is_active ? 'Active' : 'Inactive')}</span>}
                  </div>
                  <p className="mt-1 truncate text-xs text-pearl-400">{user.email || t('No email available')}</p>
                </div>
                <div className="flex items-center gap-2 text-xs text-pearl-300">
                  <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">{t(user.role)}</span>
                  {user.is_owner && <LockKeyhole size={15} className="text-gold-300"/>}
                </div>
              </header>
              <div className="grid gap-4 p-4 lg:grid-cols-2">
                {groups.map((group) => (
                  <section key={group.title} className="rounded-xl border border-white/5 bg-black/10 p-3">
                    <h3 className="mb-3 text-xs font-semibold text-gold-300">{t(group.title)}</h3>
                    <div className="space-y-3">
                      {group.permissions.map(({ key, label }) => {
                        const checked = isAllowed(user, key);
                        const overridden = user.is_owner ? false : drafts[user.user_id]?.[key] !== undefined;
                        return (
                          <label key={key} className="flex cursor-pointer items-start justify-between gap-3 text-xs text-pearl-200">
                            <span className="min-w-0">
                              <span className="block">{t(label)}</span>
                              {!user.is_owner && <span className="mt-0.5 block text-[10px] text-pearl-500">{ownerOnlyPermissions.includes(key) ? t('Owner only') : overridden ? t('Custom override') : t('Role default')}</span>}
                            </span>
                            <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--gold)]" checked={checked} disabled={user.is_owner || user.role === 'staff' || !user.is_active || ownerOnlyPermissions.includes(key)}
                              onChange={(event) => setPermission(user, key, event.target.checked)}/>
                          </label>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
              <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-3">
                {user.is_owner ? (
                  <p className="flex items-center gap-2 text-xs text-gold-300"><LockKeyhole size={13}/>{t('Owner cannot be deactivated or have permissions changed.')}</p>
                ) : user.role === 'staff' ? (
                  <p className="text-xs text-pearl-400">{t('Service staff access is controlled by assigned services and the staff portal.')}</p>
                ) : (
                  <>
                    <button type="button" onClick={() => resetDefaults(user)} disabled={user.role === 'staff' || !user.is_active || !Object.keys(drafts[user.user_id] ?? {}).length}
                      className="btn-ghost flex items-center gap-2 px-3 py-2 text-xs disabled:opacity-40"><RotateCcw size={13}/>{t('Use role defaults')}</button>
                    <button type="button" onClick={() => void save(user)} disabled={user.role === 'staff' || !user.is_active || !hasChanges(user) || savingId === user.user_id}
                      className="btn-gold flex items-center gap-2 px-4 py-2 text-xs disabled:opacity-40"><Save size={13}/>{savingId === user.user_id ? t('Saving…') : t('Save permissions')}</button>
                  </>
                )}
              </footer>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
