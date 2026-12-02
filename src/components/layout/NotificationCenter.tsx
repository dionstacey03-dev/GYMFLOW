import React, { useState } from 'react';
import { Bell, CheckCheck, Calendar, CreditCard, AlertTriangle, UserCheck, Info } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useGymData } from '../../contexts/GymDataContext';
import { formatDateTime } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import type { NotificationType } from '../../types/gym';

function iconForType(type: NotificationType) {
  switch (type) {
    case 'membership_expiration':
      return <AlertTriangle className="w-4 h-4 text-[var(--gf-warning)] shrink-0" />;
    case 'payment_reminder':
    case 'payment_confirmation':
      return <CreditCard className="w-4 h-4 text-[var(--gf-primary)] shrink-0" />;
    case 'class_reminder':
    case 'booking_confirmation':
      return <Calendar className="w-4 h-4 text-[var(--gf-accent)] shrink-0" />;
    case 'attendance_alert':
    case 'trainer_assignment':
      return <UserCheck className="w-4 h-4 text-[var(--gf-success)] shrink-0" />;
    default:
      return <Info className="w-4 h-4 text-[var(--gf-text-muted)] shrink-0" />;
  }
}

export function NotificationCenter() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useGymData();
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          triggerHaptic('light');
          setOpen((v) => !v);
        }}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={open}
        className="clay-control w-11 h-11 flex items-center justify-center relative text-[var(--gf-text)] hover:text-[var(--gf-primary)] transition-colors cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--gf-primary)] text-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? undefined : { opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: 0.16 }}
              className="absolute right-0 mt-2 w-[min(360px,calc(100vw-2rem))] clay-elevated z-50 overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--gf-border)]">
                <div>
                  <h3 className="text-sm font-display font-bold text-[var(--gf-text)]">Notifications</h3>
                  <p className="text-xs text-[var(--gf-text-muted)] tabular-nums">{unreadCount} unread</p>
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('success');
                      markAllNotificationsRead();
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--gf-primary)] hover:underline cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-[360px] overflow-y-auto divide-y divide-[var(--gf-border)]">
                {notifications.length === 0 ? (
                  <p className="py-8 px-4 text-center text-sm text-[var(--gf-text-muted)]">
                    No notifications yet.
                  </p>
                ) : (
                  notifications.slice(0, 12).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => markNotificationRead(n.id)}
                      className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors hover:bg-[var(--gf-surface-sunken)]/55 cursor-pointer ${
                        n.read ? 'opacity-70' : 'bg-[var(--gf-primary)]/[0.04]'
                      }`}
                    >
                      <div className="mt-0.5">{iconForType(n.type)}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-[var(--gf-text)] truncate">{n.title}</p>
                          {!n.read && (
                            <span className="text-[10px] font-semibold text-[var(--gf-primary)] shrink-0">
                              New
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--gf-text-muted)] mt-0.5 leading-relaxed">{n.message}</p>
                        <p className="text-[11px] text-[var(--gf-text-muted)] mt-1 tabular-nums">
                          {formatDateTime(n.createdAt)}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
