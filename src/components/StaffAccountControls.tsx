import { useEffect, useState } from 'react';
import { Save, KeyRound, ShieldOff, ShieldCheck } from 'lucide-react';
import { listManagedStaff, type ManagedStaff } from '../lib/admin-data';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';

type TeamRole = 'manager' | 'staff' | 'cashier';
type AccountRow = ManagedStaff & { login_email: string; access_role: TeamRole; account_linked: boolean; account_enabled: boolean };

async function accountAction(payload: Record<string, unknown>) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.functions.invoke('manage-staff-account', { body: payload });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

export function StaffAccountControls({ salonId }: { salonId: string }) {
  const { t, dir } = useI18n();
  const [items, setItems] = useState<AccountRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [passwords, setPasswords] = useState<Record<string, string>>({});

  const reload = async () => {
    if (!supabase) { setError('Supabase is not configured.'); setLoading(false); return; }
    setLoading(true); setError('');
    try {
      const staff = await listManagedStaff(salonId);
      const result = await accountAction({ action: 'list', salon_id: salonId });
      const rows = (result.accounts ?? []) as { staff_id: string; email: string; access_role: TeamRole; is_linked: boolean; is_enabled: boolean }[];
      const byId = new Map(rows.map((row) => [row.staff_id, row]));
      setItems(staff.map((person) => {
        const row = byId.get(person.id);
        return { ...person, login_email: row?.email ?? '', access_role: row?.access_role ?? 'staff', account_linked: row?.is_linked ?? false, account_enabled: row?.is_enabled ?? false };
      }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load staff account links.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void reload(); }, [salonId]);

  const changeRole = async (person: AccountRow, access_role: TeamRole) => {
    setError(''); setMessage('');
    if (!person.account_linked) { setItems((current) => current.map((item) => item.id === person.id ? { ...item, access_role } : item)); return; }
    setBusyId(person.id);
    try { await accountAction({ action: 'role', salon_id: salonId, staff_id: person.id, access_role }); setMessage(t('Team role updated.')); await reload(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to update team role.'); }
    finally { setBusyId(null); }
  };

  const save = async (person: AccountRow) => {
    setBusyId(person.id); setError(''); setMessage('');
    try {
      const email = person.login_email.trim().toLowerCase();
      if (!email) throw new Error('Enter a staff email address before saving.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
      if (person.account_linked) throw new Error('This staff profile is already linked to an account.');
      await accountAction({ action: 'invite', salon_id: salonId, staff_id: person.id, email, access_role: person.access_role });
      setMessage(t('Email saved. Check your email and click Confirm & Set Your Password.'));
      await reload();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to send staff invitation.'); }
    finally { setBusyId(null); }
  };

  const resetPassword = async (person: AccountRow) => {
    const password = passwords[person.id] ?? '';
    if (password.length < 8) { setError(t('Password must be at least 8 characters.')); return; }
    setBusyId(person.id); setError(''); setMessage('');
    try { await accountAction({ action: 'reset_password', salon_id: salonId, staff_id: person.id, password }); setPasswords((current) => ({ ...current, [person.id]: '' })); setMessage(t('Temporary password saved. Staff must change it at next sign-in.')); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to reset staff password.'); }
    finally { setBusyId(null); }
  };

  const createLogin = async (person: AccountRow) => {
    const email = person.login_email.trim().toLowerCase();
    const password = passwords[person.id] ?? '';
    if (!email || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) { setError(t('Enter a valid email address.')); return; }
    if (password.length < 8) { setError(t('Password must be at least 8 characters.')); return; }
    setBusyId(person.id); setError(''); setMessage('');
    try {
      await accountAction({ action: 'create_with_password', salon_id: salonId, staff_id: person.id, email, password, access_role: person.access_role });
      setPasswords((current) => ({ ...current, [person.id]: '' }));
      setMessage(t('Staff login created. Share the temporary password privately; staff must change it at first sign-in.'));
      await reload();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to create staff login.'); }
    finally { setBusyId(null); }
  };

  const toggleAccount = async (person: AccountRow) => {
    const action = person.account_enabled ? 'disable' : 'enable';
    if (action === 'disable' && !window.confirm(t('Disable this staff login immediately?'))) return;
    setBusyId(person.id); setError(''); setMessage('');
    try { await accountAction({ action, salon_id: salonId, staff_id: person.id }); setMessage(action === 'disable' ? t('Staff login disabled.') : t('Staff login reactivated.')); await reload(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to update staff account.'); }
    finally { setBusyId(null); }
  };

  return (
    <section className="glass mt-5 rounded-2xl p-5" dir={dir}>
      <div>
        <h3 className="font-semibold text-pearl-50">{t('Staff login access')}</h3>
        <p className="mt-1 text-xs leading-5 text-pearl-400">{t('Owner-only. Save an assigned email to send a verification invitation. Staff set their own password after verifying. Owner can manually reset passwords and disable or reactivate accounts.')}</p>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-xs text-rose-200">{error}</p>}
      {message && <p role="status" className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-3 text-xs text-emerald-200">{message}</p>}
      <div className="mt-4 space-y-3">
        {items.map((person) => (
          <div key={person.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0 sm:w-1/4">
                <p className="font-medium text-pearl-50">{person.display_name}</p>
                <p className="text-xs text-pearl-400">{person.account_linked ? (person.account_enabled ? t('Account active') : t('Account disabled')) : t('No login linked')}</p>
              </div>
              <input type="email" className="field min-w-0 flex-1" placeholder={t('Staff email address')} value={person.login_email} readOnly={person.account_linked}
                onChange={(event) => setItems((current) => current.map((item) => item.id === person.id ? { ...item, login_email: event.target.value } : item))}/>
              <select className="field w-auto" value={person.access_role} disabled={busyId === person.id || person.account_linked}
                onChange={(event) => void changeRole(person, event.target.value as TeamRole)}>
                <option value="staff">{t('Staff')}</option><option value="cashier">{t('Cashier')}</option><option value="manager">{t('Manager')}</option>
              </select>
              {!person.account_linked && <button type="button" disabled={busyId === person.id || !person.is_active || !person.login_email.trim()} onClick={() => void save(person)} className="btn-gold flex items-center justify-center gap-2 px-4 py-2.5 text-xs disabled:opacity-40"><Save size={13}/>{busyId === person.id ? t('Please wait…') : t('Save email & send invite')}</button>}
            </div>
            {!person.account_linked && <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
              <input type="password" minLength={8} className="field" autoComplete="new-password" placeholder={t('Temporary password (at least 8 characters)')} value={passwords[person.id] ?? ''} onChange={(event) => setPasswords((current) => ({ ...current, [person.id]: event.target.value }))}/>
              <button type="button" disabled={busyId === person.id || !person.is_active || !person.login_email.trim()} onClick={() => void createLogin(person)} className="btn-ghost flex items-center justify-center gap-2 px-4 py-2 text-xs"><KeyRound size={13}/>{busyId === person.id ? t('Please wait…') : t('Create login with temporary password')}</button>
              <p className="text-[11px] text-pearl-400 sm:col-span-2">{t('The staff member must change this temporary password at first sign-in.')}</p>
            </div>}
            {person.account_linked && <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
              <input type="password" minLength={8} className="field" placeholder={t('Set a new staff password')} value={passwords[person.id] ?? ''} onChange={(event) => setPasswords((current) => ({ ...current, [person.id]: event.target.value }))}/>
              <button type="button" disabled={busyId === person.id} onClick={() => void resetPassword(person)} className="btn-ghost flex items-center justify-center gap-2 px-4 py-2 text-xs"><KeyRound size={13}/>{t('Set password')}</button>
              <button type="button" disabled={busyId === person.id} onClick={() => void toggleAccount(person)} className="btn-ghost flex items-center justify-center gap-2 px-4 py-2 text-xs">{person.account_enabled ? <ShieldOff size={13}/> : <ShieldCheck size={13}/ >}{person.account_enabled ? t('Disable account') : t('Reactivate account')}</button>
            </div>}
          </div>
        ))}
        {loading && <p className="py-4 text-sm text-pearl-400">{t('Loading staff accounts…')}</p>}
        {!loading && !items.length && <p className="py-4 text-sm text-pearl-400">{t('Add a staff profile first, then assign its login email here.')}</p>}
      </div>
    </section>
  );
}
