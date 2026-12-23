import React, { ReactNode, createContext, useContext, useEffect } from 'react';
import { useLocalStorage, useToasts, ToastApi } from './hooks';
import {
  Booking, BookingStatus, PaymentStatus, Service, Specialist,
  SEED_BOOKINGS, SERVICES, SPECIALISTS,
} from './data';
import { resolveSalonTenant } from './lib/tenant';
import { fetchPublicSalonData } from './lib/salon-data';
import { listManagedBookings, updateManagedBookingPayment, updateManagedBookingStatus } from './lib/admin-data';

export type NewBookingInput = Omit<Booking, 'id' | 'createdAt' | 'status' | 'payment'> & {
  status?: BookingStatus;
  payment?: PaymentStatus;
  id?: string;
};

type Store = {
  services: Service[];
  specialists: Specialist[];
  bookings: Booking[];
  addBooking: (input: NewBookingInput) => Booking;
  loadManagedBookings: (salonId: string) => Promise<void>;
  setBookingStatus: (id: string, status: BookingStatus) => void;
  updateBookingStatus: (id: string, status: BookingStatus) => Promise<void>;
  togglePayment: (id: string) => void;
  saveService: (svc: Service) => void;
  toggleServiceActive: (id: string) => void;
  toggleStaffDuty: (id: string) => void;
  isSlotTaken: (date: string, time: string, specialistId: string, ignoreId?: string) => boolean;
  toastApi: ToastApi;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [services, setServices] = useLocalStorage<Service[]>('lumiere.services.v1', () => SERVICES);
  const [specialists, setSpecialists] = useLocalStorage<Specialist[]>(
    'lumiere.specialists.v1',
    () => SPECIALISTS,
  );
  const [bookings, setBookings] = useLocalStorage<Booking[]>('lumiere.bookings.v1', () => SEED_BOOKINGS);
  const toastApi = useToasts();
  const [salonId, setSalonId] = React.useState<string | null>(null);

  // Configured deployments hydrate the storefront catalogue from their own Supabase project.
  useEffect(() => {
    let active = true;
    void resolveSalonTenant()
      .then(async (tenant) => {
        if (!tenant || !active) return;
        setSalonId(tenant.id);
        const live = await fetchPublicSalonData(tenant.id);
        if (!active) return;
        setServices(live.services);
        setSpecialists(live.staff);
      })
      .catch(() => { /* Keep the demo fallback visible during temporary database outages. */ });
    return () => { active = false; };
  }, [setServices, setSpecialists]);

  const addBooking: Store['addBooking'] = (input) => {
    const booking: Booking = {
      ...input,
      id: input.id ?? `bk-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
      status: input.status ?? 'Confirmed',
      payment: input.payment ?? 'Unpaid',
    };
    setBookings((prev) => [...prev, booking]);
    return booking;
  };

  const loadManagedBookings: Store['loadManagedBookings'] = async (id) => {
    setSalonId(id);
    const liveBookings = await listManagedBookings(id);
    setBookings(liveBookings);
  };

  const setBookingStatus: Store['setBookingStatus'] = (id, status) => {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
    if (salonId && /^[0-9a-f-]{36}$/i.test(id)) {
      void updateManagedBookingStatus(salonId, id, status)
        .catch((error: unknown) => toastApi.toast(error instanceof Error ? error.message : 'Unable to update booking status.', 'error'));
    }
  };

  // Staff actions use this confirmed path so the UI never reports success before Supabase saves.
  const updateBookingStatus: Store['updateBookingStatus'] = async (id, status) => {
    if (salonId && /^[0-9a-f-]{36}$/i.test(id)) {
      await updateManagedBookingStatus(salonId, id, status);
    }
    setBookings((prev) => prev.map((booking) => booking.id === id ? { ...booking, status } : booking));
  };

  const togglePayment: Store['togglePayment'] = (id) => {
    const booking = bookings.find((item) => item.id === id);
    const nextPaid = booking?.payment !== 'Paid';
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, payment: nextPaid ? 'Paid' : 'Unpaid' } : b)));
    if (salonId && /^[0-9a-f-]{36}$/i.test(id)) {
      void updateManagedBookingPayment(salonId, id, nextPaid)
        .catch((error: unknown) => toastApi.toast(error instanceof Error ? error.message : 'Unable to update payment status.', 'error'));
    }
  };

  const saveService: Store['saveService'] = (svc) => {
    setServices((prev) =>
      prev.some((s) => s.id === svc.id)
        ? prev.map((s) => (s.id === svc.id ? svc : s))
        : [...prev, svc],
    );
  };

  const toggleServiceActive: Store['toggleServiceActive'] = (id) => {
    setServices((prev) => prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s)));
  };

  const toggleStaffDuty: Store['toggleStaffDuty'] = (id) => {
    setSpecialists((prev) => prev.map((s) => (s.id === id ? { ...s, onDuty: !s.onDuty } : s)));
  };

  const isSlotTaken: Store['isSlotTaken'] = (date, time, specialistId, ignoreId) => {
    return bookings.some(
      (b) =>
        b.id !== ignoreId &&
        b.date === date &&
        b.time === time &&
        b.specialistId === specialistId &&
        b.status !== 'Cancelled' &&
        b.status !== 'No-Show',
    );
  };

  const value: Store = {
    services,
    specialists,
    bookings,
    addBooking,
    loadManagedBookings,
    setBookingStatus,
    updateBookingStatus,
    togglePayment,
    saveService,
    toggleServiceActive,
    toggleStaffDuty,
    isSlotTaken,
    toastApi,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
