import { CURRENCY_INFO } from './brand';

export type Category = 'Hair Studio' | 'Spa & Massage' | 'Nails' | 'Facial & Glow';

export type Service = {
  id: string;
  name: string;
  description: string;
  category: Category;
  durationMin: number;
  price: number;
  active: boolean;
  nameAr?: string | null;
  descriptionAr?: string | null;
  categoryAr?: string | null;
};

export type Specialist = {
  id: string;
  name: string;
  role: string;
  rating: number;
  specialties: string[];
  onDuty: boolean;
  photo: string;
  nameAr?: string | null;
  roleAr?: string | null;
};

export type BookingStatus = 'Confirmed' | 'In Service' | 'Completed' | 'Cancelled' | 'No-Show';
export type PaymentStatus = 'Paid' | 'Unpaid';
export type PaymentMethod = 'Online' | 'At Salon' | 'Cash' | 'Card' | 'Visa' | 'Mastercard';

export type Booking = {
  id: string;
  serviceIds: string[];
  specialistId: string;
  specialistName?: string | null;
  specialistNameAr?: string | null;
  date: string; // YYYY-MM-DD
  paymentDate?: string; // YYYY-MM-DD in the salon timezone
  time: string; // HH:MM
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  notes?: string;
  status: BookingStatus;
  payment: PaymentStatus;
  paymentMethod: PaymentMethod;
  source: 'Online' | 'Walk-in';
  createdAt: number;
  subtotal?: number;
  taxAmount?: number;
  total?: number;
};

export const HERO_IMAGE =
  'https://images.pexels.com/photos/7195803/pexels-photo-7195803.jpeg?auto=compress&cs=tinysrgb&w=1600';
export const SALON_IMAGES = [
  'https://images.pexels.com/photos/13068377/pexels-photo-13068377.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/9146371/pexels-photo-9146371.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/361754/pexels-photo-361754.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/7514862/pexels-photo-7514862.jpeg?auto=compress&cs=tinysrgb&w=1200',
];

export const CATEGORIES: Category[] = ['Hair Studio', 'Spa & Massage', 'Nails', 'Facial & Glow'];

export const SERVICES: Service[] = [
  { id: 'svc-01', name: 'Signature Precision Cut', description: 'Architectural cut tailored to face shape, finished with a blow-dry ritual.', category: 'Hair Studio', durationMin: 60, price: 95, active: true },
  { id: 'svc-02', name: 'Lumière Balayage', description: 'Hand-painted dimensional color with a custom gloss seal.', category: 'Hair Studio', durationMin: 150, price: 240, active: true },
  { id: 'svc-03', name: 'Silk Press & Shine', description: 'Thermal smoothing treatment for mirror-like shine.', category: 'Hair Studio', durationMin: 75, price: 130, active: true },
  { id: 'svc-04', name: 'Deep Tissue Massage', description: 'Targeted pressure therapy to release chronic tension.', category: 'Spa & Massage', durationMin: 90, price: 165, active: true },
  { id: 'svc-05', name: 'Hot Stone Ritual', description: 'Warm basalt stones melt stress along the spine.', category: 'Spa & Massage', durationMin: 80, price: 175, active: true },
  { id: 'svc-06', name: 'Aroma Swedish Escape', description: 'Flowing strokes with bespoke essential-oil blends.', category: 'Spa & Massage', durationMin: 60, price: 120, active: true },
  { id: 'svc-07', name: 'Gel Manicure Couture', description: 'Chip-resistant gel color sculpted to perfection.', category: 'Nails', durationMin: 45, price: 65, active: true },
  { id: 'svc-08', name: 'Luxury Spa Pedicure', description: 'Soak, exfoliation, massage, and flawless polish.', category: 'Nails', durationMin: 60, price: 85, active: true },
  { id: 'svc-09', name: 'Nail Art Atelier', description: 'Hand-painted miniatures or chrome and foil finishes.', category: 'Nails', durationMin: 30, price: 55, active: true },
  { id: 'svc-10', name: '24K Gold Radiance Facial', description: 'Gold-infused serum with lifting massage and mask.', category: 'Facial & Glow', durationMin: 75, price: 195, active: true },
  { id: 'svc-11', name: 'Hydra Glow Resurfacing', description: 'Gentle resurfacing with hyaluronic infusion.', category: 'Facial & Glow', durationMin: 60, price: 155, active: true },
  { id: 'svc-12', name: 'Bridal Glow Ensemble', description: 'Full pre-event glow: facial, peel, and brow shaping.', category: 'Facial & Glow', durationMin: 120, price: 320, active: true },
  { id: 'svc-13', name: 'Express Blowout Bar', description: 'Fast, voluminous blowout with thermal protection.', category: 'Hair Studio', durationMin: 40, price: 60, active: false },
];

