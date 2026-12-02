import React, { useMemo, useState } from 'react';
import { Plus, RefreshCw, ArrowUpRight, ArrowDownRight, PauseCircle, XCircle, Edit2, AlertTriangle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useGymData } from '../contexts/GymDataContext';
import { useToast } from '../contexts/ToastContext';
import { ClayButton, ClayCard, ClayInput, ClaySelect, SearchBar, StatusBadge } from '../components/ui/ClayPrimitives';
import { ConfirmDialog, Modal } from '../components/ui/Overlays';
import { DataTable, type DataColumn } from '../components/ui/DataDisplay';
import { daysRemaining, formatCurrency, formatDate, getTodayISO } from '../utils/formatters';
import { hasPermission } from '../utils/rbac';
import type { BillingCycle, MembershipActionType, MembershipPlan, Member } from '../types/gym';

export function MembershipsPage() {
  const { user } = useAuth();
  const { members, plans, memberships, settings, savePlan, applyMembershipAction } = useGymData();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'roster' | 'plans' | 'history'>('roster');
  const [search, setSearch] = useState('');
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<MembershipPlan | null>(null);

  // Plan form state
  const [planName, setPlanName] = useState('');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [durationDays, setDurationDays] = useState('30');
  const [price, setPrice] = useState('5000');
  const [sessions, setSessions] = useState('1');
  const [privilegesText, setPrivilegesText] = useState('Gym Floor, Cardio Zone, Locker Room');
  const [description, setDescription] = useState('');
  const [planStatus, setPlanStatus] = useState<'active' | 'inactive'>('active');
  const [savingPlan, setSavingPlan] = useState(false);

  // Membership action modal + confirmation state
  const [actionModal, setActionModal] = useState<{
    member: Member;
    actionType: MembershipActionType;
  } | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [startDate, setStartDate] = useState(getTodayISO());
  const [confirmActionOpen, setConfirmActionOpen] = useState(false);
  const [applyingAction, setApplyingAction] = useState(false);

  const canManagePlans = hasPermission(user?.role, 'manage_plans');
  const canManageMemberships = hasPermission(user?.role, 'manage_memberships');

  const activeMembers = useMemo(
    () =>
      members
        .filter((m) => !m.archived)
        .filter((m) =>
          !search.trim()
            ? true
            : m.fullName.toLowerCase().includes(search.toLowerCase()) ||
              m.memberCode.toLowerCase().includes(search.toLowerCase()) ||
              m.planName.toLowerCase().includes(search.toLowerCase())
        ),
    [members, search]
  );

  const expiringAlerts = useMemo(
    () =>
      members
        .filter((m) => !m.archived)
        .map((m) => ({ member: m, days: daysRemaining(m.membershipExpiryDate) }))
        .filter((item) => item.member.status === 'expired' || (item.days >= 0 && item.days <= settings.autoExpireAlertsDays))
        .sort((a, b) => a.days - b.days),
    [members, settings.autoExpireAlertsDays]
  );

  const openCreatePlan = () => {
    setEditingPlan(null);
    setPlanName('');
    setBillingCycle('monthly');
    setDurationDays('30');
    setPrice('5000');
    setSessions('1');
    setPrivilegesText('Gym Floor, Group Classes, Locker Room');
    setDescription('');
    setPlanStatus('active');
    setPlanModalOpen(true);
  };

  const openEditPlan = (plan: MembershipPlan) => {
    setEditingPlan(plan);
    setPlanName(plan.name);
    setBillingCycle(plan.billingCycle);
    setDurationDays(String(plan.durationDays));
    setPrice(String(plan.price));
    setSessions(String(plan.trainingSessionsIncluded));
    setPrivilegesText(plan.accessPrivileges.join(', '));
    setDescription(plan.description);
    setPlanStatus(plan.status);
    setPlanModalOpen(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPlan(true);
    try {
      await savePlan(
        {
          name: planName.trim(),
          billingCycle,
          durationDays: Math.max(1, Number(durationDays) || 30),
          price: Math.max(0, Number(price) || 0),
          trainingSessionsIncluded: Math.max(0, Number(sessions) || 0),
          accessPrivileges: privilegesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 12),
          description: description.trim(),
          status: planStatus,
        },
        editingPlan?.id
      );
      showToast(editingPlan ? 'Plan updated' : 'Membership plan created', 'success');
      setPlanModalOpen(false);
    } catch (err) {
      showToast('Failed to save plan', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingPlan(false);
    }
  };

  const openMemberAction = (member: Member, actionType: MembershipActionType) => {
    setActionModal({ member, actionType });
    setSelectedPlanId(member.planId || plans[0]?.id || '');
    setStartDate(getTodayISO());
  };

  const executeMembershipAction = async () => {
    if (!actionModal) return;
    setApplyingAction(true);
    try {
      await applyMembershipAction(actionModal.member.id, selectedPlanId, actionModal.actionType, startDate);
      showToast(
        `Membership ${actionModal.actionType}`,
        'success',
        `${actionModal.member.fullName} updated successfully.`
      );
      setActionModal(null);
    } catch (err) {
      showToast('Action failed', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setApplyingAction(false);
    }
  };

  const rosterColumns: DataColumn<Member>[] = [
    {
      key: 'member',
      header: 'Member',
      render: (m) => (
        <div>
          <p className="font-semibold text-[var(--gf-text)]">{m.fullName}</p>
          <p className="text-xs text-[var(--gf-text-muted)] font-mono-tabular">{m.memberCode}</p>
        </div>
      ),
    },
    {
      key: 'plan',
      header: 'Plan',
      render: (m) => <span className="font-medium">{m.planName}</span>,
    },
    {
      key: 'dates',
      header: 'Validity',
      render: (m) => {
        const rem = daysRemaining(m.membershipExpiryDate);
        return (
          <div className="tabular-nums text-xs">
            <p>
              {formatDate(m.membershipStartDate)} → {formatDate(m.membershipExpiryDate)}
            </p>
            <p className="text-[var(--gf-text-muted)]">
              {rem >= 0 ? `${rem} days remaining` : `Expired ${Math.abs(rem)}d ago`}
            </p>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (m) => <StatusBadge status={m.status} />,
    },
    {
      key: 'actions',
      header: 'Workflow',
      align: 'right',
      render: (m) =>
        canManageMemberships ? (
          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
            <ClayButton size="sm" variant="secondary" onClick={() => openMemberAction(m, 'renewed')} icon={<RefreshCw className="w-3.5 h-3.5" />}>
              Renew
            </ClayButton>
            <ClayButton size="sm" variant="ghost" onClick={() => openMemberAction(m, 'upgraded')} icon={<ArrowUpRight className="w-3.5 h-3.5" />}>
              Upgrade
            </ClayButton>
            <ClayButton size="sm" variant="ghost" onClick={() => openMemberAction(m, 'downgraded')} icon={<ArrowDownRight className="w-3.5 h-3.5" />}>
              Downgrade
            </ClayButton>
            {m.status !== 'suspended' && (
              <ClayButton size="sm" variant="ghost" onClick={() => openMemberAction(m, 'suspended')} icon={<PauseCircle className="w-3.5 h-3.5" />}>
                Suspend
              </ClayButton>
            )}
            <ClayButton size="sm" variant="ghost" onClick={() => openMemberAction(m, 'cancelled')} icon={<XCircle className="w-3.5 h-3.5 text-[var(--gf-error)]" />}>
              Cancel
            </ClayButton>
          </div>
        ) : (
          <span className="text-xs text-[var(--gf-text-muted)]">Read-only</span>
        ),
    },
  ];

  const selectedPlanObj = plans.find((p) => p.id === selectedPlanId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-[var(--gf-text)]">Memberships & Plans</h2>
          <p className="text-xs text-[var(--gf-text-muted)] mt-0.5">
            Manage billing tiers, renewals, upgrades, suspensions, and expiration alerts
          </p>
        </div>
        {canManagePlans && (
          <ClayButton icon={<Plus className="w-4 h-4" />} onClick={openCreatePlan}>
            Create Plan
          </ClayButton>
        )}
      </div>

      {/* Expiration Alerts Banner */}
      {expiringAlerts.length > 0 && (
        <ClayCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--gf-warning)]/15 text-[var(--gf-warning)] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--gf-text)]">
                {expiringAlerts.length} memberships expired or expiring within {settings.autoExpireAlertsDays} days
              </p>
              <p className="text-xs text-[var(--gf-text-muted)] mt-0.5">
                {expiringAlerts
                  .slice(0, 4)
                  .map((a) => `${a.member.fullName} (${a.days < 0 ? 'Expired' : `${a.days}d`})`)
                  .join(' · ')}
              </p>
            </div>
          </div>
          {canManageMemberships && expiringAlerts[0] && (
            <ClayButton
              size="sm"
              variant="secondary"
              onClick={() => openMemberAction(expiringAlerts[0].member, 'renewed')}
            >
              Renew Next
            </ClayButton>
          )}
        </ClayCard>
      )}

      {/* Segmented Tabs */}
      <div className="inline-flex items-center gap-1 p-1 clay-inset rounded-2xl">
        {[
          { id: 'roster', label: 'Member Subscriptions' },
          { id: 'plans', label: `Plans (${plans.length})` },
          { id: 'history', label: `History (${memberships.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[var(--gf-primary)] text-white shadow-sm'
                : 'text-[var(--gf-text-muted)] hover:text-[var(--gf-text)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'roster' && (
        <ClayCard className="space-y-4">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Filter members by name, ID, or plan..."
          />
          <DataTable
            columns={rosterColumns}
            data={activeMembers}
            rowKey={(m) => m.id}
            mobileCardRender={(m) => (
              <ClayCard variant="inset" padding="sm" className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[var(--gf-text)]">{m.fullName}</p>
                    <p className="text-xs text-[var(--gf-text-muted)]">
                      {m.planName} · Exp {formatDate(m.membershipExpiryDate)}
                    </p>
                  </div>
                  <StatusBadge status={m.status} />
                </div>
                {canManageMemberships && (
                  <div className="flex flex-wrap gap-2">
                    <ClayButton size="sm" variant="secondary" onClick={() => openMemberAction(m, 'renewed')}>
                      Renew
                    </ClayButton>
                    <ClayButton size="sm" variant="ghost" onClick={() => openMemberAction(m, 'upgraded')}>
                      Upgrade
                    </ClayButton>
                  </div>
                )}
              </ClayCard>
            )}
          />
        </ClayCard>
      )}

      {activeTab === 'plans' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {plans.map((plan) => (
            <ClayCard key={plan.id} className="flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-display font-bold text-[var(--gf-text)]">{plan.name}</h3>
                    <p className="text-xs text-[var(--gf-text-muted)] capitalize">
                      {plan.billingCycle.replace('_', ' ')} · {plan.durationDays} days
                    </p>
                  </div>
                  <StatusBadge status={plan.status} />
                </div>
                <p className="text-2xl font-display font-bold text-[var(--gf-primary)] tabular-nums">
                  {formatCurrency(plan.price, settings.currency)}
                </p>
                <p className="text-xs text-[var(--gf-text-muted)] leading-relaxed">{plan.description}</p>
                <div className="pt-2 border-t border-[var(--gf-border)] space-y-1 text-xs text-[var(--gf-text)]">
                  <p className="font-semibold">
                    PT Sessions Included: <span className="tabular-nums">{plan.trainingSessionsIncluded}</span>
                  </p>
                  <p className="text-[var(--gf-text-muted)]">
                    Access: {plan.accessPrivileges.join(' · ') || 'Standard Floor'}
                  </p>
                </div>
              </div>
              {canManagePlans && (
                <ClayButton variant="secondary" size="sm" onClick={() => openEditPlan(plan)} icon={<Edit2 className="w-3.5 h-3.5" />}>
                  Edit Plan
                </ClayButton>
              )}
            </ClayCard>
          ))}
        </div>
      )}

      {activeTab === 'history' && (
        <ClayCard>
          <DataTable
            columns={[
              { key: 'member', header: 'Member', render: (r) => <span className="font-semibold">{r.memberName}</span> },
              { key: 'action', header: 'Action', render: (r) => <span className="capitalize">{r.actionType}</span> },
              { key: 'plan', header: 'Plan', render: (r) => r.planName },
              {
                key: 'dates',
                header: 'Term',
                render: (r) => (
                  <span className="tabular-nums text-xs">
                    {formatDate(r.startDate)} → {formatDate(r.expiryDate)}
                  </span>
                ),
              },
              {
                key: 'price',
                header: 'Price',
                align: 'right',
                render: (r) => formatCurrency(r.price, settings.currency),
              },
              { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            ]}
            data={memberships}
            rowKey={(r) => r.id}
          />
        </ClayCard>
      )}

      {/* Create / Edit Plan Modal */}
      <Modal
        open={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
        title={editingPlan ? `Edit ${editingPlan.name}` : 'Create Membership Plan'}
      >
        <form onSubmit={handleSavePlan} className="space-y-4">
          <ClayInput
            label="Plan Name"
            value={planName}
            onChange={(e) => setPlanName(e.target.value)}
            placeholder="Monthly Pro"
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ClaySelect
              label="Billing Cycle"
              value={billingCycle}
              onChange={(e) => setBillingCycle(e.target.value as BillingCycle)}
              options={[
                { value: 'daily', label: 'Daily' },
                { value: 'weekly', label: 'Weekly' },
                { value: 'monthly', label: 'Monthly' },
                { value: 'quarterly', label: 'Quarterly' },
                { value: 'half_yearly', label: 'Half-Yearly' },
                { value: 'annual', label: 'Annual' },
                { value: 'custom', label: 'Custom' },
              ]}
            />
            <ClayInput
              label="Duration (Days)"
              type="number"
              min={1}
              max={3650}
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value)}
              required
            />
            <ClayInput
              label={`Price (${settings.currency})`}
              type="number"
              step="0.01"
              min={0}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
            <ClayInput
              label="PT Sessions Included"
              type="number"
              min={0}
              value={sessions}
              onChange={(e) => setSessions(e.target.value)}
            />
          </div>
          <ClayInput
            label="Access Privileges (comma-separated)"
            value={privilegesText}
            onChange={(e) => setPrivilegesText(e.target.value)}
          />
          <ClayInput
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <ClaySelect
            label="Plan Status"
            value={planStatus}
            onChange={(e) => setPlanStatus(e.target.value as 'active' | 'inactive')}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
          />
          <div className="flex justify-end gap-3 pt-2">
            <ClayButton variant="secondary" onClick={() => setPlanModalOpen(false)}>
              Cancel
            </ClayButton>
            <ClayButton type="submit" loading={savingPlan}>
              Save Plan
            </ClayButton>
          </div>
        </form>
      </Modal>

      {/* Membership Action Modal */}
      <Modal
        open={Boolean(actionModal)}
        onClose={() => setActionModal(null)}
        title={actionModal ? `${actionModal.actionType.toUpperCase()} · ${actionModal.member.fullName}` : ''}
        subtitle="Explicit confirmation is required before updating membership status."
      >
        {actionModal && (
          <div className="space-y-4">
            <ClaySelect
              label="Membership Plan"
              value={selectedPlanId}
              onChange={(e) => setSelectedPlanId(e.target.value)}
              options={plans.map((p) => ({
                value: p.id,
                label: `${p.name} (${formatCurrency(p.price, settings.currency)} / ${p.durationDays}d)`,
              }))}
            />
            <ClayInput
              label="Effective Date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <div className="clay-inset p-3.5 text-xs text-[var(--gf-text-muted)] space-y-1">
              <p>
                Action: <span className="font-semibold text-[var(--gf-text)] capitalize">{actionModal.actionType}</span>
              </p>
              <p>
                Selected Plan Rate:{' '}
                <span className="font-semibold text-[var(--gf-text)] tabular-nums">
                  {selectedPlanObj ? formatCurrency(selectedPlanObj.price, settings.currency) : '—'}
                </span>
              </p>
              <p>Members are not auto-charged; record any payment separately in the Payments ledger.</p>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <ClayButton variant="secondary" onClick={() => setActionModal(null)}>
                Cancel
              </ClayButton>
              <ClayButton
                variant={actionModal.actionType === 'cancelled' ? 'danger' : 'primary'}
                onClick={() => setConfirmActionOpen(true)}
              >
                Continue
              </ClayButton>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={confirmActionOpen}
        onClose={() => setConfirmActionOpen(false)}
        onConfirm={executeMembershipAction}
        loading={applyingAction}
        variant={actionModal?.actionType === 'cancelled' ? 'danger' : 'primary'}
        title={`Confirm ${actionModal?.actionType || 'membership'} update`}
        message={`Apply ${actionModal?.actionType} on ${actionModal?.member.fullName} for ${selectedPlanObj?.name || 'selected plan'}?`}
        confirmLabel="Confirm Update"
      />
    </div>
  );
}
