import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useGymData } from '../contexts/GymDataContext';
import { useToast } from '../contexts/ToastContext';
import { ClayButton, ClayCard, ClaySelect } from '../components/ui/ClayPrimitives';
import { ChartCard } from '../components/ui/StatCard';
import { DataTable, DateRangePicker } from '../components/ui/DataDisplay';
import { addDaysISO, exportToCSV, formatCurrency, formatDate, getTodayISO } from '../utils/formatters';

type ReportKey =
  | 'member_growth'
  | 'membership_status'
  | 'renewals'
  | 'revenue'
  | 'outstanding'
  | 'attendance'
  | 'trainer_performance'
  | 'class_participation'
  | 'equipment_maintenance';

const REPORT_OPTIONS: Array<{ value: ReportKey; label: string }> = [
  { value: 'revenue', label: '01. Revenue Report' },
  { value: 'outstanding', label: '02. Outstanding Payments' },
  { value: 'member_growth', label: '03. Member Growth' },
  { value: 'membership_status', label: '04. Membership Status' },
  { value: 'renewals', label: '05. Membership Renewals' },
  { value: 'attendance', label: '06. Attendance Report' },
  { value: 'trainer_performance', label: '07. Trainer Performance' },
  { value: 'class_participation', label: '08. Class Participation' },
  { value: 'equipment_maintenance', label: '09. Equipment Maintenance' },
];

