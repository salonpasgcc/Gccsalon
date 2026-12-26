import { useState } from 'react';
import { Check } from 'lucide-react';
import { Drawer } from './Drawer';
import { useStore } from '../store';
import { useBrand } from '../brand';
import { supabase } from '../lib/supabase';
import { TIME_SLOTS, bookingTotal, formatDateLabel, formatPrice, formatTime, todayISO, toISODate } from '../data';

export function WalkInDrawer({ salonId, open, onClose }: { salonId: string; open: boolean; onClose: () => void }) {
  const { services, specialists, addBooking, isSlotTaken, toastApi } = useStore();
  const { toast } = toastApi;
  const { settings } = useBrand();
  const cur = settings.currency;

  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [specialistId, setSpecialistId] = useState<string>('any');
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [payment, setPayment] = useState<'Paid' | 'Unpaid'>('Unpaid');
  const [saving, setSaving] = useState(false);

  const total = bookingTotal({ serviceIds }, services);

  const submit = async () => {
    if (!time || !name.trim() || !phone.trim() || saving) return;
    if (!supabase) { toast('Database is not configured.', 'error'); return; }
    setSaving(true);
    try {
      const { error } = await supabase.rpc('save_walkin_customer', { p_salon_id: salonId, p_full_name: name.trim(), p_phone: phone.trim() });
      if (error) throw error;
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Unable to save customer details.', 'error');
      setSaving(false);
      return;
    }
    addBooking({
      serviceIds,
      specialistId,
      date,
      time,
      customerName: name.trim(),
      customerPhone: phone.trim(),
      customerEmail: '',
      paymentMethod: 'At Salon',
      payment,
      source: 'Walk-in',
      status: 'In Service',
    });
    toast(`Walk-in for ${name.trim()} added`);
    setServiceIds([]);
    setSpecialistId('any');
    setDate(todayISO());
    setTime(null);
    setName('');
    setPhone('');
    setPayment('Unpaid');
    onClose();
    setSaving(false);
  };

  const canSubmit = serviceIds.length > 0 && !!time;

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Add Walk-in Booking"
      subtitle="Front desk"
      footer={
        <button onClick={submit} disabled={!canSubmit || saving} className="btn-gold w-full py-3 text-sm">
          Create Walk-in · {formatPrice(total, cur)}
        </button>
      }
    >
      <div className="space-y-6">
        <div>
          <p className="micro-label mb-3">Services</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {services.filter((s) => s.active).map((svc) => {
              const picked = serviceIds.includes(svc.id);
              return (
                <button
                  key={svc.id}
                  onClick={() =>
                    setServiceIds((prev) =>
                      picked ? prev.filter((x) => x !== svc.id) : [...prev, svc.id],
                    )
                  }
                  className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs transition-all ${
                    picked ? 'border-gold-400/60 bg-gold-400/10' : 'border-white/10 bg-white/5 hover:border-white/25'
                  }`}
                >
                  <span className="text-pearl-100">{svc.name}</span>
                  <span className="ml-2 flex items-center gap-1.5 text-gold-300">
                    {formatPrice(svc.price, cur)}
                    {picked && <Check size={12} />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="micro-label mb-2 block">Specialist</span>
            <select className="field" value={specialistId} onChange={(e) => setSpecialistId(e.target.value)}>
              <option value="any" className="bg-obsidian-800">Any Available</option>
              {specialists.map((s) => (
                <option key={s.id} value={s.id} className="bg-obsidian-800">
                  {s.name} {s.onDuty ? '(on duty)' : '(off)'}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="micro-label mb-2 block">Date</span>
            <select className="field" value={date} onChange={(e) => setDate(e.target.value)}>
              {Array.from({ length: 7 }, (_, i) => toISODate(new Date(Date.now() + i * 86400_000))).map((iso) => (
                <option key={iso} value={iso} className="bg-obsidian-800">
                  {formatDateLabel(iso)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div>
          <p className="micro-label mb-3">Time slot</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {TIME_SLOTS.map((t) => {
              const taken = specialistId !== 'any' && isSlotTaken(date, t, specialistId);
              const sel = time === t;
              return (
                <button
                  key={t}
                  disabled={taken}
                  onClick={() => setTime(t)}
                  className={`rounded-xl border px-2 py-2 text-xs font-medium transition-all ${
                    taken
                      ? 'cursor-not-allowed border-white/5 bg-white/[0.02] text-pearl-400/40 line-through'
                      : sel
                        ? 'border-gold-400 bg-gold-400 text-obsidian-900'
                        : 'border-white/10 bg-white/5 text-pearl-100 hover:border-gold-400/50'
                  }`}
                >
                  {formatTime(t)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="micro-label mb-2 block">Guest name *</span>
            <input required className="field" placeholder="Customer name" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="block">
            <span className="micro-label mb-2 block">Mobile number *</span>
            <input required type="tel" className="field" placeholder="+971…" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
        </div>

        <div>
          <p className="micro-label mb-3">Payment</p>
          <div className="grid grid-cols-2 gap-3">
            {(['Unpaid', 'Paid'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPayment(p)}
                className={`rounded-xl border px-4 py-3 text-sm font-medium transition-all ${
                  payment === p ? 'border-gold-400/60 bg-gold-400/10 text-gold-300' : 'border-white/10 bg-white/5 text-pearl-300'
                }`}
              >
                {p === 'Paid' ? 'Paid now' : 'Unpaid (due today)'}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Drawer>
  );
}
