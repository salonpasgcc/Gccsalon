import { FormEvent, useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, KeyRound, LayoutList, LogOut, RefreshCw, Columns3 } from 'lucide-react';
import type { BookingStatus } from '../data';
import { formatDateLabel } from '../data';
import { listStaffTeamCalendar, updateManagedBookingStatus, type StaffBooking } from '../lib/admin-data';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';

const STATUS_OPTIONS: BookingStatus[] = ['Confirmed', 'In Service', 'Completed', 'Cancelled', 'No-Show'];
const ZONE = 'Asia/Dubai';
const START_HOUR = 7;
const END_HOUR = 22;
const HOUR_HEIGHT = 76;
const COLORS = ['#62cfc0', '#8bcff0', '#f3b45f', '#ed91b4', '#a99be9', '#e6c96f'];
function todayInSalon() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const v = Object.fromEntries(p.map(x => [x.type, x.value]));
  return v.year + '-' + v.month + '-' + v.day;
}
function shiftDay(day: string, amount: number) {
  const [y,m,d] = day.split('-').map(Number);
  return new Date(Date.UTC(y,m-1,d+amount)).toISOString().slice(0,10);
}
function minutes(value: string) { const [h,m] = value.split(':').map(Number); return h*60+m; }
function clock(value: number) { const h=Math.floor(value/60), m=value%60; return (h%12||12)+':'+String(m).padStart(2,'0')+(h<12?' AM':' PM'); }

