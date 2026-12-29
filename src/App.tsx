import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, KeyRound, LogIn, LogOut, Mail, Moon, Sun, UserRound, X } from 'lucide-react';
import { supabase } from './lib/supabase';
import { CustomerPortal } from './components/CustomerPortal';
import { CustomerNotifications } from './components/CustomerNotifications';
import { ToastStack } from './Toast';
import { StoreProvider, useStore } from './store';
import { BrandProvider, useBrand } from './brand';
import { OwnerAccess } from './components/OwnerAccess';
import { resolveSalonTenant } from './lib/tenant';
import { I18nProvider, useI18n } from './i18n';
import { LegalPage } from './components/LegalPage';

type View = 'portal' | 'dashboard';

// Keep auth emails on the public production domain, never a protected Vercel preview URL.
const AUTH_REDIRECT_URL = 'https://gccsalon.vercel.app/?view=team';

function TopBar({ view, setView, customerEmail, isAuthenticated, isSalonMember, canAccessDashboard, salonId, onSignIn, onSignOut, onOpenVisits }: { view: View; setView: (v: View) => void; customerEmail: string | null; isAuthenticated: boolean; isSalonMember: boolean; canAccessDashboard: boolean; salonId: string; onSignIn: (mode?: 'signin' | 'team') => void; onSignOut: () => void; onOpenVisits: () => void }) {
  const { bookings, toastApi } = useStore();
  const { settings, logoSrc, logoPx, theme, setTheme } = useBrand();
  const { language, setLanguage, t } = useI18n();
  const upcoming = bookings.filter((b) => b.status === 'Confirmed').length;
  const displaySalonName = language === 'ar' && settings.salonNameAr ? settings.salonNameAr : settings.salonName;
  const words = displaySalonName.trim().split(/\s+/);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  // Never carry an open account menu across login, logout, or role/view transitions.
  useEffect(() => { setProfileMenuOpen(false); }, [isAuthenticated, isSalonMember, view]);
  useEffect(() => {
    if (!profileMenuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setProfileMenuOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [profileMenuOpen]);
  useEffect(() => {
    if (!profileMenuOpen) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && !profileMenuRef.current?.contains(target)) setProfileMenuOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer);
  }, [profileMenuOpen]);
  const [profileOpen, setProfileOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [profile, setProfile] = useState<{name:string;nameAr:string;title:string;titleAr:string;avatar:string|null;email:string}>({name:'',nameAr:'',title:'',titleAr:'',avatar:null,email:''});
  const [newPassword, setNewPassword] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [profileError, setProfileError] = useState('');
  useEffect(() => { let active = true; const load = async () => {
    if (!isSalonMember || !supabase || !salonId) return;
    const { data: { user } } = await supabase.auth.getUser(); if (!user || !active) return;
    const staffId = typeof user.user_metadata?.staff_id === 'string' ? user.user_metadata.staff_id : '';
    let query = supabase.from('staff').select('display_name,display_name_ar,role_title,role_title_ar,avatar_url').eq('salon_id', salonId);
    query = staffId ? query.eq('id', staffId) : query.eq('profile_id', user.id);
    const { data } = await query.maybeSingle();
    if (active) setProfile({name:data?.display_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Account',nameAr:data?.display_name_ar || '',title:data?.role_title || user.user_metadata?.role_title || '',titleAr:data?.role_title_ar || user.user_metadata?.role_title_ar || '',avatar:data?.avatar_url || null,email:user.email || ''});
  }; void load(); return () => { active = false; }; }, [isSalonMember, salonId]);
  const changePassword = async (event: React.FormEvent) => { event.preventDefault(); if (!supabase || newPassword.length < 8) { setProfileError(t('Password must be at least 8 characters.')); return; } setPasswordBusy(true); setProfileError(''); try { const { data: current, error: userError } = await supabase.auth.getUser(); if (userError) throw userError; if (!current.user) throw new Error('Your session has expired. Please sign in again.'); const { error } = await supabase.auth.updateUser({password:newPassword,data:{...current.user.user_metadata,staff_password_set:true,must_change_password:false}}); if (error) throw error; setNewPassword(''); setPasswordOpen(false); setProfileError(''); toastApi.toast(t('Your password has been changed successfully.'), 'success'); } catch (cause) { console.error('Profile password change failed:', cause); setProfileError(cause instanceof Error && cause.message.includes('session') ? t('Your session has expired. Please sign in again.') : t('Unable to change your password. Please try again.')); } finally { setPasswordBusy(false); } };

  const isStaffDashboard = view === 'dashboard' && isAuthenticated && isSalonMember;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-obsidian-900/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-4">
        <button onClick={() => { if (!isSalonMember) setView('portal'); }} disabled={isSalonMember} aria-label={displaySalonName} className={`flex items-center gap-3 text-left ${isSalonMember ? 'cursor-default' : ''}`}>
          {logoSrc ? (
            <img
              src={logoSrc}
              alt={displaySalonName}
              style={{ height: logoPx, width: 'auto' }}
              className="rounded-xl object-contain"
            />
          ) : (
            <span
              style={{ height: logoPx, width: logoPx }}
              className="flex items-center justify-center rounded-xl border border-gold-400/40 bg-gold-400/10 text-gold-300"
            >
              <span style={{ fontSize: logoPx * 0.42 }} className="font-display leading-none">
                {(words[words.length - 1] || 'L').charAt(0).toUpperCase()}
              </span>
            </span>
          )}
          <span>
            <span className="block font-display text-xl leading-tight tracking-wide text-pearl-50">
              {words.length > 1 ? (
                <>
                  {words.slice(0, -1).join(' ')}{' '}
                  <span className="text-gold-300">{words[words.length - 1]}</span>
                </>
              ) : (
                displaySalonName
              )}
            </span>
            <span className="block text-[9px] uppercase tracking-[0.3em] text-pearl-400">
              {t('Salon & Spa')}
            </span>
          </span>
        </button>
        <nav className="flex items-center gap-2">
          <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme === 'dark' ? 'Light mode' : 'Dark mode'} className="rounded-full border border-white/15 p-2.5 text-pearl-100 hover:border-gold-400/60 hover:text-gold-300">{theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}</button>
          <button onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')} aria-label={language === 'en' ? 'Switch to Arabic' : 'Switch to English'} className="rounded-full border border-white/15 px-3 py-2 text-xs font-semibold text-pearl-100 hover:border-gold-400/60 hover:text-gold-300">{language === 'en' ? 'العربية' : 'English'}</button>
          {customerEmail && <CustomerNotifications customerEmail={customerEmail} salonId={salonId} onOpenVisits={onOpenVisits} />}
          {customerEmail && <button onClick={onOpenVisits} className="rounded-full border border-gold-400/40 bg-gold-400/10 px-4 py-2.5 text-xs font-semibold text-gold-300 hover:bg-gold-400/20">{t('Your Visits')}</button>}
          {(isSalonMember || (!isStaffDashboard && !(view === 'dashboard' && canAccessDashboard))) && (isAuthenticated ? (
            isSalonMember ? <div ref={profileMenuRef} className="relative">
              <button type="button" aria-haspopup="menu" aria-expanded={profileMenuOpen} onClick={() => setProfileMenuOpen(v => !v)} className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 py-1.5 pl-1.5 pr-3 text-pearl-100 hover:border-gold-400/50">
                <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-gold-400/15 text-gold-300">{profile.avatar ? <img src={profile.avatar} alt="" className="h-full w-full object-cover"/> : <span className="text-xs font-semibold">{(language === 'ar' && profile.nameAr ? profile.nameAr : profile.name || 'S').slice(0,1).toUpperCase()}</span>}</span>
                <span className="hidden max-w-[120px] truncate text-xs font-semibold sm:block">{language === 'ar' && profile.nameAr ? profile.nameAr : profile.name || t('Profile')}</span><ChevronDown size={14}/>
              </button>
              {profileMenuOpen && <><button aria-label={t('Close')} className="fixed inset-0 z-30 cursor-default" onClick={() => setProfileMenuOpen(false)}/><div role="menu" className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-xl border border-white/10 bg-obsidian-800 p-1.5 text-left shadow-2xl"><div className="border-b border-white/10 px-3 py-2.5"><p className="truncate text-xs font-semibold text-pearl-50">{language === 'ar' && profile.nameAr ? profile.nameAr : profile.name || t('Staff')}</p></div><button role="menuitem" onClick={() => {setProfileMenuOpen(false);setProfileOpen(true);}} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-xs text-pearl-200 hover:bg-white/5"><UserRound size={14}/>{t('View profile')}</button><button role="menuitem" onClick={() => {setProfileMenuOpen(false);setPasswordOpen(true);setProfileError('');}} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-xs text-pearl-200 hover:bg-white/5"><KeyRound size={14}/>{t('Change password')}</button><button role="menuitem" onClick={onSignOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-xs text-rose-300 hover:bg-white/5"><LogOut size={14}/>{t('Logout')}</button></div></>}
            </div> : view === 'dashboard' ? null : <button onClick={onSignOut} aria-label={t('Sign out')} title={t('Sign out')} className="rounded-full border border-white/10 p-2.5 text-pearl-300 hover:border-gold-400/50 hover:text-gold-300"><LogOut size={15}/></button>
          ) : (
            <button onClick={() => onSignIn()} className="flex items-center gap-2 rounded-full border border-gold-400/40 bg-gold-400/10 px-4 py-2.5 text-xs font-semibold text-gold-300 hover:bg-gold-400/20"><LogIn size={14}/>{t('Sign In')}</button>
          ))}

        </nav>
      </div>
      {profileOpen && createPortal(<div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto overscroll-contain bg-black/70 p-4" role="presentation" onMouseDown={e => {if(e.target===e.currentTarget)setProfileOpen(false);}}><section role="dialog" aria-modal="true" aria-labelledby="team-profile-title" className="glass-strong my-auto max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto rounded-2xl p-5 shadow-2xl"><div className="flex items-center justify-between"><h2 id="team-profile-title" className="text-base font-semibold text-pearl-50">{t('View profile')}</h2><button type="button" onClick={()=>setProfileOpen(false)} aria-label={t('Close')} className="rounded-full p-1.5 text-pearl-300 hover:bg-white/10"><X size={17}/></button></div><div className="mt-5 text-center">{profile.avatar?<img src={profile.avatar} alt="" className="mx-auto h-20 w-20 rounded-full object-cover"/>:<div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gold-400/15 text-2xl font-bold text-gold-300">{(language==='ar'&&profile.nameAr?profile.nameAr:profile.name).slice(0,1).toUpperCase()}</div>}<p className="mt-3 text-base font-semibold text-pearl-50">{language==='ar'&&profile.nameAr?profile.nameAr:profile.name}</p><p className="mt-1 text-xs text-pearl-400">{language==='ar'&&profile.titleAr?profile.titleAr:profile.title}</p></div><div className="mt-5 rounded-xl bg-white/5 p-3"><p className="micro-label">{t('Email')}</p><p className="mt-1 break-all text-sm text-pearl-100">{profile.email}</p></div><button type="button" onClick={()=>setProfileOpen(false)} className="btn-gold mt-5 w-full py-2.5 text-xs">{t('Close')}</button></section></div>, document.body)}
      {passwordOpen && createPortal(<div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto overscroll-contain bg-black/70 p-4"><form onSubmit={changePassword} className="glass-strong my-auto max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto rounded-2xl p-5 shadow-2xl"><div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-base font-semibold text-pearl-50"><KeyRound size={16}/>{t('Change password')}</h2><button type="button" onClick={()=>setPasswordOpen(false)} aria-label={t('Close')} className="rounded-full p-1.5 text-pearl-300 hover:bg-white/10"><X size={17}/></button></div><p className="mt-2 text-xs text-pearl-400">{t('You can change your password whenever you need.')}</p><input type="password" minLength={8} required autoComplete="new-password" className="field mt-4" placeholder={t('New password (at least 8 characters)')} value={newPassword} onChange={e=>setNewPassword(e.target.value)}/>{profileError&&<p role="status" className="mt-2 text-xs text-pearl-200">{profileError}</p>}<div className="mt-4 flex justify-end gap-2"><button type="button" onClick={()=>setPasswordOpen(false)} className="btn-ghost px-4 py-2 text-xs">{t('Cancel')}</button><button disabled={passwordBusy} className="btn-gold px-4 py-2 text-xs">{passwordBusy?t('Please wait…'):t('Update password')}</button></div></form></div>, document.body)}
    </header>
  );
}

