import React, { useMemo, useState } from 'react';
import { Plus, Printer, RotateCcw, Banknote, Clock, CheckCircle2, FileText } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { useGymData } from '../contexts/GymDataContext';
import { useToast } from '../contexts/ToastContext';
import { ClayButton, ClayCard, ClayInput, ClaySelect, SearchBar, StatusBadge } from '../components/ui/ClayPrimitives';
import { ChartCard, StatCard } from '../components/ui/StatCard';
import { DataTable, type DataColumn } from '../components/ui/DataDisplay';
import { Modal } from '../components/ui/Overlays';
import { formatCurrency, formatDate, getTodayISO } from '../utils/formatters';
import { hasPermission } from '../utils/rbac';
import type { PaymentMethod, PaymentRecord } from '../types/gym';

const STATUS_COLORS = ['#31B985', '#F2B84B', '#8B7CF6', '#E66B75', '#777D95'];

export function PaymentsPage() {
  const { user } = useAuth();
  const { members, plans, payments, settings, recordPayment, settlePaymentBalance, refundPayment } = useGymData();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [recordOpen, setRecordOpen] = useState(false);
  const [invoicePayment, setInvoicePayment] = useState<PaymentRecord | null>(null);
  const [settleTarget, setSettleTarget] = useState<PaymentRecord | null>(null);
  const [settleAmount, setSettleAmount] = useState('');
  const [refundTarget, setRefundTarget] = useState<PaymentRecord | null>(null);
  const [refundReason, setRefundReason] = useState('');

  const defaultPlan = plans[2] || plans[0];
  const defaultTotal = defaultPlan
    ? (defaultPlan.price * (1 + (settings.taxRatePct || 0) / 100)).toFixed(2)
    : '5000.00';

  // Record Payment form
  const [memberId, setMemberId] = useState(members[0]?.id || '');
  const [planName, setPlanName] = useState(defaultPlan?.name || 'Monthly');
  const [amount, setAmount] = useState(defaultTotal);
  const [amountPaid, setAmountPaid] = useState(defaultTotal);
  const [method, setMethod] = useState<PaymentMethod>('card');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [paymentDate, setPaymentDate] = useState(getTodayISO());
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const canRecord = hasPermission(user?.role, 'record_payments');
  const canRefund = hasPermission(user?.role, 'issue_refunds');

  const totals = useMemo(() => {
    const collected = payments
      .filter((p) => p.status === 'paid' || p.status === 'partially_paid')
      .reduce((s, p) => s + p.amountPaid, 0);
    const outstanding = payments
      .filter((p) => p.status === 'pending' || p.status === 'partially_paid')
      .reduce((s, p) => s + Math.max(0, p.amount - p.amountPaid), 0);
    const refunded = payments
      .filter((p) => p.status === 'refunded')
      .reduce((s, p) => s + p.amount, 0);
    return { collected, outstanding, refunded };
  }, [payments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments
      .filter((p) => (statusFilter === 'all' ? true : p.status === statusFilter))
      .filter((p) =>
        !q
          ? true
          : p.memberName.toLowerCase().includes(q) ||
            p.invoiceNumber.toLowerCase().includes(q) ||
            p.referenceNumber.toLowerCase().includes(q)
      );
  }, [payments, statusFilter, search]);

  const incomeByDate = useMemo(() => {
    const map = new Map<string, number>();
    payments
      .filter((p) => p.amountPaid > 0)
      .forEach((p) => {
        const key = p.paymentDate.slice(5);
        map.set(key, (map.get(key) || 0) + p.amountPaid);
      });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, collected]) => ({ date, collected: Number(collected.toFixed(2)) }));
  }, [payments]);

  const statusBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    payments.forEach((p) => {
      map.set(p.status, (map.get(p.status) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [payments]);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const rec = await recordPayment({
        memberId: memberId || members[0]?.id,
        planName,
        amount: Number(amount),
        amountPaid: Number(amountPaid),
        method,
        referenceNumber,
        notes,
        paymentDate,
      });
      showToast('Payment recorded', 'success', `Invoice ${rec.invoiceNumber} created.`);
      setRecordOpen(false);
    } catch (err) {
      showToast('Payment failed', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handleSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settleTarget) return;
    await settlePaymentBalance(settleTarget.id, Number(settleAmount));
    showToast('Balance updated', 'success');
    setSettleTarget(null);
  };

  const handleRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    try {
      await refundPayment(refundTarget.id, refundReason || 'Authorized refund');
      showToast('Refund recorded', 'info', refundTarget.invoiceNumber);
      setRefundTarget(null);
    } catch (err) {
      showToast('Refund denied', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const columns: DataColumn<PaymentRecord>[] = [
    {
      key: 'invoice',
      header: 'Invoice',
      render: (p) => (
        <div>
          <p className="font-mono-tabular font-semibold text-[var(--gf-text)]">{p.invoiceNumber}</p>
          <p className="text-xs text-[var(--gf-text-muted)]">{p.referenceNumber}</p>
        </div>
      ),
    },
    {
      key: 'member',
      header: 'Member',
      render: (p) => (
        <div>
          <p className="font-semibold">{p.memberName}</p>
          <p className="text-xs text-[var(--gf-text-muted)]">{p.planName}</p>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      render: (p) => <span className="tabular-nums text-xs">{formatDate(p.paymentDate)}</span>,
    },
    {
      key: 'method',
      header: 'Method',
      render: (p) => <span className="capitalize text-xs">{p.method.replace('_', ' ')}</span>,
    },
    {
      key: 'amount',
      header: 'Paid / Total',
      align: 'right',
      render: (p) => (
        <div className="tabular-nums">
          <p className="font-semibold">{formatCurrency(p.amountPaid, p.currency)}</p>
          <p className="text-xs text-[var(--gf-text-muted)]">of {formatCurrency(p.amount, p.currency)}</p>
        </div>
      ),
    },
    { key: 'status', header: 'Status', render: (p) => <StatusBadge status={p.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (p) => (
        <div className="inline-flex items-center gap-1.5">
          <ClayButton size="sm" variant="ghost" onClick={() => setInvoicePayment(p)} icon={<FileText className="w-3.5 h-3.5" />}>
            Invoice
          </ClayButton>
          {canRecord && (p.status === 'pending' || p.status === 'partially_paid') && (
            <ClayButton
              size="sm"
              variant="secondary"
              onClick={() => {
                setSettleTarget(p);
                setSettleAmount(String((p.amount - p.amountPaid).toFixed(2)));
              }}
            >
              Settle
            </ClayButton>
          )}
          {canRefund && p.status === 'paid' && (
            <ClayButton
              size="sm"
              variant="ghost"
              onClick={() => {
                setRefundTarget(p);
                setRefundReason('');
              }}
              icon={<RotateCcw className="w-3.5 h-3.5 text-[var(--gf-error)]" />}
            >
              Refund
            </ClayButton>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-[var(--gf-text)]">Payments & Finance</h2>
          <p className="text-xs text-[var(--gf-text-muted)] mt-0.5">
            Offline & manual payment ledger ({settings.currency} · {settings.taxRatePct}% tax configured)
          </p>
        </div>
        {canRecord && (
          <ClayButton
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              const firstMember = members.find((m) => !m.archived);
              if (firstMember) setMemberId(firstMember.id);
              setRecordOpen(true);
            }}
          >
            Record Payment
          </ClayButton>
        )}
      </div>

      {/* Finance KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Collected"
          value={totals.collected}
          displayValue={formatCurrency(totals.collected, settings.currency)}
          delta={`${payments.filter((p) => p.status === 'paid').length} settled invoices`}
          icon={<Banknote className="w-5 h-5" />}
          tone="success"
        />
        <StatCard
          label="Outstanding Balances"
          value={totals.outstanding}
          displayValue={formatCurrency(totals.outstanding, settings.currency)}
          delta="Pending & partial payments"
          icon={<Clock className="w-5 h-5" />}
          tone="warning"
        />
        <StatCard
          label="Refunded Total"
          value={totals.refunded}
          displayValue={formatCurrency(totals.refunded, settings.currency)}
          delta="Authorized reversals"
          icon={<RotateCcw className="w-5 h-5" />}
          tone="error"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title="Collections Timeline" subtitle="Settled revenue by payment date">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={incomeByDate}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--gf-border)" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--gf-text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--gf-text-muted)' }} />
              <Tooltip
                formatter={(value: unknown) => [formatCurrency(Number(value) || 0, settings.currency), 'Collected']}
                contentStyle={{
                  backgroundColor: 'var(--gf-surface-elevated)',
                  borderColor: 'var(--gf-border)',
                  borderRadius: 14,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="collected" fill="#6558E8" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Payment Status Breakdown" subtitle="Distribution across all recorded invoices">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={statusBreakdown} dataKey="value" nameKey="name" innerRadius={52} outerRadius={86} paddingAngle={3}>
                {statusBreakdown.map((entry, idx) => (
                  <Cell key={entry.name} fill={STATUS_COLORS[idx % STATUS_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--gf-surface-elevated)',
                  borderColor: 'var(--gf-border)',
                  borderRadius: 14,
                  fontSize: 12,
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Transactions Ledger */}
      <ClayCard className="space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex-1">
            <SearchBar value={search} onChange={setSearch} placeholder="Search invoice, member, or reference..." />
          </div>
          <div className="w-full sm:w-48">
            <ClaySelect
              aria-label="Filter payment status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Statuses' },
                { value: 'paid', label: 'Paid' },
                { value: 'partially_paid', label: 'Partially Paid' },
                { value: 'pending', label: 'Pending' },
                { value: 'refunded', label: 'Refunded' },
              ]}
            />
          </div>
        </div>

        <DataTable columns={columns} data={filtered} rowKey={(p) => p.id} />
      </ClayCard>

      {/* Record Payment Modal */}
      <Modal
        open={recordOpen}
        onClose={() => setRecordOpen(false)}
        title="Record Payment"
        subtitle="Logs an invoice & payment entry in the club ledger (no live card gateway connected)."
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <ClaySelect
            label="Member"
            value={memberId}
            onChange={(e) => setMemberId(e.target.value)}
            options={members
              .filter((m) => !m.archived)
              .map((m) => ({ value: m.id, label: `${m.fullName} (${m.memberCode})` }))}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ClaySelect
              label="Plan / Item"
              value={planName}
              onChange={(e) => {
                const chosen = plans.find((p) => p.name === e.target.value);
                setPlanName(e.target.value);
                if (chosen) {
                  const total = (chosen.price * (1 + (settings.taxRatePct || 0) / 100)).toFixed(2);
                  setAmount(total);
                  setAmountPaid(total);
                }
              }}
              options={plans.map((p) => ({ value: p.name, label: `${p.name} (${formatCurrency(p.price, settings.currency)})` }))}
            />
            <ClaySelect
              label="Payment Method"
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              options={[
                { value: 'card', label: 'Card (POS Terminal)' },
                { value: 'cash', label: 'Cash' },
                { value: 'bank_transfer', label: 'Bank Transfer' },
                { value: 'online', label: 'Online Transfer' },
                { value: 'other', label: 'Other' },
              ]}
            />
            <ClayInput
              label={`Invoice Total (${settings.currency})`}
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            <ClayInput
              label={`Amount Paid Now (${settings.currency})`}
              type="number"
              step="0.01"
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
              required
            />
            <ClayInput
              label="Payment Date"
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              required
            />
            <ClayInput
              label="Reference Number"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="POS-90421"
            />
          </div>
          <ClayInput label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional receipt note" />
          <div className="flex justify-end gap-3 pt-2">
            <ClayButton variant="secondary" onClick={() => setRecordOpen(false)}>
              Cancel
            </ClayButton>
            <ClayButton type="submit" loading={saving} icon={<CheckCircle2 className="w-4 h-4" />}>
              Save Payment
            </ClayButton>
          </div>
        </form>
      </Modal>

      {/* Settle Partial Balance Modal */}
      <Modal
        open={Boolean(settleTarget)}
        onClose={() => setSettleTarget(null)}
        title={`Settle Balance · ${settleTarget?.invoiceNumber || ''}`}
        size="sm"
      >
        <form onSubmit={handleSettle} className="space-y-4">
          <ClayInput
            label={`Additional Payment (${settings.currency})`}
            type="number"
            step="0.01"
            value={settleAmount}
            onChange={(e) => setSettleAmount(e.target.value)}
            required
          />
          <div className="flex justify-end gap-3">
            <ClayButton variant="secondary" onClick={() => setSettleTarget(null)}>
              Cancel
            </ClayButton>
            <ClayButton type="submit">Record Settlement</ClayButton>
          </div>
        </form>
      </Modal>

      {/* Refund Authorization Modal */}
      <Modal
        open={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        title={`Authorize Refund · ${refundTarget?.invoiceNumber || ''}`}
        size="sm"
      >
        <form onSubmit={handleRefund} className="space-y-4">
          <p className="text-xs text-[var(--gf-text-muted)]">
            Refunding {refundTarget ? formatCurrency(refundTarget.amountPaid, refundTarget.currency) : ''} for {refundTarget?.memberName}.
          </p>
          <ClayInput
            label="Refund Reason"
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            placeholder="Plan cancellation within 7 days"
            required
          />
          <div className="flex justify-end gap-3">
            <ClayButton variant="secondary" onClick={() => setRefundTarget(null)}>
              Cancel
            </ClayButton>
            <ClayButton type="submit" variant="danger">
              Confirm Refund
            </ClayButton>
          </div>
        </form>
      </Modal>

      {/* Printable Invoice & Receipt Modal */}
      <Modal
        open={Boolean(invoicePayment)}
        onClose={() => setInvoicePayment(null)}
        title={`Invoice ${invoicePayment?.invoiceNumber || ''}`}
        size="md"
      >
        {invoicePayment && (
          <div className="space-y-5">
            <div className="clay-inset p-5 space-y-4">
              <div className="flex items-start justify-between gap-4 border-b border-[var(--gf-border)] pb-4">
                <div>
                  <h4 className="text-lg font-display font-bold text-[var(--gf-text)]">{settings.gymName}</h4>
                  <p className="text-xs text-[var(--gf-text-muted)]">{settings.address}</p>
                  <p className="text-xs text-[var(--gf-text-muted)]">{settings.phone} · {settings.email}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-[var(--gf-text-muted)]">RECEIPT</p>
                  <p className="font-mono-tabular font-bold text-sm">{invoicePayment.invoiceNumber}</p>
                  <p className="text-xs text-[var(--gf-text-muted)] tabular-nums">{formatDate(invoicePayment.paymentDate)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="text-[var(--gf-text-muted)]">Billed To</p>
                  <p className="font-semibold text-[var(--gf-text)] mt-0.5">{invoicePayment.memberName}</p>
                </div>
                <div>
                  <p className="text-[var(--gf-text-muted)]">Payment Method</p>
                  <p className="font-semibold text-[var(--gf-text)] mt-0.5 capitalize">
                    {invoicePayment.method.replace('_', ' ')} ({invoicePayment.referenceNumber})
                  </p>
                </div>
              </div>

              <div className="border-t border-b border-[var(--gf-border)] py-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span>{invoicePayment.planName}</span>
                  <span className="tabular-nums font-medium">
                    {formatCurrency(invoicePayment.amount - invoicePayment.taxAmount, invoicePayment.currency)}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--gf-text-muted)]">
                  <span>Tax ({settings.taxRatePct}%)</span>
                  <span className="tabular-nums">{formatCurrency(invoicePayment.taxAmount, invoicePayment.currency)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm font-bold">
                <span>Total Paid</span>
                <span className="tabular-nums text-[var(--gf-primary)]">
                  {formatCurrency(invoicePayment.amountPaid, invoicePayment.currency)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-3 no-print">
              <ClayButton variant="secondary" onClick={() => setInvoicePayment(null)}>
                Close
              </ClayButton>
              <ClayButton icon={<Printer className="w-4 h-4" />} onClick={() => window.print()}>
                Print Invoice
              </ClayButton>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
