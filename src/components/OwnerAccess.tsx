import { FormEvent, useEffect, useState } from 'react';
import { LockKeyhole, LogIn, LogOut } from 'lucide-react';
import { OwnerDashboard } from './OwnerDashboard';
import { supabase } from '../lib/supabase';

type Props = { salonId: string; salonName: string };

export function OwnerAccess({ salonId, salonName }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [authorized, setAuthorized] = useState(false);
  const [role, setRole] = useState<'owner' | 'manager' | null>(null);

  useEffect(() => {
    const client = supabase;
    if (!client) { setChecking(false); setError('Supabase is not configured for this deployment.'); return; }
    let alive = true;
    const check = async (id: string | null) => {
      if (!alive) return;
      if (!id) { setAuthorized(false); setRole(null); setChecking(false); return; }
      const { data, error: membershipError } = await client
        .from('salon_members').select('role,is_active')
        .eq('salon_id', salonId).eq('user_id', id).maybeSingle();
      if (!alive) return;
      setAuthorized(!membershipError && Boolean(data?.is_active) && ['owner', 'manager'].includes(data?.role));
      setRole(!membershipError && data?.is_active && data.role === 'owner' ? 'owner' : !membershipError && data?.is_active && data.role === 'manager' ? 'manager' : null);
      setError(membershipError ? membershipError.message : (!data ? 'This account is not an owner or manager for this salon.' : ''));
      setChecking(false);
    };
    void client.auth.getSession().then(({ data }) => check(data.session?.user.id ?? null));
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      void check(session?.user.id ?? null);
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, [salonId]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setError('');
    try {
      {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (signInError) throw signInError;
        const { data: userData } = await supabase.auth.getUser();
        if (!userData.user) throw new Error('Unable to verify the signed-in account.');
        const { data: membership, error: membershipError } = await supabase
          .from('salon_members').select('role,is_active')
          .eq('salon_id', salonId).eq('user_id', userData.user.id).maybeSingle();
        if (membershipError) throw membershipError;
        if (!membership) {
          throw new Error('This account has not been assigned access to this salon. Contact the salon administrator.');
        } else if (!membership.is_active || !['owner', 'manager'].includes(membership.role)) {
          throw new Error('This account does not have owner or manager access.');
        } else { setRole(membership.role === 'owner' ? 'owner' : 'manager'); setAuthorized(true); }
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to complete authentication.');
    } finally { setBusy(false); }
  };


  if (checking) return <div className="mx-auto max-w-lg p-12 text-center text-pearl-300">Checking secure owner access…</div>;
  if (authorized) return <div><div className="mx-auto flex max-w-7xl justify-end px-6 pt-5"><button onClick={() => void supabase?.auth.signOut()} className="btn-ghost flex items-center gap-2 px-4 py-2 text-xs"><LogOut size={14}/> Sign out</button></div><OwnerDashboard salonId={salonId} role={role ?? 'manager'}/></div>;

  return (
    <main className="ambient-glow flex min-h-[70vh] items-center justify-center px-5 py-12">
      <section className="glass w-full max-w-md rounded-3xl p-7 sm:p-9">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-gold-400/30 bg-gold-400/10 text-gold-300"><LockKeyhole size={21}/></div>
        <p className="micro-label text-gold-300">Restricted area</p>
        <h1 className="mt-2 font-display text-3xl text-pearl-50">Owner access</h1>
        <p className="mt-2 text-sm text-pearl-300">{salonName} · Sign in to manage your salon.</p>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <label className="block"><span className="micro-label mb-2 block">Email</span><input className="field" type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required/></label>
          <label className="block"><span className="micro-label mb-2 block">Password</span><input className="field" type="password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required/></label>
          {error && <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-xs text-rose-200">{error}</p>}
          <button disabled={busy} className="btn-gold flex w-full items-center justify-center gap-2 py-3 text-sm disabled:opacity-50"><LogIn size={15}/> {busy?'Please wait…':'Sign in'}</button>
        </form>
        <p className="mt-5 text-[11px] leading-relaxed text-pearl-500">Access is provisioned by the salon administrator and checked against this salon’s Supabase membership. Public owner registration is disabled.</p>
      </section>
    </main>
  );
}