export function ReportsPage() {
  const {
    members,
    memberships,
    payments,
    attendance,
    trainers,
    classes,
    maintenanceRecords,
    settings,
  } = useGymData();
  const { showToast } = useToast();

  const today = getTodayISO();
  const [report, setReport] = useState<ReportKey>('revenue');
  const [startDate, setStartDate] = useState(() => addDaysISO(today, -60));
  const [endDate, setEndDate] = useState(today);

  const reportData = useMemo(() => {
    switch (report) {
      case 'revenue': {
        const rows = payments.filter(
          (p) => (p.status === 'paid' || p.status === 'partially_paid') && p.paymentDate >= startDate && p.paymentDate <= endDate
        );
        // Never add amounts from different currencies without an explicit FX rate.
        const localCurrencyRows = rows.filter((r) => (r.currency || settings.currency) === settings.currency);
        const otherCurrencyCount = rows.length - localCurrencyRows.length;
        const total = localCurrencyRows.reduce((s, r) => s + r.amountPaid, 0);
        return {
          summary: [
            { label: `Settled Revenue (${settings.currency})`, value: formatCurrency(total, settings.currency) },
            { label: 'Invoices Count', value: String(rows.length) },
            { label: `Average Ticket (${settings.currency})`, value: formatCurrency(localCurrencyRows.length ? total / localCurrencyRows.length : 0, settings.currency) },
            ...(otherCurrencyCount ? [{ label: 'Invoices in Other Currencies', value: String(otherCurrencyCount) }] : []),
          ],
          chart: localCurrencyRows.slice(0, 12).map((r) => ({ name: r.invoiceNumber, value: r.amountPaid })),
          csv: rows.map((r) => ({ Invoice: r.invoiceNumber, Member: r.memberName, Date: r.paymentDate, Currency: r.currency || settings.currency, AmountPaid: r.amountPaid, Method: r.method })),
          tableRows: rows.map((r) => ({ id: r.id, col1: r.invoiceNumber, col2: r.memberName, col3: formatDate(r.paymentDate), col4: formatCurrency(r.amountPaid, r.currency) })),
          headers: ['Invoice', 'Member', 'Date', 'Collected'],
        };
      }
      case 'outstanding': {
        const rows = payments.filter((p) => p.status === 'pending' || p.status === 'partially_paid');
        const localCurrencyRows = rows.filter((r) => (r.currency || settings.currency) === settings.currency);
        const otherCurrencyCount = rows.length - localCurrencyRows.length;
        const totalDue = localCurrencyRows.reduce((s, p) => s + Math.max(0, p.amount - p.amountPaid), 0);
        return {
          summary: [
            { label: `Outstanding (${settings.currency})`, value: formatCurrency(totalDue, settings.currency) },
            { label: 'Open Invoices', value: String(rows.length) },
            ...(otherCurrencyCount ? [{ label: 'Invoices in Other Currencies', value: String(otherCurrencyCount) }] : []),
          ],
          chart: localCurrencyRows.map((r) => ({ name: r.memberName.split(' ')[0], value: Number((r.amount - r.amountPaid).toFixed(2)) })),
          csv: rows.map((r) => ({ Invoice: r.invoiceNumber, Member: r.memberName, Currency: r.currency || settings.currency, BalanceDue: (r.amount - r.amountPaid).toFixed(2), Status: r.status })),
          tableRows: rows.map((r) => ({ id: r.id, col1: r.invoiceNumber, col2: r.memberName, col3: r.status, col4: formatCurrency(r.amount - r.amountPaid, r.currency) })),
          headers: ['Invoice', 'Member', 'Status', 'Balance Due'],
        };
      }
      case 'member_growth': {
        const map = new Map<string, number>();
        members.filter((m) => !m.archived).forEach((m) => {
          const month = (m.registrationDate || today).slice(0, 7);
          map.set(month, (map.get(month) || 0) + 1);
        });
        const chart = Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([name, value]) => ({ name, value }));
        return {
          summary: [
            { label: 'Total Roster', value: String(members.filter((m) => !m.archived).length) },
            { label: 'Months Tracked', value: String(chart.length) },
          ],
          chart,
          csv: chart.map((c) => ({ Month: c.name, NewRegistrations: c.value })),
          tableRows: chart.map((c) => ({ id: c.name, col1: c.name, col2: 'New Registrations', col3: 'Monthly Cohort', col4: String(c.value) })),
          headers: ['Month', 'Metric', 'Scope', 'Count'],
        };
      }
      case 'membership_status': {
        const counts = ['active', 'expired', 'suspended', 'pending'].map((st) => ({
          name: st,
          value: members.filter((m) => !m.archived && m.status === st).length,
        }));
        return {
          summary: counts.map((c) => ({ label: c.name.toUpperCase(), value: String(c.value) })),
          chart: counts,
          csv: counts.map((c) => ({ Status: c.name, Members: c.value })),
          tableRows: counts.map((c) => ({ id: c.name, col1: c.name.toUpperCase(), col2: 'Roster Count', col3: 'Current', col4: String(c.value) })),
          headers: ['Status', 'Category', 'Period', 'Count'],
        };
      }
      case 'renewals': {
        const rows = memberships.filter((r) => r.actionType === 'renewed' || r.actionType === 'upgraded');
        return {
          summary: [
            { label: 'Renewals & Upgrades', value: String(rows.length) },
            { label: 'Total Value', value: formatCurrency(rows.reduce((s, r) => s + r.price, 0), settings.currency) },
          ],
          chart: rows.slice(0, 10).map((r) => ({ name: r.memberName.split(' ')[0], value: r.price })),
          csv: rows.map((r) => ({ Member: r.memberName, Plan: r.planName, Action: r.actionType, Currency: settings.currency, Price: r.price, Expiry: r.expiryDate })),
          tableRows: rows.map((r) => ({ id: r.id, col1: r.memberName, col2: r.planName, col3: r.actionType, col4: formatCurrency(r.price, settings.currency) })),
          headers: ['Member', 'Plan', 'Action', 'Price'],
        };
      }
      case 'attendance': {
        const rows = attendance.filter((a) => a.date >= startDate && a.date <= endDate);
        const byDay = new Map<string, number>();
        rows.forEach((r) => byDay.set(r.date, (byDay.get(r.date) || 0) + 1));
        const chart = Array.from(byDay.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([name, value]) => ({ name: name.slice(5), value }));
        return {
          summary: [
            { label: 'Check-Ins in Range', value: String(rows.length) },
            { label: 'QR Scans', value: String(rows.filter((r) => r.method === 'qr').length) },
          ],
          chart,
          csv: rows.map((r) => ({ Date: r.date, Member: r.memberName, Method: r.method, Status: r.status })),
          tableRows: rows.slice(0, 20).map((r) => ({ id: r.id, col1: r.memberName, col2: r.memberCode, col3: formatDate(r.date), col4: r.method.toUpperCase() })),
          headers: ['Member', 'Code', 'Date', 'Method'],
        };
      }
      case 'trainer_performance': {
        const rows = trainers.map((t) => {
          const clients = members.filter((m) => !m.archived && m.assignedTrainerId === t.id).length;
          const classCount = classes.filter((c) => c.trainerId === t.id).length;
          return { id: t.id, name: t.name, spec: t.specialization, clients, classCount };
        });
        return {
          summary: [
            { label: 'Active Coaches', value: String(trainers.filter((t) => t.status === 'active').length) },
            { label: 'Total Assigned Clients', value: String(rows.reduce((s, r) => s + r.clients, 0)) },
          ],
          chart: rows.map((r) => ({ name: r.name.split(' ')[0], value: r.clients })),
          csv: rows.map((r) => ({ Trainer: r.name, Specialization: r.spec, AssignedClients: r.clients, Classes: r.classCount })),
          tableRows: rows.map((r) => ({ id: r.id, col1: r.name, col2: r.spec, col3: `${r.classCount} classes`, col4: `${r.clients} clients` })),
          headers: ['Trainer', 'Specialization', 'Classes', 'Assigned Clients'],
        };
      }
      case 'class_participation': {
        const rows = classes.map((c) => ({
          id: c.id,
          name: c.title,
          fillRate: Math.round((c.enrolledCount / c.capacity) * 100),
          enrolled: `${c.enrolledCount}/${c.capacity}`,
          date: c.date,
        }));
        return {
          summary: [
            { label: 'Scheduled Classes', value: String(classes.length) },
            { label: 'Total Seats Filled', value: String(classes.reduce((s, c) => s + c.enrolledCount, 0)) },
          ],
          chart: rows.map((r) => ({ name: r.name.slice(0, 14), value: r.fillRate })),
          csv: rows.map((r) => ({ Class: r.name, Date: r.date, Enrolled: r.enrolled, FillRatePct: r.fillRate })),
          tableRows: rows.map((r) => ({ id: r.id, col1: r.name, col2: formatDate(r.date), col3: r.enrolled, col4: `${r.fillRate}%` })),
          headers: ['Class', 'Date', 'Seats', 'Fill Rate'],
        };
      }
      case 'equipment_maintenance': {
        const totalCost = maintenanceRecords.reduce((s, r) => s + r.cost, 0);
        return {
          summary: [
            { label: 'Service Records', value: String(maintenanceRecords.length) },
            { label: 'Maintenance Spend', value: formatCurrency(totalCost, settings.currency) },
          ],
          chart: maintenanceRecords.map((r) => ({ name: r.equipmentName.slice(0, 14), value: r.cost })),
          csv: maintenanceRecords.map((r) => ({ Equipment: r.equipmentName, Type: r.type, Technician: r.technician, Currency: settings.currency, Cost: r.cost, Status: r.status })),
          tableRows: maintenanceRecords.map((r) => ({ id: r.id, col1: r.equipmentName, col2: r.type, col3: r.status, col4: formatCurrency(r.cost, settings.currency) })),
          headers: ['Equipment', 'Service Type', 'Status', 'Cost'],
        };
      }
    }
  }, [report, payments, members, memberships, attendance, trainers, classes, maintenanceRecords, settings, startDate, endDate, today]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-display font-bold text-[var(--gf-text)]">Reports & Analytics</h2>
          <p className="text-xs text-[var(--gf-text-muted)] mt-0.5">
            Generated live from stored club records · Export CSV or print summary
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ClayButton
            variant="secondary"
            icon={<Download className="w-4 h-4" />}
            onClick={() => {
              exportToCSV(reportData.csv as Array<Record<string, unknown>>, `gymflow-${report}-report`);
              showToast('Report exported to CSV', 'success');
            }}
          >
            Export CSV
          </ClayButton>
          <ClayButton icon={<Printer className="w-4 h-4" />} onClick={() => window.print()}>
            Print Report
          </ClayButton>
        </div>
      </div>

      <ClayCard padding="sm" className="flex flex-col md:flex-row md:items-end justify-between gap-4 no-print">
        <div className="md:w-72">
          <ClaySelect
            label="Select Report"
            value={report}
            onChange={(e) => setReport(e.target.value as ReportKey)}
            options={REPORT_OPTIONS}
          />
        </div>
        <DateRangePicker
          startDate={startDate}
          endDate={endDate}
          onStartChange={setStartDate}
          onEndChange={setEndDate}
        />
      </ClayCard>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {reportData.summary.map((item) => (
          <ClayCard key={item.label}>
            <p className="text-xs text-[var(--gf-text-muted)]">{item.label}</p>
            <p className="text-2xl font-display font-bold text-[var(--gf-text)] mt-1.5 tabular-nums">{item.value}</p>
          </ClayCard>
        ))}
      </div>

      <ChartCard title={REPORT_OPTIONS.find((o) => o.value === report)?.label || 'Report Chart'}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={reportData.chart}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--gf-border)" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--gf-text-muted)' }} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--gf-text-muted)' }} />
            <Tooltip
              formatter={(value: unknown) => {
                const isFinancial =
                  report === 'revenue' ||
                  report === 'outstanding' ||
                  report === 'renewals' ||
                  report === 'equipment_maintenance';
                return isFinancial
                  ? [formatCurrency(Number(value) || 0, settings.currency), 'Amount']
                  : [String(value), 'Value'];
              }}
              contentStyle={{
                backgroundColor: 'var(--gf-surface-elevated)',
                borderColor: 'var(--gf-border)',
                borderRadius: 14,
                fontSize: 12,
              }}
            />
            <Bar dataKey="value" fill="#6558E8" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ClayCard>
        <DataTable
          columns={[
            { key: 'col1', header: reportData.headers[0], render: (r) => <span className="font-semibold">{r.col1}</span> },
            { key: 'col2', header: reportData.headers[1], render: (r) => r.col2 },
            { key: 'col3', header: reportData.headers[2], render: (r) => <span className="capitalize">{r.col3}</span> },
            { key: 'col4', header: reportData.headers[3], align: 'right', render: (r) => <span className="font-mono-tabular font-semibold">{r.col4}</span> },
          ]}
          data={reportData.tableRows}
          rowKey={(r) => r.id}
        />
      </ClayCard>
    </div>
  );
}
