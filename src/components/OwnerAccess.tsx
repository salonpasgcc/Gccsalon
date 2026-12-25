import { FormEvent, useEffect, useState } from 'react';
import { LockKeyhole, LogIn, LogOut, UserPlus } from 'lucide-react';
import { OwnerDashboard } from './OwnerDashboard';
import { StaffDashboard } from './StaffDashboard';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';

type SalonRole = 'owner' | 'manager' | 'cashier' | 'reception' | 'staff';
type AccessMode = 'signin' | 'signup';
type Props = { salonId: string; salonName: string };

// Keep staff verification emails on the public production domain, never a protected preview URL.
const AUTH_REDIRECT_URL = 'https://gccsalon.vercel.app/?view=team';

async function resolveSalonRole(salonId: string, userId: string): Promise<SalonRole> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const client = supabase;
  let { data, error } = await client.from('salon_members').select('role,is_active')
    .eq('salon_id', salonId).eq('user_id', userId).maybeSingle();
  if (error) throw error;

  // A verified account can claim only the staff profile whose private owner-assigned
  // email matches the Auth email. The database function rejects customers and managers.
  if (!data) {
    const { error: claimError } = await client.rpc('claim_staff_account', { p_salon_id: salonId });
    if (claimError) throw new Error('This account is not assigned to an active staff profile. Ask the salon owner to assign your verified email.');
    const refreshed = await client.from('salon_members').select('role,is_active')
      .eq('salon_id', salonId).eq('user_id', userId).maybeSingle();
    data = refreshed.data;
    error = refreshed.error;
    if (error) throw error;
  }

  if (!data?.is_active || !['owner', 'manager', 'cashier', 'reception', 'staff'].includes(data.role)) {
    throw new Error('This account does not have active access to this salon.');
  }
  return data.role as SalonRole;
}

async function resolveSalonPermissions(salonId: string): Promise<Record<string, boolean>> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('get_my_salon_permissions', { p_salon_id: salonId });
  if (error) throw error;
  return (data ?? {}) as Record<string, boolean>;
}

