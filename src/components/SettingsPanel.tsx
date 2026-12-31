import { useEffect, useRef, useState } from 'react';
import { saveSalonSettings } from '../lib/admin-data';
import {
  Image as ImageIcon, Link2, RotateCcw, Save, Trash2, Upload,
} from 'lucide-react';
import {
  Settings, useBrand,
} from '../brand';
import { useStore } from '../store';
import { useI18n } from '../i18n';
import { supabase } from '../lib/supabase';
import { KeyRound } from 'lucide-react';

const COUNTRY_CURRENCIES = [
  { code: 'AE', country: 'United Arab Emirates', currency: 'AED' },
  { code: 'SA', country: 'Saudi Arabia', currency: 'SAR' },
  { code: 'QA', country: 'Qatar', currency: 'QAR' },
  { code: 'KW', country: 'Kuwait', currency: 'KWD' },
  { code: 'BH', country: 'Bahrain', currency: 'BHD' },
  { code: 'OM', country: 'Oman', currency: 'OMR' },
  { code: 'PH', country: 'Philippines', currency: 'PHP' },
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl p-5">
      <p className="micro-label text-gold-300 mb-4">{title}</p>
      {children}
    </div>
  );
}

function Lbl({ children }: { children: React.ReactNode }) {
  return <span className="micro-label mb-2 block">{children}</span>;
}

