import { supabase } from './supabase';

export type SalonServiceRow = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  duration_minutes: number;
  price: number | string;
  is_active: boolean;
};

export type SalonStaffRow = {
  id: string;
  display_name: string;
  role_title: string | null;
  avatar_url: string | null;
  rating: number | string;
  is_active: boolean;
};

export type PublicSalonData = {
  services: SalonServiceRow[];
  staff: SalonStaffRow[];
};

export type PublicBookingInput = {
  salonSlug: string;
  staffId: string;
  serviceIds: string[];
  startsAt: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  notes?: string;
  paymentMethod?: 'pay_at_salon' | 'card' | 'apple_pay' | 'tabby' | 'tamara' | 'bank_transfer';
};

/**
 * Fetch only public storefront records. Customer records and bookings are never
 * queried from the browser storefront; booking creation goes through the
 * database's validated create_public_booking RPC.
 */
export async function fetchPublicSalonData(salonId: string): Promise<PublicSalonData> {
  if (!supabase) throw new Error('Supabase is not configured for this deployment.');

  const [servicesResult, staffResult] = await Promise.all([
    supabase
      .from('services')
      .select('id, name, description, category, duration_minutes, price, is_active')
      .eq('salon_id', salonId)
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('staff')
      .select('id, display_name, role_title, avatar_url, rating, is_active')
      .eq('salon_id', salonId)
      .eq('is_active', true)
      .order('display_name', { ascending: true }),
  ]);

  if (servicesResult.error) throw new Error(servicesResult.error.message);
  if (staffResult.error) throw new Error(staffResult.error.message);

  return {
    services: (servicesResult.data ?? []) as SalonServiceRow[],
    staff: (staffResult.data ?? []) as SalonStaffRow[],
  };
}

/** Server-side RPC validates salon, service assignment, opening hours and overlaps. */
export async function createPublicBooking(input: PublicBookingInput): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured for this deployment.');

  const { data, error } = await supabase.rpc('create_public_booking', {
    p_salon_slug: input.salonSlug,
    p_staff_id: input.staffId,
    p_service_ids: input.serviceIds,
    p_starts_at: input.startsAt,
    p_customer_name: input.customerName,
    p_customer_phone: input.customerPhone,
    p_customer_email: input.customerEmail ?? null,
    p_notes: input.notes ?? null,
    p_payment_method: input.paymentMethod ?? 'pay_at_salon',
  });

  if (error) throw new Error(error.message);
  if (typeof data !== 'string') throw new Error('Booking was not confirmed by the server.');
  return data;
}
