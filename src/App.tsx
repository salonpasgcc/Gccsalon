import { useEffect, useState } from 'react';
import { CalendarDays, LayoutDashboard } from 'lucide-react';
import { CustomerPortal } from './components/CustomerPortal';
import { OwnerDashboard } from './components/OwnerDashboard';
import { ToastStack } from './Toast';
import { StoreProvider, useStore } from './store';
import { BrandProvider, useBrand } from './brand';
import { OwnerAccess } from './components/OwnerAccess';
import { resolveSalonTenant } from './lib/tenant';
import { I18nProvider, useI18n } from './i18n';

type View = 'portal' | 'dashboard';

function TopBar({ view, setView }: { view: View; setView: (v: View) => void }) {
  const { bookings } = useStore();
  const { settings, logoSrc, logoPx } = useBrand();
  const { language, setLanguage, t } = useI18n();
  const upcoming = bookings.filter((b) => b.status === 'Confirmed').length;
  const displaySalonName = language === 'ar' && settings.salonNameAr ? settings.salonNameAr : settings.salonName;
  const words = displaySalonName.trim().split(/\s+/);

  const tabs: { key: View; label: string; icon: React.ReactNode }[] = [
    { key: 'portal', label: t('Customer Portal'), icon: <CalendarDays size={14} /> },
    { key: 'dashboard', label: t('Owner Dashboard'), icon: <LayoutDashboard size={14} /> },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-obsidian-900/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-4">
        <button onClick={() => setView('portal')} className="flex items-center gap-3 text-left">
          {logoSrc ? (
            <img
              src={logoSrc}
              alt={displaySalonName}
              style={{ height: logoPx, width: 'auto' }}
              className="rounded-xl object-contain"
            />
          ) : (
            <span
              style={{ height: logoPx, width: logoPx }}
              className="flex items-center justify-center rounded-xl border border-gold-400/40 bg-gold-400/10 text-gold-300"
            >
              <span style={{ fontSize: logoPx * 0.42 }} className="font-display leading-none">
                {(words[words.length - 1] || 'L').charAt(0).toUpperCase()}
              </span>
            </span>
          )}
          <span>
            <span className="block font-display text-xl leading-tight tracking-wide text-pearl-50">
              {words.length > 1 ? (
                <>
                  {words.slice(0, -1).join(' ')}{' '}
                  <span className="text-gold-300">{words[words.length - 1]}</span>
                </>
              ) : (
                displaySalonName
              )}
            </span>
            <span className="block text-[9px] uppercase tracking-[0.3em] text-pearl-400">
              {t('Salon & Spa')}
            </span>
          </span>
        </button>
        <nav className="flex items-center gap-2">
          <button onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')} aria-label={language === 'en' ? 'Switch to Arabic' : 'Switch to English'} className="rounded-full border border-white/15 px-3 py-2 text-xs font-semibold text-pearl-100 hover:border-gold-400/60 hover:text-gold-300">{language === 'en' ? 'العربية' : 'English'}</button>
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setView(t.key)}
              className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-medium transition-all duration-300 ${
                view === t.key
                  ? 'bg-gold-400 text-obsidian-900 shadow-glow-gold'
                  : 'border border-white/10 bg-white/5 text-pearl-300 hover:border-gold-400/50 hover:text-gold-300'
              }`}
            >
              {t.icon}
              <span className="hidden sm:inline">{t.label}</span>
              {t.key === 'dashboard' && upcoming > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                    view === t.key ? 'bg-obsidian-900/20 text-obsidian-900' : 'bg-gold-400/20 text-gold-300'
                  }`}
                >
                  {upcoming}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}

function Shell() {
  const [view, setView] = useState<View>('portal');
  const [tenant, setTenant] = useState<Awaited<ReturnType<typeof resolveSalonTenant>>>(null);
  const [tenantLoading, setTenantLoading] = useState(true);
  const [tenantError, setTenantError] = useState('');
  const { toastApi } = useStore();
  const { dir } = useI18n();

  useEffect(() => {
    let active = true;
    void resolveSalonTenant()
      .then((value) => { if (active) setTenant(value); })
      .catch((error: unknown) => { if (active) setTenantError(error instanceof Error ? error.message : 'Unable to load salon.'); })
      .finally(() => { if (active) setTenantLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <div className="min-h-screen bg-obsidian" dir={dir}>
      <TopBar view={view} setView={setView} />
      {view === 'portal' ? <CustomerPortal /> : tenantLoading ? <div className="p-12 text-center text-pearl-300">Loading salon…</div> : tenantError ? <div role="alert" className="p-12 text-center text-rose-200">{tenantError}</div> : tenant ? <OwnerAccess salonId={tenant.id} salonName={tenant.name} /> : <div className="p-12 text-center text-pearl-300">Salon configuration is missing. Check VITE_SALON_SLUG and Supabase settings.</div>}
      <ToastStack api={toastApi} />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <BrandProvider>
        <I18nProvider>
          <Shell />
        </I18nProvider>
      </BrandProvider>
    </StoreProvider>
  );
}
