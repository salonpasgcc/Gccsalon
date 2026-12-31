import { ReactNode, createContext, useContext, useEffect } from 'react';
import { useLocalStorage } from './hooks';
import { resolveSalonTenant } from './lib/tenant';

export type AccentPreset = 'Champagne Gold' | 'Rose Quartz' | 'Emerald Luxe' | 'Sapphire Ice';

export type Settings = {
  logoDataUrl: string;
  logoUrl: string;
  logoSize: 'Small' | 'Medium' | 'Large';
  salonName: string;
  salonNameAr?: string;
  tagline: string;
  taglineAr?: string;
  accentPreset: AccentPreset;
  accentCustom: string;
  useCustomAccent: boolean;
  address: string;
  cityCountry: string;
  phone: string;
  whatsapp: string;
  email: string;
  instagram: string;
  countryCode: 'AE' | 'SA' | 'QA' | 'KW' | 'BH' | 'OM' | 'PH';
  currency: 'AED' | 'SAR' | 'QAR' | 'KWD' | 'BHD' | 'OMR' | 'PHP' | 'USD';
  taxPercent: number;
  taxEnabled: boolean;
  openTime: string;
  closeTime: string;
  paySalon: boolean;
  payCard: boolean;
  payInstallment: boolean;
};

export const ACCENT_HEX: Record<AccentPreset, string> = {
  'Champagne Gold': '#D4AF37',
  'Rose Quartz': '#E0A3A3',
  'Emerald Luxe': '#3FB98F',
  'Sapphire Ice': '#6FA8DC',
};

export const DEFAULT_SETTINGS: Settings = {
  logoDataUrl: '',
  logoUrl: '',
  logoSize: 'Medium',
  salonName: 'LUMIÈRE Atelier',
  tagline: 'Where beauty is sculpted, not rushed.',
  accentPreset: 'Champagne Gold',
  accentCustom: '#D4AF37',
  useCustomAccent: false,
  address: '128 Rue de Lumière, Suite 400',
  cityCountry: 'Downtown Atelier District',
  phone: '+1 555 000 0000',
  whatsapp: '',
  email: 'hello@lumiere-atelier.com',
  instagram: '@lumiere.atelier',
  countryCode: 'AE',
  currency: 'AED',
  taxPercent: 0,
  taxEnabled: false,
  openTime: '09:00',
  closeTime: '19:00',
  paySalon: true,
  payCard: true,
  payInstallment: false,
};

export function accentHex(s: Settings): string {
  return s.useCustomAccent ? s.accentCustom : ACCENT_HEX[s.accentPreset];
}

export const CURRENCY_INFO: Record<Settings['currency'], { symbol: string; decimals: number }> = {
  AED: { symbol: 'AED', decimals: 2 },
  SAR: { symbol: 'SAR', decimals: 2 },
  QAR: { symbol: 'QAR', decimals: 2 },
  KWD: { symbol: 'KWD', decimals: 3 },
  BHD: { symbol: 'BHD', decimals: 3 },
  OMR: { symbol: 'OMR', decimals: 3 },
  PHP: { symbol: '₱', decimals: 2 },
  USD: { symbol: '$', decimals: 2 },
};

export function formatMoney(amount: number, currency: Settings['currency']): string {
  const { symbol, decimals } = CURRENCY_INFO[currency];
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return symbol === '$' ? `$${formatted}` : `${symbol} ${formatted}`;
}

export function withTax(amount: number, s: Settings): number {
  return s.taxEnabled ? amount * (1 + s.taxPercent / 100) : amount;
}

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}

type BrandCtx = {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
  logoSrc: string;
  logoPx: number;
  accent: string;
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
};

const Ctx = createContext<BrandCtx | null>(null);

