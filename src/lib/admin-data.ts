import { supabase } from './supabase';

export type ManagedService = {
  id: string;
  salon_id: string;
  name: string;
  description: string | null;
  category: string;
  duration_minutes: number;
  price: number;
  is_active: boolean;
  sort_order: number;
};

export type ManagedStaff = {
  id: string;
  salon_id: string;
  display_name: string;
  role_title: string | null;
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
    .select('id,salon_id,name,description,category,duration_minutes,price,is_active,sort_order')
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
    description: service.description ?? null,
    category: service.category,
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
    .select('id,salon_id,display_name,role_title,avatar_url,rating,is_active')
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
    role_title: staff.role_title ?? null,
    avatar_url: staff.avatar_url ?? null,
    rating: staff.rating ?? 5,
    is_active: staff.is_active ?? true,
  };
  const query = staff.id
    ? client().from('staff').update(payload).eq('id', staff.id).eq('salon_id', salonId)
    : client().from('staff').insert(payload);
  const { data, error } = await query.select('*').single();
  if (error) throw new Error(error.message);
  return data as ManagedStaff;
}

export async function setManagedStaffActive(salonId: string, id: string, isActive: boolean): Promise<void> {
  const { error } = await client().from('staff').update({ is_active: isActive }).eq('id', id).eq('salon_id', salonId);
  if (error) throw new Error(error.message);
}
