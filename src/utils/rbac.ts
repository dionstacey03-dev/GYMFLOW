import type { UserRole } from '../types/gym';

export type Permission =
  | 'view_dashboard'
  | 'manage_members'
  | 'view_private_notes'
  | 'edit_private_notes'
  | 'manage_memberships'
  | 'manage_plans'
  | 'record_attendance'
  | 'record_payments'
  | 'issue_refunds'
  | 'view_finance_reports'
  | 'manage_trainers'
  | 'view_trainer_compensation'
  | 'manage_workouts'
  | 'manage_classes'
  | 'book_classes'
  | 'manage_equipment'
  | 'view_reports'
  | 'manage_settings'
  | 'manage_users';

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  owner: [
    'view_dashboard',
    'manage_members',
    'view_private_notes',
    'edit_private_notes',
    'manage_memberships',
    'manage_plans',
    'record_attendance',
    'record_payments',
    'issue_refunds',
    'view_finance_reports',
    'manage_trainers',
    'view_trainer_compensation',
    'manage_workouts',
    'manage_classes',
    'book_classes',
    'manage_equipment',
    'view_reports',
    'manage_settings',
    'manage_users',
  ],
  admin: [
    'view_dashboard',
    'manage_members',
    'view_private_notes',
    'edit_private_notes',
    'manage_memberships',
    'manage_plans',
    'record_attendance',
    'record_payments',
    'issue_refunds',
    'view_finance_reports',
    'manage_trainers',
    'view_trainer_compensation',
    'manage_workouts',
    'manage_classes',
    'book_classes',
    'manage_equipment',
    'view_reports',
    'manage_settings',
    'manage_users',
  ],
  trainer: [
    'view_dashboard',
    'manage_members',
    'view_private_notes',
    'edit_private_notes',
    'record_attendance',
    'manage_workouts',
    'manage_classes',
    'book_classes',
    'view_reports',
  ],
  receptionist: [
    'view_dashboard',
    'manage_members',
    'manage_memberships',
    'record_attendance',
    'record_payments',
    'manage_classes',
    'book_classes',
    'manage_equipment',
  ],
  member: [
    'view_dashboard',
    'book_classes',
  ],
};

export function hasPermission(role: UserRole | undefined, permission: Permission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function isStaffRole(role: UserRole | undefined): boolean {
  return role === 'owner' || role === 'admin' || role === 'trainer' || role === 'receptionist';
}

export const ROLE_LABELS: Record<UserRole, string> = {
  owner: 'Owner',
  admin: 'Administrator',
  trainer: 'Trainer',
  receptionist: 'Receptionist',
  member: 'Member',
};
