import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, Edit2, RefreshCw, ShieldAlert, Plus } from 'lucide-react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { useGymData } from '../contexts/GymDataContext';
import { useToast } from '../contexts/ToastContext';
import { ClayButton, ClayCard, ClaySelect, MemberAvatar, StatusBadge } from '../components/ui/ClayPrimitives';
import { ChartCard } from '../components/ui/StatCard';
import { MemberFormModal } from '../components/members/MemberFormModal';
import { daysRemaining, formatCurrency, formatDate, formatDateTime } from '../utils/formatters';
import { hasPermission } from '../utils/rbac';
import type { MemberPrivateNote } from '../types/gym';

export function MemberDetailsPage() {
  const { memberId } = useParams<{ memberId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    members,
    plans,
    memberships,
    payments,
    attendance,
    progressLogs,
    settings,
    loadMemberPrivateNotes,
    addMemberPrivateNote,
    applyMembershipAction,
  } = useGymData();
  const { showToast } = useToast();

  const member = members.find((m) => m.id === memberId);
  const [editOpen, setEditOpen] = useState(false);
  const [notes, setNotes] = useState<MemberPrivateNote[]>([]);
  const [noteCategory, setNoteCategory] = useState<MemberPrivateNote['category']>('fitness');
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const canViewNotes = hasPermission(user?.role, 'view_private_notes');
  const canEditNotes = hasPermission(user?.role, 'edit_private_notes');
  const canManage = hasPermission(user?.role, 'manage_members');
  const canViewProfile = canManage || member?.ownerUid === user?.uid || member?.id === user?.memberId;

  useEffect(() => {
    if (!memberId || !canViewNotes) return;
    loadMemberPrivateNotes(memberId).then(setNotes).catch(() => {});
  }, [memberId, canViewNotes, loadMemberPrivateNotes]);

  const memberPayments = useMemo(
    () => payments.filter((p) => p.memberId === memberId),
    [payments, memberId]
  );
  const memberAttendance = useMemo(
    () => attendance.filter((a) => a.memberId === memberId),
    [attendance, memberId]
  );
  const memberRenewalHistory = useMemo(
    () => memberships.filter((r) => r.memberId === memberId),
    [memberships, memberId]
  );
  const memberProgress = useMemo(
    () => progressLogs.filter((l) => l.memberId === memberId).sort((a, b) => a.date.localeCompare(b.date)),
    [progressLogs, memberId]
  );

  if (!member || !canViewProfile) {
    return (
      <ClayCard className="py-12 text-center space-y-4">
        <p className="text-base font-semibold text-[var(--gf-text)]">Member profile not found</p>
        <ClayButton variant="secondary" onClick={() => navigate('/members')} icon={<ArrowLeft className="w-4 h-4" />}>
          Back to Directory
        </ClayButton>
      </ClayCard>
    );
  }

  const remaining = daysRemaining(member.membershipExpiryDate);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSavingNote(true);
    try {
      await addMemberPrivateNote(member.id, noteCategory, noteText);
      const updated = await loadMemberPrivateNotes(member.id);
      setNotes(updated);
      setNoteText('');
      showToast('Private note saved', 'success');
    } catch (err) {
      showToast('Could not save note', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingNote(false);
    }
  };

  const handleQuickRenew = async () => {
    const plan = plans.find((p) => p.id === member.planId) || plans[0];
    if (!plan) return;
    try {
      await applyMembershipAction(member.id, plan.id, 'renewed');
      showToast('Membership renewed', 'success', `${member.fullName} renewed on ${plan.name}.`);
    } catch (err) {
      showToast('Renewal failed', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ClayButton variant="secondary" size="sm" onClick={() => navigate('/members')} icon={<ArrowLeft className="w-4 h-4" />}>
          Back to Members
        </ClayButton>
        <div className="flex flex-wrap items-center gap-2">
          {hasPermission(user?.role, 'manage_memberships') && (
            <ClayButton variant="secondary" size="sm" onClick={handleQuickRenew} icon={<RefreshCw className="w-4 h-4" />}>
              Renew Plan
            </ClayButton>
          )}
          {canManage && (
            <ClayButton size="sm" onClick={() => setEditOpen(true)} icon={<Edit2 className="w-4 h-4" />}>
              Edit Member
            </ClayButton>
          )}
        </div>
      </div>

      {/* Top Profile & QR Pass Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <ClayCard className="lg:col-span-2 flex flex-col justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <MemberAvatar name={member.fullName} src={member.avatarUrl} size="lg" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-xl font-display font-bold text-[var(--gf-text)] truncate">{member.fullName}</h2>
                  <StatusBadge status={member.status} />
                </div>
                <p className="text-xs text-[var(--gf-text-muted)] font-mono-tabular mt-1">
                  {member.memberCode} · {member.email} · {member.phone}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[var(--gf-border)] text-xs">
            <div>
              <p className="text-[var(--gf-text-muted)]">Current Plan</p>
              <p className="font-semibold text-[var(--gf-text)] mt-1">{member.planName}</p>
            </div>
            <div>
              <p className="text-[var(--gf-text-muted)]">Expiry Date</p>
              <p className="font-semibold text-[var(--gf-text)] mt-1 tabular-nums">
                {formatDate(member.membershipExpiryDate)} ({remaining >= 0 ? `${remaining}d left` : 'Expired'})
              </p>
            </div>
            <div>
              <p className="text-[var(--gf-text-muted)]">Assigned Trainer</p>
              <p className="font-semibold text-[var(--gf-text)] mt-1">{member.assignedTrainerName || 'Unassigned'}</p>
            </div>
            <div>
              <p className="text-[var(--gf-text-muted)]">Emergency Contact</p>
              <p className="font-semibold text-[var(--gf-text)] mt-1 truncate">
                {member.emergencyContactName || '—'} · {member.emergencyContactPhone || '—'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-[var(--gf-border)] text-xs">
            <div>
              <p className="text-[var(--gf-text-muted)]">Date of Birth</p>
              <p className="font-medium text-[var(--gf-text)] mt-0.5 tabular-nums">{formatDate(member.dateOfBirth)}</p>
            </div>
            <div>
              <p className="text-[var(--gf-text-muted)]">Joined Date</p>
              <p className="font-medium text-[var(--gf-text)] mt-0.5 tabular-nums">{formatDate(member.registrationDate)}</p>
            </div>
            <div>
              <p className="text-[var(--gf-text-muted)]">Address</p>
              <p className="font-medium text-[var(--gf-text)] mt-0.5 truncate">{member.address || '—'}</p>
            </div>
          </div>
        </ClayCard>

        {/* Member Digital QR Pass */}
        <ClayCard className="flex flex-col items-center justify-center text-center gap-3">
          <div className="p-4 rounded-2xl bg-white shadow-sm">
            <QRCodeSVG value={member.qrToken} size={136} level="M" />
          </div>
          <div>
            <p className="text-sm font-display font-bold text-[var(--gf-text)]">Member Check-In Pass</p>
            <p className="text-xs text-[var(--gf-text-muted)] font-mono-tabular mt-0.5">{member.qrToken}</p>
          </div>
        </ClayCard>
      </div>

      {/* Fitness Progress & Attendance/Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title="Fitness Weight Progress" subtitle="Logged weight (kg) across coach assessments">
          {memberProgress.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-[var(--gf-text-muted)]">
              No fitness progress logs recorded for this member yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={memberProgress}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--gf-border)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--gf-text-muted)' }} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: 'var(--gf-text-muted)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--gf-surface-elevated)',
                    borderColor: 'var(--gf-border)',
                    borderRadius: 14,
                    fontSize: 12,
                  }}
                />
                <Line type="monotone" dataKey="weightKg" stroke="#6558E8" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Private Notes (Restricted by RBAC) */}
        <ClayCard>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-base font-display font-bold text-[var(--gf-text)]">Medical & Coaching Notes</h3>
              <p className="text-xs text-[var(--gf-text-muted)]">
                Restricted to Owners, Administrators, and Assigned Trainers
              </p>
            </div>
            <ShieldAlert className="w-4 h-4 text-[var(--gf-primary)] shrink-0" />
          </div>

          {!canViewNotes ? (
            <div className="py-8 text-center text-sm text-[var(--gf-text-muted)]">
              Private fitness and medical notes are hidden for your role.
            </div>
          ) : (
            <div className="space-y-4">
              {canEditNotes && (
                <form onSubmit={handleAddNote} className="space-y-2.5">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="sm:w-36 shrink-0">
                      <ClaySelect
                        aria-label="Note category"
                        value={noteCategory}
                        onChange={(e) => setNoteCategory(e.target.value as MemberPrivateNote['category'])}
                        options={[
                          { value: 'fitness', label: 'Fitness' },
                          { value: 'medical', label: 'Medical' },
                          { value: 'general', label: 'General' },
                        ]}
                      />
                    </div>
                    <input
                      type="text"
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Add confidential training or medical note..."
                      className="flex-1 min-h-[44px] px-3.5 text-sm clay-inset focus:outline-none focus:ring-2 focus:ring-[var(--gf-primary)]/40"
                    />
                    <ClayButton type="submit" size="sm" loading={savingNote} icon={<Plus className="w-4 h-4" />}>
                      Add
                    </ClayButton>
                  </div>
                </form>
              )}
              <div className="space-y-2 max-h-[190px] overflow-y-auto">
                {notes.length === 0 ? (
                  <p className="text-xs text-[var(--gf-text-muted)] py-4 text-center">No private notes logged.</p>
                ) : (
                  notes.map((n) => (
                    <div key={n.id} className="clay-inset p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between text-[var(--gf-text-muted)]">
                        <span className="font-semibold text-[var(--gf-text)] capitalize">
                          {n.category} · {n.authorName}
                        </span>
                        <span className="tabular-nums">{formatDate(n.createdAt)}</span>
                      </div>
                      <p className="text-[var(--gf-text)] leading-relaxed">{n.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </ClayCard>
      </div>

      {/* History Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <ClayCard>
          <h3 className="text-base font-display font-bold text-[var(--gf-text)] mb-3">Payment History</h3>
          {memberPayments.length === 0 ? (
            <p className="text-xs text-[var(--gf-text-muted)] py-4">No payments recorded.</p>
          ) : (
            <div className="divide-y divide-[var(--gf-border)]">
              {memberPayments.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-mono-tabular font-semibold text-[var(--gf-text)]">{p.invoiceNumber}</p>
                    <p className="text-[var(--gf-text-muted)]">{formatDate(p.paymentDate)} · {p.method}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold tabular-nums">{formatCurrency(p.amountPaid, p.currency || settings.currency)}</p>
                    <StatusBadge status={p.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </ClayCard>

        <ClayCard>
          <h3 className="text-base font-display font-bold text-[var(--gf-text)] mb-3">Attendance History</h3>
          {memberAttendance.length === 0 ? (
            <p className="text-xs text-[var(--gf-text-muted)] py-4">No check-ins recorded.</p>
          ) : (
            <div className="divide-y divide-[var(--gf-border)]">
              {memberAttendance.slice(0, 8).map((a) => (
                <div key={a.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-medium text-[var(--gf-text)]">{formatDate(a.date)}</p>
                    <p className="text-[var(--gf-text-muted)] font-mono-tabular">
                      {formatDateTime(a.checkInTime)} · {a.method.toUpperCase()}
                    </p>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              ))}
            </div>
          )}
        </ClayCard>

        <ClayCard>
          <h3 className="text-base font-display font-bold text-[var(--gf-text)] mb-3">Renewal History</h3>
          {memberRenewalHistory.length === 0 ? (
            <p className="text-xs text-[var(--gf-text-muted)] py-4">No membership actions yet.</p>
          ) : (
            <div className="divide-y divide-[var(--gf-border)]">
              {memberRenewalHistory.map((r) => (
                <div key={r.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-[var(--gf-text)] capitalize">{r.actionType} · {r.planName}</p>
                    <p className="text-[var(--gf-text-muted)] tabular-nums">
                      {formatDate(r.startDate)} → {formatDate(r.expiryDate)}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </div>
          )}
        </ClayCard>
      </div>

      <MemberFormModal open={editOpen} onClose={() => setEditOpen(false)} editingMember={member} />
    </div>
  );
}