export function hexToRgb(hex: string): [number, number, number] {
  const m = hex.replace('#', '');
  const v = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  const n = parseInt(v || 'd4af37', 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const LOGO_SIZES = { Small: 36, Medium: 48, Large: 64 };

export function BrandProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useLocalStorage<Settings>('lumiere.settings.v1', () => DEFAULT_SETTINGS);
  const [theme, setTheme] = useLocalStorage<'dark' | 'light'>('salonpas.theme.v1', () => 'dark');

  useEffect(() => {
    let active = true;
    void resolveSalonTenant().then((tenant) => {
      if (!tenant || !active) return;
      const preset = (Object.keys(ACCENT_HEX) as AccentPreset[])
        .find((key) => ACCENT_HEX[key].toLowerCase() === tenant.accent_color.toLowerCase());
      setSettings((previous) => ({
        ...previous,
        salonName: tenant.name,
        salonNameAr: tenant.name_ar ?? '',
        tagline: tenant.tagline ?? previous.tagline,
        taglineAr: tenant.tagline_ar ?? '',
        logoDataUrl: '',
        logoUrl: tenant.logo_url ?? '',
        logoSize: tenant.logo_size === 'small' ? 'Small' : tenant.logo_size === 'large' ? 'Large' : 'Medium',
        accentPreset: preset ?? 'Champagne Gold',
        accentCustom: tenant.accent_color,
        useCustomAccent: !preset,
        address: tenant.address ?? '',
        cityCountry: tenant.city ?? '',
        phone: tenant.phone ?? '',
        whatsapp: tenant.whatsapp ?? '',
        email: tenant.email ?? '',
        instagram: tenant.instagram_handle ?? '',
        countryCode: (tenant.country ?? 'AE') as Settings['countryCode'],
        currency: tenant.currency,
        taxEnabled: tenant.vat_enabled,
        taxPercent: Number(tenant.vat_percent),
        openTime: tenant.opening_time.slice(0, 5),
        closeTime: tenant.closing_time.slice(0, 5),
        paySalon: tenant.pay_at_salon_enabled,
        payCard: tenant.card_enabled || tenant.apple_pay_enabled,
        payInstallment: tenant.tabby_enabled || tenant.tamara_enabled || tenant.bank_transfer_enabled,
      }));
    }).catch(() => { /* Preserve local preview settings if tenant data cannot load. */ });
    return () => { active = false; };
  }, [setSettings]);

  const update = (patch: Partial<Settings>) => setSettings((prev) => ({ ...prev, ...patch }));

  const reset = () => setSettings({ ...DEFAULT_SETTINGS });

  const logoSrc = settings.logoDataUrl || settings.logoUrl;
  const logoPx = LOGO_SIZES[settings.logoSize];
  const accent = accentHex(settings);

  useEffect(() => {
    document.title = `${settings.salonName} — Salon & Spa`;
  }, [settings.salonName]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    const [r, g, b] = hexToRgb(accent);
    const root = document.documentElement;
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
  }, [accent]);

  return (
    <Ctx.Provider value={{ settings, update, reset, logoSrc, logoPx, accent, theme, setTheme }}>
      {children}
    </Ctx.Provider>
  );
}

export function useBrand(): BrandCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useBrand must be used within BrandProvider');
  return c;
}
, decimals: 2 },
};

export function formatMoney(amount: number, currency: Settings['currency']): string {
  const { symbol, decimals } = CURRENCY_INFO[currency];
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return symbol === '$' ? `$${formatted}` : `${symbol} ${formatted}`;
}

export function withTax(amount: number, s: Settings): number {
  return s.taxEnabled ? amount * (1 + s.taxPercent / 100) : amount;
}

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}

type BrandCtx = {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
  logoSrc: string;
  logoPx: number;
  accent: string;
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
};

const Ctx = createContext<BrandCtx | null>(null);

export function hexToRgb(hex: string): [number, number, number] {
  const m = hex.replace('#', '');
  const v = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  const n = parseInt(v || 'd4af37', 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const LOGO_SIZES = { Small: 36, Medium: 48, Large: 64 };

export function BrandProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useLocalStorage<Settings>('lumiere.settings.v1', () => DEFAULT_SETTINGS);
  const [theme, setTheme] = useLocalStorage<'dark' | 'light'>('salonpas.theme.v1', () => 'dark');

  useEffect(() => {
    let active = true;
    void resolveSalonTenant().then((tenant) => {
      if (!tenant || !active) return;
      const preset = (Object.keys(ACCENT_HEX) as AccentPreset[])
        .find((key) => ACCENT_HEX[key].toLowerCase() === tenant.accent_color.toLowerCase());
      setSettings((previous) => ({
        ...previous,
        salonName: tenant.name,
        salonNameAr: tenant.name_ar ?? '',
        tagline: tenant.tagline ?? previous.tagline,
        taglineAr: tenant.tagline_ar ?? '',
        logoDataUrl: '',
        logoUrl: tenant.logo_url ?? '',
        logoSize: tenant.logo_size === 'small' ? 'Small' : tenant.logo_size === 'large' ? 'Large' : 'Medium',
        accentPreset: preset ?? 'Champagne Gold',
        accentCustom: tenant.accent_color,
        useCustomAccent: !preset,
        address: tenant.address ?? '',
        cityCountry: [tenant.city, tenant.country].filter(Boolean).join(', '),
        phone: tenant.phone ?? '',
        whatsapp: tenant.whatsapp ?? '',
        email: tenant.email ?? '',
        instagram: tenant.instagram_handle ?? '',
        currency: tenant.currency,
        taxEnabled: tenant.vat_enabled,
        taxPercent: Number(tenant.vat_percent),
        openTime: tenant.opening_time.slice(0, 5),
        closeTime: tenant.closing_time.slice(0, 5),
        paySalon: tenant.pay_at_salon_enabled,
        payCard: tenant.card_enabled || tenant.apple_pay_enabled,
        payInstallment: tenant.tabby_enabled || tenant.tamara_enabled || tenant.bank_transfer_enabled,
      }));
    }).catch(() => { /* Preserve local preview settings if tenant data cannot load. */ });
    return () => { active = false; };
  }, [setSettings]);

  const update = (patch: Partial<Settings>) => setSettings((prev) => ({ ...prev, ...patch }));

  const reset = () => setSettings({ ...DEFAULT_SETTINGS });

  const logoSrc = settings.logoDataUrl || settings.logoUrl;
  const logoPx = LOGO_SIZES[settings.logoSize];
  const accent = accentHex(settings);

  useEffect(() => {
    document.title = `${settings.salonName} — Salon & Spa`;
  }, [settings.salonName]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    const [r, g, b] = hexToRgb(accent);
    const root = document.documentElement;
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
  }, [accent]);

  return (
    <Ctx.Provider value={{ settings, update, reset, logoSrc, logoPx, accent, theme, setTheme }}>
      {children}
    </Ctx.Provider>
  );
}

