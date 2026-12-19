import { useRef, useState } from 'react';
import { saveSalonSettings } from '../lib/admin-data';
import {
  Image as ImageIcon, Link2, RotateCcw, Save, Trash2, Upload,
} from 'lucide-react';
import {
  ACCENT_HEX, AccentPreset, Settings, useBrand,
} from '../brand';
import { useStore } from '../store';

const PRESETS: AccentPreset[] = ['Champagne Gold', 'Rose Quartz', 'Emerald Luxe', 'Sapphire Ice'];
const CURRENCIES = ['AED', 'SAR', 'QAR', 'KWD', 'BHD', 'OMR', 'USD'] as const;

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

export function SettingsPanel({ salonId }: { salonId: string }) {
  const { settings, update, reset, logoSrc, logoPx, accent } = useBrand();
  const { toast } = useStore().toastApi;
  const fileRef = useRef<HTMLInputElement>(null);
  const [logoErr, setLogoErr] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const savedLogoUrl = await saveSalonSettings(salonId, settings);
      update({ logoUrl: savedLogoUrl ?? '', logoDataUrl: '' });
      toast('Settings saved to salon database');
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Unable to save salon settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const onFile = (f: File | undefined) => {
    setLogoErr('');
    if (!f) return;
    if (!['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'].includes(f.type)) {
      setLogoErr('Please use PNG, JPG, SVG or WebP.');
      return;
    }
    if (f.size > 1_500_000) {
      setLogoErr('Image too large (max 1.5 MB).');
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

  return (
    <div className="space-y-5">
      {/* LOGO */}
      <Section title="Logo">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-4">
            <div>
              <Lbl>Upload from device (PNG / JPG / SVG / WebP)</Lbl>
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
              <Lbl>Or paste a logo image URL</Lbl>
              <input {...input('logoUrl')} placeholder="https://…/logo.png" />
            </div>
            <div>
              <Lbl>Logo size</Lbl>
              <div className="grid grid-cols-3 overflow-hidden rounded-xl border border-white/10">
                {(['Small', 'Medium', 'Large'] as const).map((sz) => (
                  <button
                    key={sz}
                    onClick={() => update({ logoSize: sz })}
                    className={`px-3 py-2.5 text-xs font-medium transition-all ${
                      settings.logoSize === sz ? 'bg-gold-400 text-obsidian-900' : 'bg-white/5 text-pearl-300 hover:text-pearl-50'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={() => {
                update({ logoDataUrl: '', logoUrl: '' });
                toast('Logo removed — using text monogram', 'info');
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
              <Lbl>Live preview — dark header</Lbl>
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-obsidian-900 px-5 py-4">
                {hasLogo ? (
                  <img src={logoSrc} alt="Logo preview" style={{ height: logoPx, width: 'auto' }} className="rounded-lg object-contain" />
                ) : (
                  <span
                    style={{ height: logoPx, width: logoPx }}
                    className="flex items-center justify-center rounded-xl border border-gold-400/40 bg-gold-400/10 text-gold-300"
                  >
                    <span style={{ fontSize: logoPx * 0.4 }} className="font-display">
                      {settings.salonName.trim().charAt(0).toUpperCase() || 'L'}
                    </span>
                  </span>
                )}
                <span className="font-display text-lg text-pearl-50">{settings.salonName}</span>
              </div>
            </div>
            <div>
              <Lbl>Live preview — appointment pass</Lbl>
              <div className="rounded-2xl border border-gold-400/30 bg-gradient-to-br from-gold-400/10 to-transparent p-5">
                <div className="flex items-center gap-3">
                  {hasLogo ? (
                    <img src={logoSrc} alt="" style={{ height: logoPx * 0.6, width: 'auto' }} className="rounded object-contain" />
                  ) : (
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-gold-400/40 text-xs font-display text-gold-300">
                      {settings.salonName.trim().charAt(0).toUpperCase() || 'L'}
                    </span>
                  )}
                  <p className="micro-label text-gold-300">Digital Appointment Pass</p>
                </div>
                <p className="mt-2 font-display text-xl text-pearl-50">{settings.salonName}</p>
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
      <Section title="Salon Identity">
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <Lbl>Salon name (English)</Lbl>
            <input {...input('salonName')} />
          </label>
          <label>
            <Lbl>Salon name (Arabic)</Lbl>
            <input className="field" dir="rtl" value={settings.salonNameAr ?? ''} onChange={(e) => update({ salonNameAr: e.target.value })} />
          </label>
          <label>
            <Lbl>Tagline / subtitle (English)</Lbl>
            <input {...input('tagline')} />
          </label>
          <label>
            <Lbl>Tagline / subtitle (Arabic)</Lbl>
            <input className="field" dir="rtl" value={settings.taglineAr ?? ''} onChange={(e) => update({ taglineAr: e.target.value })} />
          </label>
        </div>
        <div className="mt-4">
          <Lbl>Accent theme preset</Lbl>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p}
                onClick={() => update({ accentPreset: p, useCustomAccent: false })}
                className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-all ${
                  !settings.useCustomAccent && settings.accentPreset === p
                    ? 'border-white/40 bg-white/10 text-pearl-50'
                    : 'border-white/10 bg-white/5 text-pearl-300 hover:text-pearl-50'
                }`}
              >
                <span className="h-3 w-3 rounded-full" style={{ background: ACCENT_HEX[p] }} />
                {p}
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-end gap-4">
            <label className="flex items-center gap-2 text-sm text-pearl-200">
              <input
                type="checkbox"
                checked={settings.useCustomAccent}
                onChange={(e) => update({ useCustomAccent: e.target.checked })}
                className="h-4 w-4 accent-gold-400"
              />
              Use custom brand color
            </label>
            <label>
              <Lbl>Custom hex</Lbl>
              <input
                type="color"
                value={settings.accentCustom}
                onChange={(e) => update({ accentCustom: e.target.value, useCustomAccent: true })}
                className="h-10 w-16 cursor-pointer rounded-lg border border-white/10 bg-transparent"
              />
            </label>
            <span className="pb-2 font-mono text-xs text-pearl-400">{accent.toUpperCase()}</span>
          </div>
        </div>
      </Section>

      {/* CONTACT */}
      <Section title="Contact, Location & Socials">
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <Lbl>Address</Lbl>
            <input {...input('address')} />
          </label>
          <label>
            <Lbl>City & country</Lbl>
            <input {...input('cityCountry')} />
          </label>
          <label>
            <Lbl>Phone number</Lbl>
            <input {...input('phone')} placeholder="+971 …" />
          </label>
          <label>
            <Lbl>WhatsApp number (with country code)</Lbl>
            <input {...input('whatsapp')} placeholder="9715xxxxxxxxx" />
          </label>
          <label>
            <Lbl>Email address</Lbl>
            <input {...input('email')} />
          </label>
          <label>
            <Lbl>Instagram handle</Lbl>
            <input {...input('instagram')} placeholder="@yoursalon" />
          </label>
        </div>
      </Section>

      {/* CURRENCY & TAX */}
      <Section title="Multi-Currency & VAT / Tax">
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <Lbl>Default currency</Lbl>
            <select
              className="field"
              value={settings.currency}
              onChange={(e) => update({ currency: e.target.value as Settings['currency'] })}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c} className="bg-obsidian-800">{c}</option>
              ))}
            </select>
          </label>
          <label>
            <Lbl>Tax / VAT percent (0 to disable)</Lbl>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min={0}
                max={100}
                className="field w-28"
                value={settings.taxPercent}
                onChange={(e) => update({ taxPercent: Math.max(0, Number(e.target.value) || 0), taxEnabled: (Number(e.target.value) || 0) > 0 })}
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
      <Section title="Business Hours & Accepted Payments">
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <Lbl>Opening time</Lbl>
            <input type="time" className="field" value={settings.openTime} onChange={(e) => update({ openTime: e.target.value })} />
          </label>
          <label>
            <Lbl>Closing time</Lbl>
            <input type="time" className="field" value={settings.closeTime} onChange={(e) => update({ closeTime: e.target.value })} />
          </label>
        </div>
        <div className="mt-4">
          <Lbl>Accepted payment methods</Lbl>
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
                {label}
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
          <Save size={15} /> {saving ? 'Saving…' : 'Save Settings'}
        </button>
        <button
          onClick={() => {
            reset();
            toast('Settings reset to defaults', 'info');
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