export const SPECIALISTS: Specialist[] = [
  {
    id: 'stf-01',
    name: 'Isabelle Marchand',
    role: 'Master Colorist',
    rating: 4.9,
    specialties: ['Balayage', 'Color Correction', 'Editorial'],
    onDuty: true,
    photo: 'https://images.pexels.com/photos/3993458/pexels-photo-3993458.jpeg?auto=compress&cs=tinysrgb&w=800',
  },
  {
    id: 'stf-02',
    name: 'Marcus Cole',
    role: 'Senior Hair Stylist',
    rating: 4.8,
    specialties: ['Precision Cuts', 'Silk Press', 'Men’s Grooming'],
    onDuty: true,
    photo: 'https://images.pexels.com/photos/5337979/pexels-photo-5337979.jpeg?auto=compress&cs=tinysrgb&w=800',
  },
  {
    id: 'stf-03',
    name: 'Amara Diallo',
    role: 'Spa Therapist',
    rating: 5.0,
    specialties: ['Deep Tissue', 'Hot Stone', 'Aromatherapy'],
    onDuty: true,
    photo: 'https://images.pexels.com/photos/37229295/pexels-photo-37229295.jpeg?auto=compress&cs=tinysrgb&w=800',
  },
  {
    id: 'stf-04',
    name: 'Elena Vasquez',
    role: 'Nail Artist',
    rating: 4.7,
    specialties: ['Gel Couture', 'Nail Art', 'Spa Pedicure'],
    onDuty: true,
    photo: 'https://images.pexels.com/photos/4677846/pexels-photo-4677846.jpeg?auto=compress&cs=tinysrgb&w=800',
  },
  {
    id: 'stf-05',
    name: 'Yuki Tanaka',
    role: 'Aesthetician',
    rating: 4.9,
    specialties: ['Gold Facials', 'Resurfacing', 'Bridal Glow'],
    onDuty: false,
    photo: 'https://images.pexels.com/photos/10600170/pexels-photo-10600170.jpeg?auto=compress&cs=tinysrgb&w=800',
  },
];

export const CATEGORY_TO_SPECIALIST: Record<Category, string[]> = {
  'Hair Studio': ['stf-01', 'stf-02'],
  'Spa & Massage': ['stf-03'],
  Nails: ['stf-04'],
  'Facial & Glow': ['stf-05', 'stf-03'],
};

export const TIME_SLOTS = [
  '09:00', '10:00', '11:00', '12:00', '13:00',
  '14:00', '15:00', '16:00', '17:00', '18:00',
];

export function serviceById(id: string, services: Service[]): Service | undefined {
  return services.find((s) => s.id === id);
}

export type CurrencyCode = 'AED' | 'SAR' | 'QAR' | 'KWD' | 'BHD' | 'OMR' | 'PHP' | 'USD';

export function formatPrice(n: number, currency: CurrencyCode = 'USD'): string {
  const info = CURRENCY_INFO[currency];
  const formatted = n.toLocaleString('en-US', {
    minimumFractionDigits: info.decimals,
    maximumFractionDigits: info.decimals,
  });
  return info.symbol === '$' ? `$${formatted}` : `${info.symbol} ${formatted}`;
}

export function bookingTotal(b: { serviceIds: string[]; total?: number }, services: Service[]): number {
  if (typeof b.total === 'number') return b.total;
  return b.serviceIds.reduce((sum, id) => sum + (services.find((s) => s.id === id)?.price ?? 0), 0);
}

