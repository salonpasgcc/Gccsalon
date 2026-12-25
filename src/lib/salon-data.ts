import { supabase } from './supabase';
import type { Category, Service, Specialist } from '../data';

export type PublicSalonData = {
  services: Service[];
  staff: Specialist[];
};

type ServiceRecord = {
  id: string; name: string; name_ar: string | null; description: string | null; description_ar: string | null;
  category: string; category_ar: string | null; duration_minutes: number; price: number | string; is_active: boolean; sort_order: number;
};
type StaffRecord = {
  id: string; display_name: string; display_name_ar: string | null; role_title: string | null; role_title_ar: string | null;
  avatar_url: string | null; rating: number | string; is_active: boolean;
};
type AssignmentRecord = { staff_id: string; service_id: string };

const categoryNames: Category[] = ['Hair Studio', 'Spa & Massage', 'Nails', 'Facial & Glow'];
function asCategory(value: string): Category {
  return categoryNames.includes(value as Category) ? value as Category : 'Hair Studio';
}

/** Fetches live, public catalogue data for this salon. No customer or booking data is exposed. */
export async function fetchPublicSalonData(salonId: string): Promise<PublicSalonData> {
  if (!supabase) throw new Error('Supabase is not configured for this deployment.');

  const [servicesResult, staffResult, assignmentsResult] = await Promise.all([
    supabase.from('services')
      .select('id,name,name_ar,description,description_ar,category,category_ar,duration_minutes,price,is_active,sort_order')
      .eq('salon_id', salonId).eq('is_active', true).order('sort_order', { ascending: true }),
    supabase.from('staff')
      .select('id,display_name,display_name_ar,role_title,role_title_ar,avatar_url,rating,is_active')
      .eq('salon_id', salonId).eq('is_active', true).order('display_name', { ascending: true }),
    supabase.from('staff_services').select('staff_id,service_id').eq('salon_id', salonId),
  ]);

  if (servicesResult.error) throw new Error(servicesResult.error.message);
  if (staffResult.error) throw new Error(staffResult.error.message);
  if (assignmentsResult.error) throw new Error(assignmentsResult.error.message);

  const serviceRows = (servicesResult.data ?? []) as ServiceRecord[];
  const staffRows = (staffResult.data ?? []) as StaffRecord[];
  const assignments = (assignmentsResult.data ?? []) as AssignmentRecord[];
  const serviceById = new Map(serviceRows.map((service) => [service.id, service]));

  const services: Service[] = serviceRows.map((service) => ({
    id: service.id,
    name: service.name,
    description: service.description ?? '',
    category: asCategory(service.category),
    durationMin: service.duration_minutes,
    price: Number(service.price),
    active: service.is_active,
    nameAr: service.name_ar,
    descriptionAr: service.description_ar,
    categoryAr: service.category_ar,
  }));

  const staff: Specialist[] = staffRows.flatMap((person) => {
    const assigned = assignments
      .filter((assignment) => assignment.staff_id === person.id)
      .map((assignment) => serviceById.get(assignment.service_id))
      .filter((service): service is ServiceRecord => Boolean(service));
    // Only team members assigned to at least one active service belong in the public
    // specialist roster. Reception/cashier accounts without service assignments stay
    // available for internal operations but are not bookable service providers.
    if (assigned.length === 0) return [];
    return [{
      id: person.id,
      name: person.display_name,
      nameAr: person.display_name_ar,
      role: person.role_title ?? 'Specialist',
      roleAr: person.role_title_ar,
      rating: Number(person.rating),
      specialties: Array.from(new Set(assigned.map((service) => service.category))),
      onDuty: true,
      photo: person.avatar_url ?? '',
    }];
  });

  return { services, staff };
}

export type PublicAvailabilitySlot = { startsAt: string; staffId: string };

export async function fetchPublicAvailability(input: {
  salonSlug: string;
  serviceIds: string[];
  date: string;
  staffId: string | null;
}): Promise<PublicAvailabilitySlot[]> {
  const db = supabase;
  if (!db) throw new Error('Supabase is not configured for this deployment.');
  const { data, error } = await db.rpc('get_public_available_slots', {
    p_salon_slug: input.salonSlug,
    p_service_ids: input.serviceIds,
    p_date: input.date,
    p_staff_id: input.staffId,
  });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as { starts_at: string; staff_id: string }[];
  return rows.map((slot) => ({ startsAt: slot.starts_at, staffId: slot.staff_id }));
}

/** Creates a booking only through the database RPC; slot, staff and price checks happen server-side. */
export async function createPublicBooking(input: {
  salonSlug: string;
  staffId: string | null;
  fallbackStaffIds?: string[];
  serviceIds: string[];
  startsAt: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  notes?: string;
}): Promise<string> {
  const db = supabase;
  if (!db) throw new Error('Supabase is not configured for this deployment.');

  const attempt = async (staffId: string | null) => {
    const { data, error } = await db.rpc('create_public_booking', {
      p_salon_slug: input.salonSlug,
      p_staff_id: staffId,
      p_service_ids: input.serviceIds,
      p_starts_at: input.startsAt,
      p_customer_name: input.customerName,
      p_customer_phone: input.customerPhone,
      p_customer_email: input.customerEmail ?? null,
      p_notes: input.notes ?? null,
      p_payment_method: 'pay_at_salon',
    });
    if (error) throw new Error(error.message);
    if (typeof data !== 'string') throw new Error('Booking was not confirmed by the server.');
    return data;
  };

  if (input.staffId) return attempt(input.staffId);
  try {
    return await attempt(null);
  } catch (firstError) {
    const message = firstError instanceof Error ? firstError.message : '';
    if (!message.includes('Selected specialist is unavailable') && !message.includes('No specialist is available for this time')) {
      throw firstError;
    }
    let lastError = firstError;
    for (const candidateId of input.fallbackStaffIds ?? []) {
      try { return await attempt(candidateId); }
      catch (error) { lastError = error; }
    }
    throw lastError;
  }
}
