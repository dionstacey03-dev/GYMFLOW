import React from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  PauseCircle,
  Search,
  Sun,
  Moon,
  X,
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { triggerHaptic } from '../../utils/haptics';

interface ClayCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'surface' | 'elevated' | 'inset';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export function ClayCard({
  variant = 'surface',
  padding = 'md',
  className = '',
  children,
  ...props
}: ClayCardProps) {
  const variantClass =
    variant === 'elevated' ? 'clay-elevated' : variant === 'inset' ? 'clay-inset' : 'clay-surface';
  const padClass =
    padding === 'none' ? '' : padding === 'sm' ? 'p-4' : padding === 'lg' ? 'p-6 sm:p-7' : 'p-5';

  return (
    <div className={`${variantClass} ${padClass} ${className}`} {...props}>
      {children}
    </div>
  );
}

interface DashboardCardProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function DashboardCard({ title, subtitle, action, children, className = '' }: DashboardCardProps) {
  return (
    <ClayCard className={`flex flex-col ${className}`}>
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-[var(--gf-text)] truncate">{title}</h3>
          {subtitle && <p className="text-xs text-[var(--gf-text-muted)] mt-0.5">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="flex-1 min-w-0">{children}</div>
    </ClayCard>
  );
}

interface ClayButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
}

export function ClayButton({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  children,
  className = '',
  onClick,
  disabled,
  type = 'button',
  ...props
}: ClayButtonProps) {
  const sizeClass =
    size === 'sm'
      ? 'min-h-[38px] px-3.5 py-1.5 text-xs'
      : size === 'lg'
        ? 'min-h-[48px] px-6 py-3 text-sm'
        : 'min-h-[44px] px-4 py-2 text-sm';

  const variantClass =
    variant === 'primary'
      ? 'clay-primary-btn font-semibold'
      : variant === 'danger'
        ? 'bg-[var(--gf-error)] text-white rounded-[16px] font-semibold shadow-md hover:opacity-95 active:scale-[0.985]'
        : variant === 'ghost'
          ? 'bg-transparent text-[var(--gf-text)] hover:bg-[var(--gf-surface-sunken)] rounded-[16px] font-medium'
          : 'clay-control text-[var(--gf-text)] font-medium hover:bg-[var(--gf-surface-elevated)] active:scale-[0.985]';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={(e) => {
        if (!disabled && !loading) triggerHaptic('light');
        onClick?.(e);
      }}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${sizeClass} ${variantClass} ${className}`}
      {...props}
    >
      {loading ? (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" aria-hidden="true" />
      ) : (
        icon
      )}
      {children}
    </button>
  );
}

interface ClayInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  rightElement?: React.ReactNode;
}

export const ClayInput = React.forwardRef<HTMLInputElement, ClayInputProps>(
  ({ label, error, hint, rightElement, id, className = '', ...props }, ref) => {
    const inputId = id || (label ? `input_${label.toLowerCase().replace(/\W+/g, '_')}` : undefined);
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label htmlFor={inputId} className="text-xs font-semibold text-[var(--gf-text)]">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          <input
            ref={ref}
            id={inputId}
            aria-invalid={Boolean(error)}
            aria-describedby={error && inputId ? `${inputId}_err` : undefined}
            className={`w-full min-h-[44px] px-3.5 py-2 text-sm text-[var(--gf-text)] placeholder:text-[var(--gf-text-muted)] clay-inset transition-shadow focus:ring-2 focus:ring-[var(--gf-primary)]/40 focus:outline-none ${rightElement ? 'pr-10' : ''} ${error ? 'ring-2 ring-[var(--gf-error)]/60' : ''} ${className}`}
            {...props}
          />
          {rightElement && <div className="absolute right-2.5 flex items-center">{rightElement}</div>}
        </div>
        {error && (
          <p id={inputId ? `${inputId}_err` : undefined} role="alert" className="text-xs text-[var(--gf-error)] font-medium">
            {error}
          </p>
        )}
        {!error && hint && <p className="text-xs text-[var(--gf-text-muted)]">{hint}</p>}
      </div>
    );
  }
);
ClayInput.displayName = 'ClayInput';

interface ClaySelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: Array<{ label: string; value: string }>;
}

export function ClaySelect({ label, error, options, id, className = '', ...props }: ClaySelectProps) {
  const selectId = id || (label ? `select_${label.toLowerCase().replace(/\W+/g, '_')}` : undefined);
  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label htmlFor={selectId} className="text-xs font-semibold text-[var(--gf-text)]">
          {label}
        </label>
      )}
      <select
        id={selectId}
        aria-invalid={Boolean(error)}
        className={`w-full min-h-[44px] px-3.5 py-2 text-sm text-[var(--gf-text)] clay-inset focus:ring-2 focus:ring-[var(--gf-primary)]/40 focus:outline-none cursor-pointer ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-[var(--gf-surface)] text-[var(--gf-text)]">
            {opt.label}
          </option>
        ))}
      </select>
      {error && (
        <p role="alert" className="text-xs text-[var(--gf-error)] font-medium">
          {error}
        </p>
      )}
    </div>
  );
}

interface ClayCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}

export function ClayCheckbox({ checked, onChange, label, disabled }: ClayCheckboxProps) {
  return (
    <label className="inline-flex items-center gap-2.5 min-h-[40px] cursor-pointer select-none">
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => {
          triggerHaptic('toggle');
          onChange(!checked);
        }}
        className={`w-5 h-5 rounded-md flex items-center justify-center transition-colors border ${
          checked
            ? 'bg-[var(--gf-primary)] border-[var(--gf-primary)] text-white'
            : 'clay-inset border-[var(--gf-border)]'
        }`}
      >
        {checked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
      </button>
      <span className="text-sm text-[var(--gf-text)]">{label}</span>
    </label>
  );
}

