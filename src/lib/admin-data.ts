import { supabase } from './supabase';
import type { Booking, BookingStatus, PaymentMethod } from '../data';
import type { Settings } from '../brand';
import { ACCENT_HEX } from '../brand';

export type ManagedService = {
  id: string;
  salon_id: string;
  name: string;
  name_ar: string | null;
  description: string | null;
  description_ar: string | null;
  category: string;
  category_ar: string | null;
  duration_minutes: number;
  price: number;
  is_active: boolean;
  sort_order: number;
};

export type ManagedStaff = {
  id: string;
  salon_id: string;
  account_linked?: boolean;
  display_name: string;
  display_name_ar: string | null;
  role_title: string | null;
  role_title_ar: string | null;
  avatar_url: string | null;
  rating: number;
  is_active: boolean;
};

function client() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

/** Create the first owner account for a salon. Only succeeds while no membership exists. */
export async function claimSalonOwner(salonSlug: string, fullName: string): Promise<string> {
  const { data, error } = await client().rpc('claim_salon_owner', {
    p_salon_slug: salonSlug,
    p_full_name: fullName.trim(),
  });
  if (error) throw new Error(error.message);
  if (typeof data !== 'string') throw new Error('Owner setup was not confirmed.');
  return data;
}

export async function listManagedServices(salonId: string): Promise<ManagedService[]> {
  const { data, error } = await client()
    .from('services')
    .select('id,salon_id,name,name_ar,description,description_ar,category,category_ar,duration_minutes,price,is_active,sort_order')
    .eq('salon_id', salonId)
    .order('sort_order', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as ManagedService[];
}

export async function saveManagedService(
  salonId: string,
  service: Partial<ManagedService> & Pick<ManagedService, 'name' | 'category' | 'duration_minutes' | 'price'>,
): Promise<ManagedService> {
  const payload = {
    salon_id: salonId,
    name: service.name.trim(),
    name_ar: service.name_ar?.trim() || null,
    description: service.description ?? null,
    description_ar: service.description_ar ?? null,
    category: service.category,
    category_ar: service.category_ar?.trim() || null,
    duration_minutes: service.duration_minutes,
    price: service.price,
    is_active: service.is_active ?? true,
    sort_order: service.sort_order ?? 0,
  };
  const query = service.id
    ? client().from('services').update(payload).eq('id', service.id).eq('salon_id', salonId)
    : client().from('services').insert(payload);
  const { data, error } = await query.select('*').single();
  if (error) throw new Error(error.message);
  return data as ManagedService;
}

export async function setManagedServiceActive(salonId: string, id: string, isActive: boolean): Promise<void> {
  const { error } = await client().from('services').update({ is_active: isActive }).eq('id', id).eq('salon_id', salonId);
  if (error) throw new Error(error.message);
}

export async function listManagedStaff(salonId: string): Promise<ManagedStaff[]> {
  const { data, error } = await client()
    .from('staff')
    .select('id,salon_id,display_name,display_name_ar,role_title,role_title_ar,avatar_url,rating,is_active')
    .eq('salon_id', salonId)
    .order('display_name', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as ManagedStaff[];
}

export async function saveManagedStaff(
  salonId: string,
  staff: Partial<ManagedStaff> & Pick<ManagedStaff, 'display_name'>,
): Promise<ManagedStaff> {
  const payload = {
    salon_id: salonId,
    display_name: staff.display_name.trim(),
    display_name_ar: staff.display_name_ar?.trim() || null,
    role_title: staff.role_title ?? null,
    role_title_ar: staff.role_title_ar?.trim() || null,
    avatar_url: staff.avatar_url ?? null,
    rating: staff.rating ?? 5,
    is_active: staff.is_active ?? true,
  };
  const query = staff.id
    ? client().from('staff').update(payload).eq('id', staff.id).eq('salon_id', salonId)
    : client().from('staff').insert(payload);
  const { data, error } = await query.select('id,salon_id,display_name,display_name_ar,role_title,role_title_ar,avatar_url,rating,is_active').single();
  if (error) throw new Error(error.message);
  return { ...(data as Omit<ManagedStaff, 'account_linked'>), account_linked: false };
}

export async function uploadManagedStaffPhoto(salonId: string, staffId: string, file: File): Promise<string> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error('Please choose a PNG, JPG, or WebP image up to 5 MB.');
  }
  const db = client();
  const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${salonId}/staff/${staffId}/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await db.storage.from('salon-assets').upload(path, file, {
    contentType: file.type,
    cacheControl: '3600',
    upsert: false,
  });
  if (uploadError) throw new Error(uploadError.message);
  const photoUrl = db.storage.from('salon-assets').getPublicUrl(path).data.publicUrl;
  const { error: updateError } = await db.from('staff').update({ avatar_url: photoUrl })
    .eq('id', staffId).eq('salon_id', salonId);
  if (updateError) {
    await db.storage.from('salon-assets').remove([path]);
    throw new Error(updateError.message);
  }
  return photoUrl;
}

