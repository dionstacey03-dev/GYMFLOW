import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  IdCard,
  QrCode,
  CreditCard,
  Dumbbell,
  CalendarDays,
  Wrench,
  BarChart3,
  Settings,
  UserCheck,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useGymData } from '../../contexts/GymDataContext';
import { hasPermission } from '../../utils/rbac';
import { ROLE_LABELS } from '../../utils/rbac';
import type { UserRole } from '../../types/gym';
import { triggerHaptic } from '../../utils/haptics';

export interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  visible: boolean;
}

export function useNavItems(): NavItem[] {
  const { user } = useAuth();
  const role = user?.role;
  return [
    {
      to: '/dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
      visible: true,
    },
    {
      to: '/members',
      label: 'Members',
      icon: <Users className="w-4 h-4 shrink-0" />,
      visible: hasPermission(role, 'manage_members'),
    },
    {
      to: '/memberships',
      label: 'Memberships',
      icon: <IdCard className="w-4 h-4 shrink-0" />,
      visible: hasPermission(role, 'manage_memberships') || role === 'member',
    },
    {
      to: '/attendance',
      label: 'Attendance',
      icon: <QrCode className="w-4 h-4 shrink-0" />,
      visible: hasPermission(role, 'record_attendance') || role === 'member',
    },
    {
      to: '/payments',
      label: 'Payments',
      icon: <CreditCard className="w-4 h-4 shrink-0" />,
      visible: hasPermission(role, 'record_payments') || role === 'member',
    },
    {
      to: '/trainers',
      label: 'Trainers',
      icon: <UserCheck className="w-4 h-4 shrink-0" />,
      visible: true,
    },
    {
      to: '/workouts',
      label: 'Workouts',
      icon: <Dumbbell className="w-4 h-4 shrink-0" />,
      visible: true,
    },
    {
      to: '/classes',
      label: 'Classes',
      icon: <CalendarDays className="w-4 h-4 shrink-0" />,
      visible: true,
    },
    {
      to: '/equipment',
      label: 'Equipment',
      icon: <Wrench className="w-4 h-4 shrink-0" />,
      visible: hasPermission(role, 'manage_equipment') || role === 'owner' || role === 'admin' || role === 'trainer',
    },
    {
      to: '/reports',
      label: 'Reports',
      icon: <BarChart3 className="w-4 h-4 shrink-0" />,
      visible: hasPermission(role, 'view_reports'),
    },
    {
      to: '/settings',
      label: 'Settings',
      icon: <Settings className="w-4 h-4 shrink-0" />,
      visible: true,
    },
  ].filter((item) => item.visible);
}

interface AppSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onNavigate?: () => void;
}

export function AppSidebar({ collapsed, onToggleCollapse, onNavigate }: AppSidebarProps) {
  const { user, mode, switchDemoRole } = useAuth();
  const { settings } = useGymData();
  const navItems = useNavItems();

  return (
    <aside
      aria-label="Primary Sidebar"
      className={`h-full flex flex-col bg-[var(--gf-surface)] border-r border-[var(--gf-border)] transition-[width] duration-200 select-none no-print ${
        collapsed ? 'w-[80px]' : 'w-[252px]'
      }`}
    >
      {/* Brand Lockup */}
      <div className="h-[64px] px-4 flex items-center justify-between border-b border-[var(--gf-border)] shrink-0">
        <NavLink
          to="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5 min-w-0"
        >
          <div className="w-9 h-9 rounded-xl bg-[var(--gf-primary)] text-white flex items-center justify-center font-display font-bold text-base shadow-[var(--gf-shadow-primary)] shrink-0">
            GF
          </div>
          {!collapsed && (
            <span className="font-display font-bold text-lg tracking-tight text-[var(--gf-text)] whitespace-nowrap truncate">
              GYMFLOW
            </span>
          )}
        </NavLink>
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            onToggleCollapse();
          }}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:flex w-8 h-8 items-center justify-center rounded-xl text-[var(--gf-text-muted)] hover:text-[var(--gf-text)] hover:bg-[var(--gf-surface-sunken)] cursor-pointer shrink-0"
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => {
              triggerHaptic('light');
              onNavigate?.();
            }}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 min-h-[42px] rounded-2xl text-sm font-medium transition-all duration-150 whitespace-nowrap ${
                isActive
                  ? 'bg-[var(--gf-primary)] text-white shadow-[var(--gf-shadow-primary)]'
                  : 'text-[var(--gf-text-muted)] hover:text-[var(--gf-text)] hover:bg-[var(--gf-surface-sunken)]'
              } ${collapsed ? 'justify-center px-0' : ''}`
            }
          >
            {item.icon}
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Workspace Mode & Demo Role Switcher */}
      {!collapsed && (
        <div className="p-3.5 border-t border-[var(--gf-border)] space-y-2.5 shrink-0">
          <div className="clay-inset px-3 py-2.5">
            <p className="text-[11px] font-semibold text-[var(--gf-text)] truncate">
              {settings.gymName}
            </p>
            <p className="text-[11px] text-[var(--gf-text-muted)] mt-0.5">
              {mode === 'demo' ? 'Demo Mode · Local Storage' : 'Cloud Firestore · Live'}
            </p>
            {mode === 'demo' && user && (
              <div className="mt-2 pt-2 border-t border-[var(--gf-border)]">
                <label htmlFor="demo_role_select" className="block text-[10px] font-semibold text-[var(--gf-text-muted)] mb-1">
                  Switch Demo Role
                </label>
                <select
                  id="demo_role_select"
                  value={user.role}
                  onChange={(e) => switchDemoRole(e.target.value as UserRole)}
                  className="w-full text-xs font-medium text-[var(--gf-text)] bg-[var(--gf-surface)] border border-[var(--gf-border)] rounded-xl px-2 py-1.5 focus:outline-none cursor-pointer"
                >
                  {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
