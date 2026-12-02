import React from 'react';
import { ChevronLeft, ChevronRight, Inbox, AlertCircle, Calendar } from 'lucide-react';
import { ClayButton, ClayCard } from './ClayPrimitives';

export interface DataColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: DataColumn<T>[];
  data: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  mobileCardRender?: (row: T) => React.ReactNode;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  onRowClick,
  mobileCardRender,
}: DataTableProps<T>) {
  return (
    <>
      {mobileCardRender && (
        <div className="grid grid-cols-1 gap-3 md:hidden">
          {data.map((row) => (
            <div
              key={rowKey(row)}
              onClick={() => onRowClick?.(row)}
              className={onRowClick ? 'cursor-pointer' : ''}
            >
              {mobileCardRender(row)}
            </div>
          ))}
        </div>
      )}

      <div className={`${mobileCardRender ? 'hidden md:block' : 'block'} overflow-x-auto`}>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--gf-border)]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`py-3 px-4 text-xs font-semibold text-[var(--gf-text-muted)] whitespace-nowrap ${
                    col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--gf-border)]">
            {data.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={() => onRowClick?.(row)}
                className={`transition-colors hover:bg-[var(--gf-surface-sunken)]/55 ${
                  onRowClick ? 'cursor-pointer' : ''
                }`}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`py-3 px-4 text-sm text-[var(--gf-text)] ${
                      col.align === 'right' ? 'text-right tabular-nums' : col.align === 'center' ? 'text-center' : 'text-left'
                    }`}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
}

export function Pagination({ page, totalPages, totalItems, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--gf-border)]">
      <p className="text-xs text-[var(--gf-text-muted)] tabular-nums">
        Page {page} of {totalPages} · {totalItems} total records
      </p>
      <div className="flex items-center gap-2">
        <ClayButton
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          icon={<ChevronLeft className="w-4 h-4" />}
        >
          Previous
        </ClayButton>
        <ClayButton
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="w-4 h-4" />
        </ClayButton>
      </div>
    </div>
  );
}

interface DateRangePickerProps {
  startDate: string;
  endDate: string;
  onStartChange: (val: string) => void;
  onEndChange: (val: string) => void;
}

export function DateRangePicker({ startDate, endDate, onStartChange, onEndChange }: DateRangePickerProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-2 clay-inset px-3 min-h-[42px]">
        <Calendar className="w-3.5 h-3.5 text-[var(--gf-text-muted)] shrink-0" />
        <input
          type="date"
          value={startDate}
          onChange={(e) => onStartChange(e.target.value)}
          aria-label="Start date"
          className="bg-transparent text-xs text-[var(--gf-text)] focus:outline-none tabular-nums"
        />
        <span className="text-xs text-[var(--gf-text-muted)]">to</span>
        <input
          type="date"
          value={endDate}
          onChange={(e) => onEndChange(e.target.value)}
          aria-label="End date"
          className="bg-transparent text-xs text-[var(--gf-text)] focus:outline-none tabular-nums"
        />
      </div>
    </div>
  );
}

export function LoadingSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 rounded-2xl clay-inset animate-pulse opacity-70" />
      ))}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export function EmptyState({ title, description, actionLabel, onAction, icon }: EmptyStateProps) {
  return (
    <ClayCard className="py-12 px-6 text-center flex flex-col items-center justify-center gap-3">
      <div className="w-12 h-12 rounded-2xl bg-[var(--gf-primary)]/12 text-[var(--gf-primary)] flex items-center justify-center">
        {icon || <Inbox className="w-6 h-6" />}
      </div>
      <div className="max-w-sm space-y-1">
        <h3 className="text-base font-semibold text-[var(--gf-text)]">{title}</h3>
        <p className="text-sm text-[var(--gf-text-muted)]">{description}</p>
      </div>
      {actionLabel && onAction && (
        <ClayButton className="mt-2" onClick={onAction}>
          {actionLabel}
        </ClayButton>
      )}
    </ClayCard>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ title = 'Unable to load records', message, onRetry }: ErrorStateProps) {
  return (
    <ClayCard className="py-10 px-6 text-center flex flex-col items-center justify-center gap-3">
      <div className="w-12 h-12 rounded-2xl bg-[var(--gf-error)]/15 text-[var(--gf-error)] flex items-center justify-center">
        <AlertCircle className="w-6 h-6" />
      </div>
      <div className="max-w-md space-y-1">
        <h3 className="text-base font-semibold text-[var(--gf-text)]">{title}</h3>
        <p className="text-sm text-[var(--gf-text-muted)]">{message}</p>
      </div>
      {onRetry && (
        <ClayButton variant="secondary" onClick={onRetry}>
          Try Again
        </ClayButton>
      )}
    </ClayCard>
  );
}
