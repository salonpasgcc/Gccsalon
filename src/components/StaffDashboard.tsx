import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CalendarDays, ChevronLeft, ChevronRight, LayoutList, RefreshCw, Columns3, CheckCheck } from 'lucide-react';
import type { BookingStatus } from '../data';
import { listStaffTeamCalendar, updateManagedBookingStatus, type StaffBooking } from '../lib/admin-data';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';
import { todayInSalonTime } from '../lib/timezone';

const STATUS_OPTIONS: BookingStatus[] = ['Confirmed', 'In Service', 'Completed', 'Cancelled', 'No-Show'];
const START_HOUR = 7;
const END_HOUR = 22;
const HOUR_HEIGHT = 76;
const COLORS = ['#62cfc0', '#8bcff0', '#f3b45f', '#ed91b4', '#a99be9', '#e6c96f'];
type StaffAlert = { id: string; kind: 'new' | 'updated'; createdAt: string; read: boolean };
function shiftDay(day: string, amount: number) {
  const [y,m,d] = day.split('-').map(Number);
  return new Date(Date.UTC(y,m-1,d+amount)).toISOString().slice(0,10);
}
function minutes(value: string) { const [h,m] = value.split(':').map(Number); return h*60+m; }
function clock(value: number) { const h=Math.floor(value/60), m=value%60; return (h%12||12)+':'+String(m).padStart(2,'0')+(h<12?' AM':' PM'); }