function Shell() {
  const [view, setView] = useState<View>(() => new URLSearchParams(window.location.search).get('view') === 'team' ? 'dashboard' : 'portal');
  const [tenant, setTenant] = useState<Awaited<ReturnType<typeof resolveSalonTenant>>>(null);
  const [tenantLoading, setTenantLoading] = useState(true);
  const [tenantError, setTenantError] = useState('');
  const { toastApi } = useStore();
  const { dir, t } = useI18n();
  const [customerEmail, setCustomerEmail] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [canAccessDashboard, setCanAccessDashboard] = useState(false);
  const [isSalonMember, setIsSalonMember] = useState(false);
  const [customerAuthBusy, setCustomerAuthBusy] = useState(false);
  const [customerAuthOpen, setCustomerAuthOpen] = useState(false);
  const [customerAuthEmail, setCustomerAuthEmail] = useState('');
  const [customerAuthName, setCustomerAuthName] = useState('');
  const [customerAuthMobile, setCustomerAuthMobile] = useState('');
  const [customerAuthPassword, setCustomerAuthPassword] = useState('');
  const [customerAuthMode, setCustomerAuthMode] = useState<'signin' | 'signup' | 'team'>('signin');
  const [customerAuthMessage, setCustomerAuthMessage] = useState('');
  const [customerAccountExists, setCustomerAccountExists] = useState(false);
  const [customerVerificationPending, setCustomerVerificationPending] = useState(false);
  const [visitsOpen, setVisitsOpen] = useState(false);
  const [passwordRecoveryOpen, setPasswordRecoveryOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordRecoveryBusy, setPasswordRecoveryBusy] = useState(false);
  const [passwordRecoveryMessage, setPasswordRecoveryMessage] = useState('');

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;
    // Prevent a slow initial getSession() response from overwriting a newer
    // sign-in/sign-out event emitted by Supabase.
    let authEventReceived = false;
    const syncCustomerSession = async (userId: string | undefined, email: string | undefined, fullName: string | undefined, phone: string | undefined) => {
      if (!active || !userId) {
        if (active) { setIsAuthenticated(false); setCustomerEmail(null); setCustomerName(''); setCustomerPhone(''); setCanAccessDashboard(false); setIsSalonMember(false); }
        return;
      }
      // A Supabase session means the user is signed in. Do not gate the header
      // state on email confirmation metadata, which can be absent on a valid session.
      setIsAuthenticated(true);
      const { data: memberships } = await client.from('salon_members').select('role').eq('user_id', userId).eq('is_active', true).limit(1);
      if (active) {
        const role = memberships?.[0]?.role;
        setIsSalonMember(Boolean(memberships?.length));
        // Salon team accounts must land in their role dashboard after sign-in;
        // the public portal/dashboard switcher is intentionally hidden for them.
        if (memberships?.length) setView('dashboard');
        // A verified authenticated session completes sign-in for customers and salon members.
        // Close the modal for every account type so owner/manager logins do not leave it looping.
        setCustomerAuthOpen(false);
        setCustomerAuthMessage('');
        setCustomerAuthPassword('');
        setCanAccessDashboard(role === 'owner' || role === 'manager' || role === 'cashier' || role === 'reception');
        setCustomerEmail(memberships?.length ? null : (email ?? null));
        setCustomerName(memberships?.length ? '' : (fullName?.trim() ?? ''));
        setCustomerPhone(memberships?.length ? '' : (phone?.trim() ?? ''));
      }
    };
    // Subscribe before reading the session so no auth event is missed during startup.
    const { data: authListener } = client.auth.onAuthStateChange((event, session) => {
      authEventReceived = true;
      if (event === 'PASSWORD_RECOVERY') setPasswordRecoveryOpen(true);
      setIsAuthenticated(Boolean(session?.user));
      void syncCustomerSession(session?.user.id, session?.user.email, session?.user.user_metadata?.full_name, session?.user.user_metadata?.phone);
    });
    void client.auth.getSession().then(({ data }) => {
      if (!authEventReceived) {
        void syncCustomerSession(data.session?.user.id, data.session?.user.email, data.session?.user.user_metadata?.full_name, data.session?.user.user_metadata?.phone);
      }
      // Supabase may process the recovery URL before React subscribes to auth events.
      // Detect the recovery marker as a fallback once the recovery session is available.
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const recoveryInUrl = hashParams.get('type') === 'recovery'
        || new URLSearchParams(window.location.search).get('type') === 'recovery';
      if (recoveryInUrl && data.session?.user) setPasswordRecoveryOpen(true);
    });
    return () => { active = false; authListener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    let active = true;
    void resolveSalonTenant()
      .then((value) => { if (active) setTenant(value); })
      .catch((error: unknown) => { if (active) setTenantError(error instanceof Error ? error.message : 'Unable to load salon.'); })
      .finally(() => { if (active) setTenantLoading(false); });
    return () => { active = false; };
  }, []);

  const handleSignOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) { toastApi.toast(t('Unable to sign out. Please try again.'), 'error'); return; }
    setIsAuthenticated(false);
    setCustomerEmail(null); setCustomerName(''); setCustomerPhone(''); setCanAccessDashboard(false); setIsSalonMember(false);
    setVisitsOpen(false); setCustomerAuthOpen(false); setView('portal');
    setCustomerAuthPassword('');
    toastApi.toast(t('You have been signed out.'), 'success');
  };

  return (
    <div className="min-h-screen bg-obsidian" dir={dir}>
      <TopBar view={view} setView={setView} customerEmail={customerEmail} isAuthenticated={isAuthenticated} isSalonMember={isSalonMember} canAccessDashboard={canAccessDashboard} salonId={tenant?.id ?? ''} onSignIn={(mode = 'signin') => { setCustomerAuthMode(mode); setCustomerAuthMessage(''); setCustomerAccountExists(false); setCustomerVerificationPending(false); setCustomerAuthOpen(true); }} onSignOut={() => { void handleSignOut(); }} onOpenVisits={() => setVisitsOpen(true)} />
      {view === 'portal' ? <CustomerPortal salonId={tenant?.id ?? null} signedIn={Boolean(customerEmail)} authHidden={isAuthenticated && !customerEmail} customerEmail={customerEmail} customerName={customerName} customerPhone={customerPhone} onSignIn={() => { setCustomerAuthMode('signin'); setCustomerAuthMessage(''); setCustomerAuthOpen(true); }} onCreateAccount={() => { setCustomerAuthMode('signup'); setCustomerAuthMessage(''); setCustomerAccountExists(false); setCustomerVerificationPending(false); setCustomerAuthOpen(true); }} onOpenVisits={() => setVisitsOpen(true)} visitsOpen={visitsOpen} onCloseVisits={() => setVisitsOpen(false)} /> : tenantLoading ? <div className="p-12 text-center text-pearl-300">Loading salon…</div> : tenantError ? <div role="alert" className="p-12 text-center text-rose-200">{tenantError}</div> : tenant ? <OwnerAccess salonId={tenant.id} salonName={tenant.name} /> : <div className="p-12 text-center text-pearl-300">Salon configuration is missing. Check VITE_SALON_SLUG and Supabase settings.</div>}
      {passwordRecoveryOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" dir={dir}>
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
          <section role="dialog" aria-modal="true" aria-labelledby="password-recovery-title" className="glass-strong relative w-full max-w-md rounded-3xl p-7 shadow-glass">
            <p className="micro-label text-gold-300">{t('Account security')}</p>
            <h2 id="password-recovery-title" className="mt-2 font-display text-3xl text-pearl-50">{t('Set a new password')}</h2>
            <p className="mt-3 text-sm leading-6 text-pearl-300">{t('Choose a new password for your owner account.')}</p>
            <form className="mt-5 space-y-4" onSubmit={async (event) => {
              event.preventDefault();
              if (!supabase || passwordRecoveryBusy) return;
              if (newPassword.length < 8) { setPasswordRecoveryMessage(t('Password must be at least 8 characters.')); return; }
              if (newPassword !== confirmNewPassword) { setPasswordRecoveryMessage(t('Passwords do not match.')); return; }
              setPasswordRecoveryBusy(true);
              setPasswordRecoveryMessage('');
              try {
                const { data: recoveryUser } = await supabase.auth.getUser();
                const { error } = await supabase.auth.updateUser({
                  password: newPassword,
                  ...(recoveryUser.user?.invited_at
                    ? { data: { ...recoveryUser.user.user_metadata, staff_password_set: true } }
                    : {}),
                });
                if (error) throw error;
                setPasswordRecoveryMessage(t('Password updated successfully. You can now sign in with your new password.'));
                setNewPassword('');
                setConfirmNewPassword('');
                window.setTimeout(() => setPasswordRecoveryOpen(false), 1800);
              } catch {
                setPasswordRecoveryMessage(t('Unable to update your password. Please try again.'));
              } finally {
                setPasswordRecoveryBusy(false);
              }
            }}>
              <label className="block"><span className="micro-label mb-2 block">{t('New password')}</span><input className="field" type="password" minLength={8} autoComplete="new-password" required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /></label>
              <label className="block"><span className="micro-label mb-2 block">{t('Confirm new password')}</span><input className="field" type="password" minLength={8} autoComplete="new-password" required value={confirmNewPassword} onChange={(event) => setConfirmNewPassword(event.target.value)} /></label>
              {passwordRecoveryMessage && <p role="status" className="rounded-xl border border-gold-400/20 bg-gold-400/5 p-3 text-xs leading-5 text-pearl-200">{passwordRecoveryMessage}</p>}
              <button disabled={passwordRecoveryBusy} className="btn-gold w-full py-3 text-sm disabled:opacity-50">{passwordRecoveryBusy ? t('Updating password…') : t('Update password')}</button>
            </form>
          </section>
        </div>
      )}
      {customerAuthOpen && !customerEmail && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" dir={dir}>
          <button type="button" aria-label={t('Close')} className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setCustomerAuthOpen(false)} />
          <section role="dialog" aria-modal="true" aria-labelledby="customer-signin-title" className="glass-strong relative w-full max-w-md rounded-3xl p-7 shadow-glass">
            <button type="button" onClick={() => setCustomerAuthOpen(false)} aria-label={t('Close')} className="absolute right-5 top-5 rounded-full border border-white/10 p-2 text-pearl-300 hover:text-gold-300"><X size={15}/></button>
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-gold-400/30 bg-gold-400/10 text-gold-300"><Mail size={20}/></div>
            <p className="micro-label text-gold-300">{t('Customer account')}</p>
            <h2 id="customer-signin-title" className="mt-2 font-display text-3xl text-pearl-50">{t(customerAuthMode === 'signup' ? 'Create Account' : customerAuthMode === 'team' ? 'Team Access' : 'Sign In')}</h2>
            <div className="mt-4 grid grid-cols-3 rounded-xl border border-white/10 p-1">
              <button type="button" onClick={() => { setCustomerAuthMode('signin'); setCustomerAuthMessage(''); setCustomerAccountExists(false); setCustomerVerificationPending(false); }} className={`rounded-lg px-3 py-2 text-xs ${customerAuthMode === 'signin' ? 'bg-gold-400/15 text-gold-300' : 'text-pearl-400'}`}>{t('Sign In')}</button>
              <button type="button" onClick={() => { setCustomerAuthMode('signup'); setCustomerAuthMessage(''); setCustomerAccountExists(false); setCustomerVerificationPending(false); }} className={`rounded-lg px-3 py-2 text-xs ${customerAuthMode === 'signup' ? 'bg-gold-400/15 text-gold-300' : 'text-pearl-400'}`}>{t('Create Account')}</button>
              <button type="button" onClick={() => { setCustomerAuthMode('team'); setCustomerAuthMessage(''); setCustomerAccountExists(false); setCustomerVerificationPending(false); }} className={`rounded-lg px-3 py-2 text-xs ${customerAuthMode === 'team' ? 'bg-gold-400/15 text-gold-300' : 'text-pearl-400'}`}>{t('Team Access')}</button>
            </div>
            <p className="mt-3 text-sm leading-6 text-pearl-300">{t(customerAuthMode === 'signup' ? 'Create a customer account to manage your appointments.' : customerAuthMode === 'team' ? 'Sign in with your assigned team email and password. Your role determines which dashboard opens.' : 'Sign in with your email and password to manage your appointments.')}</p>
            {customerAuthMode !== 'team' && <>
              <button type="button" disabled={customerAuthBusy} onClick={async () => {
                if (!supabase || customerAuthBusy) return;
                setCustomerAuthBusy(true);
                setCustomerAuthMessage('');
                try {
                  const { error } = await supabase.auth.signInWithOAuth({
                    provider: 'google',
                    options: { redirectTo: window.location.origin },
                  });
                  if (error) throw error;
                } catch {
                  setCustomerAuthMessage(t('Unable to continue with Google. Please try again.'));
                  setCustomerAuthBusy(false);
                }
              }} className="mt-5 flex w-full items-center justify-center gap-3 rounded-xl border border-white/15 bg-white px-4 py-3 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-100 disabled:opacity-50">
                <span aria-hidden="true" className="text-base font-bold">G</span>{t('Continue with Google')}
              </button>
              <div className="my-4 flex items-center gap-3 text-[10px] uppercase tracking-wider text-pearl-400"><span className="h-px flex-1 bg-white/10"/>{t('Or continue with email')}<span className="h-px flex-1 bg-white/10"/></div>
            </>}
            {customerAuthMode === 'team' && <button type="button" onClick={() => { setCustomerAuthOpen(false); setView('dashboard'); }} className="mt-4 w-full rounded-xl border border-gold-400/30 bg-gold-400/5 px-4 py-3 text-xs font-semibold text-gold-300 hover:bg-gold-400/10">{t('New salon? Start first-time setup')}</button>}
            <form className="mt-6 space-y-4" onSubmit={async (event) => {
              event.preventDefault(); if (!supabase) { setCustomerAuthMessage(t('Authentication is not configured yet.')); return; }
              setCustomerAuthBusy(true); setCustomerAuthMessage('');
              try {
                if (customerAuthMode === 'team') {
                  const { data: signedIn, error: signInError } = await supabase.auth.signInWithPassword({ email: customerAuthEmail.trim(), password: customerAuthPassword });
                  if (signInError) throw signInError;
                  const userId = signedIn.user?.id;
                  if (!userId) throw new Error('Unable to verify the signed-in account.');
                  const { data: membership, error: membershipError } = await supabase.from('salon_members').select('role,is_active').eq('salon_id', tenant?.id ?? '').eq('user_id', userId).maybeSingle();
                  if (membershipError) throw membershipError;
                  if (!membership?.is_active || !['owner', 'manager', 'reception', 'cashier', 'staff'].includes(membership.role)) {
                    await supabase.auth.signOut({ scope: 'local' });
                    setIsAuthenticated(false);
                    setCustomerEmail(null);
                    setCustomerName('');
                    setCustomerAuthOpen(true);
                    setView('portal');
                    setCustomerAuthMessage(t('This account does not have active team access. Use the customer sign-in or ask the salon owner to assign your team account.'));
                    return;
                  }
                  setCustomerAuthMessage('');
                } else if (customerAuthMode === 'signup') {
                  const normalizedEmail = customerAuthEmail.trim().toLowerCase();
                  const { data, error } = await supabase.auth.signUp({ email: normalizedEmail, password: customerAuthPassword, options: { emailRedirectTo: AUTH_REDIRECT_URL, data: { full_name: customerAuthName.trim(), phone: customerAuthMobile.trim() } } });
                  const existingAccount = !error && Boolean(data.user) && (data.user?.identities?.length ?? 0) === 0;
                  const verificationRequired = !error && !existingAccount && Boolean(data.user) && !data.session;
                  setCustomerAccountExists(existingAccount);
                  setCustomerVerificationPending(verificationRequired);
                  if (error) {
                    const authError = error as { code?: string; message?: string };
                    const errorText = (authError.message ?? '').toLowerCase();
                    const errorKey = authError.code === 'email_address_invalid' || errorText.includes('invalid email')
                      ? 'Please enter a valid email address.'
                      : authError.code === 'weak_password' || errorText.includes('password') && (errorText.includes('weak') || errorText.includes('short'))
                        ? 'Please choose a stronger password.'
                        : authError.code === 'over_email_send_rate_limit' || errorText.includes('rate limit')
                          ? 'Too many signup attempts. Please wait before trying again.'
                          : 'Unable to create your account. Please check your details and try again.';
                    setCustomerAuthMessage(t(errorKey));
                  } else if (existingAccount) {
                    setCustomerAuthMessage(t('This email is already registered. Sign in or reset your password.'));
                  } else if (verificationRequired) {
                    setCustomerAuthMessage(t('Account created. Check your email to verify your address before signing in.'));
                  } else {
                    setCustomerAuthMessage(t('Account created successfully. You are now signed in.'));
                  }
                } else {
                  const { error } = await supabase.auth.signInWithPassword({ email: customerAuthEmail.trim(), password: customerAuthPassword });
                  setCustomerAuthMessage(error ? t('Unable to sign in. Check your email and password.') : '');
                }
              } catch {
                setCustomerAccountExists(false);
                setCustomerVerificationPending(false);
                setCustomerAuthMessage(t(customerAuthMode === 'signup' ? 'Unable to create your account. Please check your details and try again.' : 'Unable to sign in. Check your email and password.'));
              } finally {
                setCustomerAuthBusy(false);
              }
            }}>
              {customerAuthMode === 'signup' && <label className="block"><span className="micro-label mb-2 block">{t('Full name')}</span><input className="field" type="text" value={customerAuthName} onChange={(event) => setCustomerAuthName(event.target.value)} autoComplete="name" required maxLength={120} /></label>}
              {customerAuthMode === 'signup' && <label className="block"><span className="micro-label mb-2 block">{t('Mobile number')}</span><input className="field" type="tel" value={customerAuthMobile} onChange={(event) => setCustomerAuthMobile(event.target.value)} autoComplete="tel" inputMode="tel" required maxLength={25} placeholder="+971 5X XXX XXXX" /></label>}
              <label className="block"><span className="micro-label mb-2 block">{t('Email')}</span><input className="field" type="email" value={customerAuthEmail} onChange={(event) => setCustomerAuthEmail(event.target.value)} autoComplete="email" required placeholder="you@example.com" /></label>
              <label className="block"><span className="micro-label mb-2 block">{t('Password')}</span><input className="field" type="password" value={customerAuthPassword} onChange={(event) => setCustomerAuthPassword(event.target.value)} autoComplete={customerAuthMode === 'signup' ? 'new-password' : 'current-password'} required minLength={customerAuthMode === 'signup' ? 8 : undefined} /></label>
              {customerAuthMessage && <p role="status" className="rounded-xl border border-gold-400/20 bg-gold-400/5 p-3 text-xs leading-5 text-pearl-200">{customerAuthMessage}</p>}
              <button disabled={customerAuthBusy} className="btn-gold flex w-full items-center justify-center gap-2 py-3 text-sm disabled:opacity-50"><Mail size={15}/>{customerAuthBusy ? t('Please wait…') : t(customerAuthMode === 'signup' ? 'Create Account' : customerAuthMode === 'team' ? 'Team Sign In' : 'Sign In')}</button>
              {customerVerificationPending && customerAuthMode === 'signup' && (
                <div className="space-y-3 rounded-xl border border-gold-400/20 bg-gold-400/5 p-4">
                  <p className="text-xs leading-5 text-pearl-200">{t('A verification email was sent to')} <strong className="break-all text-gold-300">{customerAuthEmail.trim()}</strong>. {t('Open the email and select the confirmation link. Check your spam folder if it is not in your inbox.')}</p>
                  <button type="button" disabled={customerAuthBusy || !customerAuthEmail.trim()} onClick={async () => {
                    if (!supabase) return;
                    setCustomerAuthBusy(true);
                    setCustomerAuthMessage('');
                    try {
                      const { error } = await supabase.auth.resend({ type: 'signup', email: customerAuthEmail.trim().toLowerCase(), options: { emailRedirectTo: AUTH_REDIRECT_URL } });
                      if (error) throw error;
                      setCustomerAuthMessage(t('A new verification email has been sent. Please check your inbox.'));
                    } catch {
                      setCustomerAuthMessage(t('Unable to resend the verification email. Please wait a moment and try again.'));
                    } finally {
                      setCustomerAuthBusy(false);
                    }
                  }} className="w-full rounded-xl border border-gold-400/30 px-4 py-3 text-xs font-semibold text-gold-300 hover:bg-gold-400/10 disabled:opacity-50">{t('Resend verification email')}</button>
                </div>
              )}
              {(customerAccountExists || customerAuthMode === 'signin' || customerAuthMode === 'team') && <button type="button" disabled={customerAuthBusy || !customerAuthEmail.trim()} onClick={async () => {
                if (!supabase) return;
                setCustomerAuthBusy(true);
                setCustomerAuthMessage('');
                try {
                  await supabase.auth.resetPasswordForEmail(customerAuthEmail.trim(), { redirectTo: AUTH_REDIRECT_URL });
                  setCustomerAuthMessage(t('If an account exists for this email, a password reset link has been sent.'));
                } catch {
                  setCustomerAuthMessage(t('Unable to send the password reset email. Please try again.'));
                } finally {
                  setCustomerAuthBusy(false);
                }
              }} className="w-full rounded-xl border border-gold-400/30 px-4 py-3 text-xs font-semibold text-gold-300 hover:bg-gold-400/10 disabled:opacity-50">{t('Forgot password? Send reset link')}</button>}
            </form>
          </section>
        </div>
      )}
      <ToastStack api={toastApi} />
    </div>
  );
}

export default function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/privacy') return <LegalPage kind="privacy" />;
  if (path === '/terms') return <LegalPage kind="terms" />;
  return (
    <I18nProvider>
      <StoreProvider>
        <BrandProvider>
          <Shell />
        </BrandProvider>
      </StoreProvider>
    </I18nProvider>
  );
}
