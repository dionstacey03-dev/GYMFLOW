import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Download, Edit2, Archive, Eye, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useGymData } from '../contexts/GymDataContext';
import { useToast } from '../contexts/ToastContext';
import { ClayButton, ClayCard, ClaySelect, MemberAvatar, SearchBar, StatusBadge } from '../components/ui/ClayPrimitives';
import { DataTable, EmptyState, Pagination, type DataColumn } from '../components/ui/DataDisplay';
import { ConfirmDialog } from '../components/ui/Overlays';
import { MemberCard } from '../components/members/MemberCard';
import { MemberFormModal } from '../components/members/MemberFormModal';
import { exportToCSV, formatDate } from '../utils/formatters';
import { hasPermission } from '../utils/rbac';
import type { Member } from '../types/gym';

const PAGE_SIZE = 8;

export function MembersPage() {
  const { user } = useAuth();
  const { members, plans, archiveMember, deleteMember } = useGymData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [planFilter, setPlanFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'name' | 'newest' | 'expiry'>('newest');
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{ member: Member; mode: 'archive' | 'delete' } | null>(null);

  const canManage = hasPermission(user?.role, 'manage_members');
  const isAdmin = user?.role === 'owner' || user?.role === 'admin';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members
      .filter((m) => (showArchived ? m.archived : !m.archived))
      .filter((m) => (statusFilter === 'all' ? true : m.status === statusFilter))
      .filter((m) => (planFilter === 'all' ? true : m.planId === planFilter))
      .filter((m) => {
        if (!q) return true;
        return (
          m.fullName.toLowerCase().includes(q) ||
          m.memberCode.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          m.phone.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.fullName.localeCompare(b.fullName);
        if (sortBy === 'expiry') return a.membershipExpiryDate.localeCompare(b.membershipExpiryDate);
        return b.registrationDate.localeCompare(a.registrationDate);
      });
  }, [members, showArchived, statusFilter, planFilter, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleExport = () => {
    exportToCSV(
      filtered.map((m) => ({
        MemberID: m.memberCode,
        FullName: m.fullName,
        Email: m.email,
        Phone: m.phone,
        Plan: m.planName,
        StartDate: m.membershipStartDate,
        ExpiryDate: m.membershipExpiryDate,
        Status: m.status,
        AssignedTrainer: m.assignedTrainerName || 'Unassigned',
      })),
      'gymflow-members'
    );
    showToast('Members exported to CSV', 'success');
  };

  const columns: DataColumn<Member>[] = [
    {
      key: 'member',
      header: 'Member',
      render: (m) => (
        <div className="flex items-center gap-3 min-w-0">
          <MemberAvatar name={m.fullName} src={m.avatarUrl} size="sm" />
          <div className="min-w-0">
            <p className="font-semibold text-[var(--gf-text)] truncate">{m.fullName}</p>
            <p className="text-xs text-[var(--gf-text-muted)] font-mono-tabular">
              {m.memberCode} · {m.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'plan',
      header: 'Membership Plan',
      render: (m) => (
        <div>
          <p className="font-medium text-[var(--gf-text)]">{m.planName}</p>
          <p className="text-xs text-[var(--gf-text-muted)] tabular-nums">Exp {formatDate(m.membershipExpiryDate)}</p>
        </div>
      ),
    },
    {
      key: 'trainer',
      header: 'Assigned Trainer',
      render: (m) => <span className="text-sm text-[var(--gf-text-muted)]">{m.assignedTrainerName || 'Unassigned'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (m) => <StatusBadge status={m.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (m) => (
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => navigate(`/members/${m.id}`)}
            aria-label={`View ${m.fullName}`}
            className="p-2 rounded-xl text-[var(--gf-text-muted)] hover:text-[var(--gf-primary)] hover:bg-[var(--gf-surface-sunken)] cursor-pointer"
          >
            <Eye className="w-4 h-4" />
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => {
                setEditingMember(m);
                setModalOpen(true);
              }}
              aria-label={`Edit ${m.fullName}`}
              className="p-2 rounded-xl text-[var(--gf-text-muted)] hover:text-[var(--gf-text)] hover:bg-[var(--gf-surface-sunken)] cursor-pointer"
            >
              <Edit2 className="w-4 h-4" />
            </button>
          )}
          {canManage && (
            <button
              type="button"
              onClick={() => setConfirmTarget({ member: m, mode: 'archive' })}
              aria-label={`Archive ${m.fullName}`}
              className="p-2 rounded-xl text-[var(--gf-text-muted)] hover:text-[var(--gf-warning)] hover:bg-[var(--gf-surface-sunken)] cursor-pointer"
            >
              <Archive className="w-4 h-4" />
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setConfirmTarget({ member: m, mode: 'delete' })}
              aria-label={`Delete ${m.fullName}`}
              className="p-2 rounded-xl text-[var(--gf-text-muted)] hover:text-[var(--gf-error)] hover:bg-[var(--gf-surface-sunken)] cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-[var(--gf-text)]">Member Directory</h2>
          <p className="text-xs text-[var(--gf-text-muted)] mt-0.5 tabular-nums">
            {filtered.length} {showArchived ? 'archived' : 'active'} records shown
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <ClayButton variant="secondary" icon={<Download className="w-4 h-4" />} onClick={handleExport}>
            Export CSV
          </ClayButton>
          {canManage && (
            <ClayButton
              icon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setEditingMember(null);
                setModalOpen(true);
              }}
            >
              Add Member
            </ClayButton>
          )}
        </div>
      </div>

      {/* Filters */}
      <ClayCard padding="sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2">
            <SearchBar
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Search by name, ID, email, or phone..."
            />
          </div>
          <ClaySelect
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'active', label: 'Active' },
              { value: 'expired', label: 'Expired' },
              { value: 'suspended', label: 'Suspended' },
              { value: 'pending', label: 'Pending' },
            ]}
          />
          <ClaySelect
            aria-label="Filter by membership plan"
            value={planFilter}
            onChange={(e) => {
              setPlanFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Plans' },
              ...plans.map((p) => ({ value: p.id, label: p.name })),
            ]}
          />
          <ClaySelect
            aria-label="Sort members"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'name' | 'newest' | 'expiry')}
            options={[
              { value: 'newest', label: 'Newest First' },
              { value: 'name', label: 'Name (A–Z)' },
              { value: 'expiry', label: 'Expiring Soonest' },
            ]}
          />
        </div>
        <div className="mt-3 flex items-center justify-end">
          <button
            type="button"
            onClick={() => {
              setShowArchived((v) => !v);
              setPage(1);
            }}
            className="text-xs font-semibold text-[var(--gf-primary)] hover:underline cursor-pointer"
          >
            {showArchived ? 'Show Active Directory' : 'View Archived Members'}
          </button>
        </div>
      </ClayCard>

      {/* Results */}
      {paged.length === 0 ? (
        <EmptyState
          title="No members match your filters"
          description="Adjust your search query or register a new member profile."
          actionLabel={canManage ? 'Add Member' : undefined}
          onAction={
            canManage
              ? () => {
                  setEditingMember(null);
                  setModalOpen(true);
                }
              : undefined
          }
        />
      ) : (
        <ClayCard>
          <DataTable
            columns={columns}
            data={paged}
            rowKey={(m) => m.id}
            onRowClick={(m) => navigate(`/members/${m.id}`)}
            mobileCardRender={(m) => <MemberCard member={m} onClick={() => navigate(`/members/${m.id}`)} />}
          />
          <Pagination
            page={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            onPageChange={setPage}
          />
        </ClayCard>
      )}

      <MemberFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingMember={editingMember}
      />

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title={
          confirmTarget?.mode === 'delete'
            ? `Delete ${confirmTarget.member.fullName}?`
            : `${confirmTarget?.member.archived ? 'Restore' : 'Archive'} ${confirmTarget?.member.fullName}?`
        }
        message={
          confirmTarget?.mode === 'delete'
            ? 'This permanently removes the member profile from the directory.'
            : confirmTarget?.member.archived
              ? 'This restores the member to the active directory.'
              : 'Archiving suspends gym access while preserving historical payment and attendance logs.'
        }
        confirmLabel={confirmTarget?.mode === 'delete' ? 'Delete' : confirmTarget?.member.archived ? 'Restore' : 'Archive'}
        variant={confirmTarget?.mode === 'delete' ? 'danger' : 'primary'}
        onConfirm={async () => {
          if (!confirmTarget) return;
          if (confirmTarget.mode === 'delete') {
            await deleteMember(confirmTarget.member.id);
            showToast('Member deleted', 'success');
          } else {
            await archiveMember(confirmTarget.member.id, !confirmTarget.member.archived);
            showToast(confirmTarget.member.archived ? 'Member restored' : 'Member archived', 'success');
          }
        }}
      />
    </div>
  );
}