export async function setManagedStaffActive(salonId: string, id: string, isActive: boolean): Promise<void> {
  const { error } = await client().from('staff').update({ is_active: isActive }).eq('id', id).eq('salon_id', salonId);
  if (error) throw new Error(error.message);
}


function bookingStatusFromDb(status: string): BookingStatus {
  switch (status) {
    case 'in_service': return 'In Service';
    case 'completed': return 'Completed';
    case 'cancelled': return 'Cancelled';
    case 'no_show': return 'No-Show';
    default: return 'Confirmed';
  }
}

function dateTimeInZone(value: string, timeZone: string): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(value));
  const fields = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    date: fields.year + '-' + fields.month + '-' + fields.day,
    time: fields.hour + ':' + fields.minute,
  };
}

/** Owner/staff booking records are only returned through membership-protected RLS. */
export async function listManagedBookings(salonId: string): Promise<Booking[]> {
  const db = client();
  const [salonResult, bookingsResult] = await Promise.all([
    db.from('salons').select('timezone').eq('id', salonId).single(),
    db.from('bookings')
      .select('id,staff_id,starts_at,status,payment_status,payment_method,paid_at,subtotal,tax_amount,total,customer_name,customer_phone,customer_email,notes,source,created_at')
      .eq('salon_id', salonId).order('starts_at', { ascending: true }),
  ]);
  if (salonResult.error) throw new Error(salonResult.error.message);
  if (bookingsResult.error) throw new Error(bookingsResult.error.message);
  const rows = bookingsResult.data ?? [];
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);
  const staffIds = Array.from(new Set(rows.map((row) => row.staff_id).filter((id): id is string => Boolean(id))));
  const [linesResult, staffResult] = await Promise.all([
    db.from('booking_services').select('booking_id,service_id').in('booking_id', ids),
    staffIds.length
      ? db.from('staff').select('id,display_name,display_name_ar').eq('salon_id', salonId).in('id', staffIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (linesResult.error) throw new Error(linesResult.error.message);
  if (staffResult.error) throw new Error(staffResult.error.message);
  const lines = linesResult.data ?? [];
  const staffById = new Map((staffResult.data ?? []).map((person) => [person.id, person]));
  const timezone = salonResult.data.timezone as string;
  return rows.map((row) => {
    const when = dateTimeInZone(row.starts_at, timezone);
    return {
      id: row.id,
      serviceIds: lines.filter((line) => line.booking_id === row.id).map((line) => line.service_id),
      specialistId: row.staff_id,
      specialistName: row.staff_id ? staffById.get(row.staff_id)?.display_name ?? null : null,
      specialistNameAr: row.staff_id ? staffById.get(row.staff_id)?.display_name_ar ?? null : null,
      date: when.date,
      paymentDate: row.paid_at ? dateTimeInZone(row.paid_at, timezone).date : undefined,
      time: when.time,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      customerEmail: row.customer_email ?? '',
      notes: row.notes ?? undefined,
      status: bookingStatusFromDb(row.status),
      payment: row.payment_status === 'paid' ? 'Paid' : 'Unpaid',
      paymentMethod: row.payment_method === 'pay_at_salon' ? 'At Salon'
        : row.payment_method === 'cash' ? 'Cash'
        : row.payment_method === 'card' ? 'Card'
        : row.payment_method === 'visa' ? 'Visa'
        : row.payment_method === 'mastercard' ? 'Mastercard' : 'Online',
      source: row.source === 'walk_in' ? 'Walk-in' : 'Online',
      createdAt: new Date(row.created_at).getTime(),
      subtotal: Number(row.subtotal),
      taxAmount: Number(row.tax_amount),
      total: Number(row.total),
    } satisfies Booking;
  });
}


/** Booking rows this signed-in team member has already opened. RLS scopes results to auth.uid(). */
export async function listViewedManagedBookingIds(salonId: string): Promise<string[]> {
  const { data, error } = await client()
    .from('booking_new_views')
    .select('booking_id')
    .eq('salon_id', salonId);
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => row.booking_id as string);
}

/** Persist a read receipt for the current team member only. */
export async function markManagedBookingViewed(salonId: string, bookingId: string): Promise<void> {
  const db = client();
  const { data: { user }, error: userError } = await db.auth.getUser();
  if (userError) throw new Error(userError.message);
  if (!user) throw new Error('Please sign in again.');
  const { error } = await db.from('booking_new_views').upsert({
    salon_id: salonId,
    booking_id: bookingId,
    user_id: user.id,
    viewed_at: new Date().toISOString(),
  }, { onConflict: 'booking_id,user_id' });
  if (error) throw new Error(error.message);
}

export type StaffBooking = {
  id: string;
  specialistId: string;
  specialistName: string;
  specialistNameAr: string;
  specialistAvatarUrl: string | null;
  serviceNames: string[];
  serviceNamesAr: string[];
  date: string;
  time: string;
  endTime: string;
  customerName: string;
  status: BookingStatus;
  isOwnBooking: boolean;
};

/** Staff-only, minimal team-calendar data returned by a role-checked RPC. */
export async function listStaffTeamCalendar(salonId: string, day: string, timeZone: string): Promise<StaffBooking[]> {
  const { data, error } = await client().rpc('staff_team_calendar', {
    p_salon_id: salonId,
    p_day: day,
  });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row: {
    booking_id: string;
    starts_at: string;
    ends_at: string;
    booking_status: string;
    customer_name: string;
    specialist_id: string;
    specialist_name: string;
    specialist_name_ar: string | null;
    specialist_avatar_url: string | null;
    service_names: string | null;
    service_names_ar: string | null;
    is_own_booking: boolean;
  }) => {
    const starts = new Date(row.starts_at);
    const ends = new Date(row.ends_at);
    return {
      id: row.booking_id,
      specialistId: row.specialist_id,
      specialistName: row.specialist_name,
      specialistNameAr: row.specialist_name_ar ?? '',
      specialistAvatarUrl: row.specialist_avatar_url ?? null,
      serviceNames: row.service_names ? row.service_names.split(', ') : [],
      serviceNamesAr: row.service_names_ar ? row.service_names_ar.split(', ') : [],
      date: day,
      time: new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(starts),
      endTime: new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(ends),
      customerName: row.customer_name,
      status: bookingStatusFromDb(row.booking_status),
      isOwnBooking: row.is_own_booking,
    };
  });
}

