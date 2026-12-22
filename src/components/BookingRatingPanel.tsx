import { useState } from 'react';
import { Star } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n';

export function BookingRatingPanel({ bookingId, salonId, staffId, alreadyRated, onSaved }: { bookingId: string; salonId: string; staffId: string; alreadyRated: boolean; onSaved: () => void }) {
  const { t } = useI18n();
  const [salonRating, setSalonRating] = useState(0);
  const [staffRating, setStaffRating] = useState(0);
  const [review, setReview] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(alreadyRated);
  const [open, setOpen] = useState(false);

  const stars = (value: number, setValue: (value: number) => void, label: string) => (
    <div className="mt-2 flex items-center gap-1" role="group" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" aria-label={`${t('Rate')} ${n}`} onClick={() => setValue(n)} className="rounded-md p-1 text-gold-300 transition-transform hover:scale-110">
          <Star size={24} fill={n <= value ? 'currentColor' : 'none'} />
        </button>
      ))}
      <span className="ms-2 text-xs text-pearl-300">{value ? value + '/5' : t('Select a rating')}</span>
    </div>
  );

  const submit = async () => {
    if (!supabase || salonRating < 1 || staffRating < 1 || busy) return;
    setBusy(true);
    setError('');
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) {
        setError(t('Please sign in to submit a rating.'));
        return;
      }
      const { error: saveError } = await supabase.from('booking_ratings').insert({
        booking_id: bookingId, salon_id: salonId, staff_id: staffId,
        customer_id: auth.user.id, salon_rating: salonRating, staff_rating: staffRating,
        review: review.trim() || null,
      });
      if (saveError) {
        setError(saveError.code === '23505' ? t('You have already rated this visit.') : t('Unable to submit your rating.'));
        return;
      }
      setSaved(true);
      setOpen(false);
      onSaved();
    } catch {
      setError(t('Unable to submit your rating.'));
    } finally {
      setBusy(false);
    }
  };

  if (saved) return <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-4 text-xs text-emerald-300"><Star size={14} fill="currentColor"/>{t('Your review was submitted and is pending owner approval.')}</div>;
  return <div className="mt-4 border-t border-white/10 pt-4">
    {!open ? <button type="button" onClick={() => setOpen(true)} className="btn-ghost flex w-full items-center justify-center gap-2 py-3 text-sm"><Star size={15}/>{t('Rate this visit')}</button> : (
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-pearl-50">{t('Share your experience')}</h4>
        <div><p className="text-xs font-medium text-pearl-200">{t('Rate the salon')}</p>{stars(salonRating, setSalonRating, t('Rate the salon'))}</div>
        <div><p className="text-xs font-medium text-pearl-200">{t('Rate the specialist')}</p>{stars(staffRating, setStaffRating, t('Rate the specialist'))}</div>
        <label className="block"><span className="text-xs font-medium text-pearl-200">{t('Review (optional)')}</span><textarea value={review} onChange={(e) => setReview(e.target.value)} maxLength={1200} rows={3} className="field mt-2 w-full resize-y" placeholder={t('Tell us about your experience')}/></label>
        {error && <p role="alert" className="text-xs text-rose-200">{error}</p>}
        <div className="flex gap-2"><button type="button" disabled={busy || salonRating < 1 || staffRating < 1} onClick={() => void submit()} className="btn-gold flex-1 py-2.5 text-sm disabled:opacity-50">{busy ? t('Submitting…') : t('Submit rating')}</button><button type="button" onClick={() => setOpen(false)} className="btn-ghost px-4 py-2.5 text-sm">{t('Cancel')}</button></div>
      </div>
    )}
  </div>;
}