export function StaffDashboard({ salonId }: { salonId: string }) {
  const { t, isArabic } = useI18n();
  const [bookings,setBookings]=useState<StaffBooking[]>([]);
  const [selectedDay,setSelectedDay]=useState('');
  const [salonTimezone,setSalonTimezone]=useState('UTC');
  const [view,setView]=useState<'list'|'timeline'>('timeline');
  const [loading,setLoading]=useState(true);
  const [busyId,setBusyId]=useState<string|null>(null);
  const [error,setError]=useState('');
  const [notificationsOpen,setNotificationsOpen]=useState(false);
  const notificationBellRef=useRef<HTMLButtonElement>(null);
  const notificationDropdownRef=useRef<HTMLDivElement>(null);
  const [alerts,setAlerts]=useState<StaffAlert[]>([]);
  const unreadAlerts=alerts.filter((alert)=>!alert.read).length;
  useEffect(()=>{
    if(!notificationsOpen)return;
    const handleOutsidePointer=(event:PointerEvent)=>{
      const target=event.target;
      if(target instanceof Node&&!notificationBellRef.current?.contains(target)&&!notificationDropdownRef.current?.contains(target))setNotificationsOpen(false);
    };
    const handleEscape=(event:KeyboardEvent)=>{if(event.key==='Escape')setNotificationsOpen(false);};
    document.addEventListener('pointerdown',handleOutsidePointer);
    document.addEventListener('keydown',handleEscape);
    return ()=>{document.removeEventListener('pointerdown',handleOutsidePointer);document.removeEventListener('keydown',handleEscape);};
  },[notificationsOpen]);
  const markAlertRead=async(id:string)=>{
    if(!supabase)return;
    const readAt=new Date().toISOString();
    const {error:readError}=await supabase.from('staff_notifications').update({read_at:readAt}).eq('id',id);
    if(!readError)setAlerts((items)=>items.map((item)=>item.id===id?{...item,read:true}:item));
  };
  const markAllAlertsRead=async()=>{
    if(!supabase)return;
    const readAt=new Date().toISOString();
    const {error:readError}=await supabase.from('staff_notifications').update({read_at:readAt}).eq('salon_id',salonId).is('read_at',null);
    if(!readError)setAlerts((items)=>items.map((item)=>({...item,read:true})));
  };

  const reload=async()=>{
    if (!selectedDay) return;
    setLoading(true); setError('');
    try { setBookings(await listStaffTeamCalendar(salonId,selectedDay,salonTimezone)); }
    catch { setError(t('Unable to load your appointments.')); }
    finally { setLoading(false); }
  };
  useEffect(()=>{
    let active=true;
    const loadSalonTimezone=async()=>{
      if(!supabase)return;
      const {data,error:timezoneError}=await supabase.from('salons').select('timezone').eq('id',salonId).single();
      if(!active)return;
      if(timezoneError||!data?.timezone){setError(t('Unable to load your appointments.'));setLoading(false);return;}
      setSalonTimezone(data.timezone);
      setSelectedDay(todayInSalonTime(data.timezone));
    };
    void loadSalonTimezone();
    return ()=>{active=false;};
  },[salonId,t]);
  useEffect(()=>{ if(selectedDay) void reload(); },[salonId,selectedDay,salonTimezone,t]);
  useEffect(()=>{
    if(!supabase)return;
    const client=supabase;
    let channel: ReturnType<typeof client.channel> | null = null;
    let active=true;
    const setupNotifications=async()=>{
      const [{data:authData},{data:rows,error:loadError}]=await Promise.all([
        client.auth.getUser(),
        client.from('staff_notifications').select('id,event_type,created_at,read_at').eq('salon_id',salonId).order('created_at',{ascending:false}).limit(30)
      ]);
      if(!active)return;
      if(!loadError&&rows)setAlerts(rows.map((row):StaffAlert=>({id:row.id,kind:row.event_type==='new_booking'?'new':'updated',createdAt:row.created_at,read:!!row.read_at})));
      const userId=authData.user?.id;
      if(!userId)return;
      channel=client.channel(`staff-notifications-${salonId}-${userId}`)
        .on('postgres_changes',{event:'INSERT',schema:'public',table:'staff_notifications',filter:`user_id=eq.${userId}`},(payload)=>{
          const row=payload.new as {id:string;event_type:string;created_at:string;salon_id:string};
          if(row.salon_id!==salonId)return;
          const alert:StaffAlert={id:row.id,kind:row.event_type==='new_booking'?'new':'updated',createdAt:row.created_at,read:false};
          setAlerts((items)=>[alert,...items].slice(0,30));
          void reload();
        })
        .subscribe();
    };
    void setupNotifications();
    return ()=>{active=false;if(channel)void client.removeChannel(channel);};
    // reload reads the current selected day and salon timezone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[salonId,selectedDay,salonTimezone]);
  const groups=useMemo(()=>{
    const map=new Map<string,StaffBooking[]>();
    bookings.forEach(b=>map.set(b.specialistId,[...(map.get(b.specialistId)??[]),b]));
    return [...map.entries()].map(([id,items])=>({id,items,name:isArabic?(items[0].specialistNameAr||items[0].specialistName):items[0].specialistName,avatar:items[0].specialistAvatarUrl}));
  },[bookings,isArabic]);
  const updateStatus=async(b:StaffBooking,status:BookingStatus)=>{
    if(!b.isOwnBooking)return;setBusyId(b.id);setError('');
    try{await updateManagedBookingStatus(salonId,b.id,status);setBookings(old=>old.map(x=>x.id===b.id?{...x,status}:x));}
    catch{setError(t('Unable to update appointment status.'));}finally{setBusyId(null);}
  };
  const statusColor=(status:BookingStatus)=>status==='Confirmed'?'#f6dfad':status==='In Service'?'#cfe5fb':status==='Completed'?'#cdebdc':status==='Cancelled'?'#f7d5d5':'#e5e7eb';
  const card=(b:StaffBooking,color:string,compact=false)=>(
    <article key={b.id} className={`overflow-hidden rounded-lg border border-black/5 ${compact ? "p-1" : "p-2.5"} text-slate-900 shadow-sm`} style={{backgroundColor:color}}>
      <div className={`${compact ? "text-[10px]" : "text-[11px]"} font-semibold tabular-nums leading-3`}>{b.time} – {b.endTime}</div>
      {compact ? (
        <div className={`${compact ? "mt-0.5" : "mt-1"} flex min-w-0 items-center gap-1 leading-3`}>
          <div className={`min-w-0 flex-1 truncate ${compact ? "text-[10px]" : "text-xs"} font-bold`}>{b.customerName}</div>
          {b.isOwnBooking ? (
            <select aria-label={t('Update status')} value={b.status} disabled={busyId===b.id} onChange={e=>void updateStatus(b,e.target.value as BookingStatus)} className="max-w-[112px] rounded border border-black/15 bg-white/85 px-1 py-0.5 text-[9px] font-semibold leading-3 disabled:opacity-50">
              {STATUS_OPTIONS.map(s=><option key={s} value={s}>{t(s)}</option>)}
            </select>
          ) : <span className="shrink-0 truncate text-[8px] font-semibold leading-3">{t(b.status)} · {t('Read only')}</span>}
        </div>
      ) : (
        <>
          <div className="mt-1 truncate text-sm font-bold">{b.customerName}</div>
          <div className="mt-0.5 line-clamp-2 text-xs">{(isArabic?b.serviceNamesAr:b.serviceNames).join(', ')||t('Appointment')}</div>
          {b.isOwnBooking&&<div className="mt-2 flex flex-wrap gap-1 border-t border-black/10 pt-2">
            <span className="w-full text-[10px] font-semibold">{t('Update status')}</span>
            {STATUS_OPTIONS.map(s=><button key={s} type="button" disabled={busyId===b.id||b.status===s} onClick={()=>void updateStatus(b,s)} className="rounded bg-white/65 px-1.5 py-1 text-[9px] font-semibold disabled:opacity-40">{t(s)}</button>)}
          </div>}
        </>
      )}
    </article>
  );
  const dayLabel=selectedDay ? new Intl.DateTimeFormat(isArabic?'ar-AE':'en-GB',{timeZone:salonTimezone,weekday:'long',day:'numeric',month:'short',year:'numeric'}).format(new Date(selectedDay+'T12:00:00')) : '';

  return <main className="min-h-[70vh] bg-[#f5f6f7] text-slate-800">
    <div className="mx-auto max-w-[1600px] px-3 py-5 sm:px-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-slate-500">{t('Team workspace')}</p><h1 className="mt-1 text-2xl font-bold">{t('Team Calendar')}</h1><p className="mt-1 text-xs text-slate-500">{t('View the team schedule. Other specialists’ appointments are read-only.')}</p></div>
        <div className="relative flex items-center gap-2">
          <button ref={notificationBellRef} type="button" onClick={()=>setNotificationsOpen((value)=>!value)} aria-label={t('Notifications')} aria-expanded={notificationsOpen} className="relative rounded-full border border-slate-200 bg-white p-2.5 text-slate-700 hover:border-amber-400 hover:text-amber-700">
            <Bell size={16}/>
            {unreadAlerts>0&&<span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-rose-600 px-1 text-[10px] font-bold leading-none text-white">{unreadAlerts>99?'99+':unreadAlerts}</span>}
          </button>
          {notificationsOpen&&<div ref={notificationDropdownRef} dir={isArabic?'rtl':'ltr'} className="absolute end-12 top-0 z-40 w-[min(88vw,340px)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-3 py-3">
              <div><p className="text-sm font-semibold text-slate-800">{t('Notifications')}</p><p className="text-[11px] text-slate-500">{unreadAlerts} {t('unread')}</p></div>
              {unreadAlerts>0&&<button type="button" onClick={()=>void markAllAlertsRead()} className="flex items-center gap-1 text-[11px] font-semibold text-amber-700"><CheckCheck size={13}/>{t('Mark all as read')}</button>}
            </div>
            <div className="max-h-72 overflow-y-auto">
              {alerts.length===0?<p className="px-4 py-7 text-center text-xs text-slate-500">{t('No notifications yet.')}</p>:alerts.map((alert)=><button key={alert.id} type="button" onClick={()=>void markAlertRead(alert.id)} className={`flex w-full items-start gap-2 border-b border-slate-100 px-3 py-3 text-start hover:bg-slate-50 ${alert.read?'opacity-65':'bg-amber-50/70'}`}>
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${alert.read?'bg-transparent':'bg-rose-600'}`}/>
                <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-slate-800">{t(alert.kind==='new'?'New booking received':'Appointment updated')}</span><span className="mt-1 block text-[10px] text-slate-500">{new Intl.DateTimeFormat(isArabic?'ar-AE':'en-AE',{dateStyle:'medium',timeStyle:'short'}).format(new Date(alert.createdAt))}</span></span>
              </button>)}
            </div>
          </div>}
          <button onClick={()=>void reload()} disabled={loading} aria-label={t('Refresh')} className="rounded-full border border-slate-200 bg-white p-2.5 text-xs"><RefreshCw size={15}/></button>
        </div>
      </header>
      {error&&<p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      <section className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <button disabled={!selectedDay} onClick={()=>setSelectedDay(todayInSalonTime(salonTimezone))} className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold">{t('Today')}</button>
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
                const height=Math.max(28,(end-start)/60*HOUR_HEIGHT-4);
                return <div key={b.id} className="absolute left-1 right-1 z-[1]" style={{top:top+2,height}}>{card(b,statusColor(b.status),true)}</div>;
              })}
            </div>)}
          </div>
        </div>
      </section>}
    </div>
  </main>;
}
