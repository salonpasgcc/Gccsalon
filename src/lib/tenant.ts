import { supabase } from './supabase';

export type SalonTenant = {
  id: string;
  slug: string;
  name: string;
  name_ar: string | null;
  logo_url: string | null;
  accent_color: string;
  default_locale: 'en' | 'ar';
  currency: 'AED' | 'SAR' | 'QAR' | 'KWD' | 'BHD' | 'OMR' | 'USD';
  timezone: string;
};

const configuredSlug = (import.meta.env.VITE_SALON_SLUG as string | undefined)?.trim();

/** Resolves the salon for this dedicated deployment. RLS is still the security boundary. */
export async function resolveSalonTenant(): Promise<SalonTenant | null> {
  if (!supabase || !configuredSlug) return null;
  const { data, error } = await supabase
    .from('salons')
    .select('id, slug, name, name_ar, logo_url, accent_color, default_locale, currency, timezone')
    .eq('slug', configuredSlug)
    .eq('is_active', true)
    .maybeSingle();

  if (error) throw new Error(`Unable to load salon configuration: ${error.message}`);
  return data as SalonTenant | null;
}

export function getConfiguredSalonSlug(): string | null {
  return configuredSlug || null;
}
