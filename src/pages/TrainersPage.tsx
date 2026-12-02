import React, { useMemo, useState } from 'react';
import { Plus, Edit2, Banknote, Users, Calendar, Award, UserPlus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useGymData } from '../contexts/GymDataContext';
import { useToast } from '../contexts/ToastContext';
import { ClayButton, ClayCard, ClayInput, ClaySelect, MemberAvatar, SearchBar, StatusBadge } from '../components/ui/ClayPrimitives';
import { Modal } from '../components/ui/Overlays';
import { formatCurrency, formatTimeOnly, getTodayISO } from '../utils/formatters';
import { hasPermission } from '../utils/rbac';
import type { Trainer } from '../types/gym';

export function TrainersPage() {
  const { user } = useAuth();
  const {
    trainers,
    members,
    classes,
    compensations,
    settings,
    saveTrainer,
    saveTrainerCompensation,
    updateMember,
  } = useGymData();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [selectedTrainer, setSelectedTrainer] = useState<Trainer | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTrainer, setEditingTrainer] = useState<Trainer | null>(null);
  const [compModalTrainer, setCompModalTrainer] = useState<Trainer | null>(null);
  const [assignModalTrainer, setAssignModalTrainer] = useState<Trainer | null>(null);

  // Trainer form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [certifications, setCertifications] = useState('');
  const [experienceYears, setExperienceYears] = useState('5');
  const [availability, setAvailability] = useState('Mon–Fri 07:00 – 15:00');
  const [status, setStatus] = useState<Trainer['status']>('active');
  const [saving, setSaving] = useState(false);

  // Compensation state (Owner/Admin only)
  const [baseSalary, setBaseSalary] = useState('75000');
  const [commissionRate, setCommissionRate] = useState('20');
  const [paySchedule, setPaySchedule] = useState<'monthly' | 'biweekly'>('monthly');
  const [compNotes, setCompNotes] = useState('');

  // Assign member state
  const [assignMemberId, setAssignMemberId] = useState(members[0]?.id || '');

  const canManage = hasPermission(user?.role, 'manage_trainers');
  const canViewComp = hasPermission(user?.role, 'view_trainer_compensation');
  const today = getTodayISO();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trainers.filter((t) =>
      !q
        ? true
        : t.name.toLowerCase().includes(q) ||
          t.specialization.toLowerCase().includes(q) ||
          t.trainerCode.toLowerCase().includes(q)
    );
  }, [trainers, search]);

  const openAdd = () => {
    setEditingTrainer(null);
    setName('');
    setEmail('');
    setPhone('');
    setSpecialization('');
    setCertifications('CSCS, NASM-CPT');
    setExperienceYears('4');
    setAvailability('Mon–Fri 07:00 – 15:00');
    setStatus('active');
    setFormOpen(true);
  };

  const openEdit = (t: Trainer) => {
    setEditingTrainer(t);
    setName(t.name);
    setEmail(t.email);
    setPhone(t.phone);
    setSpecialization(t.specialization);
    setCertifications(t.certifications.join(', '));
    setExperienceYears(String(t.experienceYears));
    setAvailability(t.availability);
    setStatus(t.status);
    setFormOpen(true);
  };

  const handleSaveTrainer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveTrainer(
        {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          specialization: specialization.trim(),
          certifications: certifications
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          experienceYears: Math.max(0, Number(experienceYears) || 0),
          availability: availability.trim(),
          status,
        },
        editingTrainer?.id
      );
      showToast(editingTrainer ? 'Trainer updated' : 'Trainer added', 'success');
      setFormOpen(false);
    } catch (err) {
      showToast('Unable to save trainer', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const openCompensation = (t: Trainer) => {
    const existing = compensations.find((c) => c.trainerId === t.id);
    setBaseSalary(String(existing?.baseSalary ?? 75000));
    setCommissionRate(String(existing?.commissionRate ?? 20));
    setPaySchedule(existing?.paySchedule ?? 'monthly');
    setCompNotes(existing?.notes ?? '');
    setCompModalTrainer(t);
  };

  const handleSaveComp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!compModalTrainer) return;
    try {
      await saveTrainerCompensation(compModalTrainer.id, {
        baseSalary: Number(baseSalary) || 0,
        commissionRate: Number(commissionRate) || 0,
        paySchedule,
        notes: compNotes.trim(),
      });
      showToast('Compensation updated', 'success');
      setCompModalTrainer(null);
    } catch (err) {
      showToast('Access denied', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  const handleAssignMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalTrainer || !assignMemberId) return;
    await updateMember(assignMemberId, {
      assignedTrainerId: assignModalTrainer.id,
      assignedTrainerName: assignModalTrainer.name,
    });
    showToast('Trainer assigned to member', 'success');
    setAssignModalTrainer(null);
  };

  const activeTrainerProfile =
    selectedTrainer || (user?.role === 'trainer' ? trainers.find((t) => t.id === user.trainerId) : null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-[var(--gf-text)]">Trainers & Coaching Staff</h2>
          <p className="text-xs text-[var(--gf-text-muted)] mt-0.5">
            Roster workload, availability, certifications, and client assignments
          </p>
        </div>
        {canManage && (
          <ClayButton icon={<Plus className="w-4 h-4" />} onClick={openAdd}>
            Add Trainer
          </ClayButton>
        )}
      </div>

      <ClayCard padding="sm">
        <SearchBar value={search} onChange={setSearch} placeholder="Search trainers by name, ID, or specialization..." />
      </ClayCard>

      {/* Trainer Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((t) => {
          const assigned = members.filter((m) => !m.archived && m.assignedTrainerId === t.id);
          const upcomingClasses = classes.filter((c) => c.trainerId === t.id && c.status === 'scheduled');
          const comp = canViewComp ? compensations.find((c) => c.trainerId === t.id) : undefined;

          return (
            <ClayCard key={t.id} className="flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <MemberAvatar name={t.name} src={t.avatarUrl} size="lg" />
                    <div className="min-w-0">
                      <h3 className="text-base font-display font-bold text-[var(--gf-text)] truncate">{t.name}</h3>
                      <p className="text-xs text-[var(--gf-primary)] font-medium truncate">{t.specialization}</p>
                      <p className="text-[11px] text-[var(--gf-text-muted)] font-mono-tabular mt-0.5">
                        {t.trainerCode} · {t.experienceYears} yrs exp
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={t.status} />
                </div>

                <div className="clay-inset p-3 text-xs space-y-1.5">
                  <p className="text-[var(--gf-text)]">
                    <span className="text-[var(--gf-text-muted)]">Availability:</span> {t.availability}
                  </p>
                  <p className="text-[var(--gf-text)]">
                    <span className="text-[var(--gf-text-muted)]">Certifications:</span>{' '}
                    {t.certifications.join(' · ') || 'Certified Coach'}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--gf-text)] tabular-nums">
                    <Users className="w-3.5 h-3.5 text-[var(--gf-primary)]" />
                    {assigned.length} Assigned Members
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--gf-text)] tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-[var(--gf-accent)]" />
                    {upcomingClasses.length} Scheduled Classes
                  </span>
                </div>

                {canViewComp && comp && (
                  <div className="pt-2 border-t border-[var(--gf-border)] flex items-center justify-between text-xs">
                    <span className="text-[var(--gf-text-muted)]">Base / Commission</span>
                    <span className="font-semibold tabular-nums">
                      {formatCurrency(comp.baseSalary, settings.currency)} · {comp.commissionRate}%
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--gf-border)]">
                <ClayButton size="sm" variant="secondary" onClick={() => setSelectedTrainer(t)}>
                  Schedule & Clients
                </ClayButton>
                {canManage && (
                  <>
                    <ClayButton
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        const first = members.find((m) => !m.archived);
                        if (first) setAssignMemberId(first.id);
                        setAssignModalTrainer(t);
                      }}
                      icon={<UserPlus className="w-3.5 h-3.5" />}
                    >
                      Assign
                    </ClayButton>
                    <ClayButton size="sm" variant="ghost" onClick={() => openEdit(t)} icon={<Edit2 className="w-3.5 h-3.5" />}>
                      Edit
                    </ClayButton>
                  </>
                )}
                {canViewComp && (
                  <ClayButton
                    size="sm"
                    variant="ghost"
                    onClick={() => openCompensation(t)}
                    icon={<Banknote className="w-3.5 h-3.5" />}
                  >
                    Pay
                  </ClayButton>
                )}
              </div>
            </ClayCard>
          );
        })}
      </div>

      {/* Trainer Spotlight / Dashboard Panel */}
      {activeTrainerProfile && (
        <ClayCard variant="elevated" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Award className="w-5 h-5 text-[var(--gf-primary)]" />
              <div>
                <h3 className="text-base font-display font-bold text-[var(--gf-text)]">
                  Coach Workspace · {activeTrainerProfile.name}
                </h3>
                <p className="text-xs text-[var(--gf-text-muted)]">{activeTrainerProfile.availability}</p>
              </div>
            </div>
            {selectedTrainer && (
              <ClayButton size="sm" variant="ghost" onClick={() => setSelectedTrainer(null)}>
                Close
              </ClayButton>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <h4 className="text-xs font-semibold text-[var(--gf-text-muted)] mb-2">
                Assigned Members ({members.filter((m) => m.assignedTrainerId === activeTrainerProfile.id).length})
              </h4>
              <div className="divide-y divide-[var(--gf-border)] clay-inset px-3">
                {members.filter((m) => m.assignedTrainerId === activeTrainerProfile.id).length === 0 ? (
                  <p className="text-xs text-[var(--gf-text-muted)] py-4">No members assigned yet.</p>
                ) : (
                  members
                    .filter((m) => m.assignedTrainerId === activeTrainerProfile.id)
                    .map((m) => (
                      <div key={m.id} className="py-2.5 flex items-center justify-between text-xs">
                        <span className="font-semibold text-[var(--gf-text)]">{m.fullName}</span>
                        <StatusBadge status={m.status} />
                      </div>
                    ))
                )}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-[var(--gf-text-muted)] mb-2">
                Upcoming & Today's Sessions
              </h4>
              <div className="divide-y divide-[var(--gf-border)] clay-inset px-3">
                {classes.filter((c) => c.trainerId === activeTrainerProfile.id && c.date >= today && c.status === 'scheduled')
                  .length === 0 ? (
                  <p className="text-xs text-[var(--gf-text-muted)] py-4">No upcoming scheduled classes.</p>
                ) : (
                  classes
                    .filter((c) => c.trainerId === activeTrainerProfile.id && c.date >= today && c.status === 'scheduled')
                    .map((c) => (
                      <div key={c.id} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-semibold text-[var(--gf-text)]">{c.title}</p>
                          <p className="text-[var(--gf-text-muted)] tabular-nums">
                            {c.date} · {formatTimeOnly(c.startTime)} · {c.room}
                          </p>
                        </div>
                        <span className="font-mono-tabular font-semibold">
                          {c.enrolledCount}/{c.capacity}
                        </span>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        </ClayCard>
      )}

      {/* Add/Edit Trainer Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingTrainer ? `Edit ${editingTrainer.name}` : 'Add Trainer'}
      >
        <form onSubmit={handleSaveTrainer} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ClayInput label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
            <ClayInput label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <ClayInput label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+94 77 123 4567" required />
            <ClayInput label="Experience (Years)" type="number" min={0} max={80} value={experienceYears} onChange={(e) => setExperienceYears(e.target.value)} />
          </div>
          <ClayInput label="Specialization" value={specialization} onChange={(e) => setSpecialization(e.target.value)} placeholder="Strength & Conditioning" required />
          <ClayInput label="Certifications (comma-separated)" value={certifications} onChange={(e) => setCertifications(e.target.value)} />
          <ClayInput label="Availability Schedule" value={availability} onChange={(e) => setAvailability(e.target.value)} required />
          <ClaySelect
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as Trainer['status'])}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'on_leave', label: 'On Leave' },
              { value: 'inactive', label: 'Inactive' },
            ]}
          />
          <div className="flex justify-end gap-3 pt-2">
            <ClayButton variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </ClayButton>
            <ClayButton type="submit" loading={saving}>
              Save Trainer
            </ClayButton>
          </div>
        </form>
      </Modal>

      {/* Restricted Compensation Modal (Owner/Admin only) */}
      <Modal
        open={Boolean(compModalTrainer)}
        onClose={() => setCompModalTrainer(null)}
        title={`Compensation · ${compModalTrainer?.name || ''}`}
        subtitle="Visible strictly to Owners and Administrators."
        size="sm"
      >
        <form onSubmit={handleSaveComp} className="space-y-4">
          <ClayInput
            label={`Base Salary (${settings.currency})`}
            type="number"
            min={0}
            value={baseSalary}
            onChange={(e) => setBaseSalary(e.target.value)}
            required
          />
          <ClayInput
            label="Session Commission Rate (%)"
            type="number"
            min={0}
            max={100}
            value={commissionRate}
            onChange={(e) => setCommissionRate(e.target.value)}
            required
          />
          <ClaySelect
            label="Pay Schedule"
            value={paySchedule}
            onChange={(e) => setPaySchedule(e.target.value as 'monthly' | 'biweekly')}
            options={[
              { value: 'monthly', label: 'Monthly' },
              { value: 'biweekly', label: 'Biweekly' },
            ]}
          />
          <ClayInput label="Payroll Notes" value={compNotes} onChange={(e) => setCompNotes(e.target.value)} />
          <div className="flex justify-end gap-3 pt-2">
            <ClayButton variant="secondary" onClick={() => setCompModalTrainer(null)}>
              Cancel
            </ClayButton>
            <ClayButton type="submit">Save Compensation</ClayButton>
          </div>
        </form>
      </Modal>

      {/* Assign Member Modal */}
      <Modal
        open={Boolean(assignModalTrainer)}
        onClose={() => setAssignModalTrainer(null)}
        title={`Assign Member to ${assignModalTrainer?.name || ''}`}
        size="sm"
      >
        <form onSubmit={handleAssignMember} className="space-y-4">
          <ClaySelect
            label="Select Member"
            value={assignMemberId}
            onChange={(e) => setAssignMemberId(e.target.value)}
            options={members
              .filter((m) => !m.archived)
              .map((m) => ({ value: m.id, label: `${m.fullName} (${m.memberCode})` }))}
          />
          <div className="flex justify-end gap-3 pt-2">
            <ClayButton variant="secondary" onClick={() => setAssignModalTrainer(null)}>
              Cancel
            </ClayButton>
            <ClayButton type="submit">Assign Trainer</ClayButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