export function StaffDashboard({ salonId }: { salonId: string }) {
  const { t, isArabic } = useI18n();
  const [bookings,setBookings]=useState<StaffBooking[]>([]);
  const [selectedDay,setSelectedDay]=useState(todayInSalon);
  const [view,setView]=useState<'list'|'timeline'>('timeline');
  const [loading,setLoading]=useState(true);
  const [busyId,setBusyId]=useState<string|null>(null);
  const [error,setError]=useState('');
  const [newPassword,setNewPassword]=useState('');
  const [passwordMessage,setPasswordMessage]=useState('');
  const [passwordBusy,setPasswordBusy]=useState(false);

  const reload=async()=>{
    setLoading(true); setError('');
    try { setBookings(await listStaffTeamCalendar(salonId,selectedDay)); }
    catch { setError(t('Unable to load your appointments.')); }
    finally { setLoading(false); }
  };
  useEffect(()=>{ void reload(); },[salonId,selectedDay,t]);
  const groups=useMemo(()=>{
    const map=new Map<string,StaffBooking[]>();
    bookings.forEach(b=>map.set(b.specialistId,[...(map.get(b.specialistId)??[]),b]));
    return [...map.entries()].map(([id,items])=>({id,items,name:isArabic?(items[0].specialistNameAr||items[0].specialistName):items[0].specialistName,avatar:items[0].specialistAvatarUrl}));
  },[bookings,isArabic]);
  const signOut=async()=>{ if(!supabase)return; const {error:e}=await supabase.auth.signOut({scope:'local'}); if(e)setError(t('Unable to sign out. Please try again.')); };
  const changePassword=async(e:FormEvent)=>{
    e.preventDefault(); if(!supabase||newPassword.length<8){setError(t('Password must be at least 8 characters.'));return;}
    setPasswordBusy(true);setError('');setPasswordMessage('');
    try{const {error:e}=await supabase.auth.updateUser({password:newPassword,data:{staff_password_set:true,must_change_password:false}});if(e)throw e;setNewPassword('');setPasswordMessage(t('Your password has been changed successfully.'));}
    catch{setError(t('Unable to change your password. Please try again.'));}finally{setPasswordBusy(false);}
  };
  const updateStatus=async(b:StaffBooking,status:BookingStatus)=>{
    if(!b.isOwnBooking)return;setBusyId(b.id);setError('');
    try{await updateManagedBookingStatus(salonId,b.id,status);setBookings(old=>old.map(x=>x.id===b.id?{...x,status}:x));}
    catch{setError(t('Unable to update appointment status.'));}finally{setBusyId(null);}
  };
  const statusColor=(status:BookingStatus)=>status==='Completed'?'#65b99a':status==='Cancelled'?'#dc7777':status==='In Service'?'#e8b85c':'#8bbce8';
  const card=(b:StaffBooking,color:string,compact=false)=>(
    <article key={b.id} className="overflow-hidden rounded-lg border border-black/5 p-2.5 text-slate-900 shadow-sm" style={{backgroundColor:color}}>
      <div className="text-[11px] font-semibold tabular-nums">{b.time} – {b.endTime}</div>
      <div className="mt-1 truncate text-sm font-bold">{b.customerName}</div>
      <div className="mt-0.5 line-clamp-2 text-xs">{(isArabic?b.serviceNamesAr:b.serviceNames).join(', ')||t('Appointment')}</div>
      {compact&&<div className="mt-1 text-[10px] font-semibold">{t(b.status)}{!b.isOwnBooking?' · '+t('Read only'):''}</div>}
      {b.isOwnBooking&&<div className="mt-2 flex flex-wrap gap-1 border-t border-black/10 pt-2">
        <span className="w-full text-[10px] font-semibold">{t('Update status')}</span>
        {STATUS_OPTIONS.map(s=><button key={s} type="button" disabled={busyId===b.id||b.status===s} onClick={()=>void updateStatus(b,s)} className="rounded bg-white/65 px-1.5 py-1 text-[9px] font-semibold disabled:opacity-40">{t(s)}</button>)}
      </div>}
    </article>
  );
  const dayLabel=new Intl.DateTimeFormat(isArabic?'ar-AE':'en-GB',{timeZone:ZONE,weekday:'long',day:'numeric',month:'short',year:'numeric'}).format(new Date(selectedDay+'T12:00:00'));

  return <main className="min-h-[70vh] bg-[#f5f6f7] text-slate-800">
    <div className="mx-auto max-w-[1600px] px-3 py-5 sm:px-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-slate-500">{t('Team workspace')}</p><h1 className="mt-1 text-2xl font-bold">{t('Team Calendar')}</h1><p className="mt-1 text-xs text-slate-500">{t('View the team schedule. Other specialists’ appointments are read-only.')}</p></div>
        <div className="flex gap-2"><button onClick={()=>void reload()} disabled={loading} className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs"><RefreshCw size={13} className="mr-1 inline"/>{t('Refresh')}</button><button onClick={()=>void signOut()} className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs"><LogOut size={13} className="mr-1 inline"/>{t('Sign out')}</button></div>
      </header>
      {error&&<p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      <section className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={()=>setSelectedDay(todayInSalon())} className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold">{t('Today')}</button>
          <button aria-label={t('Previous day')} onClick={()=>setSelectedDay(d=>shiftDay(d,-1))} className="rounded-full border border-slate-200 p-2"><ChevronLeft size={16}/></button>
          <input aria-label={t('Choose a date')} type="date" value={selectedDay} onChange={e=>e.target.value&&setSelectedDay(e.target.value)} className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs"/>
          <button aria-label={t('Next day')} onClick={()=>setSelectedDay(d=>shiftDay(d,1))} className="rounded-full border border-slate-200 p-2"><ChevronRight size={16}/></button>
          <span className="text-xs font-semibold text-slate-600">{dayLabel}</span>
        </div>
        <div className="flex rounded-full border border-slate-200 p-1">
          <button onClick={()=>setView('timeline')} className={`rounded-full px-4 py-2 text-xs ${view==='timeline'?'bg-slate-900 text-white':'text-slate-600'}`}><Columns3 size={13} className="mr-1 inline"/>{isArabic?'اليوم':'Day'}</button>
          <button onClick={()=>setView('list')} className={`rounded-full px-4 py-2 text-xs ${view==='list'?'bg-slate-900 text-white':'text-slate-600'}`}><LayoutList size={13} className="mr-1 inline"/>{isArabic?'القائمة':'List'}</button>
        </div>
      </section>
      <p className="mt-2 text-[11px] text-slate-500">{t('All times are shown in the salon timezone (Asia/Dubai).')}</p>
      {loading&&<p className="py-16 text-center text-sm text-slate-500">{t('Loading team calendar…')}</p>}
      {!loading&&!bookings.length&&<div className="mt-5 rounded-xl border border-slate-200 bg-white p-12 text-center"><CalendarDays className="mx-auto text-slate-400" size={28}/><p className="mt-3 text-sm">{t('No team appointments for this day.')}</p></div>}
      {!loading&&bookings.length>0&&view==='list'&&<section className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{bookings.map(b=>card(b,statusColor(b.status)))}</section>}
      {!loading&&bookings.length>0&&view==='timeline'&&<section className="mt-4 overflow-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="min-w-max">
          <div className="sticky top-0 z-20 flex border-b border-slate-200 bg-white">
            <div className="sticky left-0 z-30 w-16 shrink-0 border-r border-slate-200 bg-white"/>
            {groups.map((g,i)=><div key={g.id} className="w-[230px] shrink-0 border-r border-slate-100 px-3 py-3 text-center">
              {g.avatar?<img src={g.avatar} alt="" className="mx-auto h-12 w-12 rounded-full border-2 object-cover" style={{borderColor:COLORS[i%COLORS.length]}}/>:<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full text-sm font-bold text-white" style={{backgroundColor:COLORS[i%COLORS.length]}}>{g.name.slice(0,1)}</div>}
              <div className="mt-1 truncate text-xs font-semibold">{g.name}</div><div className="text-[10px] text-slate-500">{g.items.length} {isArabic?'مواعيد':'appointments'}</div>
            </div>)}
          </div>
          <div className="flex">
            <div className="sticky left-0 z-10 w-16 shrink-0 border-r border-slate-200 bg-white">
              {Array.from({length:END_HOUR-START_HOUR},(_,i)=><div key={i} className="relative border-b border-slate-100 pr-2 text-right text-[10px] text-slate-500" style={{height:HOUR_HEIGHT}}><span className="relative -top-2">{clock((START_HOUR+i)*60)}</span></div>)}
            </div>
            {groups.map((g,i)=><div key={g.id} className="relative w-[230px] shrink-0 border-r border-slate-100" style={{height:(END_HOUR-START_HOUR)*HOUR_HEIGHT}}>
              {Array.from({length:END_HOUR-START_HOUR},(_,n)=><div key={n} className="absolute w-full border-b border-slate-100" style={{top:n*HOUR_HEIGHT,height:HOUR_HEIGHT}}><div className="border-t border-dashed border-slate-100"/></div>)}
              {g.items.map(b=>{
                const start=Math.max(START_HOUR*60,minutes(b.time));
                const end=Math.min(END_HOUR*60,minutes(b.endTime));
                const top=(start-START_HOUR*60)/60*HOUR_HEIGHT;
                const height=Math.max(48,(end-start)/60*HOUR_HEIGHT-4);
                return <div key={b.id} className="absolute left-1 right-1 z-[1]" style={{top:top+2,height}}>{card(b,COLORS[i%COLORS.length],true)}</div>;
              })}
            </div>)}
          </div>
        </div>
      </section>}
      <form onSubmit={changePassword} className="mt-7 rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold"><KeyRound size={15}/>{t('Change password')}</h2><p className="mt-1 text-xs text-slate-500">{t('You can change your password whenever you need.')}</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row"><input type="password" minLength={8} required autoComplete="new-password" className="field flex-1" placeholder={t('New password (at least 8 characters)')} value={newPassword} onChange={e=>setNewPassword(e.target.value)}/><button disabled={passwordBusy} className="btn-gold px-4 py-2 text-xs">{passwordBusy?t('Please wait…'):t('Update password')}</button></div>
        {passwordMessage&&<p role="status" className="mt-2 text-xs text-emerald-700">{passwordMessage}</p>}
      </form>
    </div>
  </main>;
}
