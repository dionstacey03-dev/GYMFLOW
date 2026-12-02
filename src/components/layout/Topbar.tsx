import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, LogOut, User as UserIcon, ChevronDown } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { ROLE_LABELS } from '../../utils/rbac';
import { MemberAvatar, ThemeToggle } from '../ui/ClayPrimitives';
import { NotificationCenter } from './NotificationCenter';
import { triggerHaptic } from '../../utils/haptics';

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/members': 'Members',
  '/memberships': 'Memberships',
  '/attendance': 'Attendance & QR Check-In',
  '/payments': 'Payments & Finance',
  '/trainers': 'Trainers',
  '/workouts': 'Workouts & Progress',
  '/classes': 'Class Schedule',
  '/equipment': 'Equipment Inventory',
  '/reports': 'Reports & Analytics',
  '/settings': 'Settings',
  '/profile': 'Account Profile',
};

export function Topbar({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const { user, logout, mode } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const pageTitle = location.pathname.startsWith('/members/')
    ? 'Member Profile'
    : ROUTE_TITLES[location.pathname] || 'GYMFLOW';

  return (
    <header className="h-[60px] md:h-[64px] px-4 sm:px-6 flex items-center justify-between gap-4 bg-[var(--gf-surface)]/90 backdrop-blur-md border-b border-[var(--gf-border)] sticky top-0 z-30 shrink-0 no-print">
      {/* Zone 1: Menu trigger (mobile) + Context Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            onOpenMobileMenu();
          }}
          aria-label="Open navigation menu"
          className="lg:hidden clay-control w-10 h-10 flex items-center justify-center text-[var(--gf-text)] cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-display font-bold text-[var(--gf-text)] truncate">
            {pageTitle}
          </h1>
        </div>
      </div>

      {/* Zone 2: Actions (Notifications, Theme, Profile) */}
      <div className="flex items-center gap-2.5 shrink-0">
        <NotificationCenter />
        <ThemeToggle />

        {user && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label="Account menu"
              className="clay-control pl-2 pr-2.5 py-1.5 min-h-[44px] flex items-center gap-2 cursor-pointer"
            >
              <MemberAvatar name={user.displayName} src={user.photoURL} size="sm" />
              <div className="hidden sm:block text-left max-w-[130px]">
                <p className="text-xs font-semibold text-[var(--gf-text)] truncate">{user.displayName}</p>
                <p className="text-[11px] text-[var(--gf-text-muted)] truncate">
                  {ROLE_LABELS[user.role]}
                  {mode === 'demo' ? ' · Demo' : ''}
                </p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--gf-text-muted)] hidden sm:block" />
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} aria-hidden="true" />
                <div className="absolute right-0 mt-2 w-56 clay-elevated z-50 p-2 space-y-1">
                  <div className="px-3 py-2 border-b border-[var(--gf-border)]">
                    <p className="text-xs font-semibold text-[var(--gf-text)] truncate">{user.displayName}</p>
                    <p className="text-[11px] text-[var(--gf-text-muted)] truncate">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/profile');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--gf-text)] hover:bg-[var(--gf-surface-sunken)] cursor-pointer"
                  >
                    <UserIcon className="w-4 h-4 text-[var(--gf-text-muted)]" />
                    Profile & Account
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      await logout();
                      navigate('/login');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[var(--gf-error)] hover:bg-[var(--gf-error)]/10 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