export function SettingsPanel({ salonId, isOwner = false }: { salonId: string; isOwner?: boolean }) {
  const { settings, update, reset, logoSrc, logoPx } = useBrand();
  const { t, dir, isArabic } = useI18n();
  const { toast } = useStore().toastApi;
  const fileRef = useRef<HTMLInputElement>(null);
  const [logoErr, setLogoErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [passwordResetBusy, setPasswordResetBusy] = useState(false);
  const [passwordResetMessage, setPasswordResetMessage] = useState('');
  const [recoveryQuestion, setRecoveryQuestion] = useState('');
  const [recoveryAnswer, setRecoveryAnswer] = useState('');
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState('');

  useEffect(() => {
    if (!isOwner || !supabase) return;
    let active = true;
    void supabase.rpc('get_my_owner_recovery_question', { p_salon_id: salonId })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setRecoveryMessage(t('Unable to load the recovery question.'));
        else setRecoveryQuestion(typeof data === 'string' ? data : '');
      });
    return () => { active = false; };
  }, [isOwner, salonId, t]);

  const saveRecoveryQuestion = async () => {
    if (!supabase || recoveryBusy) return;
    if (recoveryQuestion.trim().length < 8 || recoveryAnswer.trim().length < 3) {
      setRecoveryMessage(t('Enter a question of at least 8 characters and an answer of at least 3 characters.'));
      return;
    }
    setRecoveryBusy(true);
    setRecoveryMessage('');
    try {
      const { error } = await supabase.rpc('save_owner_recovery_question', {
        p_salon_id: salonId,
        p_question: recoveryQuestion.trim(),
        p_answer: recoveryAnswer.trim(),
      });
      if (error) throw error;
      setRecoveryAnswer('');
      setRecoveryMessage(t('Owner recovery question saved. Your answer is stored securely and cannot be viewed here.'));
    } catch {
      setRecoveryMessage(t('Unable to save the owner recovery question.'));
    } finally {
      setRecoveryBusy(false);
    }
  };

  const save = async () => {
    if (!isOwner || saving) return;
    setSaving(true);
    try {
      const savedLogoUrl = await saveSalonSettings(salonId, settings);
      update({ logoUrl: savedLogoUrl ?? '', logoDataUrl: '' });
      toast(t('Settings saved to salon database'));
    } catch (error) {
      toast(error instanceof Error ? error.message : t('Unable to save salon settings.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const sendOwnerPasswordReset = async () => {
    if (!supabase || passwordResetBusy) return;
    setPasswordResetBusy(true);
    setPasswordResetMessage('');
    try {
      const { data, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      const ownerEmail = data.user?.email;
      if (!ownerEmail) throw new Error(t('Unable to identify the signed-in owner email.'));
      const { error } = await supabase.auth.resetPasswordForEmail(ownerEmail, {
        redirectTo: 'https://gccsalon.vercel.app',
      });
      if (error) throw error;
      setPasswordResetMessage(t('A secure password reset link has been sent to your owner email.'));
    } catch {
      setPasswordResetMessage(t('Unable to send the password reset email.'));
    } finally {
      setPasswordResetBusy(false);
    }
  };

  const onFile = (f: File | undefined) => {
    setLogoErr('');
    if (!f) return;
    if (!['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'].includes(f.type)) {
      setLogoErr(t('Please use PNG, JPG, SVG or WebP.'));
      return;
    }
    if (f.size > 1_500_000) {
      setLogoErr(t('Image too large (max 1.5 MB).'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => update({ logoDataUrl: String(reader.result), logoUrl: '' });
    reader.readAsDataURL(f);
  };

  const input = (key: keyof Settings, placeholder?: string) => ({
    className: 'field',
    value: settings[key] as string,
    placeholder,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      update({ [key]: e.target.value } as Partial<Settings>),
  });

  const hasLogo = !!logoSrc;
  const displaySalonName = isArabic ? (settings.salonNameAr?.trim() || settings.salonName) : settings.salonName;

  return (
    <div className="space-y-5" dir={dir}>
      {isOwner && (
        <Section title={t('Owner Account Security')}>
          <p className="mb-3 text-sm leading-6 text-pearl-300">{t('Send a secure password reset link to the email address currently signed in as the owner. The link expires according to your authentication settings.')}</p>
          <button type="button" onClick={() => void sendOwnerPasswordReset()} disabled={passwordResetBusy || !supabase} className="btn-ghost flex items-center gap-2 px-5 py-3 text-sm disabled:opacity-50">
            <KeyRound size={15} /> {passwordResetBusy ? t('Sending reset link…') : t('Reset Owner Password')}
          </button>
          {passwordResetMessage && <p role="status" className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3 text-xs leading-5 text-pearl-200">{passwordResetMessage}</p>}
          <div className="mt-5 border-t border-white/10 pt-5">
            <h3 className="mb-2 text-sm font-semibold text-pearl-100">{t('Owner Password Recovery Question')}</h3>
            <p className="mb-3 text-xs leading-5 text-pearl-400">{t('Create your own question and answer. If you forget your password, you must answer this question before setting a new password directly. The answer is stored as a secure hash and is never shown again.')}</p>
            <label className="mb-3 block">
              <Lbl>{t('Your recovery question')}</Lbl>
              <input className="field" value={recoveryQuestion} onChange={e => setRecoveryQuestion(e.target.value)} maxLength={200} placeholder={t('Example: What was the name of my first school?')} />
            </label>
            <label className="mb-3 block">
              <Lbl>{t('Recovery answer')}</Lbl>
              <input className="field" type="password" value={recoveryAnswer} onChange={e => setRecoveryAnswer(e.target.value)} maxLength={200} autoComplete="new-password" placeholder={t('Enter an answer (not displayed after saving)')} />
            </label>
            <button type="button" onClick={() => void saveRecoveryQuestion()} disabled={recoveryBusy || !supabase} className="btn-ghost px-5 py-3 text-sm disabled:opacity-50">
              {recoveryBusy ? t('Saving…') : t('Save Recovery Question')}
            </button>
            {recoveryMessage && <p role="status" className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3 text-xs leading-5 text-pearl-200">{recoveryMessage}</p>}
          </div>
        </Section>
      )}

      {/* LOGO */}
      <Section title={t('Logo')}>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-4">
            <div>
              <Lbl>{t('Upload from device (PNG / JPG / SVG / WebP)')}</Lbl>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/svg+xml,image/webp"
                className="hidden"
                onChange={(e) => onFile(e.target.files?.[0])}
              />
              <button onClick={() => fileRef.current?.click()} className="btn-ghost flex w-full items-center justify-center gap-2 py-3 text-sm">
                <Upload size={14} /> Choose image
              </button>
              {logoErr && <p className="mt-2 text-xs text-red-300">{logoErr}</p>}
            </div>
            <div>
              <Lbl>{t('Or paste a logo image URL')}</Lbl>
              <input {...input('logoUrl')} placeholder={t('Logo image URL')} />
            </div>
            <div>
              <Lbl>{t('Logo size')}</Lbl>
              <div className="grid grid-cols-3 overflow-hidden rounded-xl border border-white/10">
                {(['Small', 'Medium', 'Large'] as const).map((sz) => (
                  <button
                    key={sz}
                    onClick={() => update({ logoSize: sz })}
                    className={`px-3 py-2.5 text-xs font-medium transition-all ${
                      settings.logoSize === sz ? 'bg-gold-400 text-obsidian-900' : 'bg-white/5 text-pearl-300 hover:text-pearl-50'
                    }`}
                  >
                    {t(sz)}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={() => {
                update({ logoDataUrl: '', logoUrl: '' });
                toast(t('Logo removed — using text monogram'), 'info');
              }}
              disabled={!hasLogo}
              className="btn-ghost flex w-full items-center justify-center gap-2 py-3 text-sm"
            >
              <Trash2 size={14} /> Remove Logo / Use Text Monogram
            </button>
          </div>

          {/* Live logo preview: header + pass */}
          <div className="space-y-4">
            <div>
              <Lbl>{t('Live preview — dark header')}</Lbl>
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-obsidian-900 px-5 py-4">
                {hasLogo ? (
                  <img src={logoSrc} alt={t('Logo preview')} style={{ height: logoPx, width: 'auto' }} className="rounded-lg object-contain" />
                ) : (
                  <span
                    style={{ height: logoPx, width: logoPx }}
                    className="flex items-center justify-center rounded-xl border border-gold-400/40 bg-gold-400/10 text-gold-300"
                  >
                    <span style={{ fontSize: logoPx * 0.4 }} className="font-display">
                      {displaySalonName.trim().charAt(0).toUpperCase() || 'L'}
                    </span>
                  </span>
                )}
                <span className="font-display text-lg text-pearl-50">{displaySalonName}</span>
              </div>
            </div>
            <div>
              <Lbl>{t('Live preview — appointment pass')}</Lbl>
              <div className="rounded-2xl border border-gold-400/30 bg-gradient-to-br from-gold-400/10 to-transparent p-5">
                <div className="flex items-center gap-3">
                  {hasLogo ? (
                    <img src={logoSrc} alt="" style={{ height: logoPx * 0.6, width: 'auto' }} className="rounded object-contain" />
                  ) : (
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-gold-400/40 text-xs font-display text-gold-300">
                      {settings.salonName.trim().charAt(0).toUpperCase() || 'L'}
                    </span>
                  )}
                  <p className="micro-label text-gold-300">{t('Digital Appointment Pass')}</p>
                </div>
                <p className="mt-2 font-display text-xl text-pearl-50">{displaySalonName}</p>
              </div>
            </div>
            {!hasLogo && (
              <p className="flex items-center gap-2 text-xs text-pearl-400">
                <ImageIcon size={12} /> No logo set — the monogram is used everywhere.
              </p>
            )}
          </div>
        </div>
      </Section>

      {/* IDENTITY */}
      <Section title={t('Salon Identity')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <Lbl>{t('Salon name (English)')}</Lbl>
            <input {...input('salonName')} />
          </label>
          <label>
            <Lbl>{t('Salon name (Arabic)')}</Lbl>
            <input className="field" dir="rtl" value={settings.salonNameAr ?? ''} onChange={(e) => update({ salonNameAr: e.target.value })} />
          </label>
          <label>
            <Lbl>{t('Tagline / subtitle (English)')}</Lbl>
            <input {...input('tagline')} />
          </label>
          <label>
            <Lbl>{t('Tagline / subtitle (Arabic)')}</Lbl>
            <input className="field" dir="rtl" value={settings.taglineAr ?? ''} onChange={(e) => update({ taglineAr: e.target.value })} />
          </label>
        </div>

      </Section>

      {/* CONTACT */}
      <Section title={t('Contact, Location & Socials')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <Lbl>{t('Address')}</Lbl>
            <input {...input('address')} />
          </label>
          <label>
            <Lbl>{t('City & country')}</Lbl>
            <input {...input('cityCountry')} />
          </label>
          <label>
            <Lbl>{t('Phone number')}</Lbl>
            <input {...input('phone')} placeholder={t('+971 …')} />
          </label>
          <label>
            <Lbl>{t('WhatsApp number (with country code)')}</Lbl>
            <input {...input('whatsapp')} placeholder={t('9715xxxxxxxxx')} />
          </label>
          <label>
            <Lbl>{t('Email address')}</Lbl>
            <input {...input('email')} />
          </label>
          <label>
            <Lbl>{t('Instagram handle')}</Lbl>
            <input {...input('instagram')} placeholder={t('@yoursalon')} />
          </label>
        </div>
      </Section>

      {/* COUNTRY & CURRENCY: OWNER ONLY */}
      {isOwner && <Section title={t('Country & Currency')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <Lbl>{t('Operating country')}</Lbl>
            <select
              className="field"
              value={settings.countryCode}
              onChange={(e) => {
                const selected = COUNTRY_CURRENCIES.find((item) => item.code === e.target.value);
                if (selected) update({ countryCode: selected.code, currency: selected.currency });
              }}
            >
              {COUNTRY_CURRENCIES.map((item) => (
                <option key={item.code} value={item.code} className="bg-obsidian-800">{t(item.country)}</option>
              ))}
            </select>
          </label>
          <label>
            <Lbl>{t('Salon currency')}</Lbl>
            <input className="field" value={settings.currency} readOnly aria-readonly="true" />
          </label>
        </div>
        <p className="mt-3 text-xs text-pearl-400">{t('Currency is automatically selected from the operating country and applies across the salon.')}</p>
      </Section>}

      {/* TAX */}
      <Section title={t('VAT / Tax')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <Lbl>{t('Tax / VAT percent (0 to disable)')}</Lbl>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min={0}
                max={100}
                className="field w-28"
                value={settings.taxPercent}
                onChange={(e) => update({ taxPercent: Math.min(100, Math.max(0, Number(e.target.value) || 0)), taxEnabled: (Number(e.target.value) || 0) > 0 })}
              />
              <label className="flex items-center gap-2 text-sm text-pearl-200">
                <input
                  type="checkbox"
                  checked={settings.taxEnabled}
                  onChange={(e) => update({ taxEnabled: e.target.checked })}
                  className="h-4 w-4 accent-gold-400"
                />
                Apply tax
              </label>
            </div>
          </label>
        </div>
        <p className="mt-3 text-xs text-pearl-400">
          KWD, BHD and OMR prices show 3 decimals; others show 2. Tax applies automatically in the booking flow and on the pass.
        </p>
      </Section>

      {/* HOURS & PAYMENTS */}
      <Section title={t('Business Hours & Accepted Payments')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <Lbl>{t('Opening time')}</Lbl>
            <input type="time" className="field" value={settings.openTime} onChange={(e) => update({ openTime: e.target.value })} />
          </label>
          <label>
            <Lbl>{t('Closing time')}</Lbl>
            <input type="time" className="field" value={settings.closeTime} onChange={(e) => update({ closeTime: e.target.value })} />
          </label>
        </div>
        <div className="mt-4">
          <Lbl>{t('Accepted payment methods')}</Lbl>
          <div className="flex flex-wrap gap-4">
            {(
              [
                ['paySalon', 'Pay at Salon'],
                ['payCard', 'Card / Apple Pay'],
                ['payInstallment', 'Tabby / Tamara / Bank Transfer'],
              ] as [keyof Settings, string][]
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm text-pearl-200">
                <input
                  type="checkbox"
                  checked={Boolean(settings[key])}
                  onChange={(e) => update({ [key]: e.target.checked } as Partial<Settings>)}
                  className="h-4 w-4 accent-gold-400"
                />
                {t(label)}
              </label>
            ))}
          </div>
        </div>
      </Section>

      {/* ACTIONS */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => void save()}
          disabled={saving}
          className="btn-gold flex items-center gap-2 px-6 py-3 text-sm"
        >
          <Save size={15} /> {saving ? t('Saving…') : t('Save Settings')}
        </button>
        <button
          onClick={() => {
            reset();
            toast(t('Settings reset to defaults'), 'info');
          }}
          className="btn-ghost flex items-center gap-2 px-6 py-3 text-sm"
        >
          <RotateCcw size={15} /> Reset to Default
        </button>
      </div>
      <p className="flex items-center gap-2 text-xs text-pearl-400">
        <Link2 size={12} /> Changes preview live and apply across the entire app immediately.
      </p>
    </div>
  );
}
