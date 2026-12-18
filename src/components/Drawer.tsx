import { ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';

type DrawerProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
};

export function Drawer({ open, onClose, title, subtitle, children, footer, wide }: DrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <aside
        className={`glass-strong relative flex h-full w-full flex-col shadow-glass ${
          wide ? 'max-w-3xl' : 'max-w-xl'
        } animate-slide-in-right border-l border-white/10`}
      >
        <header className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5 sm:px-8">
          <div>
            <p className="micro-label">{subtitle ?? 'LUMIÈRE ATELIER'}</p>
            <h2 className="mt-1 font-display text-2xl text-pearl-50">{title}</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-full border border-white/10 p-2 text-pearl-300 transition-all hover:border-gold-400/60 hover:text-gold-300"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8">{children}</div>
        {footer && <footer className="border-t border-white/10 px-6 py-4 sm:px-8">{footer}</footer>}
      </aside>
    </div>
  );
}
