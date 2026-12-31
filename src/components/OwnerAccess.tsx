import { FormEvent, useEffect, useState } from 'react';
import { LockKeyhole, LogIn, LogOut, UserPlus } from 'lucide-react';
import { OwnerDashboard } from './OwnerDashboard';
import { DemoViewerDashboard } from './DemoViewerDashboard';
import { StaffDashboard } from './StaffDashboard';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';

type SalonRole = 'owner' | 'manager' | 'cashier' | 'reception' | 'staff' | 'demo_viewer';
type AccessMode = 'signin' | 'signup';
type Props = { salonId: string; salonName: string };

// Keep staff verification emails on the public production domain, never a protected preview URL.
const AUTH_REDIRECT_URL = 'https://gccsalon.vercel.app/?view=team';
const DEMO_VIEWER_EMAIL = 'pantestinglang@outlook.com';
const isDemoViewerEmail = (value: string | null | undefined) => value?.trim().toLowerCase() === DEMO_VIEWER_EMAIL;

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

  if (!data?.is_active || !['owner', 'manager', 'cashier', 'reception', 'staff', 'demo_viewer'].includes(data.role)) {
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
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [recoveryOptionsOpen, setRecoveryOptionsOpen] = useState(false);
  const [recoveryQuestion, setRecoveryQuestion] = useState('');
  const [recoveryAnswer, setRecoveryAnswer] = useState('');
  const [recoveryNewPassword, setRecoveryNewPassword] = useState('');
  const [recoveryConfirmPassword, setRecoveryConfirmPassword] = useState('');
  const [mode, setMode] = useState<AccessMode>('signin');
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [role, setRole] = useState<SalonRole | null>(null);
  const [permissions, setPermissions] = useState<Record<string, boolean> | null>(null);
  const [needsPassword, setNeedsPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [setupAvailable, setSetupAvailable] = useState(false);
  const [setupAuthenticated, setSetupAuthenticated] = useState(false);
  const [setupBusy, setSetupBusy] = useState(false);
  const [setupMessage, setSetupMessage] = useState('');
  const [setupPendingVerification, setSetupPendingVerification] = useState(false);
  const [setupOwnerName, setSetupOwnerName] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupPhone, setSetupPhone] = useState('');
  const [setupSalonName, setSetupSalonName] = useState(salonName);
  const [setupSalonNameAr, setSetupSalonNameAr] = useState('');
  const [setupCountry, setSetupCountry] = useState('United Arab Emirates');
  const [setupCity, setSetupCity] = useState('');
  const [setupTimezone, setSetupTimezone] = useState('Asia/Dubai');
  const [setupCurrency, setSetupCurrency] = useState('AED');

  useEffect(() => {
    const client = supabase;
    if (!client) { setChecking(false); setError('Supabase is not configured for this deployment.'); return; }
    let alive = true;
    const check = async (id: string | null) => {
      if (!alive) return;
      setChecking(true);
      try {
        const { data: canSetUp, error: setupError } = await client.rpc('get_salon_setup_status', { p_salon_id: salonId });
        if (setupError) throw setupError;
        if (!alive) return;
        setSetupAvailable(Boolean(canSetUp));
        setSetupAuthenticated(Boolean(id));
        if (canSetUp) {
          setRole(null); setPermissions(null); setNeedsPassword(false); setError('');
          if (id) {
            const { data: current } = await client.auth.getUser();
            if (alive && current.user) {
              setSetupOwnerName(current.user.user_metadata?.full_name ?? '');
              setSetupEmail(current.user.email ?? '');
              setSetupPhone(current.user.user_metadata?.phone ?? '');
            }
          }
          if (alive) setChecking(false);
          return;
        }
        if (!id) { setRole(null); setPermissions(null); setNeedsPassword(false); setError(''); setChecking(false); return; }
        const { data: currentUser } = await client.auth.getUser();
        if (!isDemoViewerEmail(currentUser.user?.email) && (currentUser.user?.user_metadata?.must_change_password === true ||
            (currentUser.user?.invited_at && currentUser.user.user_metadata?.staff_password_set !== true))) {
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
          setError(t('Unable to check the salon setup status or team access. Please refresh and try again.'));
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

  const completeInitialSetup = async () => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data: current, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    if (!current.user) throw new Error('Sign in and verify your email before completing setup.');
    const { error: claimError } = await supabase.rpc('claim_initial_salon_owner', {
      p_salon_id: salonId,
      p_full_name: setupOwnerName.trim(),
      p_salon_name: setupSalonName.trim(),
      p_salon_name_ar: setupSalonNameAr.trim() || null,
      p_phone: setupPhone.trim() || null,
      p_country: setupCountry.trim() || null,
      p_city: setupCity.trim() || null,
      p_timezone: setupTimezone,
      p_currency: setupCurrency,
    });
    if (claimError) throw claimError;
    const { error: refreshError } = await supabase.auth.refreshSession();
    if (refreshError) throw refreshError;
    const nextRole = await resolveSalonRole(salonId, current.user.id);
    const nextPermissions = await resolveSalonPermissions(salonId);
    setSetupAvailable(false);
    setSetupPendingVerification(false);
    setSetupMessage('');
    setSetupPassword('');
    setRole(nextRole);
    setPermissions(nextPermissions);
  };

  const submitInitialSetup = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || setupBusy) return;
    if (!setupOwnerName.trim() || !setupSalonName.trim() || !setupEmail.trim()) {
      setSetupMessage(t('Complete the required fields before continuing.'));
      return;
    }
    setSetupBusy(true);
    setSetupMessage('');
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session?.user) {
        await completeInitialSetup();
        return;
      }
      if (setupPassword.length < 8) throw new Error(t('Password must be at least 8 characters.'));
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: setupEmail.trim().toLowerCase(),
        password: setupPassword,
        options: {
          emailRedirectTo: window.location.origin + '/?view=team',
          data: { full_name: setupOwnerName.trim(), phone: setupPhone.trim() },
        },
      });
      if (signUpError) throw signUpError;
      setSetupPassword('');
      if (data.session?.user) {
        await completeInitialSetup();
      } else {
        setSetupPendingVerification(true);
        setSetupMessage(t('Account created. Verify your email, then return here to finish setting up your salon.'));
      }
    } catch (cause) {
      setSetupMessage(cause instanceof Error ? cause.message : t('Unable to complete the initial salon setup. Please try again.'));
    } finally {
      setSetupBusy(false);
    }
  };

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

  const startOwnerRecovery = async () => {
    if (!supabase || !email.trim() || busy) return;
    setBusy(true);
    setError('');
    setRecoveryQuestion('');
    setRecoveryAnswer('');
    try {
      const { data, error: questionError } = await supabase.rpc('get_owner_recovery_question', {
        p_salon_id: salonId, p_email: email.trim(),
      });
      if (questionError) throw questionError;
      if (typeof data !== 'string' || !data) {
        setError(t('No owner recovery question is configured for this email. Contact your system administrator.'));
        setRecoveryMode(false);
      } else {
        setRecoveryQuestion(data);
        setRecoveryMode(true);
      }
    } catch {
      setError(t('Unable to load the owner recovery question. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const verifyOwnerRecovery = async () => {
    if (!supabase || !email.trim() || !recoveryAnswer.trim() || busy) return;
    if (recoveryNewPassword.length < 10) {
      setError(t('New password must be at least 10 characters.'));
      return;
    }
    if (recoveryNewPassword !== recoveryConfirmPassword) {
      setError(t('Passwords do not match.'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { data, error: recoveryError } = await supabase.functions.invoke('owner-password-recovery', {
        body: {
          salon_id: salonId,
          email: email.trim(),
          answer: recoveryAnswer.trim(),
          new_password: recoveryNewPassword,
        },
      });
      if (recoveryError) throw recoveryError;
      if (data?.success !== true) throw new Error(data?.error || t('Unable to complete owner password recovery.'));
      setError(t('Owner password updated successfully. You can now sign in with your new password.'));
      setPassword('');
      setRecoveryAnswer('');
      setRecoveryNewPassword('');
      setRecoveryConfirmPassword('');
      setRecoveryMode(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('The answer is incorrect or recovery is temporarily locked. Please check your answer and try again later.'));
    } finally {
      setBusy(false);
    }
  };

  const checkOwnerRecoveryAccess = async () => {
    if (!supabase || !email.trim() || busy) return;
    setBusy(true);
    setError('');
    setRecoveryMode(false);
    setRecoveryOptionsOpen(false);
    try {
      const { data, error: accessError } = await supabase.rpc('is_active_owner_email', {
        p_salon_id: salonId, p_email: email.trim(),
      });
      if (accessError) throw accessError;
      if (data !== true) {
        setError(t('Staff password recovery is managed by the salon owner. Please contact your owner or manager.'));
        return;
      }
      setRecoveryOptionsOpen(true);
    } catch {
      setError(t('Unable to verify owner recovery access. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const sendPasswordReset = async () => {
    if (isDemoViewerEmail(email)) { setError(t('Buyer demo credentials are fixed. Contact the salon owner if access is needed.')); return; }
    if (!supabase || !email.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      const { data, error: accessError } = await supabase.rpc('is_active_owner_email', {
        p_salon_id: salonId, p_email: email.trim(),
      });
      if (accessError) throw accessError;
      if (data !== true) throw new Error(t('Staff password recovery is managed by the salon owner. Please contact your owner or manager.'));
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: AUTH_REDIRECT_URL,
      });
      if (resetError) throw resetError;
      setError(t('If an account exists for this email, a password reset link has been sent.'));
      setRecoveryOptionsOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('Unable to send the password reset email. Please try again.'));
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

  if (setupAvailable) return (
    <main className="ambient-glow flex min-h-[75vh] items-center justify-center px-5 py-12">
      <section className="glass w-full max-w-2xl rounded-3xl p-7 sm:p-9">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-gold-400/30 bg-gold-400/10 text-gold-300"><UserPlus size={21}/></div>
        <p className="micro-label text-gold-300">{t('First-time setup')} · {t('Step 1 of 1')}</p>
        <h1 className="mt-2 font-display text-3xl text-pearl-50">{t('Set up your salon')}</h1>
        <p className="mt-2 text-sm leading-6 text-pearl-300">{t('Create the salon profile and the first Owner account. This setup is available only once.')}</p>
        <form onSubmit={submitInitialSetup} className="mt-6 space-y-5">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <h2 className="text-sm font-semibold text-pearl-50">{t('Salon information')}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block"><span className="micro-label mb-2 block">{t('Salon name (English)')} *</span><input className="field" value={setupSalonName} onChange={e=>setSetupSalonName(e.target.value)} required maxLength={120}/></label>
              <label className="block"><span className="micro-label mb-2 block">{t('Salon name (Arabic)')}</span><input className="field" dir="rtl" value={setupSalonNameAr} onChange={e=>setSetupSalonNameAr(e.target.value)} maxLength={120}/></label>
              <label className="block"><span className="micro-label mb-2 block">{t('Country')}</span><input className="field" value={setupCountry} onChange={e=>setSetupCountry(e.target.value)} maxLength={100}/></label>
              <label className="block"><span className="micro-label mb-2 block">{t('City')}</span><input className="field" value={setupCity} onChange={e=>setSetupCity(e.target.value)} maxLength={100}/></label>
              <label className="block"><span className="micro-label mb-2 block">{t('Salon mobile number')}</span><input className="field" type="tel" value={setupPhone} onChange={e=>setSetupPhone(e.target.value)} maxLength={25}/></label>
              <label className="block"><span className="micro-label mb-2 block">{t('Currency')}</span><select className="field" value={setupCurrency} onChange={e=>setSetupCurrency(e.target.value)}><option value="AED">AED – UAE Dirham</option><option value="SAR">SAR – Saudi Riyal</option><option value="QAR">QAR – Qatari Riyal</option><option value="KWD">KWD – Kuwaiti Dinar</option><option value="BHD">BHD – Bahraini Dinar</option><option value="OMR">OMR – Omani Rial</option><option value="USD">USD – US Dollar</option></select></label>
              <label className="block sm:col-span-2"><span className="micro-label mb-2 block">{t('Salon timezone')}</span><select className="field" value={setupTimezone} onChange={e=>setSetupTimezone(e.target.value)}><option value="Asia/Dubai">UAE – Asia/Dubai</option><option value="Asia/Riyadh">Saudi Arabia – Asia/Riyadh</option><option value="Asia/Qatar">Qatar – Asia/Qatar</option><option value="Asia/Kuwait">Kuwait – Asia/Kuwait</option><option value="Asia/Bahrain">Bahrain – Asia/Bahrain</option><option value="Asia/Muscat">Oman – Asia/Muscat</option></select></label>
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <h2 className="text-sm font-semibold text-pearl-50">{t('Owner account')}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block"><span className="micro-label mb-2 block">{t('Owner full name')} *</span><input className="field" value={setupOwnerName} onChange={e=>setSetupOwnerName(e.target.value)} required maxLength={120} autoComplete="name"/></label>
              <label className="block"><span className="micro-label mb-2 block">{t('Owner mobile number')}</span><input className="field" type="tel" value={setupPhone} onChange={e=>setSetupPhone(e.target.value)} maxLength={25} autoComplete="tel"/></label>
              <label className="block sm:col-span-2"><span className="micro-label mb-2 block">{t('Owner email')} *</span><input className="field" type="email" value={setupEmail} onChange={e=>setSetupEmail(e.target.value)} required autoComplete="email" disabled={setupAuthenticated}/></label>
              {!setupAuthenticated && <label className="block sm:col-span-2"><span className="micro-label mb-2 block">{t('Create password (minimum 8 characters)')} *</span><input className="field" type="password" minLength={8} value={setupPassword} onChange={e=>setSetupPassword(e.target.value)} required autoComplete="new-password"/></label>}
            </div>
          </div>
          {setupPendingVerification && !setupAuthenticated && <p className="rounded-xl border border-gold-400/20 bg-gold-400/5 p-3 text-xs leading-5 text-pearl-200">{t('Check your inbox and verify the Owner email address. After verification, this page will let you finish the setup.')}</p>}
          {setupMessage && <p role="status" className="rounded-xl border border-gold-400/20 bg-gold-400/5 p-3 text-xs leading-5 text-pearl-200">{setupMessage}</p>}
          <button disabled={setupBusy || (setupAuthenticated && !setupOwnerName.trim())} className="btn-gold flex w-full items-center justify-center gap-2 py-3 text-sm disabled:opacity-50"><UserPlus size={15}/>{setupBusy ? t('Please wait…') : setupAuthenticated ? t('Complete salon setup & create Owner') : t('Create Owner account')}</button>
        </form>
        <p className="mt-5 text-center text-[11px] leading-5 text-pearl-500">{t('The first Owner is protected by the database. A second Owner cannot be registered through this setup.')}</p>
      </section>
    </main>
  );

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
  if (role === 'demo_viewer') return <DemoViewerDashboard salonId={salonId} salonName={salonName}/>;
  if (role === 'owner' || role === 'manager' || role === 'cashier' || role === 'reception') return <OwnerDashboard salonId={salonId} role={role} permissions={permissions ?? {}}/>;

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
        {mode === 'signin' && !isDemoViewerEmail(email) && (
          <div className="mt-3 space-y-3">
            {!recoveryMode && !recoveryOptionsOpen && (
              <button type="button" disabled={busy || !email.trim()} onClick={() => void checkOwnerRecoveryAccess()} className="w-full text-center text-xs text-gold-300 hover:text-gold-200 disabled:opacity-50">{t('Forgot password? Owner only')}</button>
            )}
            {recoveryOptionsOpen && (
              <div className="rounded-xl border border-gold-400/20 bg-gold-400/5 p-4 text-start">
                <p className="text-xs font-semibold text-pearl-100">{t('Choose an owner password recovery method')}</p>
                <button type="button" disabled={busy} onClick={() => void sendPasswordReset()} className="btn-gold mt-3 w-full py-2.5 text-xs disabled:opacity-50">{t('Recover via Email')}</button>
                <button type="button" disabled={busy} onClick={() => void startOwnerRecovery()} className="mt-2 w-full rounded-xl border border-white/15 px-3 py-2.5 text-xs text-pearl-200 hover:bg-white/5 disabled:opacity-50">{t('Recover via Security Question')}</button>
                <button type="button" disabled={busy} onClick={() => { setRecoveryOptionsOpen(false); setError(''); }} className="mt-3 w-full text-center text-xs text-pearl-400">{t('Cancel')}</button>
              </div>
            )}
            {recoveryMode && (
              <div className="rounded-xl border border-gold-400/20 bg-gold-400/5 p-4 text-start">
                <p className="text-xs font-semibold text-pearl-100">{t('Answer your owner recovery question')}</p>
                <p className="mt-2 text-sm text-pearl-200">{recoveryQuestion}</p>
                <input className="field mt-3" type="password" value={recoveryAnswer} onChange={e => setRecoveryAnswer(e.target.value)} autoComplete="off" placeholder={t('Your answer')} />
                <label className="mt-3 block"><span className="micro-label mb-2 block">{t('New password')}</span><input className="field" type="password" minLength={10} value={recoveryNewPassword} onChange={e=>setRecoveryNewPassword(e.target.value)} autoComplete="new-password"/></label>
                <label className="mt-3 block"><span className="micro-label mb-2 block">{t('Confirm new password')}</span><input className="field" type="password" minLength={10} value={recoveryConfirmPassword} onChange={e=>setRecoveryConfirmPassword(e.target.value)} autoComplete="new-password"/></label>
                <button type="button" disabled={busy || recoveryAnswer.trim().length < 3 || recoveryNewPassword.length < 10 || recoveryConfirmPassword.length < 10} onClick={() => void verifyOwnerRecovery()} className="btn-gold mt-3 w-full py-2.5 text-xs disabled:opacity-50">{busy ? t('Please wait…') : t('Verify answer & set new password')}</button>
                <button type="button" disabled={busy} onClick={() => { setRecoveryMode(false); setRecoveryOptionsOpen(true); setRecoveryAnswer(''); setRecoveryQuestion(''); setRecoveryNewPassword(''); setRecoveryConfirmPassword(''); setError(''); }} className="mt-3 w-full text-center text-xs text-pearl-400">{t('Cancel')}</button>
              </div>
            )}
          </div>
        )}
        {mode === 'signin' && isDemoViewerEmail(email) && <p className="mt-3 text-center text-[11px] leading-relaxed text-pearl-500">{t('Buyer demo credentials are fixed. Password reset is disabled for this account.')}</p>}
        <button type="button" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setPassword(''); setError(''); }} className="mt-4 w-full text-center text-xs text-gold-300 hover:text-gold-200">
          {mode === 'signin' ? t('Staff member? Create your login') : t('Already have a staff login? Sign in')}
        </button>
        <p className="mt-5 text-[11px] leading-relaxed text-pearl-500">{t('Only an email assigned by the salon owner to an active team profile can activate access after verification. This sign-up does not create owner or manager access.')}</p>
      </section>
    </main>
  );
}
