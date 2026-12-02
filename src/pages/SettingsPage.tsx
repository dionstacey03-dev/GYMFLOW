import React, { useState } from 'react';
import { Save, RotateCcw, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useGymData } from '../contexts/GymDataContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { ClayButton, ClayCard, ClayInput, ClaySelect, ClaySwitch } from '../components/ui/ClayPrimitives';
import { ConfirmDialog } from '../components/ui/Overlays';
import { hasPermission, ROLE_LABELS } from '../utils/rbac';
import type { CurrencyCode, UserRole } from '../types/gym';

export function SettingsPage() {
  const { user, mode } = useAuth();
  const {
    settings,
    plans,
    usersList,
    notifPrefs,
    updateSettings,
    updateNotifPrefs,
    updateUserRole,
    resetDemoData,
  } = useGymData();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const canEditSettings = hasPermission(user?.role, 'manage_settings');

  const [gymName, setGymName] = useState(settings.gymName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [address, setAddress] = useState(settings.address);
  const [phone, setPhone] = useState(settings.phone);
  const [email, setEmail] = useState(settings.email);
  const [openingHours, setOpeningHours] = useState(settings.openingHours);
  const [currency, setCurrency] = useState<CurrencyCode>(settings.currency);
  const [taxRatePct, setTaxRatePct] = useState(String(settings.taxRatePct));
  const [invoicePrefix, setInvoicePrefix] = useState(settings.invoicePrefix);
  const [defaultPlanId, setDefaultPlanId] = useState(settings.defaultPlanId || plans[0]?.id || '');
  const [autoExpireAlertsDays, setAutoExpireAlertsDays] = useState(String(settings.autoExpireAlertsDays));
  const [saving, setSaving] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditSettings) return;
    setSaving(true);
    try {
      await updateSettings({
        gymName: gymName.trim(),
        tagline: tagline.trim(),
        address: address.trim(),
        phone: phone.trim(),
        email: email.trim(),
        openingHours: openingHours.trim(),
        currency,
        locale: settings.locale || 'en-LK',
        timezone: settings.timezone || 'Asia/Colombo',
        taxRatePct: Math.max(0, Math.min(50, Number(taxRatePct) || 0)),
        invoicePrefix: invoicePrefix.trim().toUpperCase() || 'GF',
        defaultPlanId,
        autoExpireAlertsDays: Math.max(1, Math.min(90, Number(autoExpireAlertsDays) || 10)),
      });
      showToast('Club settings saved', 'success');
    } catch (err) {
      showToast('Failed to save settings', 'error', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-xl font-display font-bold text-[var(--gf-text)]">Settings & Configuration</h2>
        <p className="text-xs text-[var(--gf-text-muted)] mt-0.5">
          Gym profile, theme preferences, billing currency, notification rules, and access permissions
        </p>
      </div>

      {/* Theme Preferences */}
      <ClayCard className="space-y-3">
        <h3 className="text-base font-display font-bold text-[var(--gf-text)]">Appearance & Theme</h3>
        <ClaySwitch
          checked={theme === 'dark'}
          onChange={(dark) => setTheme(dark ? 'dark' : 'light')}
          label="Dark Claymorphism Theme"
          description="Persists across sessions and adapts to your system preference on first visit."
        />
      </ClayCard>

      {/* Gym Profile, Membership & Billing Configuration */}
      <ClayCard>
        <form onSubmit={handleSaveSettings} className="space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-display font-bold text-[var(--gf-text)]">
              Gym Profile & Billing Settings
            </h3>
            {!canEditSettings && (
              <span className="text-xs text-[var(--gf-text-muted)]">Owner / Admin access required to edit</span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ClayInput
              label="Gym Name"
              value={gymName}
              onChange={(e) => setGymName(e.target.value)}
              disabled={!canEditSettings}
              required
            />
            <ClayInput
              label="Tagline"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              disabled={!canEditSettings}
            />
            <ClayInput
              label="Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={!canEditSettings}
            />
            <ClayInput
              label="Contact Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={!canEditSettings}
            />
          </div>

          <ClayInput
            label="Business Address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            disabled={!canEditSettings}
          />
          <ClayInput
            label="Opening Hours"
            value={openingHours}
            onChange={(e) => setOpeningHours(e.target.value)}
            disabled={!canEditSettings}
          />

          <div className="pt-3 border-t border-[var(--gf-border)] space-y-4">
            <div className="clay-inset px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--gf-text)]">
                Currency: Sri Lankan Rupee ({currency})
              </span>
              <span className="text-[var(--gf-text-muted)]">
                Locale: {settings.locale || 'en-LK'} · Timezone: {settings.timezone || 'Asia/Colombo'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <ClaySelect
                label="Club Currency"
                value={currency}
                disabled={!canEditSettings}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                options={[
                  { value: 'LKR', label: 'Sri Lankan Rupee (LKR)' },
                  { value: 'USD', label: 'USD ($)' },
                  { value: 'EUR', label: 'EUR (€)' },
                  { value: 'GBP', label: 'GBP (£)' },
                  { value: 'CAD', label: 'CAD ($)' },
                  { value: 'AUD', label: 'AUD ($)' },
                  { value: 'INR', label: 'INR (₹)' },
                ]}
              />
            <ClayInput
              label="Tax Rate (%)"
              type="number"
              step="0.1"
              min={0}
              max={50}
              value={taxRatePct}
              onChange={(e) => setTaxRatePct(e.target.value)}
              disabled={!canEditSettings}
            />
            <ClayInput
              label="Invoice Prefix"
              value={invoicePrefix}
              onChange={(e) => setInvoicePrefix(e.target.value)}
              disabled={!canEditSettings}
            />
            <ClaySelect
              label="Default Membership Plan"
              value={defaultPlanId}
              disabled={!canEditSettings}
              onChange={(e) => setDefaultPlanId(e.target.value)}
              options={plans.map((p) => ({ value: p.id, label: p.name }))}
            />
            <ClayInput
              label="Expiration Alert Lead (Days)"
              type="number"
              min={1}
              max={90}
              value={autoExpireAlertsDays}
              onChange={(e) => setAutoExpireAlertsDays(e.target.value)}
              disabled={!canEditSettings}
            />
            </div>
          </div>

          {canEditSettings && (
            <div className="flex justify-end pt-2">
              <ClayButton type="submit" loading={saving} icon={<Save className="w-4 h-4" />}>
                Save Configuration
              </ClayButton>
            </div>
          )}
        </form>
      </ClayCard>

      {/* Notification Preferences */}
      <ClayCard className="space-y-3">
        <h3 className="text-base font-display font-bold text-[var(--gf-text)]">In-App Notification Preferences</h3>
        <div className="divide-y divide-[var(--gf-border)]">
          <div className="py-2">
            <ClaySwitch
              checked={notifPrefs.membershipExpiration}
              onChange={(v) => updateNotifPrefs({ ...notifPrefs, membershipExpiration: v })}
              label="Membership Expiration Alerts"
              description="Notify when member plans are approaching expiry."
            />
          </div>
          <div className="py-2">
            <ClaySwitch
              checked={notifPrefs.paymentReminders}
              onChange={(v) => updateNotifPrefs({ ...notifPrefs, paymentReminders: v })}
              label="Payment Reminders & Receipts"
              description="Notify on pending balances and settled invoices."
            />
          </div>
          <div className="py-2">
            <ClaySwitch
              checked={notifPrefs.classReminders}
              onChange={(v) => updateNotifPrefs({ ...notifPrefs, classReminders: v })}
              label="Class Capacity & Bookings"
              description="Notify when classes approach full capacity or bookings change."
            />
          </div>
          <div className="py-2">
            <ClaySwitch
              checked={notifPrefs.attendanceAlerts}
              onChange={(v) => updateNotifPrefs({ ...notifPrefs, attendanceAlerts: v })}
              label="Attendance & Check-In Alerts"
              description="Surface front-desk check-in milestones."
            />
          </div>
        </div>
      </ClayCard>

      {/* User Management & RBAC Matrix */}
      <ClayCard className="space-y-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[var(--gf-primary)] mt-0.5 shrink-0" />
          <div>
            <h3 className="text-base font-display font-bold text-[var(--gf-text)]">User Roles & Access Control</h3>
            <p className="text-xs text-[var(--gf-text-muted)]">
              Permissions are enforced by Firestore security rules. Trainer compensation and private medical notes are restricted by role.
            </p>
          </div>
        </div>

        <div className="divide-y divide-[var(--gf-border)]">
          {usersList.map((u) => (
            <div key={u.uid} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[var(--gf-text)]">{u.displayName}</p>
                <p className="text-xs text-[var(--gf-text-muted)]">{u.email}</p>
              </div>
              {hasPermission(user?.role, 'manage_users') && mode === 'firebase' ? (
                <div className="sm:w-44">
                  <ClaySelect
                    aria-label={`Role for ${u.displayName}`}
                    value={u.role}
                    onChange={async (e) => {
                      try {
                        await updateUserRole(u.uid, e.target.value as UserRole);
                        showToast('User role updated', 'success');
                      } catch (err) {
                        showToast('Role update failed', 'error', err instanceof Error ? err.message : undefined);
                      }
                    }}
                    options={(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => ({
                      value: r,
                      label: ROLE_LABELS[r],
                    }))}
                  />
                </div>
              ) : (
                <span className="text-xs font-semibold text-[var(--gf-primary)]">{ROLE_LABELS[u.role]}</span>
              )}
            </div>
          ))}
        </div>
      </ClayCard>

      {/* Local Demo Reset Control */}
      {mode === 'demo' && (
        <ClayCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-display font-bold text-[var(--gf-text)]">Demo Data Controls</h3>
            <p className="text-xs text-[var(--gf-text-muted)] mt-0.5">
              Restore the local browser dataset back to the initial 20 sample members and records.
            </p>
          </div>
          <ClayButton
            variant="secondary"
            icon={<RotateCcw className="w-4 h-4" />}
            onClick={() => setResetConfirmOpen(true)}
          >
            Reset Demo Data
          </ClayButton>
        </ClayCard>
      )}

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="Reset Demo Workspace?"
        message="This restores all demo members, payments, attendance, classes, and settings in browser storage back to defaults."
        confirmLabel="Reset Data"
        onConfirm={() => {
          resetDemoData();
          showToast('Demo data restored', 'success');
        }}
      />
    </div>
  );
}
