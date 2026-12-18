import { ReactNode, createContext, useContext } from 'react';
import { useLocalStorage, useToasts, ToastApi } from './hooks';
import {
  Booking, BookingStatus, PaymentStatus, Service, Specialist,
  SEED_BOOKINGS, SERVICES, SPECIALISTS,
} from './data';

export type NewBookingInput = Omit<Booking, 'id' | 'createdAt' | 'status' | 'payment'> & {
  status?: BookingStatus;
  payment?: PaymentStatus;
};

type Store = {
  services: Service[];
  specialists: Specialist[];
  bookings: Booking[];
  addBooking: (input: NewBookingInput) => Booking;
  setBookingStatus: (id: string, status: BookingStatus) => void;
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

  const addBooking: Store['addBooking'] = (input) => {
    const booking: Booking = {
      ...input,
      id: `bk-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
      status: input.status ?? 'Confirmed',
      payment: input.payment ?? 'Unpaid',
    };
    setBookings((prev) => [...prev, booking]);
    return booking;
  };

  const setBookingStatus: Store['setBookingStatus'] = (id, status) => {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
  };

  const togglePayment: Store['togglePayment'] = (id) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, payment: b.payment === 'Paid' ? 'Unpaid' : 'Paid' } : b)),
    );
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
    setBookingStatus,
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
