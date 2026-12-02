import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, QrCode, CalendarDays, Menu } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { hasPermission } from '../../utils/rbac';
import { triggerHaptic } from '../../utils/haptics';

export function MobileNavigation({ onOpenDrawer }: { onOpenDrawer: () => void }) {
  const { user } = useAuth();
  const canManageMembers = hasPermission(user?.role, 'manage_members');

  const items = [
    { to: '/dashboard', label: 'Home', icon: <LayoutDashboard className="w-4 h-4" /> },
    canManageMembers
      ? { to: '/members', label: 'Members', icon: <Users className="w-4 h-4" /> }
      : { to: '/workouts', label: 'Workouts', icon: <Users className="w-4 h-4" /> },
    { to: '/attendance', label: 'Check-In', icon: <QrCode className="w-4 h-4" /> },
    { to: '/classes', label: 'Classes', icon: <CalendarDays className="w-4 h-4" /> },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 h-[60px] bg-[var(--gf-surface)]/95 backdrop-blur-md border-t border-[var(--gf-border)] px-2 flex items-center justify-around no-print"
    >
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={() => triggerHaptic('light')}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 min-w-[56px] min-h-[44px] px-2 rounded-xl text-[11px] font-medium whitespace-nowrap transition-colors ${
              isActive ? 'text-[var(--gf-primary)] font-semibold' : 'text-[var(--gf-text-muted)]'
            }`
          }
        >
          {item.icon}
          <span>{item.label}</span>
        </NavLink>
      ))}
      <button
        type="button"
        onClick={() => {
          triggerHaptic('light');
          onOpenDrawer();
        }}
        className="flex flex-col items-center justify-center gap-0.5 min-w-[56px] min-h-[44px] px-2 rounded-xl text-[11px] font-medium text-[var(--gf-text-muted)] cursor-pointer"
      >
        <Menu className="w-4 h-4" />
        <span>More</span>
      </button>
    </nav>
  );
}
