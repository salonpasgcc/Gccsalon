import { FormEvent, useEffect, useState } from 'react';
import { Archive, KeyRound, Pencil, Plus, Power, Save, Trash2, Users, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { supabase } from '../lib/supabase';
import {
  listManagedServices, saveManagedService, setManagedServiceActive,
  listManagedStaff, saveManagedStaff, uploadManagedStaffPhoto, setManagedStaffActive,
  type ManagedService, type ManagedStaff,
} from '../lib/admin-data';

const categories = ['Hair Studio', 'Spa & Massage', 'Nails', 'Facial & Glow'];

export function SupabaseServicesManager({ salonId }: { salonId: string }) {
  const { t, dir, isArabic } = useI18n();
  const [items, setItems] = useState<ManagedService[]>([]);
  const [editing, setEditing] = useState<ManagedService | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const reload = async () => { setLoading(true); try { setItems(await listManagedServices(salonId)); setError(''); } catch(e) { setError(e instanceof Error?e.message:t('Unable to load services.')); } finally { setLoading(false); } };
  useEffect(() => { void reload(); }, [salonId]);
  const startNew = () => setEditing({ id:'', salon_id:salonId, name:'', name_ar:'', description:'', description_ar:'', category:categories[0], category_ar:'', duration_minutes:60, price:100, is_active:true, sort_order:items.length });
  const submit = async (event: FormEvent) => {
    event.preventDefault(); if(!editing) return;
    setBusy(true); setError('');
    try { await saveManagedService(salonId, editing); setEditing(null); await reload(); }
    catch(e) { setError(e instanceof Error?e.message:t('Unable to save service.')); }
    finally { setBusy(false); }
  };
  const toggle = async (item: ManagedService) => {
    setBusy(true); setError('');
    try { await setManagedServiceActive(salonId,item.id,!item.is_active); await reload(); }
    catch(e) { setError(e instanceof Error?e.message:t('Unable to update service.')); }
    finally { setBusy(false); }
  };
  return <div className="space-y-4" dir={dir}>
    <div className="flex items-center justify-between"><p className="text-sm text-pearl-300">{items.length} {t('services')} · {t('Supabase database')}</p><button onClick={startNew} className="btn-gold flex items-center gap-2 px-4 py-2.5 text-sm"><Plus size={14}/>{t('New Service')}</button></div>
    {error && <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-xs text-rose-200">{error}</p>}
    {editing && <form onSubmit={submit} className="glass rounded-2xl p-5" dir={dir}><div className="grid gap-4 sm:grid-cols-2">
      <label><span className="micro-label mb-2 block">{t('Service name (English)')}</span><input required className="field" value={editing.name} onChange={e=>setEditing({...editing,name:e.target.value})}/></label>
      <label><span className="micro-label mb-2 block">{t('Service name (Arabic)')}</span><input dir="rtl" className="field" value={editing.name_ar??''} onChange={e=>setEditing({...editing,name_ar:e.target.value})}/></label>
      <label><span className="micro-label mb-2 block">{t('Category (English)')}</span><select className="field" value={editing.category} onChange={e=>setEditing({...editing,category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
      <label><span className="micro-label mb-2 block">{t('Category (Arabic)')}</span><input dir="rtl" className="field" value={editing.category_ar??''} onChange={e=>setEditing({...editing,category_ar:e.target.value})}/></label>
      <label><span className="micro-label mb-2 block">{t('Price')}</span><input required type="number" min="0" step="0.001" className="field" value={editing.price} onChange={e=>setEditing({...editing,price:Number(e.target.value)})}/></label>
      <label><span className="micro-label mb-2 block">{t('Duration (minutes)')}</span><input required type="number" min="5" max="1440" className="field" value={editing.duration_minutes} onChange={e=>setEditing({...editing,duration_minutes:Number(e.target.value)})}/></label>
      <label className="sm:col-span-2"><span className="micro-label mb-2 block">{t('Description (English)')}</span><textarea className="field min-h-20" value={editing.description??''} onChange={e=>setEditing({...editing,description:e.target.value})}/></label>
      <label className="sm:col-span-2"><span className="micro-label mb-2 block">{t('Description (Arabic)')}</span><textarea dir="rtl" className="field min-h-20" value={editing.description_ar??''} onChange={e=>setEditing({...editing,description_ar:e.target.value})}/></label>
    </div><div className="mt-4 flex gap-3"><button disabled={busy} className="btn-gold flex items-center gap-2 px-5 py-2.5 text-sm"><Save size={14}/ >{t('Save to database')}</button><button type="button" onClick={()=>setEditing(null)} className="btn-ghost flex items-center gap-2 px-5 py-2.5 text-sm"><X size={14}/ >{t('Cancel')}</button></div></form>}
    <div className="glass overflow-x-auto rounded-2xl"><table className="w-full min-w-[680px] text-left text-sm"><thead><tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-pearl-400"><th className="px-5 py-4">{t('Service')}</th><th className="px-5 py-4">{t('Category')}</th><th className="px-5 py-4">{t('Duration')}</th><th className="px-5 py-4">{t('Price')}</th><th className="px-5 py-4">{t('Visibility')}</th><th className="px-5 py-4"/></tr></thead><tbody>{items.map(s=><tr key={s.id} className="border-b border-white/5"><td className="px-5 py-4"><p className="font-medium text-pearl-50">{isArabic ? (s.name_ar || s.name) : s.name}</p><p className="text-xs text-pearl-400">{isArabic ? (s.description_ar || s.description) : s.description}</p></td><td className="px-5 py-4 text-pearl-300" >{isArabic ? (s.category_ar || s.category) : s.category}</td><td className="px-5 py-4 text-pearl-300">{s.duration_minutes} {t('min')}</td><td className="px-5 py-4 text-gold-300">{Number(s.price).toFixed(2)}</td><td className="px-5 py-4"><button disabled={busy} onClick={()=>void toggle(s)} className="flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 text-xs"><Power size={11}/>{s.is_active?t('Active'):t('Hidden')}</button></td><td className="px-5 py-4 text-right"><button onClick={()=>setEditing({...s})} className="text-xs text-pearl-300 hover:text-gold-300"><Pencil size={12}/></button></td></tr>)}</tbody></table>{loading&&<p className="p-5 text-sm text-pearl-400" >{t('Loading services…')}</p>}{!loading&&!items.length&&<p className="p-5 text-sm text-pearl-400" >{t('No services found.')}</p>}</div>
  </div>;
}

type StaffAccountInfo = { email: string; access_role: 'staff'|'cashier'|'reception'|'manager'; is_linked: boolean; is_enabled: boolean };
async function runStaffAccountAction(payload: Record<string, unknown>) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.functions.invoke('manage-staff-account', { body: payload });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

export function SupabaseStaffManager({ salonId, canManageAccounts = false }: { salonId: string; canManageAccounts?: boolean }) {
  const { t, dir, isArabic } = useI18n();
  const [items,setItems]=useState<ManagedStaff[]>([]);
  const [editing,setEditing]=useState<ManagedStaff|null>(null);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [photoFile,setPhotoFile]=useState<File|null>(null);
  const [loginEmail,setLoginEmail]=useState('');
  const [editEmail,setEditEmail]=useState('');
  const [initialPassword,setInitialPassword]=useState('');
  const [accessRole,setAccessRole]=useState<'staff'|'cashier'|'reception'|'manager'>('staff');
  const [editAccessRole,setEditAccessRole]=useState<'staff'|'cashier'|'reception'|'manager'>('staff');
  const [accountInfo,setAccountInfo]=useState<Record<string,StaffAccountInfo>>({});
  const [staffView,setStaffView]=useState<'active'|'deactivated'>('active');
  const reload=async()=>{setLoading(true);try{
    const staff=await listManagedStaff(salonId);
    if(canManageAccounts){
      const result=await runStaffAccountAction({action:'list',salon_id:salonId});
      const rows=(result.accounts??[]) as {staff_id:string;email:string;access_role:'staff'|'cashier'|'reception'|'manager';is_linked:boolean;is_enabled:boolean}[];
      setAccountInfo(Object.fromEntries(rows.map(row=>[row.staff_id,{email:row.email,access_role:row.access_role,is_linked:row.is_linked,is_enabled:row.is_enabled}])));
    } else {
      setAccountInfo({});
    }
    setItems(staff);
    setError('');
  }catch(e){setError(e instanceof Error?e.message:t('Unable to load staff.'));}
  finally{setLoading(false);}};
  useEffect(()=>{void reload();},[salonId]);
  const startNew=()=>{setPhotoFile(null);setLoginEmail('');setEditEmail('');setInitialPassword('');setAccessRole('staff');setEditAccessRole('staff');setEditing({id:'',salon_id:salonId,display_name:'',display_name_ar:'',role_title:'Specialist',role_title_ar:'',avatar_url:null,rating:5,is_active:true});};
  const submit=async(event:FormEvent)=>{event.preventDefault();if(!editing)return;setBusy(true);setError('');try{const isNew=!editing.id; if(isNew && canManageAccounts){const normalizedEmail=loginEmail.trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail))throw new Error('Enter a valid email address.');if(initialPassword.length<8)throw new Error('Password must be at least 8 characters.');}const saved=await saveManagedStaff(salonId,editing);if(photoFile)await uploadManagedStaffPhoto(salonId,saved.id,photoFile);if(canManageAccounts){if(!supabase)throw new Error('Supabase is not configured.');const payload=isNew?{action:'create_with_password',salon_id:salonId,staff_id:saved.id,email:loginEmail.trim().toLowerCase(),password:initialPassword,access_role:accessRole}:{action:'update_details',salon_id:salonId,staff_id:saved.id,email:editEmail.trim().toLowerCase(),access_role:editAccessRole};const {data,error}=await supabase.functions.invoke('manage-staff-account',{body:payload});if(error)throw error;if(data?.error)throw new Error(data.error);}setPhotoFile(null);setLoginEmail('');setEditEmail('');setInitialPassword('');setEditing(null);await reload();}catch(e){setError(e instanceof Error?t(e.message):t('Unable to save staff.'));}finally{setBusy(false);}};
  const toggle=async(s:ManagedStaff)=>{
    setBusy(true);setError('');
    try{
      await setManagedStaffActive(salonId,s.id,!s.is_active);
      const account=accountInfo[s.id];
      if(canManageAccounts&&account?.is_linked){
        const action=s.is_active?'disable':'enable';
        await runStaffAccountAction({action,salon_id:salonId,staff_id:s.id});
      }
      await reload();
    }catch(e){setError(e instanceof Error?e.message:t('Unable to update staff.'));}
    finally{setBusy(false);}
  };
  const permanentlyDeleteStaff=async(s:ManagedStaff)=>{
    const confirmed=window.confirm(t('Permanently delete this staff profile? This is only allowed when no bookings are linked. This action cannot be undone.'));
    if(!confirmed)return;
    setBusy(true);setError('');
    try{
      await runStaffAccountAction({action:'delete_permanently',salon_id:salonId,staff_id:s.id});
      await reload();
    }catch(e){setError(e instanceof Error?t(e.message):t('Unable to permanently delete staff.'));}
    finally{setBusy(false);}
  };
  const resetStaffPassword=async(s:ManagedStaff)=>{
    const password=window.prompt(t('Enter a new temporary password (at least 8 characters).'));
    if(password===null)return;
    if(password.length<8){setError(t('Password must be at least 8 characters.'));return;}
    setBusy(true);setError('');
    try{await runStaffAccountAction({action:'reset_password',salon_id:salonId,staff_id:s.id,password});window.alert(t('Temporary password saved. Staff must change it at next sign-in.'));}
    catch(e){setError(e instanceof Error?e.message:t('Unable to reset staff password.'));}
    finally{setBusy(false);}
  };

  return <div className="space-y-4" dir={dir}>
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-pearl-300">{items.filter(s=>s.is_active).length} {t('active of')} {items.length} {t('staff')} · Supabase</p><button onClick={startNew} className="btn-gold flex items-center gap-2 px-4 py-2.5 text-sm"><Plus size={14}/>{t('Add Staff')}</button></div>
    <div className="flex gap-2 border-b border-white/10 pb-3">
      <button onClick={()=>setStaffView('active')} className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm ${staffView==='active'?'bg-gold-400/15 text-gold-300':'text-pearl-300 hover:bg-white/5'}`}><Users size={14}/>{t('Active Staff')} ({items.filter(s=>s.is_active).length})</button>
      <button onClick={()=>setStaffView('deactivated')} className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm ${staffView==='deactivated'?'bg-gold-400/15 text-gold-300':'text-pearl-300 hover:bg-white/5'}`}><Archive size={14}/>{t('Deactivated Staff')} ({items.filter(s=>!s.is_active).length})</button>
    </div>
    {error&&<p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-xs text-rose-200">{error}</p>}
    {editing&&<form onSubmit={submit} className="glass rounded-2xl p-5"><div className="grid gap-4 sm:grid-cols-2">
      <label><span className="micro-label mb-2 block">{t('Full name (English)')}</span><input required className="field" value={editing.display_name} onChange={e=>setEditing({...editing,display_name:e.target.value})}/></label>
      <label><span className="micro-label mb-2 block">{t('Full name (Arabic)')}</span><input dir="rtl" className="field" value={editing.display_name_ar??''} onChange={e=>setEditing({...editing,display_name_ar:e.target.value})}/></label>
      <label><span className="micro-label mb-2 block">{t('Job title (English)')}</span><input className="field" value={editing.role_title??''} onChange={e=>setEditing({...editing,role_title:e.target.value})}/></label>
      <label><span className="micro-label mb-2 block">{t('Job title (Arabic)')}</span><input dir="rtl" className="field" value={editing.role_title_ar??''} onChange={e=>setEditing({...editing,role_title_ar:e.target.value})}/></label>
      <label><span className="micro-label mb-2 block">{t('Staff photo')}</span><span className="mb-2 block text-xs text-pearl-300">{t('Choose photo')}</span><input type="file" accept="image/png,image/jpeg,image/webp" className="field" onChange={e=>setPhotoFile(e.target.files?.[0]??null)}/><span className="mt-1 block text-[11px] text-pearl-400">{t('PNG, JPG or WebP · Max 5 MB')}</span>{photoFile&&<span className="mt-1 block text-xs text-gold-300">{t('Selected photo')}: {photoFile.name}</span>}{editing.avatar_url&&!photoFile&&<img src={editing.avatar_url} alt={editing.display_name} className="mt-2 h-20 w-20 rounded-xl bg-black/20 object-contain object-center"/>}</label>
      <label><span className="micro-label mb-2 block">{t("Rating")}</span><input type="number" min="0" max="5" step="0.1" className="field" value={editing.rating} onChange={e=>setEditing({...editing,rating:Number(e.target.value)})}/></label>
      {canManageAccounts && !editing.id && <>
        <label><span className="micro-label mb-2 block">{t('Staff login email')}</span><input required type="email" className="field" value={loginEmail} onChange={e=>setLoginEmail(e.target.value)} autoComplete="email" placeholder="name@example.com"/></label>
        <label><span className="micro-label mb-2 block">{t('Initial password (at least 8 characters)')}</span><input required type="password" minLength={8} className="field" value={initialPassword} onChange={e=>setInitialPassword(e.target.value)} autoComplete="new-password"/></label>
        <label><span className="micro-label mb-2 block">{t('Login role')}</span><select className="field" value={accessRole} onChange={e=>setAccessRole(e.target.value as 'staff'|'cashier'|'reception'|'manager')}><option value="staff">{t('Staff')}</option><option value="cashier">{t('Cashier')}</option><option value="reception">{t('Reception')}</option><option value="manager">{t('Manager')}</option></select></label>
        <p className="text-xs text-pearl-400 sm:col-span-2">{t('The owner sets the initial password. Give it to the staff member privately; they must change it after their first sign-in.')}</p>
      </>}
      {canManageAccounts && editing.id && <>
        <label><span className="micro-label mb-2 block">{t('Staff login email')}</span><input required type="email" className="field" value={editEmail} onChange={e=>setEditEmail(e.target.value)} autoComplete="email" placeholder="name@example.com"/></label>
        <label><span className="micro-label mb-2 block">{t('Login role')}</span><select className="field" value={editAccessRole} onChange={e=>setEditAccessRole(e.target.value as 'staff'|'cashier'|'reception'|'manager')}><option value="staff">{t('Staff')}</option><option value="cashier">{t('Cashier')}</option><option value="reception">{t('Reception')}</option><option value="manager">{t('Manager')}</option></select></label>
        <p className="text-xs text-pearl-400 sm:col-span-2">{t('Changing the login email updates the staff sign-in email. Password changes are handled with Reset Password.')}</p>
      </>}
    </div><div className="mt-4 flex gap-3"><button disabled={busy} className="btn-gold flex items-center gap-2 px-5 py-2.5 text-sm"><Save size={14}/>{t("Save to database")}</button><button type="button" onClick={()=>{setPhotoFile(null);setEditing(null)}} className="btn-ghost flex items-center gap-2 px-5 py-2.5 text-sm"><X size={14}/> Cancel</button></div></form>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.filter(s=>staffView==='active'?s.is_active:!s.is_active).map(s=><article key={s.id} className="glass flex items-center gap-4 rounded-2xl p-4"><img src={s.avatar_url||'https://placehold.co/96x96?text=Staff'} alt={s.display_name} className="h-16 w-16 rounded-xl bg-black/20 object-contain object-center" /><div className="min-w-0 flex-1"><p className="truncate font-medium text-pearl-50">{isArabic ? (s.display_name_ar || s.display_name) : s.display_name}</p><p className="text-xs text-pearl-300">{isArabic ? (s.role_title_ar || s.role_title || 'Specialist') : (s.role_title || 'Specialist')}</p><p className="mt-1 text-[11px] text-gold-300">★ {Number(s.rating).toFixed(1)}</p></div><div className="flex flex-col gap-2 items-start">
      {staffView==='active' ? <>
        <button disabled={busy||loading} onClick={()=>{setPhotoFile(null);setEditEmail(accountInfo[s.id]?.email??'');setEditAccessRole((accountInfo[s.id]?.access_role??'staff') as 'staff'|'cashier'|'reception'|'manager');setEditing({...s})}} className="text-xs text-pearl-300 hover:text-gold-300 disabled:opacity-40">{t('Edit')}</button>
        {canManageAccounts && <button disabled={busy} onClick={()=>void resetStaffPassword(s)} className="flex items-center gap-1 text-xs text-pearl-300 hover:text-gold-300"><KeyRound size={12}/>{t('Reset Password')}</button>}
        <button disabled={busy} onClick={()=>void toggle(s)} className="text-xs text-pearl-300 hover:text-gold-300">{t('Deactivate')}</button>
      </> : <>
        <button disabled={busy} onClick={()=>void toggle(s)} className="text-xs text-emerald-300 hover:text-emerald-200">{t('Reactivate')}</button>
        {canManageAccounts && <button disabled={busy} onClick={()=>void permanentlyDeleteStaff(s)} className="flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200"><Trash2 size={12}/>{t('Delete Permanently')}</button>}
      </>}
    </div></article>)}</div>
    {loading&&<p className="text-sm text-pearl-400" >{t('Loading staff…')}</p>}{!loading&&items.filter(s=>staffView==='active'?s.is_active:!s.is_active).length===0&&<p className="text-sm text-pearl-400">{staffView==='active'?t('No active staff found.'):t('No deactivated staff found.')}</p>}
  </div>;
}
