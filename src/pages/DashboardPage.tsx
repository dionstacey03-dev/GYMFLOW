import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserPlus,
  AlertTriangle,
  Banknote,
  Clock,
  Activity,
  Award,
  Plus,
  QrCode,
  CreditCard,
  CalendarPlus,
  IdCard,
  Database,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { useGymData } from '../contexts/GymDataContext';
import { useToast } from '../contexts/ToastContext';
import { StatCard, ChartCard } from '../components/ui/StatCard';
import { ClayButton, ClayCard, DashboardCard, MemberAvatar, StatusBadge } from '../components/ui/ClayPrimitives';
import { DateRangePicker } from '../components/ui/DataDisplay';
import { MemberFormModal } from '../components/members/MemberFormModal';
import { addDaysISO, daysRemaining, formatCurrency, formatDate, formatTimeOnly, getTodayISO } from '../utils/formatters';
import { hasPermission } from '../utils/rbac';

const CHART_COLORS = ['#6558E8', '#55C6B4', '#8B7CF6', '#31B985', '#F2B84B', '#E66B75'];

export function DashboardPage() {
  const { user, mode } = useAuth();
  const {
    members,
    plans,
    attendance,
    payments,
    trainers,
    classes,
    settings,
    checkOutMember,
    seedFirestoreStarterData,
  } = useGymData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const today = getTodayISO();
  const [startDate, setStartDate] = useState(() => addDaysISO(today, -30));
  const [endDate, setEndDate] = useState(today);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const activeMembersList = useMemo(() => members.filter((m) => !m.archived), [members]);

  const stats = useMemo(() => {
    const currentMonthPrefix = today.slice(0, 7);
    const totalMembers = activeMembersList.length;
    const activeMembers = activeMembersList.filter((m) => m.status === 'active').length;
    const newThisMonth = activeMembersList.filter((m) => m.registrationDate?.startsWith(currentMonthPrefix)).length;
    const expiredMemberships = activeMembersList.filter((m) => m.status === 'expired').length;

    const rangePayments = payments.filter((p) => p.paymentDate >= startDate && p.paymentDate <= endDate);
    const monthlyRevenue = rangePayments
      .filter((p) => p.status === 'paid' || p.status === 'partially_paid')
      .reduce((sum, p) => sum + p.amountPaid, 0);

    const outstandingPayments = payments
      .filter((p) => p.status === 'pending' || p.status === 'partially_paid')
      .reduce((sum, p) => sum + Math.max(0, p.amount - p.amountPaid), 0);

    const todaysAttendance = attendance.filter((a) => a.date === today).length;
    const activeTrainers = trainers.filter((t) => t.status === 'active').length;

    return {
      totalMembers,
      activeMembers,
      newThisMonth,
      expiredMemberships,
      monthlyRevenue,
      outstandingPayments,
      todaysAttendance,
      activeTrainers,
    };
  }, [activeMembersList, payments, attendance, trainers, today, startDate, endDate]);

  // Revenue by Date / Month derived from actual stored payments
  const revenueChartData = useMemo(() => {
    const map = new Map<string, number>();
    payments
      .filter((p) => p.status === 'paid' || p.status === 'partially_paid')
      .filter((p) => p.paymentDate >= startDate && p.paymentDate <= endDate)
      .forEach((p) => {
        const key = p.paymentDate.slice(5); // MM-DD
        map.set(key, (map.get(key) || 0) + p.amountPaid);
      });
    const sorted = Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, revenue]) => ({ date, revenue: Number(revenue.toFixed(2)) }));
    return sorted.length > 0 ? sorted : [{ date: today.slice(5), revenue: 0 }];
  }, [payments, startDate, endDate, today]);

  // Attendance trend across last 7 days in range
  const attendanceTrendData = useMemo(() => {
    const days: Array<{ day: string; checkIns: number }> = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = addDaysISO(endDate, -offset);
      const count = attendance.filter((a) => a.date === d).length;
      days.push({ day: d.slice(5), checkIns: count });
    }
    return days;
  }, [attendance, endDate]);

  // Membership Growth by registration month
  const growthChartData = useMemo(() => {
    const map = new Map<string, number>();
    activeMembersList.forEach((m) => {
      const key = (m.registrationDate || today).slice(0, 7);
      map.set(key, (map.get(key) || 0) + 1);
    });
    const entries = Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
    let running = 0;
    return entries.map(([month, joined]) => {
      running += joined;
      return { month, joined, total: running };
    });
  }, [activeMembersList, today]);

  // Membership plan distribution
  const planDistributionData = useMemo(() => {
    const counts = new Map<string, number>();
    activeMembersList.forEach((m) => {
      counts.set(m.planName || 'Unassigned', (counts.get(m.planName || 'Unassigned') || 0) + 1);
    });
    return Array.from(counts.entries()).map(([name, value]) => ({ name, value }));
  }, [activeMembersList]);

  const todaysCheckIns = useMemo(
    () => attendance.filter((a) => a.date === today).slice(0, 6),
    [attendance, today]
  );

  const upcomingExpirations = useMemo(
    () =>
      activeMembersList
        .filter((m) => m.status === 'active')
        .map((m) => ({ member: m, days: daysRemaining(m.membershipExpiryDate) }))
        .filter((item) => item.days >= 0 && item.days <= 14)
        .sort((a, b) => a.days - b.days)
        .slice(0, 5),
    [activeMembersList]
  );

  const recentPayments = useMemo(() => payments.slice(0, 5), [payments]);
  const recentRegistrations = useMemo(() => activeMembersList.slice(0, 5), [activeMembersList]);
  const trainerActivity = useMemo(
    () =>
      trainers.slice(0, 5).map((t) => ({
        trainer: t,
        memberCount: activeMembersList.filter((m) => m.assignedTrainerId === t.id).length,
        classCount: classes.filter((c) => c.trainerId === t.id && c.status === 'scheduled').length,
      })),
    [trainers, activeMembersList, classes]
  );

  const canManageMembers = hasPermission(user?.role, 'manage_members');
  const canRecordPayments = hasPermission(user?.role, 'record_payments');
  const canSeedFirestore = mode === 'firebase' && (user?.role === 'owner' || user?.role === 'admin') && members.length === 0 && plans.length === 0;

  const handleSeedFirestore = async () => {
    setSeeding(true);
    try {
      await seedFirestoreStarterData();
      showToast('Starter gym catalog loaded to Cloud Firestore', 'success');
    } catch (err) {
      showToast('Seed failed', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cloud Firestore First-Run Seeder Banner (only shown when empty in live Firebase mode) */}
      {canSeedFirestore && (
        <ClayCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--gf-primary)]/15 text-[var(--gf-primary)] flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-display font-bold text-[var(--gf-text)]">
                Your Cloud Firestore workspace is ready
              </h2>
              <p className="text-xs text-[var(--gf-text-muted)] mt-0.5">
                Start adding real members and plans, or load a starter club dataset (plans, trainers, exercises, equipment, and sample records).
              </p>
            </div>
          </div>
          <ClayButton onClick={handleSeedFirestore} loading={seeding}>
            Load Starter Data
          </ClayButton>
        </ClayCard>
      )}

      {/* Header Row & Date Range Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-display font-bold text-[var(--gf-text)]">
            Welcome back, {user?.displayName?.split(' ')[0] || 'Coach'}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--gf-text-muted)] mt-0.5">
            {settings.gymName} · Live operations overview
          </p>
        </div>
        <DateRangePicker
          startDate={startDate}
          endDate={endDate}
          onStartChange={setStartDate}
          onEndChange={setEndDate}
        />
      </div>

      {/* Quick Actions Strip */}
      <ClayCard padding="sm">
        <div className="flex flex-wrap items-center gap-2.5">
          {canManageMembers && (
            <ClayButton size="sm" icon={<Plus className="w-4 h-4" />} onClick={() => setAddMemberOpen(true)}>
              Add Member
            </ClayButton>
          )}
          <ClayButton
            size="sm"
            variant="secondary"
            icon={<QrCode className="w-4 h-4" />}
            onClick={() => navigate('/attendance')}
          >
            Register Attendance
          </ClayButton>
          {hasPermission(user?.role, 'manage_memberships') && (
            <ClayButton
              size="sm"
              variant="secondary"
              icon={<IdCard className="w-4 h-4" />}
              onClick={() => navigate('/memberships')}
            >
              Create Membership
            </ClayButton>
          )}
          {canRecordPayments && (
            <ClayButton
              size="sm"
              variant="secondary"
              icon={<CreditCard className="w-4 h-4" />}
              onClick={() => navigate('/payments')}
            >
              Record Payment
            </ClayButton>
          )}
          {hasPermission(user?.role, 'manage_trainers') && (
            <ClayButton
              size="sm"
              variant="secondary"
              icon={<UserCheck className="w-4 h-4" />}
              onClick={() => navigate('/trainers')}
            >
              Add Trainer
            </ClayButton>
          )}
          <ClayButton
            size="sm"
            variant="secondary"
            icon={<CalendarPlus className="w-4 h-4" />}
            onClick={() => navigate('/classes')}
          >
            Schedule Class
          </ClayButton>
        </div>
      </ClayCard>

      {/* 8 KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Members"
          value={stats.totalMembers}
          delta={`${stats.activeMembers} active profiles`}
          icon={<Users className="w-5 h-5" />}
          tone="primary"
          onClick={canManageMembers ? () => navigate('/members') : undefined}
          delay={0}
        />
        <StatCard
          label="Active Members"
          value={stats.activeMembers}
          delta={`${stats.totalMembers ? Math.round((stats.activeMembers / stats.totalMembers) * 100) : 0}% active rate`}
          icon={<UserCheck className="w-5 h-5" />}
          tone="success"
          delay={0.03}
        />
        <StatCard
          label="New This Month"
          value={stats.newThisMonth}
          delta="Joined current month"
          icon={<UserPlus className="w-5 h-5" />}
          tone="accent"
          delay={0.06}
        />
        <StatCard
          label="Expired Memberships"
          value={stats.expiredMemberships}
          delta="Require renewal follow-up"
          icon={<AlertTriangle className="w-5 h-5" />}
          tone="error"
          onClick={() => navigate('/memberships')}
          delay={0.09}
        />
        <StatCard
          label="Revenue (Selected Range)"
          value={stats.monthlyRevenue}
          displayValue={formatCurrency(stats.monthlyRevenue, settings.currency)}
          delta={`${startDate} to ${endDate}`}
          icon={<Banknote className="w-5 h-5" />}
          tone="success"
          onClick={canRecordPayments ? () => navigate('/payments') : undefined}
          delay={0.12}
        />
        <StatCard
          label="Outstanding Balances"
          value={stats.outstandingPayments}
          displayValue={formatCurrency(stats.outstandingPayments, settings.currency)}
          delta="Pending & partial invoices"
          icon={<Clock className="w-5 h-5" />}
          tone="warning"
          onClick={canRecordPayments ? () => navigate('/payments') : undefined}
          delay={0.15}
        />
        <StatCard
          label="Today's Attendance"
          value={stats.todaysAttendance}
          delta={`${attendance.filter((a) => a.date === today && a.status === 'checked_in').length} currently inside`}
          icon={<Activity className="w-5 h-5" />}
          tone="primary"
          onClick={() => navigate('/attendance')}
          delay={0.18}
        />
        <StatCard
          label="Active Trainers"
          value={stats.activeTrainers}
          delta={`${trainers.length} total coaching staff`}
          icon={<Award className="w-5 h-5" />}
          tone="accent"
          onClick={() => navigate('/trainers')}
          delay={0.21}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title="Revenue Trend" subtitle={`Paid collections (${startDate} – ${endDate})`}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={revenueChartData}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6558E8" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#6558E8" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--gf-border)" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--gf-text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--gf-text-muted)' }} />
              <Tooltip
                formatter={(value: unknown) => [formatCurrency(Number(value) || 0, settings.currency), 'Revenue']}
                contentStyle={{
                  backgroundColor: 'var(--gf-surface-elevated)',
                  borderColor: 'var(--gf-border)',
                  borderRadius: 14,
                  fontSize: 12,
                }}
              />
              <Area type="monotone" dataKey="revenue" stroke="#6558E8" strokeWidth={2.5} fill="url(#revGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Attendance Trend" subtitle="Daily check-ins over the trailing 7 days">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={attendanceTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--gf-border)" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--gf-text-muted)' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--gf-text-muted)' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--gf-surface-elevated)',
                  borderColor: 'var(--gf-border)',
                  borderRadius: 14,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="checkIns" fill="#55C6B4" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Membership Growth" subtitle="Cumulative roster expansion by registration month">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={growthChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--gf-border)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--gf-text-muted)' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--gf-text-muted)' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--gf-surface-elevated)',
                  borderColor: 'var(--gf-border)',
                  borderRadius: 14,
                  fontSize: 12,
                }}
              />
              <Area type="monotone" dataKey="total" stroke="#31B985" strokeWidth={2.5} fill="#31B985" fillOpacity={0.18} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Membership Type Distribution" subtitle="Active roster breakdown by tier">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={planDistributionData}
                dataKey="value"
                nameKey="name"
                innerRadius={52}
                outerRadius={86}
                paddingAngle={3}
              >
                {planDistributionData.map((entry, idx) => (
                  <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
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

      {/* Operational Widgets Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <DashboardCard
          title="Today's Check-Ins"
          subtitle={`${todaysCheckIns.length} recent floor entries`}
          action={
            <button
              type="button"
              onClick={() => navigate('/attendance')}
              className="text-xs font-semibold text-[var(--gf-primary)] hover:underline cursor-pointer"
            >
              View all
            </button>
          }
        >
          {todaysCheckIns.length === 0 ? (
            <p className="text-sm text-[var(--gf-text-muted)] py-6 text-center">No check-ins recorded today yet.</p>
          ) : (
            <div className="divide-y divide-[var(--gf-border)]">
              {todaysCheckIns.map((att) => (
                <div key={att.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--gf-text)] truncate">{att.memberName}</p>
                    <p className="text-xs text-[var(--gf-text-muted)] font-mono-tabular">
                      {att.memberCode} · {formatTimeOnly(att.checkInTime)} · {att.method.toUpperCase()}
                    </p>
                  </div>
                  {att.status === 'checked_in' ? (
                    <ClayButton size="sm" variant="secondary" onClick={() => checkOutMember(att.id)}>
                      Check Out
                    </ClayButton>
                  ) : (
                    <StatusBadge status={att.status} />
                  )}
                </div>
              ))}
            </div>
          )}
        </DashboardCard>

        <DashboardCard
          title="Upcoming Expirations"
          subtitle="Memberships renewing within 14 days"
          action={
            <button
              type="button"
              onClick={() => navigate('/memberships')}
              className="text-xs font-semibold text-[var(--gf-primary)] hover:underline cursor-pointer"
            >
              Manage
            </button>
          }
        >
          {upcomingExpirations.length === 0 ? (
            <p className="text-sm text-[var(--gf-text-muted)] py-6 text-center">No memberships expiring in the next 14 days.</p>
          ) : (
            <div className="divide-y divide-[var(--gf-border)]">
              {upcomingExpirations.map(({ member, days }) => (
                <div key={member.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--gf-text)] truncate">{member.fullName}</p>
                    <p className="text-xs text-[var(--gf-text-muted)] truncate">
                      {member.planName} · {formatDate(member.membershipExpiryDate)}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[var(--gf-warning)] tabular-nums shrink-0">
                    {days === 0 ? 'Today' : `${days}d left`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </DashboardCard>

        <DashboardCard
          title="Recent Payments"
          subtitle="Latest billing activity"
          action={
            <button
              type="button"
              onClick={() => navigate('/payments')}
              className="text-xs font-semibold text-[var(--gf-primary)] hover:underline cursor-pointer"
            >
              Ledger
            </button>
          }
        >
          {recentPayments.length === 0 ? (
            <p className="text-sm text-[var(--gf-text-muted)] py-6 text-center">No payment records yet.</p>
          ) : (
            <div className="divide-y divide-[var(--gf-border)]">
              {recentPayments.map((pay) => (
                <div key={pay.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--gf-text)] truncate">{pay.memberName}</p>
                    <p className="text-xs text-[var(--gf-text-muted)] font-mono-tabular truncate">
                      {pay.invoiceNumber} · {formatDate(pay.paymentDate)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-[var(--gf-text)] tabular-nums">
                      {formatCurrency(pay.amountPaid || pay.amount, settings.currency)}
                    </p>
                    <StatusBadge status={pay.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </DashboardCard>
      </div>

      {/* Recent Registrations & Trainer Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <DashboardCard title="Recent Registrations" subtitle="Newest members added to the club">
          <div className="divide-y divide-[var(--gf-border)]">
            {recentRegistrations.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => navigate(`/members/${m.id}`)}
                className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--gf-surface-sunken)]/40 rounded-xl px-2 -mx-2 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <MemberAvatar name={m.fullName} src={m.avatarUrl} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--gf-text)] truncate">{m.fullName}</p>
                    <p className="text-xs text-[var(--gf-text-muted)] truncate">
                      {m.planName} · Joined {formatDate(m.registrationDate)}
                    </p>
                  </div>
                </div>
                <StatusBadge status={m.status} />
              </button>
            ))}
          </div>
        </DashboardCard>

        <DashboardCard title="Trainer Activity" subtitle="Assigned roster & scheduled group classes">
          <div className="divide-y divide-[var(--gf-border)]">
            {trainerActivity.map(({ trainer, memberCount, classCount }) => (
              <div key={trainer.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <MemberAvatar name={trainer.name} src={trainer.avatarUrl} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--gf-text)] truncate">{trainer.name}</p>
                    <p className="text-xs text-[var(--gf-text-muted)] truncate">{trainer.specialization}</p>
                  </div>
                </div>
                <div className="text-right text-xs text-[var(--gf-text-muted)] tabular-nums shrink-0">
                  <p className="font-semibold text-[var(--gf-text)]">{memberCount} clients</p>
                  <p>{classCount} classes</p>
                </div>
              </div>
            ))}
          </div>
        </DashboardCard>
      </div>

      <MemberFormModal open={addMemberOpen} onClose={() => setAddMemberOpen(false)} />
    </div>
  );
}
