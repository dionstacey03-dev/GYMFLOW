import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { AppSidebar } from './AppSidebar';
import { Topbar } from './Topbar';
import { MobileNavigation } from './MobileNavigation';
import { Drawer } from '../ui/Overlays';
import { useAuth } from '../../contexts/AuthContext';
import { useGymData } from '../../contexts/GymDataContext';

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const location = useLocation();
  const reduced = useReducedMotion();
  const { mode } = useAuth();
  const { isDemoMode } = useGymData();

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });

  return (
    <div className="min-h-screen flex bg-[var(--gf-bg)] text-[var(--gf-text)]">
      {/* Subtle scroll progress indicator (disabled under prefers-reduced-motion) */}
      {!reduced && (
        <motion.div
          style={{ scaleX }}
          className="fixed top-0 left-0 right-0 h-[2.5px] bg-[var(--gf-primary)] origin-left z-50 pointer-events-none no-print"
        />
      )}

      {/* Desktop Sidebar */}
      <div className="hidden lg:block sticky top-0 h-screen shrink-0 no-print">
        <AppSidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed((c) => !c)} />
      </div>

      {/* Mobile & Tablet Slide-Out Drawer */}
      <Drawer
        open={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        title="GYMFLOW Menu"
        side="left"
      >
        <div className="-m-5 h-[calc(100%+2.5rem)]">
          <AppSidebar
            collapsed={false}
            onToggleCollapse={() => {}}
            onNavigate={() => setMobileDrawerOpen(false)}
          />
        </div>
      </Drawer>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <Topbar onOpenMobileMenu={() => setMobileDrawerOpen(true)} />

        {isDemoMode && mode === 'demo' && (
          <div className="px-4 sm:px-6 py-1.5 bg-[var(--gf-primary)]/8 border-b border-[var(--gf-border)] text-xs text-[var(--gf-text-muted)] flex items-center justify-between gap-2 no-print">
            <span>Demo Workspace · Changes persist locally in your browser.</span>
            <span className="hidden sm:inline font-medium text-[var(--gf-primary)]">Sample Data Active</span>
          </div>
        )}

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-8">
          <motion.div
            key={location.pathname}
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileNavigation onOpenDrawer={() => setMobileDrawerOpen(true)} />
    </div>
  );
}