export function bookingDuration(b: { serviceIds: string[] }, services: Service[]): number {
  return b.serviceIds.reduce((sum, id) => sum + (services.find((s) => s.id === id)?.durationMin ?? 0), 0);
}

export function specialistById(id: string): Specialist | undefined {
  return SPECIALISTS.find((s) => s.id === id);
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDateLabel(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatTime(t: string): string {
  const [h, m] = t.split(':').map(Number);
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function shortId(id: string): string {
  return id.slice(-6).toUpperCase();
}

function seedBookings(): Booking[] {
  const t = todayISO();
  const mk = (
    n: number, serviceIds: string[], specialistId: string, time: string,
    name: string, phone: string, email: string, status: BookingStatus,
    payment: PaymentStatus, method: PaymentMethod, date = t, notes?: string,
  ): Booking => ({
    id: `bk-seed-${String(n).padStart(3, '0')}`,
    serviceIds, specialistId, date, time,
    customerName: name, customerPhone: phone, customerEmail: email, notes,
    status, payment, paymentMethod: method,
    source: n % 3 === 0 ? 'Walk-in' : 'Online',
    createdAt: Date.now() - n * 3600_000,
  });

  const tomorrow = toISODate(new Date(Date.now() + 86400_000));
  return [
    mk(1, ['svc-01'], 'stf-02', '09:00', 'Charlotte Reyes', '+1 555 210 3345', 'charlotte.reyes@mail.com', 'Completed', 'Paid', 'Online'),
    mk(2, ['svc-10'], 'stf-05', '10:00', 'Priya Nair', '+1 555 887 2210', 'priya.nair@mail.com', 'Completed', 'Paid', 'Online'),
    mk(3, ['svc-04'], 'stf-03', '11:00', 'Daniel Okafor', '+1 555 342 7788', 'd.okafor@mail.com', 'In Service', 'Unpaid', 'At Salon', 'Focus on lower back.'),
    mk(4, ['svc-07', 'svc-09'], 'stf-04', '12:00', 'Mia Thompson', '+1 555 909 1145', 'mia.t@mail.com', 'Confirmed', 'Unpaid', 'At Salon'),
    mk(5, ['svc-02'], 'stf-01', '13:00', 'Sofia Laurent', '+1 555 664 5520', 'sofia.laurent@mail.com', 'Confirmed', 'Paid', 'Online', 'Bring reference photos.'),
    mk(6, ['svc-05'], 'stf-03', '14:00', 'James Whitfield', '+1 555 128 6634', 'j.whitfield@mail.com', 'Cancelled', 'Paid', 'Online'),
    mk(7, ['svc-01', 'svc-13'], 'stf-02', '15:00', 'Amara Jenkins', '+1 555 431 9987', 'amara.j@mail.com', 'Confirmed', 'Unpaid', 'At Salon'),
    mk(8, ['svc-11'], 'stf-05', '16:00', 'Grace Lin', '+1 555 555 4412', 'grace.lin@mail.com', 'Confirmed', 'Paid', 'Online'),
    mk(9, ['svc-08'], 'stf-04', '17:00', 'Isabella Moreau', '+1 555 776 3321', 'bella.m@mail.com', 'No-Show', 'Unpaid', 'At Salon'),
    mk(10, ['svc-03'], 'stf-01', '18:00', 'Olivia Bennett', '+1 555 619 2255', 'olivia.b@mail.com', 'Confirmed', 'Unpaid', 'At Salon'),
    mk(11, ['svc-12'], 'stf-05', '11:00', 'Harper Quinn', '+1 555 300 8877', 'harper.q@mail.com', 'Confirmed', 'Paid', 'Online', tomorrow, 'Wedding next weekend.'),
    mk(12, ['svc-06'], 'stf-03', '15:00', 'Ethan Walker', '+1 555 842 1103', 'ethan.w@mail.com', 'Confirmed', 'Unpaid', 'Online', tomorrow),
  ];
}

export const SEED_BOOKINGS: Booking[] = seedBookings();