export function useBrand(): BrandCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useBrand must be used within BrandProvider');
  return c;
}
, decimals: 2 },
};

export function formatMoney(amount: number, currency: Settings['currency']): string {
  const { symbol, decimals } = CURRENCY_INFO[currency];
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return symbol === '$' ? `$${formatted}` : `${symbol} ${formatted}`;
}

export function withTax(amount: number, s: Settings): number {
  return s.taxEnabled ? amount * (1 + s.taxPercent / 100) : amount;
}

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}

type BrandCtx = {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
  logoSrc: string;
  logoPx: number;
  accent: string;
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
};

const Ctx = createContext<BrandCtx | null>(null);

export function hexToRgb(hex: string): [number, number, number] {
  const m = hex.replace('#', '');
  const v = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  const n = parseInt(v || 'd4af37', 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const LOGO_SIZES = { Small: 36, Medium: 48, Large: 64 };

export function BrandProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useLocalStorage<Settings>('lumiere.settings.v1', () => DEFAULT_SETTINGS);
  const [theme, setTheme] = useLocalStorage<'dark' | 'light'>('salonpas.theme.v1', () => 'dark');

  useEffect(() => {
    let active = true;
    void resolveSalonTenant().then((tenant) => {
      if (!tenant || !active) return;
      const preset = (Object.keys(ACCENT_HEX) as AccentPreset[])
        .find((key) => ACCENT_HEX[key].toLowerCase() === tenant.accent_color.toLowerCase());
      setSettings((previous) => ({
        ...previous,
        salonName: tenant.name,
        salonNameAr: tenant.name_ar ?? '',
        tagline: tenant.tagline ?? previous.tagline,
        taglineAr: tenant.tagline_ar ?? '',
        logoDataUrl: '',
        logoUrl: tenant.logo_url ?? '',
        logoSize: tenant.logo_size === 'small' ? 'Small' : tenant.logo_size === 'large' ? 'Large' : 'Medium',
        accentPreset: preset ?? 'Champagne Gold',
        accentCustom: tenant.accent_color,
        useCustomAccent: !preset,
        address: tenant.address ?? '',
        cityCountry: tenant.city ?? '',
        phone: tenant.phone ?? '',
        whatsapp: tenant.whatsapp ?? '',
        email: tenant.email ?? '',
        instagram: tenant.instagram_handle ?? '',
        countryCode: (tenant.country ?? 'AE') as Settings['countryCode'],
        currency: tenant.currency,
        taxEnabled: tenant.vat_enabled,
        taxPercent: Number(tenant.vat_percent),
        openTime: tenant.opening_time.slice(0, 5),
        closeTime: tenant.closing_time.slice(0, 5),
        paySalon: tenant.pay_at_salon_enabled,
        payCard: tenant.card_enabled || tenant.apple_pay_enabled,
        payInstallment: tenant.tabby_enabled || tenant.tamara_enabled || tenant.bank_transfer_enabled,
      }));
    }).catch(() => { /* Preserve local preview settings if tenant data cannot load. */ });
    return () => { active = false; };
  }, [setSettings]);

  const update = (patch: Partial<Settings>) => setSettings((prev) => ({ ...prev, ...patch }));

  const reset = () => setSettings({ ...DEFAULT_SETTINGS });

  const logoSrc = settings.logoDataUrl || settings.logoUrl;
  const logoPx = LOGO_SIZES[settings.logoSize];
  const accent = accentHex(settings);

  useEffect(() => {
    document.title = `${settings.salonName} — Salon & Spa`;
  }, [settings.salonName]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    const [r, g, b] = hexToRgb(accent);
    const root = document.documentElement;
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
  }, [accent]);

  return (
    <Ctx.Provider value={{ settings, update, reset, logoSrc, logoPx, accent, theme, setTheme }}>
      {children}
    </Ctx.Provider>
  );
}