interface ClaySwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
}

export function ClaySwitch({ checked, onChange, label, description, disabled }: ClaySwitchProps) {
  return (
    <div className="flex items-center justify-between gap-4 min-h-[44px]">
      {(label || description) && (
        <div className="min-w-0">
          {label && <p className="text-sm font-medium text-[var(--gf-text)]">{label}</p>}
          {description && <p className="text-xs text-[var(--gf-text-muted)]">{description}</p>}
        </div>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label || 'Toggle setting'}
        disabled={disabled}
        onClick={() => {
          triggerHaptic('toggle');
          onChange(!checked);
        }}
        className={`relative w-12 h-7 rounded-full transition-colors shrink-0 p-1 cursor-pointer ${
          checked ? 'bg-[var(--gf-primary)]' : 'clay-inset'
        }`}
      >
        <span
          className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

interface SearchBarProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}

export function SearchBar({ value, onChange, placeholder = 'Search...', className = '' }: SearchBarProps) {
  return (
    <div className={`relative flex items-center w-full ${className}`}>
      <Search className="w-4 h-4 text-[var(--gf-text-muted)] absolute left-3.5 pointer-events-none" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full min-h-[44px] pl-10 pr-9 py-2 text-sm text-[var(--gf-text)] placeholder:text-[var(--gf-text-muted)] clay-inset focus:ring-2 focus:ring-[var(--gf-primary)]/40 focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 p-1 text-[var(--gf-text-muted)] hover:text-[var(--gf-text)]"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
      title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
      className="clay-control w-11 h-11 flex items-center justify-center text-[var(--gf-text)] hover:text-[var(--gf-primary)] transition-colors cursor-pointer shrink-0"
    >
      {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
    </button>
  );
}

type StatusTone = 'success' | 'warning' | 'error' | 'neutral' | 'primary';

const STATUS_MAP: Record<string, { tone: StatusTone; label: string }> = {
  active: { tone: 'success', label: 'Active' },
  paid: { tone: 'success', label: 'Paid' },
  completed: { tone: 'success', label: 'Completed' },
  available: { tone: 'success', label: 'Available' },
  excellent: { tone: 'success', label: 'Excellent' },
  good: { tone: 'success', label: 'Good' },
  checked_in: { tone: 'success', label: 'Checked In' },
  attended: { tone: 'success', label: 'Attended' },
  booked: { tone: 'primary', label: 'Booked' },
  scheduled: { tone: 'primary', label: 'Scheduled' },
  in_use: { tone: 'primary', label: 'In Use' },
  checked_out: { tone: 'neutral', label: 'Checked Out' },
  inactive: { tone: 'neutral', label: 'Inactive' },
  pending: { tone: 'warning', label: 'Pending' },
  partially_paid: { tone: 'warning', label: 'Partial' },
  on_leave: { tone: 'warning', label: 'On Leave' },
  under_maintenance: { tone: 'warning', label: 'Maintenance' },
  in_progress: { tone: 'warning', label: 'In Progress' },
  fair: { tone: 'warning', label: 'Fair' },
  expired: { tone: 'error', label: 'Expired' },
  suspended: { tone: 'error', label: 'Suspended' },
  cancelled: { tone: 'error', label: 'Cancelled' },
  failed: { tone: 'error', label: 'Failed' },
  refunded: { tone: 'neutral', label: 'Refunded' },
  out_of_service: { tone: 'error', label: 'Out of Service' },
  needs_repair: { tone: 'error', label: 'Needs Repair' },
};

export function StatusBadge({ status }: { status: string }) {
  const info = STATUS_MAP[status] || { tone: 'neutral' as StatusTone, label: status.replace(/_/g, ' ') };
  const colorClass =
    info.tone === 'success'
      ? 'text-[var(--gf-success)]'
      : info.tone === 'warning'
        ? 'text-[var(--gf-warning)]'
        : info.tone === 'error'
          ? 'text-[var(--gf-error)]'
          : info.tone === 'primary'
            ? 'text-[var(--gf-primary)]'
            : 'text-[var(--gf-text-muted)]';

  const Icon =
    info.tone === 'success'
      ? CheckCircle2
      : info.tone === 'warning'
        ? Clock
        : info.tone === 'error'
          ? status === 'suspended'
            ? PauseCircle
            : XCircle
          : AlertTriangle;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${colorClass}`}>
      {info.tone !== 'neutral' && info.tone !== 'primary' && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      <span>{info.label}</span>
    </span>
  );
}

interface MemberAvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function MemberAvatar({ name, src, size = 'md' }: MemberAvatarProps) {
  const [imgFailed, setImgFailed] = React.useState(false);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() || '')
    .join('');

  const sizeClass =
    size === 'sm' ? 'w-8 h-8 text-xs' : size === 'lg' ? 'w-14 h-14 text-base' : 'w-10 h-10 text-sm';

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-2xl object-cover shrink-0 shadow-sm border border-[var(--gf-border)]`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} rounded-2xl bg-[var(--gf-primary)]/14 text-[var(--gf-primary)] font-display font-bold flex items-center justify-center shrink-0 border border-[var(--gf-primary)]/18`}
    >
      {initials || 'GF'}
    </div>
  );
}
