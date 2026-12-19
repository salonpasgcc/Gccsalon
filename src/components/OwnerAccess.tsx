import { FormEvent, useEffect, useState } from 'react';
import { LockKeyhole, LogIn, LogOut, UserPlus } from 'lucide-react';
import { OwnerDashboard } from './OwnerDashboard';
import { StaffDashboard } from './StaffDashboard';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';

type Props = { salonId: string; salonName: string };
type AccessRole = 'owner' | 'manager' | 'staff';

export function OwnerAccess({ salonId, salonName }: Props) {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [authorized, setAuthorized] = useState(false);
  const [role, setRole] = useState<AccessRole | null>(null);
  const [staffName, setStaffName] = useState('Staff');
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    const client = supabase;
    if (!client) { setChecking(false); setError('Supabase is not configured for this deployment.'); return; }
    let alive = true;
    const check = async (id: string | null) => {
      if (!alive) return;
      if (!id) {
        setAuthorized(false); setRole(null); setStaffName('Staff'); setChecking(false); setError('');
        return;
      }
      let { data, error: membershipError } = await client
        .from('salon_members').select('role,is_active')
        .eq('salon_id', salonId).eq('user_id', id).maybeSingle();
      if (!membershipError && !data) {
        const { error: claimError } = await client.rpc('claim_staff_account', { p_salon_id: salonId });
        if (!claimError) {
          const result = await client.from('salon_members').select('role,is_active')
            .eq('salon_id', salonId).eq('user_id', id).maybeSingle();
          data = result.data;
          membershipError = result.error;
        }
      }
      if (!alive) return;
      const activeRole = data?.is_active && ['owner', 'manager', 'staff'].includes(data.role)
        ? data.role as AccessRole : null;
      setRole(activeRole);
      setAuthorized(Boolean(activeRole) && !membershipError);
      if (activeRole === 'staff') {
        const { data: staff } = await client.from('staff').select('display_name')
          .eq('salon_id', salonId).eq('profile_id', id).maybeSingle();
        if (alive) setStaffName(staff?.display_name ?? 'Staff');
      }
      setError(membershipError ? membershipError.message : (!activeRole ? 'This account is not assigned to this salon. Ask the owner to add your email to your staff profile.' : ''));
      setChecking(false);
    };
    void client.auth.getSession().then(({ data }) => check(data.session?.user.id ?? null));
    const { data: listener } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
      void check(session?.user.id ?? null);
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, [salonId]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setError('');
    try {
      if (mode === 'signup') {
        const { error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (signUpError) throw signUpError;
        setError(t('Staff account created. Verify the email address, then sign in here. Access is activated only when the owner has assigned this email to an active staff profile.'));
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (signInError) throw signInError;
        const { data: userData } = await supabase.auth.getUser();
        if (!userData.user) throw new Error('Unable to verify the signed-in account.');
        let { data: membership, error: membershipError } = await supabase
          .from('salon_members').select('role,is_active')
          .eq('salon_id', salonId).eq('user_id', userData.user.id).maybeSingle();
        if (!membership && !membershipError) {
          const { error: claimError } = await supabase.rpc('claim_staff_account', { p_salon_id: salonId });
          if (claimError) throw claimError;
          const result = await supabase.from('salon_members').select('role,is_active')
            .eq('salon_id', salonId).eq('user_id', userData.user.id).maybeSingle();
          membership = result.data;
          membershipError = result.error;
        }
        if (membershipError) throw membershipError;
        if (!membership?.is_active || !['owner', 'manager', 'staff'].includes(membership.role)) {
          throw new Error('This account has no active access to this salon. Ask the owner to assign your verified email to a staff profile.');
        }
        const nextRole = membership.role as AccessRole;
        setRole(nextRole);
        if (nextRole === 'staff') {
          const { data: staff } = await supabase.from('staff').select('display_name')
            .eq('salon_id', salonId).eq('profile_id', userData.user.id).maybeSingle();
          setStaffName(staff?.display_name ?? 'Staff');
        }
        setAuthorized(true);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to complete authentication.');
    } finally { setBusy(false); }
  };


  const submitRecovery = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setError('');
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setRecoveryMode(false);
      setNewPassword('');
      setError(t('Password updated successfully.'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update password.');
    } finally { setBusy(false); }
  };

  if (recoveryMode) return <main className="ambient-glow flex min-h-[70vh] items-center justify-center px-5 py-12"><section className="glass w-full max-w-md rounded-3xl p-7 sm:p-9"><p className="micro-label text-gold-300">{t("Account security")}</p><h1 className="mt-2 font-display text-3xl text-pearl-50">{t("Set a new password")}</h1><p className="mt-2 text-sm text-pearl-300">{t("Choose a new password for your staff account.")}</p><form onSubmit={submitRecovery} className="mt-5 space-y-4"><label className="block"><span className="micro-label mb-2 block">{t("New password")}</span><input className="field" type="password" minLength={8} value={newPassword} onChange={event=>setNewPassword(event.target.value)} autoComplete="new-password" required/></label>{error&&<p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-xs text-rose-200">{error}</p>}<button disabled={busy} className="btn-gold w-full py-3 text-sm">{busy?t('Please wait…'):t('Update password')}</button></form></section></main>;

  if (checking) return <div className="mx-auto max-w-lg p-12 text-center text-pearl-300">Checking secure dashboard access…</div>;
  if (authorized && role === 'staff') return <div><div className="mx-auto flex max-w-5xl justify-end px-5 pt-5"><button onClick={() => void supabase?.auth.signOut()} className="btn-ghost flex items-center gap-2 px-4 py-2 text-xs"><LogOut size={14}/> Sign out</button></div><StaffDashboard salonId={salonId} staffName={staffName}/></div>;
  if (authorized && (role === 'owner' || role === 'manager')) return <div><div className="mx-auto flex max-w-7xl justify-end px-6 pt-5"><button onClick={() => void supabase?.auth.signOut()} className="btn-ghost flex items-center gap-2 px-4 py-2 text-xs"><LogOut size={14}/> Sign out</button></div><OwnerDashboard salonId={salonId} role={role}/></div>;

  return (
    <main className="ambient-glow flex min-h-[70vh] items-center justify-center px-5 py-12">
      <section className="glass w-full max-w-md rounded-3xl p-7 sm:p-9">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-gold-400/30 bg-gold-400/10 text-gold-300"><LockKeyhole size={21}/></div>
        <p className="micro-label text-gold-300">{t("Restricted area")}</p>
        <h1 className="mt-2 font-display text-3xl text-pearl-50">{mode === 'signin' ? t('Salon team access') : t('Create staff account')}</h1>
        <p className="mt-2 text-sm text-pearl-300">{salonName} · {mode === 'signin' ? t('Sign in with your assigned team account.') : t('Register using the email assigned by the salon owner.')}</p>
        <div className="mt-5 grid grid-cols-2 rounded-xl border border-white/10 p-1">
          <button type="button" onClick={() => { setMode('signin'); setError(''); }} className={mode === 'signin' ? 'rounded-lg bg-gold-400/15 px-3 py-2 text-xs text-gold-300' : 'rounded-lg px-3 py-2 text-xs text-pearl-400'}>{t("Sign in")}</button>
          <button type="button" onClick={() => { setMode('signup'); setError(''); }} className={mode === 'signup' ? 'rounded-lg bg-gold-400/15 px-3 py-2 text-xs text-gold-300' : 'rounded-lg px-3 py-2 text-xs text-pearl-400'}>{t("Create staff account")}</button>
        </div>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <label className="block"><span className="micro-label mb-2 block">{t("Email")}</span><input className="field" type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required/></label>
          <label className="block"><span className="micro-label mb-2 block">{t("Password")}</span><input className="field" type="password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required/></label>
          {error && <p role="status" className="rounded-xl border border-gold-400/20 bg-gold-400/5 p-3 text-xs leading-5 text-pearl-200">{error}</p>}
          <button disabled={busy} className="btn-gold flex w-full items-center justify-center gap-2 py-3 text-sm disabled:opacity-50">{mode === 'signup' ? <UserPlus size={15}/> : <LogIn size={15}/>} {busy ? t('Please wait…') : mode === 'signup' ? t('Create staff account') : t('Sign in')}</button>
        </form>
        <p className="mt-5 text-[11px] leading-relaxed text-pearl-500">{t("Staff access is activated only after email verification and an exact email match with an active staff profile created by the owner. Public registration does not grant salon access.")}</p>
      </section>
    </main>
  );
}
