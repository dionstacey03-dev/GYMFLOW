import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ClayCard } from './ClayPrimitives';

interface StatCardProps {
  label: string;
  value: number;
  displayValue?: string;
  delta?: string;
  icon: React.ReactNode;
  tone?: 'primary' | 'accent' | 'success' | 'warning' | 'error';
  onClick?: () => void;
  delay?: number;
}

export function StatCard({
  label,
  value,
  displayValue,
  delta,
  icon,
  tone = 'primary',
  onClick,
  delay = 0,
}: StatCardProps) {
  const reduced = useReducedMotion();
  const [animatedVal, setAnimatedVal] = useState<number>(reduced ? value : 0);

  useEffect(() => {
    if (reduced || displayValue) {
      setAnimatedVal(value);
      return;
    }
    let raf = 0;
    const duration = 450;
    const start = performance.now();
    const from = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedVal(Math.round(from + (value - from) * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced, displayValue]);

  const iconTint =
    tone === 'accent'
      ? 'bg-[var(--gf-accent)]/15 text-[var(--gf-accent)]'
      : tone === 'success'
        ? 'bg-[var(--gf-success)]/15 text-[var(--gf-success)]'
        : tone === 'warning'
          ? 'bg-[var(--gf-warning)]/15 text-[var(--gf-warning)]'
          : tone === 'error'
            ? 'bg-[var(--gf-error)]/15 text-[var(--gf-error)]'
            : 'bg-[var(--gf-primary)]/14 text-[var(--gf-primary)]';

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay }}
    >
      <ClayCard
        className={`h-full transition-transform duration-150 ${onClick ? 'hover:-translate-y-0.5 cursor-pointer' : ''}`}
      >
        <Wrapper
          {...(onClick ? { type: 'button', onClick } : {})}
          className="w-full text-left flex items-start justify-between gap-3"
        >
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--gf-text-muted)] truncate">{label}</p>
            <p className="mt-2 text-2xl sm:text-[26px] font-display font-bold text-[var(--gf-text)] tabular-nums tracking-tight">
              {displayValue ?? animatedVal.toLocaleString()}
            </p>
            {delta && <p className="mt-1.5 text-xs text-[var(--gf-text-muted)] truncate">{delta}</p>}
          </div>
          <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${iconTint}`}>
            {icon}
          </div>
        </Wrapper>
      </ClayCard>
    </motion.div>
  );
}

interface ChartCardProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function ChartCard({ title, subtitle, action, children, className = '' }: ChartCardProps) {
  return (
    <ClayCard className={`flex flex-col ${className}`}>
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-[var(--gf-text)] truncate">{title}</h3>
          {subtitle && <p className="text-xs text-[var(--gf-text-muted)] mt-0.5">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="w-full overflow-x-auto">
        <div className="min-w-[300px] h-[250px]">{children}</div>
      </div>
    </ClayCard>
  );
}
