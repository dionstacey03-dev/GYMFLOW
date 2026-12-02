import React, { useEffect, useState } from 'react';
import { Modal } from '../ui/Overlays';
import { ClayButton, ClayInput, ClaySelect } from '../ui/ClayPrimitives';
import { useGymData } from '../../contexts/GymDataContext';
import { useToast } from '../../contexts/ToastContext';
import { getTodayISO } from '../../utils/formatters';
import type { Member, MemberStatus } from '../../types/gym';

interface MemberFormModalProps {
  open: boolean;
  onClose: () => void;
  editingMember?: Member | null;
}

export function MemberFormModal({ open, onClose, editingMember }: MemberFormModalProps) {
  const { plans, trainers, addMember, updateMember, settings } = useGymData();
  const { showToast } = useToast();

  const activePlans = plans.filter((p) => p.status === 'active');
  const defaultPlanId = settings.defaultPlanId || activePlans[0]?.id || plans[0]?.id || '';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('1994-05-15');
  const [gender, setGender] = useState('Prefer not to say');
  const [address, setAddress] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [planId, setPlanId] = useState(defaultPlanId);
  const [membershipStartDate, setMembershipStartDate] = useState(getTodayISO());
  const [assignedTrainerId, setAssignedTrainerId] = useState('');
  const [status, setStatus] = useState<MemberStatus>('active');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (editingMember) {
      setFullName(editingMember.fullName);
      setEmail(editingMember.email);
      setPhone(editingMember.phone);
      setDateOfBirth(editingMember.dateOfBirth || '1994-05-15');
      setGender(editingMember.gender || 'Prefer not to say');
      setAddress(editingMember.address || '');
      setEmergencyContactName(editingMember.emergencyContactName || '');
      setEmergencyContactPhone(editingMember.emergencyContactPhone || '');
      setPlanId(editingMember.planId);
      setMembershipStartDate(editingMember.membershipStartDate || getTodayISO());
      setAssignedTrainerId(editingMember.assignedTrainerId || '');
      setStatus(editingMember.status);
    } else {
      setFullName('');
      setEmail('');
      setPhone('');
      setDateOfBirth('1994-05-15');
      setGender('Prefer not to say');
      setAddress('');
      setEmergencyContactName('');
      setEmergencyContactPhone('');
      setPlanId(defaultPlanId);
      setMembershipStartDate(getTodayISO());
      setAssignedTrainerId('');
      setStatus('active');
    }
    setError('');
  }, [editingMember, open, defaultPlanId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (phone.trim().length < 5) {
      setError('Please enter a valid phone number.');
      return;
    }

    setSaving(true);
    try {
      const trainer = trainers.find((t) => t.id === assignedTrainerId);
      if (editingMember) {
        await updateMember(editingMember.id, {
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          dateOfBirth,
          gender,
          address: address.trim(),
          emergencyContactName: emergencyContactName.trim(),
          emergencyContactPhone: emergencyContactPhone.trim(),
          assignedTrainerId: trainer?.id,
          assignedTrainerName: trainer?.name,
          status,
        });
        showToast('Member updated', 'success', fullName.trim());
      } else {
        await addMember({
          fullName,
          email,
          phone,
          dateOfBirth,
          gender,
          address,
          emergencyContactName,
          emergencyContactPhone,
          planId,
          membershipStartDate,
          assignedTrainerId: trainer?.id,
        });
        showToast('Member registered', 'success', `${fullName.trim()} added to directory.`);
      }
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save member.';
      setError(msg);
      showToast('Could not save member', 'error', msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingMember ? `Edit ${editingMember.fullName}` : 'Register New Member'}
      subtitle={editingMember ? editingMember.memberCode : 'Member ID and QR access code are generated automatically.'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div role="alert" className="p-3 rounded-2xl bg-[var(--gf-error)]/12 text-xs font-medium text-[var(--gf-error)]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ClayInput
            label="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Kavindu Perera"
            required
          />
          <ClayInput
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="kavindu.perera@example.com"
            required
          />
          <ClayInput
            label="Phone Number"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+94 77 123 4567"
            required
          />
          <ClayInput
            label="Date of Birth"
            type="date"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            required
          />
          <ClaySelect
            label="Gender (Optional)"
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            options={[
              { value: 'Female', label: 'Female' },
              { value: 'Male', label: 'Male' },
              { value: 'Non-binary', label: 'Non-binary' },
              { value: 'Prefer not to say', label: 'Prefer not to say' },
            ]}
          />
          <ClaySelect
            label="Assigned Trainer"
            value={assignedTrainerId}
            onChange={(e) => setAssignedTrainerId(e.target.value)}
            options={[
              { value: '', label: 'Unassigned' },
              ...trainers.map((t) => ({ value: t.id, label: `${t.name} (${t.specialization})` })),
            ]}
          />
        </div>

        <ClayInput
          label="Street Address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="18 Galle Road, Colombo 03"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ClayInput
            label="Emergency Contact Name"
            value={emergencyContactName}
            onChange={(e) => setEmergencyContactName(e.target.value)}
            placeholder="Ruwan Perera"
          />
          <ClayInput
            label="Emergency Contact Phone"
            value={emergencyContactPhone}
            onChange={(e) => setEmergencyContactPhone(e.target.value)}
            placeholder="+94 71 234 5678"
          />
        </div>

        {!editingMember ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ClaySelect
              label="Initial Membership Plan"
              value={planId}
              onChange={(e) => setPlanId(e.target.value)}
              options={activePlans.map((p) => ({
                value: p.id,
                label: `${p.name} (${p.durationDays}d)`,
              }))}
            />
            <ClayInput
              label="Membership Start Date"
              type="date"
              value={membershipStartDate}
              onChange={(e) => setMembershipStartDate(e.target.value)}
              required
            />
          </div>
        ) : (
          <ClaySelect
            label="Account Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as MemberStatus)}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'expired', label: 'Expired' },
              { value: 'suspended', label: 'Suspended' },
              { value: 'pending', label: 'Pending' },
            ]}
          />
        )}

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--gf-border)]">
          <ClayButton variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </ClayButton>
          <ClayButton type="submit" loading={saving}>
            {editingMember ? 'Save Changes' : 'Register Member'}
          </ClayButton>
        </div>
      </form>
    </Modal>
  );
}
