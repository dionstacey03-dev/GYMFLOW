import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X, AlertTriangle, RefreshCw } from 'lucide-react';
import { ClayButton } from './ClayPrimitives';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}

export function Modal({ open, onClose, title, subtitle, size = 'md', children }: ModalProps) {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const maxW =
    size === 'sm'
      ? 'max-w-md'
      : size === 'lg'
        ? 'max-w-2xl'
        : size === 'xl'
          ? 'max-w-4xl'
          : 'max-w-lg';

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal_title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#10121C]/55 backdrop-blur-[2px]"
          />
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className={`relative z-10 w-full ${maxW} max-h-[90vh] flex flex-col clay-elevated overflow-hidden`}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--gf-border)] shrink-0">
              <div className="min-w-0">
                <h2 id="modal_title" className="text-lg font-display font-bold text-[var(--gf-text)] truncate">
                  {title}
                </h2>
                {subtitle && <p className="text-xs text-[var(--gf-text-muted)] mt-0.5">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="p-2 rounded-xl text-[var(--gf-text-muted)] hover:text-[var(--gf-text)] hover:bg-[var(--gf-surface-sunken)] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  side?: 'left' | 'right';
  children: React.ReactNode;
}

export function Drawer({ open, onClose, title, side = 'right', children }: DrawerProps) {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const xFrom = side === 'left' ? '-100%' : '100%';

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[75] flex no-print" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#10121C]/50 backdrop-blur-[2px]"
          />
          <motion.div
            initial={reduced ? false : { x: xFrom }}
            animate={{ x: 0 }}
            exit={reduced ? undefined : { x: xFrom }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={`relative z-10 h-full w-[min(360px,88vw)] bg-[var(--gf-surface)] shadow-2xl border-[var(--gf-border)] flex flex-col ${
              side === 'left' ? 'mr-auto border-r' : 'ml-auto border-l'
            }`}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--gf-border)]">
              <h2 className="text-base font-display font-bold text-[var(--gf-text)]">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="p-2 rounded-xl text-[var(--gf-text-muted)] hover:text-[var(--gf-text)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  message: string;
  confirmLabel?: string;
  variant?: 'danger' | 'primary';
  loading?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  variant = 'primary',
  loading = false,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <div className="space-y-5">
        <p className="text-sm text-[var(--gf-text-muted)] leading-relaxed">{message}</p>
        <div className="flex items-center justify-end gap-3">
          <ClayButton variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </ClayButton>
          <ClayButton
            variant={variant === 'danger' ? 'danger' : 'primary'}
            loading={loading}
            onClick={async () => {
              await onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </ClayButton>
        </div>
      </div>
    </Modal>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error.message || 'An unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error) {
          friendly = `Database access notice (${parsed.operationType || 'operation'} on ${parsed.path || 'record'}): ${parsed.error}`;
        }
      } catch {
        // non-JSON error message
      }
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--gf-bg)]">
          <div className="clay-elevated max-w-md w-full p-7 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[var(--gf-error)]/15 text-[var(--gf-error)] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-display font-bold text-[var(--gf-text)]">Something went wrong</h1>
            <p className="text-sm text-[var(--gf-text-muted)] break-words">{friendly}</p>
            <ClayButton
              onClick={() => window.location.reload()}
              icon={<RefreshCw className="w-4 h-4" />}
              className="w-full"
            >
              Reload Application
            </ClayButton>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
