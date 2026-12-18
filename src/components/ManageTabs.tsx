import { useState } from 'react';
import { Pencil, Plus, Power, Save, X } from 'lucide-react';
import { useStore } from '../store';
import { Category, CATEGORIES, Service, formatPrice } from '../data';
import { useBrand } from '../brand';

const EMPTY: Service = {
  id: '',
  name: '',
  description: '',
  category: 'Hair Studio',
  durationMin: 60,
  price: 100,
  active: true,
};

export function ServicesManager() {
  const { services, saveService, toggleServiceActive, toastApi } = useStore();
  const { settings } = useBrand();
  const { toast } = toastApi;
  const [editing, setEditing] = useState<Service | null>(null);

  const startNew = () => setEditing({ ...EMPTY, id: `svc-${Date.now().toString(36)}` });

  const submit = () => {
    if (!editing) return;
    if (!editing.name.trim()) {
      toast('Service name is required', 'error');
      return;
    }
    saveService(editing);
    toast('Service saved');
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-pearl-300">{services.length} services on the menu</p>
        <button onClick={startNew} className="btn-gold flex items-center gap-2 px-4 py-2.5 text-sm">
          <Plus size={14} /> New Service
        </button>
      </div>

      {editing && (
        <div className="glass rounded-2xl p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="micro-label mb-2 block">Name</span>
              <input
                className="field"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder="e.g. Luxury Scalp Ritual"
              />
            </label>
            <label className="block">
              <span className="micro-label mb-2 block">Category</span>
              <select
                className="field"
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value as Category })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c} className="bg-obsidian-800">{c}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="micro-label mb-2 block">Price (USD)</span>
              <input
                className="field"
                type="number"
                min={0}
                value={editing.price}
                onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) || 0 })}
              />
            </label>
            <label className="block">
              <span className="micro-label mb-2 block">Duration (min)</span>
              <input
                className="field"
                type="number"
                min={10}
                step={5}
                value={editing.durationMin}
                onChange={(e) => setEditing({ ...editing, durationMin: Number(e.target.value) || 0 })}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="micro-label mb-2 block">Description</span>
              <input
                className="field"
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                placeholder="Short menu description"
              />
            </label>
          </div>
          <div className="mt-4 flex gap-3">
            <button onClick={submit} className="btn-gold flex items-center gap-2 px-5 py-2.5 text-sm">
              <Save size={14} /> Save
            </button>
            <button onClick={() => setEditing(null)} className="btn-ghost flex items-center gap-2 px-5 py-2.5 text-sm">
              <X size={14} /> Cancel
            </button>
          </div>
        </div>
      )}

      <div className="glass overflow-x-auto rounded-2xl">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.18em] text-pearl-400">
              <th className="px-5 py-4 font-semibold">Service</th>
              <th className="px-5 py-4 font-semibold">Category</th>
              <th className="px-5 py-4 font-semibold">Duration</th>
              <th className="px-5 py-4 font-semibold">Price</th>
              <th className="px-5 py-4 font-semibold">Live</th>
              <th className="px-5 py-4" />
            </tr>
          </thead>
          <tbody>
            {services.map((svc) => (
              <tr key={svc.id} className="border-b border-white/5 hover:bg-white/[0.03]">
                <td className="px-5 py-4">
                  <p className="font-medium text-pearl-50">{svc.name}</p>
                  <p className="mt-0.5 max-w-[280px] truncate text-xs text-pearl-400">{svc.description}</p>
                </td>
                <td className="px-5 py-4 text-pearl-300">{svc.category}</td>
                <td className="px-5 py-4 text-pearl-300">{svc.durationMin} min</td>
                <td className="px-5 py-4 font-medium text-gold-300">{formatPrice(svc.price, settings.currency)}</td>
                <td className="px-5 py-4">
                  <button
                    onClick={() => {
                      toggleServiceActive(svc.id);
                      toast(svc.active ? `${svc.name} hidden from menu` : `${svc.name} is live`);
                    }}
                    className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-all ${
                      svc.active
                        ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
                        : 'border-zinc-400/30 bg-zinc-400/10 text-zinc-400'
                    }`}
                  >
                    <Power size={11} /> {svc.active ? 'Active' : 'Hidden'}
                  </button>
                </td>
                <td className="px-5 py-4 text-right">
                  <button
                    onClick={() => setEditing({ ...svc })}
                    className="inline-flex items-center gap-1.5 text-xs text-pearl-300 hover:text-gold-300"
                  >
                    <Pencil size={12} /> Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function StaffManager() {
  const { specialists, toggleStaffDuty, toastApi } = useStore();
  const { toast } = toastApi;

  return (
    <div className="space-y-4">
      <p className="text-sm text-pearl-300">{specialists.filter((s) => s.onDuty).length} of {specialists.length} on duty</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {specialists.map((sp) => (
          <div key={sp.id} className="glass flex items-center gap-4 rounded-2xl p-4">
            <img src={sp.photo} alt={sp.name} className="h-14 w-14 rounded-full object-cover object-top" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-pearl-50">{sp.name}</p>
              <p className="text-xs text-pearl-300">{sp.role}</p>
              <p className="mt-1 text-[11px] text-gold-300">★ {sp.rating.toFixed(1)}</p>
            </div>
            <button
              onClick={() => {
                toggleStaffDuty(sp.id);
                toast(sp.onDuty ? `${sp.name} is now off duty` : `${sp.name} is now on duty`);
              }}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition-all ${
                sp.onDuty
                  ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300 hover:border-emerald-400/60'
                  : 'border-zinc-400/30 bg-zinc-400/10 text-zinc-400 hover:border-zinc-400/60'
              }`}
            >
              {sp.onDuty ? 'On Duty' : 'Off'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