export function useBrand(): BrandCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useBrand must be used within BrandProvider');
  return c;
}
, decimals: 2 },
};

export function formatMoney(amount: number, currency: Settings['currency']): string {
  const { symbol, decimals } = CURRENCY_INFO[currency];
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return symbol === '$' ? `$${formatted}` : `${symbol} ${formatted}`;
}

export function withTax(amount: number, s: Settings): number {
  return s.taxEnabled ? amount * (1 + s.taxPercent / 100) : amount;
}

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}

type BrandCtx = {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
  logoSrc: string;
  logoPx: number;
  accent: string;
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
};

const Ctx = createContext<BrandCtx | null>(null);

export function hexToRgb(hex: string): [number, number, number] {
  const m = hex.replace('#', '');
  const v = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  const n = parseInt(v || 'd4af37', 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const LOGO_SIZES = { Small: 36, Medium: 48, Large: 64 };

export function BrandProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useLocalStorage<Settings>('lumiere.settings.v1', () => DEFAULT_SETTINGS);
  const [theme, setTheme] = useLocalStorage<'dark' | 'light'>('salonpas.theme.v1', () => 'dark');

  useEffect(() => {
    let active = true;
    void resolveSalonTenant().then((tenant) => {
      if (!tenant || !active) return;
      const preset = (Object.keys(ACCENT_HEX) as AccentPreset[])
        .find((key) => ACCENT_HEX[key].toLowerCase() === tenant.accent_color.toLowerCase());
      setSettings((previous) => ({
        ...previous,
        salonName: tenant.name,
        salonNameAr: tenant.name_ar ?? '',
        tagline: tenant.tagline ?? previous.tagline,
        taglineAr: tenant.tagline_ar ?? '',
        logoDataUrl: '',
        logoUrl: tenant.logo_url ?? '',
        logoSize: tenant.logo_size === 'small' ? 'Small' : tenant.logo_size === 'large' ? 'Large' : 'Medium',
        accentPreset: preset ?? 'Champagne Gold',
        accentCustom: tenant.accent_color,
        useCustomAccent: !preset,
        address: tenant.address ?? '',
        cityCountry: [tenant.city, tenant.country].filter(Boolean).join(', '),
        phone: tenant.phone ?? '',
        whatsapp: tenant.whatsapp ?? '',
        email: tenant.email ?? '',
        instagram: tenant.instagram_handle ?? '',
        currency: tenant.currency,
        taxEnabled: tenant.vat_enabled,
        taxPercent: Number(tenant.vat_percent),
        openTime: tenant.opening_time.slice(0, 5),
        closeTime: tenant.closing_time.slice(0, 5),
        paySalon: tenant.pay_at_salon_enabled,
        payCard: tenant.card_enabled || tenant.apple_pay_enabled,
        payInstallment: tenant.tabby_enabled || tenant.tamara_enabled || tenant.bank_transfer_enabled,
      }));
    }).catch(() => { /* Preserve local preview settings if tenant data cannot load. */ });
    return () => { active = false; };
  }, [setSettings]);

  const update = (patch: Partial<Settings>) => setSettings((prev) => ({ ...prev, ...patch }));

  const reset = () => setSettings({ ...DEFAULT_SETTINGS });

  const logoSrc = settings.logoDataUrl || settings.logoUrl;
  const logoPx = LOGO_SIZES[settings.logoSize];
  const accent = accentHex(settings);

  useEffect(() => {
    document.title = `${settings.salonName} — Salon & Spa`;
  }, [settings.salonName]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    const [r, g, b] = hexToRgb(accent);
    const root = document.documentElement;
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
  }, [accent]);

  return (
    <Ctx.Provider value={{ settings, update, reset, logoSrc, logoPx, accent, theme, setTheme }}>
      {children}
    </Ctx.Provider>
  );
}

export function useBrand(): BrandCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useBrand must be used within BrandProvider');
  return c;
}
