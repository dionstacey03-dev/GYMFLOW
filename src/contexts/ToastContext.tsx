import React, { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (title: string, variant?: ToastVariant, description?: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((title: string, variant: ToastVariant = 'info', description?: string) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    if (variant === 'success') triggerHaptic('success');
    else if (variant === 'error') triggerHaptic('error');
    else triggerHaptic('light');

    setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const iconFor = (variant: ToastVariant) => {
    switch (variant) {
      case 'success':
        return <CheckCircle2 className="w-5 h-5 text-[var(--gf-success)] shrink-0" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-[var(--gf-error)] shrink-0" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-[var(--gf-warning)] shrink-0" />;
      default:
        return <Info className="w-5 h-5 text-[var(--gf-primary)] shrink-0" />;
    }
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-20 md:bottom-6 right-4 z-[90] flex flex-col gap-2.5 w-[min(360px,calc(100vw-2rem))] pointer-events-none no-print"
      >
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="clay-elevated pointer-events-auto p-3.5 flex items-start gap-3"
              role="status"
            >
              {iconFor(toast.variant)}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[var(--gf-text)] leading-snug">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs text-[var(--gf-text-muted)] mt-0.5 leading-relaxed">{toast.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="p-1 rounded-lg text-[var(--gf-text-muted)] hover:text-[var(--gf-text)] transition-colors"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
