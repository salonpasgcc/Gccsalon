import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { listManagedStaff, type ManagedStaff } from '../lib/admin-data';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';

type TeamRole = 'manager' | 'staff' | 'cashier';
type AccountRow = ManagedStaff & { login_email: string; access_role: TeamRole };

export function StaffAccountControls({ salonId }: { salonId: string }) {
  const { t } = useI18n();
  const [items, setItems] = useState<AccountRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const reload = async () => {
    if (!supabase) { setError('Supabase is not configured.'); setLoading(false); return; }
    setLoading(true);
    setError('');
    try {
      const staff = await listManagedStaff(salonId);
      const [{ data: links, error: linkError }, { data: statuses, error: statusError }] = await Promise.all([
        supabase.from('staff_account_links').select('staff_id,email,access_role').eq('salon_id', salonId),
        supabase.rpc('get_staff_account_link_status', { p_salon_id: salonId }),
      ]);
      if (linkError) throw linkError;
      if (statusError) throw statusError;
      const linkRows = (links ?? []) as { staff_id: string; email: string; access_role?: 'manager' | 'staff' | 'cashier' }[];
      const statusRows = (statuses ?? []) as { staff_id: string; is_linked: boolean }[];
      const emails = new Map<string, string>(linkRows.map((link) => [link.staff_id, link.email]));
      const linked = new Map<string, boolean>(statusRows.map((status) => [status.staff_id, status.is_linked]));
      setItems(staff.map((person) => ({ ...person, account_linked: linked.get(person.id) ?? false, login_email: emails.get(person.id) ?? '', access_role: linkRows.find((link) => link.staff_id === person.id)?.access_role ?? 'staff' })));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load staff account links.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void reload(); }, [salonId]);

  const changeRole = async (person: AccountRow, access_role: TeamRole) => {
    if (!supabase) return;
    setError(''); setMessage('');
    if (person.account_linked) {
      setBusyId(person.id);
      const { error: roleError } = await supabase.rpc('set_staff_access_role', {
        p_salon_id: salonId, p_staff_id: person.id, p_role: access_role,
      });
      setBusyId(null);
      if (roleError) { setError(roleError.message); return; }
      setMessage(t('Team role updated. The new permissions apply to the next request.'));
    }
    setItems((current) => current.map((item) => item.id === person.id ? { ...item, access_role } : item));
  };

  const save = async (person: AccountRow) => {
    if (!supabase) return;
    setBusyId(person.id);
    setError('');
    setMessage('');
    try {
      const email = person.login_email.trim().toLowerCase();
      if (!email) throw new Error('Enter a staff email address before saving.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
      if (person.account_linked) throw new Error('This staff profile is already linked to an account. Deactivate it in the Staff tab to revoke access.');
      const { error: saveError } = await supabase.from('staff_account_links').upsert(
        { staff_id: person.id, salon_id: salonId, email, access_role: person.access_role },
        { onConflict: 'staff_id' },
      );
      if (saveError) throw saveError;
      setMessage(t('Staff login email saved. The staff member must create a login through Team Access using this exact email and verify it before access is activated.'));
      await reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save staff login email.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="glass mt-5 rounded-2xl p-5">
      <div>
        <h3 className="font-semibold text-pearl-50">{t('Staff login access')}</h3>
        <p className="mt-1 text-xs leading-5 text-pearl-400">{t('Owner-only. Assign a unique email and role to each team member. Managers manage salon operations, cashiers can view bookings and record payments only, and staff can view their assigned appointments. Access is activated only after the assigned email is verified. Deactivate the staff profile to revoke access.')}</p>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-xs text-rose-200">{error}</p>}
      {message && <p role="status" className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-3 text-xs text-emerald-200">{message}</p>}
      <div className="mt-4 space-y-3">
        {items.map((person) => (
          <div key={person.id} className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center">
            <div className="min-w-0 sm:w-1/3">
              <p className="font-medium text-pearl-50">{person.display_name}</p>
              <p className="text-xs text-pearl-400">{person.is_active ? t('Active staff profile') : t('Inactive staff profile')}</p>
            </div>
            <input type="email" className="field min-w-0 flex-1" placeholder={t('Staff email address')} value={person.login_email} readOnly={Boolean(person.account_linked)}
              onChange={(event) => setItems((current) => current.map((item) => item.id === person.id ? { ...item, login_email: event.target.value } : item))}/>
            <select className="field w-auto" value={person.access_role} disabled={busyId === person.id}
              onChange={(event) => void changeRole(person, event.target.value as TeamRole)}>
              <option value="staff">{t('Staff')}</option>
              <option value="cashier">{t('Cashier')}</option>
              <option value="manager">{t('Manager')}</option>
            </select>
            <button type="button" disabled={busyId === person.id || !person.is_active || Boolean(person.account_linked) || !person.login_email.trim()} onClick={() => void save(person)} className="btn-gold flex items-center justify-center gap-2 px-4 py-2.5 text-xs disabled:opacity-40"><Save size={13}/>{person.account_linked ? t('Account linked') : busyId === person.id ? t('Saving…') : t('Save email')}</button>
          </div>
        ))}
        {loading && <p className="py-4 text-sm text-pearl-400">{t('Loading staff accounts…')}</p>}
        {!loading && !items.length && <p className="py-4 text-sm text-pearl-400">{t('Add a staff profile first, then assign its login email here.')}</p>}
      </div>
    </section>
  );
}