export function OwnerAccess({ salonId, salonName }: Props) {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<AccessMode>('signin');
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [role, setRole] = useState<SalonRole | null>(null);
  const [permissions, setPermissions] = useState<Record<string, boolean> | null>(null);
  const [needsPassword, setNeedsPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    const client = supabase;
    if (!client) { setChecking(false); setError('Supabase is not configured for this deployment.'); return; }
    let alive = true;
    const check = async (id: string | null) => {
      if (!alive) return;
      if (!id) { setRole(null); setPermissions(null); setNeedsPassword(false); setError(''); setChecking(false); return; }
      try {
        const { data: currentUser } = await client.auth.getUser();
        if (currentUser.user?.user_metadata?.must_change_password === true ||
            (currentUser.user?.invited_at && currentUser.user.user_metadata?.staff_password_set !== true)) {
          if (alive) { setNeedsPassword(true); setRole(null); setPermissions(null); setError(''); setChecking(false); }
          return;
        }
        const nextRole = await resolveSalonRole(salonId, id);
        const nextPermissions = nextRole === 'staff' ? null : await resolveSalonPermissions(salonId);
        if (alive) { setRole(nextRole); setPermissions(nextPermissions); setError(''); }
      } catch {
        if (alive) {
          setRole(null);
          setPermissions(null);
          setError(t('This account has no active owner, manager, cashier, reception, or staff access. Team members must use the verified email assigned by the salon owner.'));
        }
      } finally {
        if (alive) setChecking(false);
      }
    };
    void client.auth.getSession().then(({ data }) => check(data.session?.user.id ?? null));
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      void check(session?.user.id ?? null);
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, [salonId, t]);

  const handleSignOut = async () => {
    if (!supabase || busy) return;
    setBusy(true);
    setError('');
    try {
      // Clear only this device's session, then return the owner to the team sign-in screen.
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
      if (signOutError) throw signOutError;
      setRole(null);
      setPermissions(null);
      setNeedsPassword(false);
      setEmail('');
      setPassword('');
      setMode('signin');
    } catch (cause) {
      console.error('Owner sign out failed:', cause);
      setError(t('Unable to sign out. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const saveInvitedPassword = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || newPassword.length < 8) { setError(t('Password must be at least 8 characters.')); return; }
    setBusy(true); setError('');
    try {
      const { data: current } = await supabase.auth.getUser();
      if (!current.user) throw new Error('Your invitation session has expired. Open the invitation email again.');
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
        data: { ...current.user.user_metadata, staff_password_set: true, must_change_password: false },
      });
      if (updateError) throw updateError;
      const nextRole = await resolveSalonRole(salonId, current.user.id);
      const nextPermissions = nextRole === 'staff' ? null : await resolveSalonPermissions(salonId);
      setNewPassword('');
      setNeedsPassword(false);
      setRole(nextRole);
      setPermissions(nextPermissions);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to set your password.'); }
    finally { setBusy(false); }
  };

  const sendPasswordReset = async () => {
    if (!supabase || !email.trim()) { setError(t('Enter a valid email address.')); return; }
    setBusy(true);
    setError('');
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: AUTH_REDIRECT_URL,
      });
      if (resetError) throw resetError;
      setError(t('If an account exists for this email, a password reset link has been sent.'));
    } catch (cause) {
      setError(cause instanceof Error ? t('Unable to send the password reset email. Please try again.') : t('Unable to send the password reset email. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError('');
    try {
      if (mode === 'signup') {
        const { error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: AUTH_REDIRECT_URL },
        });
        if (signUpError) throw signUpError;
        setPassword('');
        setMode('signin');
        setError(t('Staff login created. Check the assigned email and verify it, then sign in here. Access is activated only if the salon owner assigned this exact email to an active staff profile.'));
        return;
      }
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (signInError) throw signInError;
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!userData.user) throw new Error('Unable to verify the signed-in account.');
      const nextRole = await resolveSalonRole(salonId, userData.user.id);
      const nextPermissions = nextRole === 'staff' ? null : await resolveSalonPermissions(salonId);
      setRole(nextRole);
      setPermissions(nextPermissions);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to complete authentication.');
    } finally {
      setBusy(false);
    }
  };

  if (needsPassword) return (
    <main className="ambient-glow flex min-h-[70vh] items-center justify-center px-5 py-12">
      <section className="glass w-full max-w-md rounded-3xl p-7 sm:p-9">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-gold-400/30 bg-gold-400/10 text-gold-300"><LockKeyhole size={21}/></div>
        <p className="micro-label text-gold-300">{t('Staff invitation verified')}</p>
        <h1 className="mt-2 font-display text-3xl text-pearl-50">{t('Set your password')}</h1>
        <p className="mt-2 text-sm text-pearl-300">{t('Create your personal password to finish setting up your staff account.')}</p>
        <form onSubmit={saveInvitedPassword} className="mt-5 space-y-4">
          <label className="block"><span className="micro-label mb-2 block">{t('New password')}</span><input className="field" type="password" minLength={8} value={newPassword} onChange={e=>setNewPassword(e.target.value)} autoComplete="new-password" required/></label>
          {error && <p role="alert" className="rounded-xl border border-gold-400/30 bg-gold-400/10 p-3 text-xs text-pearl-200">{error}</p>}
          <button disabled={busy} className="btn-gold flex w-full items-center justify-center gap-2 py-3 text-sm">{busy ? t('Please wait…') : t('Save password & continue')}</button>
        </form>
      </section>
    </main>
  );
  if (checking) return <div className="mx-auto max-w-lg p-12 text-center text-pearl-300">{t('Checking secure team access…')}</div>;
  if (role === 'staff') return <StaffDashboard salonId={salonId}/>;
  if (role === 'owner' || role === 'manager' || role === 'cashier' || role === 'reception') return <div><div className="mx-auto flex max-w-7xl justify-end px-6 pt-5"><button disabled={busy} onClick={() => void handleSignOut()} className="btn-ghost flex items-center gap-2 px-4 py-2 text-xs disabled:opacity-50"><LogOut size={14}/> {t('Sign out')}</button></div><OwnerDashboard salonId={salonId} role={role} permissions={permissions ?? {}}/></div>;

  return (
    <main className="ambient-glow flex min-h-[70vh] items-center justify-center px-5 py-12">
      <section className="glass w-full max-w-md rounded-3xl p-7 sm:p-9">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-gold-400/30 bg-gold-400/10 text-gold-300"><LockKeyhole size={21}/></div>
        <p className="micro-label text-gold-300">{t('Restricted team area')}</p>
        <h1 className="mt-2 font-display text-3xl text-pearl-50">{t('Team access')}</h1>
        <p className="mt-2 text-sm text-pearl-300">{salonName} · {mode === 'signup' ? t('Create a staff login using the email assigned by the owner.') : t('Sign in with your assigned account.')}</p>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <label className="block"><span className="micro-label mb-2 block">{t('Email')}</span><input className="field" type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required/></label>
          <label className="block"><span className="micro-label mb-2 block">{t('Password')}</span><input className="field" type="password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required/></label>
          {error && <p role="status" className="rounded-xl border border-gold-400/30 bg-gold-400/10 p-3 text-xs text-pearl-200">{error}</p>}
          <button disabled={busy} className="btn-gold flex w-full items-center justify-center gap-2 py-3 text-sm disabled:opacity-50">{mode === 'signup' ? <UserPlus size={15}/> : <LogIn size={15}/>} {busy ? t('Please wait…') : mode === 'signup' ? t('Create staff login') : t('Sign In')}</button>
        </form>
        {mode === 'signin' && <button type="button" disabled={busy || !email.trim()} onClick={() => void sendPasswordReset()} className="mt-3 w-full text-center text-xs text-gold-300 hover:text-gold-200 disabled:opacity-50">{t('Forgot password? Send reset link')}</button>}
        <button type="button" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setPassword(''); setError(''); }} className="mt-4 w-full text-center text-xs text-gold-300 hover:text-gold-200">
          {mode === 'signin' ? t('Staff member? Create your login') : t('Already have a staff login? Sign in')}
        </button>
        <p className="mt-5 text-[11px] leading-relaxed text-pearl-500">{t('Only an email assigned by the salon owner to an active team profile can activate access after verification. This sign-up does not create owner or manager access.')}</p>
      </section>
    </main>
  );
}
