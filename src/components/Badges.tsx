import { BadgeCheck, Sparkles } from 'lucide-react';
import { Booking, BookingStatus, PaymentStatus, formatPrice, bookingTotal } from '../data';

const STATUS_STYLE: Record<BookingStatus, string> = {
  Confirmed: 'text-sky-300 border-sky-400/30 bg-sky-400/10',
  'In Service': 'text-gold-300 border-gold-400/30 bg-gold-400/10',
  Completed: 'text-emerald-300 border-emerald-400/30 bg-emerald-400/10',
  Cancelled: 'text-red-300 border-red-400/30 bg-red-400/10',
  'No-Show': 'text-zinc-300 border-zinc-400/30 bg-zinc-400/10',
};

const PAY_STYLE: Record<PaymentStatus, string> = {
  Paid: 'text-emerald-300 border-emerald-400/30 bg-emerald-400/10',
  Unpaid: 'text-amber-300 border-amber-400/30 bg-amber-400/10',
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium ${STATUS_STYLE[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse-soft" />
      {status}
    </span>
  );
}

export function PaymentBadge({ payment }: { payment: PaymentStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium ${
        PAY_STYLE[payment]
      }`}
    >
      {payment === 'Paid' ? <BadgeCheck size={12} /> : <Sparkles size={12} />}
      {payment}
    </span>
  );
}