export async function updateManagedBookingStatus(salonId: string, id: string, status: BookingStatus): Promise<void> {
  const dbStatus = status === 'In Service' ? 'in_service'
    : status === 'No-Show' ? 'no_show' : status.toLowerCase();
  const { data, error } = await client().from('bookings').update({ status: dbStatus }).eq('id', id).eq('salon_id', salonId).select('id').maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.id) throw new Error('Booking status was not updated. Check staff assignment and permissions.');
}

export async function updateManagedBookingPayment(
  salonId: string, id: string, paid: boolean, method: PaymentMethod,
): Promise<void> {
  const dbMethod = paid
    ? method === 'Visa' ? 'visa'
      : method === 'Mastercard' ? 'mastercard'
      : method === 'Cash' ? 'cash'
      : method === 'Card' || method === 'Online' ? 'card' : 'cash'
    : 'pay_at_salon';
  const { error } = await client().rpc('record_booking_payment', {
    p_salon_id: salonId, p_booking_id: id, p_paid: paid, p_method: dbMethod,
  });
  if (error) throw new Error(error.message);
}

/** Persist the salon's white-label profile and business preferences. */
export async function saveSalonSettings(salonId: string, settings: Settings): Promise<string | null> {
  const db = client();
  let logoUrl: string | null = settings.logoUrl.trim() || null;

  if (settings.logoDataUrl) {
    const response = await fetch(settings.logoDataUrl);
    if (!response.ok) throw new Error('Unable to read the selected logo image.');
    const blob = await response.blob();
    const extension = blob.type === 'image/svg+xml' ? 'svg'
      : blob.type === 'image/webp' ? 'webp'
      : blob.type === 'image/png' ? 'png' : 'jpg';
    const path = salonId + '/brand-logo.' + extension;
    const { error: uploadError } = await db.storage.from('salon-assets').upload(path, blob, {
      upsert: true, contentType: blob.type || 'image/jpeg', cacheControl: '3600',
    });
    if (uploadError) throw new Error(uploadError.message);
    logoUrl = db.storage.from('salon-assets').getPublicUrl(path).data.publicUrl;
  }

  const cityParts = settings.cityCountry.split(',').map((part) => part.trim()).filter(Boolean);
  const countryCandidate = cityParts.length > 1 ? cityParts[cityParts.length - 1].toUpperCase() : '';
  const allowedCountries = ['AE', 'SA', 'QA', 'KW', 'BH', 'OM'];
  const accentColor = settings.useCustomAccent ? settings.accentCustom : ACCENT_HEX[settings.accentPreset];
  const payload: Record<string, unknown> = {
    name: settings.salonName.trim(),
    name_ar: settings.salonNameAr?.trim() || null,
    tagline: settings.tagline.trim() || null,
    tagline_ar: settings.taglineAr?.trim() || null,
    logo_url: logoUrl,
    logo_size: settings.logoSize.toLowerCase(),
    accent_color: accentColor,
    custom_accent_enabled: settings.useCustomAccent,
    custom_accent_color: settings.useCustomAccent ? settings.accentCustom : null,
    phone: settings.phone.trim() || null,
    whatsapp: settings.whatsapp.trim() || null,
    email: settings.email.trim() || null,
    address: settings.address.trim() || null,
    city: (countryCandidate && allowedCountries.includes(countryCandidate) ? cityParts.slice(0, -1) : cityParts).join(', ') || null,
    instagram_handle: settings.instagram.trim() || null,
    currency: settings.currency,
    vat_enabled: settings.taxEnabled,
    vat_percent: settings.taxPercent,
    opening_time: settings.openTime,
    closing_time: settings.closeTime,
    pay_at_salon_enabled: settings.paySalon,
    card_enabled: settings.payCard,
    apple_pay_enabled: settings.payCard,
    tabby_enabled: settings.payInstallment,
    tamara_enabled: settings.payInstallment,
    bank_transfer_enabled: settings.payInstallment,
  };
  if (allowedCountries.includes(countryCandidate)) payload.country = countryCandidate;

  const { error } = await db.from('salons').update(payload).eq('id', salonId);
  if (error) throw new Error(error.message);
  return logoUrl;
}
