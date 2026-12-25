import { useEffect, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, ImagePlus, Pencil, Trash2, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';

type GalleryCategory = 'interior' | 'work' | 'team' | 'ambience';
type GalleryItem = {
  id: string; salon_id: string; storage_path: string; image_url: string;
  category: GalleryCategory; title: string | null; title_ar: string | null;
  caption: string | null; caption_ar: string | null; is_active: boolean; sort_order: number;
};
const categories: GalleryCategory[] = ['interior', 'work', 'team', 'ambience'];

export function SalonGalleryShowcase({ salonId }: { salonId: string | null }) {
  const { t, isArabic, dir } = useI18n();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<GalleryItem | null>(null);
  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!salonId || !supabase) { setItems([]); setLoading(false); return; }
      const { data, error } = await supabase.from('salon_gallery')
        .select('id,salon_id,storage_path,image_url,category,title,title_ar,caption,caption_ar,is_active,sort_order')
        .eq('salon_id', salonId).eq('is_active', true).order('sort_order').order('created_at', { ascending: false });
      if (!active) return;
      if (!error) setItems((data ?? []) as GalleryItem[]);
      setLoading(false);
    };
    void load();
    return () => { active = false; };
  }, [salonId]);
  if (loading || items.length === 0) return null;
  const label = (category: GalleryCategory) => t(category === 'interior' ? 'Interior' : category === 'work' ? 'Our Work' : category === 'team' ? 'Our Team' : 'Ambience');
  return <section className="mx-auto max-w-7xl px-6 py-16 sm:py-20" dir={dir}>
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div><p className="micro-label text-gold-300">{t('A closer look')}</p><h2 className="mt-2 font-display text-4xl text-pearl-50">{t('Discover Our Salon')}</h2><p className="mt-2 max-w-xl text-sm text-pearl-300">{t('Explore our space, signature work and the details that make every visit special.')}</p></div>
    </div>
    <div className="grid auto-rows-[180px] grid-cols-2 gap-3 sm:auto-rows-[230px] sm:grid-cols-3 lg:grid-cols-4">
      {items.map((item, index) => <button key={item.id} type="button" onClick={() => setSelected(item)} className={`group relative overflow-hidden rounded-2xl bg-white/5 text-start ${index % 7 === 0 ? 'col-span-2 row-span-2' : ''}`}>
        <img src={item.image_url} alt={isArabic ? item.title_ar || item.title || label(item.category) : item.title || label(item.category)} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105"/>
        <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-80"/>
        <span className="absolute bottom-3 start-3 rounded-full border border-white/20 bg-black/35 px-3 py-1 text-[10px] font-medium text-white backdrop-blur">{label(item.category)}</span>
        {(item.title || item.title_ar) && <span className="absolute bottom-10 start-3 max-w-[85%] truncate text-sm font-semibold text-white">{isArabic ? item.title_ar || item.title : item.title}</span>}
      </button>)}
    </div>
    {selected && <div role="dialog" aria-modal="true" aria-label={t('Gallery image')} className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 p-4" onClick={() => setSelected(null)}>
      <button type="button" aria-label={t('Close')} onClick={() => setSelected(null)} className="absolute end-4 top-4 rounded-full border border-white/20 bg-black/40 p-2 text-white"><X size={20}/></button>
      <div className="max-h-[90vh] max-w-6xl" onClick={e => e.stopPropagation()}><img src={selected.image_url} alt={isArabic ? selected.title_ar || selected.title || '' : selected.title || ''} className="max-h-[78vh] max-w-full rounded-xl object-contain"/>{(selected.title || selected.caption || selected.title_ar || selected.caption_ar) && <div className="pt-3 text-center text-white"><p className="font-semibold">{isArabic ? selected.title_ar || selected.title : selected.title}</p><p className="mt-1 text-sm text-white/70">{isArabic ? selected.caption_ar || selected.caption : selected.caption}</p></div>}</div>
    </div>}
  </section>;
}

