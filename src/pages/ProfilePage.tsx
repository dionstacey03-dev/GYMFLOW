import React, { useState } from 'react';
import { Shield, Mail, KeyRound, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { ClayButton, ClayCard, ClayInput, MemberAvatar } from '../components/ui/ClayPrimitives';
import { ROLE_LABELS } from '../utils/rbac';

export function ProfilePage() {
  const { user, mode, updateCurrentUserProfile, sendResetEmail } = useAuth();
  const { showToast } = useToast();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateCurrentUserProfile(displayName);
      showToast('Profile updated', 'success');
    } catch (err) {
      showToast('Failed to update profile', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    if (mode === 'demo') {
      showToast('Password reset unavailable in Demo Mode', 'info', 'Sign in with Firebase Authentication to reset passwords.');
      return;
    }
    try {
      await sendResetEmail(user.email);
      showToast('Password reset email dispatched', 'success', `Check ${user.email}.`);
    } catch (err) {
      showToast('Reset request failed', 'error', err instanceof Error ? err.message : undefined);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <ClayCard className="flex flex-col sm:flex-row sm:items-center gap-5">
        <MemberAvatar name={user.displayName} src={user.photoURL} size="lg" />
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-display font-bold text-[var(--gf-text)] truncate">{user.displayName}</h2>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--gf-text-muted)] mt-1">
            <span>{user.email}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[var(--gf-primary)]">{ROLE_LABELS[user.role]}</span>
            <span aria-hidden="true">·</span>
            <span>{mode === 'demo' ? 'Local Demo Session' : 'Verified Cloud Session'}</span>
          </div>
        </div>
      </ClayCard>

      <ClayCard>
        <h3 className="text-base font-display font-bold text-[var(--gf-text)] mb-4">Profile Details</h3>
        <form onSubmit={handleSave} className="space-y-4">
          <ClayInput
            label="Display Name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />
          <ClayInput label="Email Address" value={user.email} disabled />
          <ClayInput label="Assigned Role" value={ROLE_LABELS[user.role]} disabled />
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <ClayButton
              type="button"
              variant="secondary"
              onClick={handlePasswordReset}
              icon={<KeyRound className="w-4 h-4" />}
            >
              Send Password Reset Email
            </ClayButton>
            <ClayButton type="submit" loading={saving} icon={<CheckCircle2 className="w-4 h-4" />}>
              Save Profile
            </ClayButton>
          </div>
        </form>
      </ClayCard>

      <ClayCard>
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-[var(--gf-primary)] mt-0.5 shrink-0" />
          <div className="text-xs text-[var(--gf-text-muted)] leading-relaxed space-y-1">
            <p className="font-semibold text-[var(--gf-text)] text-sm">Session & Access Scope</p>
            <p>
              Your role ({ROLE_LABELS[user.role]}) determines access to billing, member medical notes, trainer compensation, and configuration controls—enforced in both the interface and Firestore security rules.
            </p>
            <p className="inline-flex items-center gap-1.5 pt-1">
              <Mail className="w-3.5 h-3.5" />
              <span>Account ID: <span className="font-mono-tabular">{user.uid}</span></span>
            </p>
          </div>
        </div>
      </ClayCard>
    </div>
  );
}
