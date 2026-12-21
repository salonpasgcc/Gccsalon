import React, { ReactNode, createContext, useContext, useEffect } from 'react';
import { useLocalStorage, useToasts, ToastApi } from './hooks';
import {
  Booking, BookingStatus, PaymentMethod, PaymentStatus, Service, Specialist,
  SEED_BOOKINGS, SERVICES, SPECIALISTS,
} from './data';
import { resolveSalonTenant } from './lib/tenant';
import { useI18n } from './i18n';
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
  catalogueStatus: 'loading' | 'ready' | 'error';
  bookings: Booking[];
  addBooking: (input: NewBookingInput) => Booking;
  loadManagedBookings: (salonId: string) => Promise<Booking[]>;
  setBookingStatus: (id: string, status: BookingStatus) => void;
  setBookingPayment: (id: string, payment: PaymentStatus, method?: PaymentMethod) => void;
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
  const { t } = useI18n();
  const [salonId, setSalonId] = React.useState<string | null>(null);
  const [catalogueStatus, setCatalogueStatus] = React.useState<'loading' | 'ready' | 'error'>('loading');

  // Configured deployments hydrate the storefront catalogue from their own Supabase project.
  useEffect(() => {
    let active = true;
    void resolveSalonTenant()
      .then(async (tenant) => {
        if (!active) return;
        if (!tenant) {
          setServices([]);
          setSpecialists([]);
          setCatalogueStatus('error');
          return;
        }
        setSalonId(tenant.id);
        // Do not expose locally cached demo IDs in a configured salon: booking RPCs require UUIDs.
        setServices([]);
        setSpecialists([]);
        const live = await fetchPublicSalonData(tenant.id);
        if (!active) return;
        setServices(live.services);
        setSpecialists(live.staff);
        setCatalogueStatus('ready');
      })
      .catch(() => {
        if (!active) return;
        setServices([]);
        setSpecialists([]);
        setCatalogueStatus('error');
      });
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
    return liveBookings;
  };

  const setBookingStatus: Store['setBookingStatus'] = (id, status) => {
    if (salonId && /^[0-9a-f-]{36}$/i.test(id)) {
      void updateManagedBookingStatus(salonId, id, status)
        .then(() => setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b))))
        .catch(() => toastApi.toast(t('Unable to update booking status. Please try again.'), 'error'));
      return;
    }
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
  };

  const setBookingPayment: Store['setBookingPayment'] = (id, payment, method) => {
    const nextMethod: PaymentMethod = payment === 'Paid' ? (method ?? 'Cash') : 'At Salon';
    if (salonId && /^[0-9a-f-]{36}$/i.test(id)) {
      void updateManagedBookingPayment(salonId, id, payment === 'Paid', nextMethod)
        .then(() => setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, payment, paymentMethod: nextMethod } : b))))
        .catch(() => toastApi.toast(t('Unable to update payment status. Please try again.'), 'error'));
      return;
    }
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, payment, paymentMethod: nextMethod } : b)));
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
    catalogueStatus,
    bookings,
    addBooking,
    loadManagedBookings,
    setBookingStatus,
    setBookingPayment,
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