export function SalonGalleryManager({ salonId }: { salonId: string }) {
  const { t, isArabic, dir } = useI18n();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState<GalleryCategory>('interior');
  const [title, setTitle] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [caption, setCaption] = useState('');
  const [captionAr, setCaptionAr] = useState('');
  const [editing, setEditing] = useState<GalleryItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const db = supabase;
  const reload = async () => {
    if (!db) { setError(t('Supabase is not configured.')); setLoading(false); return; }
    setLoading(true);
    const { data, error: loadError } = await db.from('salon_gallery')
      .select('id,salon_id,storage_path,image_url,category,title,title_ar,caption,caption_ar,is_active,sort_order')
      .eq('salon_id', salonId).order('sort_order').order('created_at', { ascending: false });
    if (loadError) setError(loadError.message); else { setItems((data ?? []) as GalleryItem[]); setError(''); }
    setLoading(false);
  };
  useEffect(() => { void reload(); }, [salonId]);
  const upload = async (event: FormEvent) => {
    event.preventDefault();
    if (!db || !file) return;
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) { setError(t('Choose a JPG, PNG or WebP image up to 5 MB.')); return; }
    setBusy(true); setError('');
    const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${salonId}/gallery/${crypto.randomUUID()}.${extension}`;
    try {
      const { error: uploadError } = await db.storage.from('salon-gallery').upload(path, file, { contentType: file.type, cacheControl: '3600', upsert: false });
      if (uploadError) throw uploadError;
      const imageUrl = db.storage.from('salon-gallery').getPublicUrl(path).data.publicUrl;
      const { data: userData } = await db.auth.getUser();
      const { error: insertError } = await db.from('salon_gallery').insert({
        salon_id: salonId, storage_path: path, image_url: imageUrl, category,
        title: title.trim() || null, title_ar: titleAr.trim() || null,
        caption: caption.trim() || null, caption_ar: captionAr.trim() || null,
        sort_order: items.length, created_by: userData.user?.id ?? null,
      });
      if (insertError) { await db.storage.from('salon-gallery').remove([path]); throw insertError; }
      setFile(null); setTitle(''); setTitleAr(''); setCaption(''); setCaptionAr('');
      const input = document.getElementById('salon-gallery-file') as HTMLInputElement | null; if (input) input.value = '';
      await reload();
    } catch (e) { setError(e instanceof Error ? e.message : t('Unable to upload gallery photo.')); }
    finally { setBusy(false); }
  };
  const toggle = async (item: GalleryItem) => {
    if (!db) return; setBusy(true); setError('');
    const { error: updateError } = await db.from('salon_gallery').update({ is_active: !item.is_active, updated_at: new Date().toISOString() }).eq('id', item.id).eq('salon_id', salonId);
    if (updateError) setError(updateError.message); else await reload();
    setBusy(false);
  };
  const move = async (item: GalleryItem, direction: -1 | 1) => {
    if (!db) return;
    const ordered = [...items].sort((a,b) => a.sort_order - b.sort_order);
    const index = ordered.findIndex(x => x.id === item.id); const target = ordered[index + direction];
    if (!target) return;
    setBusy(true);
    const { error: updateError } = await db.from('salon_gallery').update({ sort_order: target.sort_order, updated_at: new Date().toISOString() }).eq('id', item.id).eq('salon_id', salonId);
    if (!updateError) await db.from('salon_gallery').update({ sort_order: item.sort_order, updated_at: new Date().toISOString() }).eq('id', target.id).eq('salon_id', salonId);
    else setError(updateError.message);
    await reload(); setBusy(false);
  };
  const saveDetails = async () => {
    if (!db || !editing) return;
    setBusy(true); setError('');
    const { error: saveError } = await db.from('salon_gallery').update({
      category: editing.category, title: editing.title?.trim() || null, title_ar: editing.title_ar?.trim() || null,
      caption: editing.caption?.trim() || null, caption_ar: editing.caption_ar?.trim() || null, updated_at: new Date().toISOString(),
    }).eq('id', editing.id).eq('salon_id', salonId);
    if (saveError) setError(saveError.message); else { setEditing(null); await reload(); }
    setBusy(false);
  };
  const remove = async (item: GalleryItem) => {
    if (!db || !window.confirm(t('Delete this gallery photo permanently?'))) return;
    setBusy(true); setError('');
    const { error: deleteError } = await db.from('salon_gallery').delete().eq('id', item.id).eq('salon_id', salonId);
    if (deleteError) setError(deleteError.message);
    else { const { error: storageError } = await db.storage.from('salon-gallery').remove([item.storage_path]); if (storageError) setError(storageError.message); await reload(); }
    setBusy(false);
  };
  const categoryLabel = (value: GalleryCategory) => t(value === 'interior' ? 'Interior' : value === 'work' ? 'Our Work' : value === 'team' ? 'Our Team' : 'Ambience');
  return <div className="space-y-5" dir={dir}>
    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm text-pearl-300">{items.length} {t('gallery photos')}</p><p className="mt-1 text-xs text-pearl-400">{t('Upload salon photos, add English and Arabic captions, and control what customers can see.')}</p></div></div>
    <form onSubmit={upload} className="glass rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2 text-pearl-50"><ImagePlus size={17} className="text-gold-300"/><h2 className="font-semibold">{t('Add Gallery Photo')}</h2></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="sm:col-span-2"><span className="micro-label mb-2 block">{t('Choose photo')}</span><input id="salon-gallery-file" required type="file" accept="image/png,image/jpeg,image/webp" className="field" onChange={e=>setFile(e.target.files?.[0]??null)}/><span className="mt-1 block text-[11px] text-pearl-400">{t('JPG, PNG or WebP · Max 5 MB')}</span></label>
        <label><span className="micro-label mb-2 block">{t('Gallery category')}</span><select className="field" value={category} onChange={e=>setCategory(e.target.value as GalleryCategory)}>{categories.map(c=><option key={c} value={c}>{categoryLabel(c)}</option>)}</select></label>
        <label><span className="micro-label mb-2 block">{t('Photo title (English)')}</span><input className="field" value={title} onChange={e=>setTitle(e.target.value)} /></label>
        <label><span className="micro-label mb-2 block">{t('Photo title (Arabic)')}</span><input dir="rtl" className="field" value={titleAr} onChange={e=>setTitleAr(e.target.value)} /></label>
        <label><span className="micro-label mb-2 block">{t('Caption (English)')}</span><textarea className="field min-h-20" value={caption} onChange={e=>setCaption(e.target.value)} /></label>
        <label><span className="micro-label mb-2 block">{t('Caption (Arabic)')}</span><textarea dir="rtl" className="field min-h-20" value={captionAr} onChange={e=>setCaptionAr(e.target.value)} /></label>
      </div>
      {error && <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-xs text-rose-200">{error}</p>}
      <button disabled={busy || !file} className="btn-gold flex items-center gap-2 px-5 py-2.5 text-sm"><ImagePlus size={14}/>{busy ? t('Please wait…') : t('Upload Photo')}</button>
    </form>
    {error && !loading && <p role="alert" className="text-xs text-rose-200">{error}</p>}
    {loading ? <p className="text-sm text-pearl-400">{t('Loading gallery…')}</p> : items.length === 0 ? <p className="glass rounded-xl p-6 text-center text-sm text-pearl-400">{t('No gallery photos yet. Upload your first salon photo.')}</p> :
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((item,index)=><article key={item.id} className="glass overflow-hidden rounded-2xl">
        <div className="relative aspect-[4/3] bg-black/20"><img src={item.image_url} alt={item.title || ''} className="h-full w-full object-cover"/><span className="absolute start-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[10px] text-white">{categoryLabel(item.category)}</span></div>
        <div className="space-y-3 p-4">
          {editing?.id === item.id ? <div className="space-y-2">
            <select className="field" value={editing.category} onChange={e=>setEditing({...editing,category:e.target.value as GalleryCategory})}>{categories.map(c=><option key={c} value={c}>{categoryLabel(c)}</option>)}</select>
            <input className="field" placeholder={t('Photo title (English)')} value={editing.title??''} onChange={e=>setEditing({...editing,title:e.target.value})}/>
            <input dir="rtl" className="field" placeholder={t('Photo title (Arabic)')} value={editing.title_ar??''} onChange={e=>setEditing({...editing,title_ar:e.target.value})}/>
            <textarea className="field min-h-16" placeholder={t('Caption (English)')} value={editing.caption??''} onChange={e=>setEditing({...editing,caption:e.target.value})}/>
            <textarea dir="rtl" className="field min-h-16" placeholder={t('Caption (Arabic)')} value={editing.caption_ar??''} onChange={e=>setEditing({...editing,caption_ar:e.target.value})}/>
            <div className="flex gap-2"><button type="button" disabled={busy} onClick={()=>void saveDetails()} className="btn-gold px-3 py-2 text-xs">{t('Save details')}</button><button type="button" onClick={()=>setEditing(null)} className="btn-ghost px-3 py-2 text-xs">{t('Cancel')}</button></div>
          </div> : <div>
            <p className="font-medium text-pearl-50">{isArabic ? item.title_ar || item.title || categoryLabel(item.category) : item.title || categoryLabel(item.category)}</p>
            <p className="mt-1 line-clamp-2 text-xs text-pearl-400">{isArabic ? item.caption_ar || item.caption : item.caption}</p>
          </div>}
          <div className="flex flex-wrap items-center justify-between gap-2"><span className={`text-xs ${item.is_active ? 'text-emerald-300' : 'text-pearl-400'}`}>{item.is_active ? t('Visible on website') : t('Hidden from website')}</span><div className="flex items-center gap-3">
            <button type="button" disabled={busy || index===0} onClick={()=>void move(item,-1)} aria-label={t('Move up')} className="text-pearl-300 hover:text-gold-300 disabled:opacity-30"><ArrowUp size={15}/></button>
            <button type="button" disabled={busy || index===items.length-1} onClick={()=>void move(item,1)} aria-label={t('Move down')} className="text-pearl-300 hover:text-gold-300 disabled:opacity-30"><ArrowDown size={15}/></button>
            <button type="button" disabled={busy} onClick={()=>setEditing({...item})} aria-label={t('Edit details')} className="text-pearl-300 hover:text-gold-300"><Pencil size={15}/></button>
            <button type="button" disabled={busy} onClick={()=>void toggle(item)} className="text-pearl-300 hover:text-gold-300">{item.is_active?<Eye size={15}/>:<EyeOff size={15}/>}</button>
            <button type="button" disabled={busy} onClick={()=>void remove(item)} aria-label={t('Delete')} className="text-rose-300 hover:text-rose-200"><Trash2 size={15}/></button>
          </div></div>
        </div>
      </article>)}</div>}
  </div>;
}
