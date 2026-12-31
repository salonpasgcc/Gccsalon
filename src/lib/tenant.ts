import { supabase } from './supabase';

export type SalonTenant = {
  id: string;
  slug: string;
  name: string;
  name_ar: string | null;
  logo_url: string | null;
  accent_color: string;
  default_locale: 'en' | 'ar';
  currency: 'AED' | 'SAR' | 'QAR' | 'KWD' | 'BHD' | 'OMR' | 'PHP' | 'USD';
  timezone: string;
  tagline: string | null;
  tagline_ar: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  vat_enabled: boolean;
  vat_percent: number | string;
  opening_time: string;
  closing_time: string;
  instagram_handle: string | null;
  logo_size: 'small' | 'medium' | 'large';
  pay_at_salon_enabled: boolean;
  card_enabled: boolean;
  apple_pay_enabled: boolean;
  tabby_enabled: boolean;
  tamara_enabled: boolean;
  bank_transfer_enabled: boolean;
};

const configuredSlug = (import.meta.env.VITE_SALON_SLUG as string | undefined)?.trim();

/** Resolves the salon for this dedicated deployment. RLS is still the security boundary. */
export async function resolveSalonTenant(): Promise<SalonTenant | null> {
  if (!supabase || !configuredSlug) return null;
  const { data, error } = await supabase
    .from('salons')
    .select('id, slug, name, name_ar, tagline, tagline_ar, logo_url, accent_color, default_locale, currency, timezone, phone, whatsapp, email, address, city, country, vat_enabled, vat_percent, opening_time, closing_time, instagram_handle, logo_size, pay_at_salon_enabled, card_enabled, apple_pay_enabled, tabby_enabled, tamara_enabled, bank_transfer_enabled')
    .eq('slug', configuredSlug)
    .eq('is_active', true)
    .maybeSingle();

  if (error) throw new Error(`Unable to load salon configuration: ${error.message}`);
  return data as SalonTenant | null;
}

export function getConfiguredSalonSlug(): string | null {
  return configuredSlug || null;
}
