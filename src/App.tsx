/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { GymDataProvider } from './contexts/GymDataContext';
import { ErrorBoundary } from './components/ui/Overlays';
import { AppLayout } from './components/layout/AppLayout';
import { AuthPage } from './pages/AuthPage';
import { ProfilePage } from './pages/ProfilePage';
import { DashboardPage } from './pages/DashboardPage';
import { MembersPage } from './pages/MembersPage';
import { MemberDetailsPage } from './pages/MemberDetailsPage';
import { MembershipsPage } from './pages/MembershipsPage';
import { AttendancePage } from './pages/AttendancePage';
import { PaymentsPage } from './pages/PaymentsPage';
import { TrainersPage } from './pages/TrainersPage';
import { WorkoutsPage } from './pages/WorkoutsPage';
import { ClassesPage } from './pages/ClassesPage';
import { EquipmentPage } from './pages/EquipmentPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { LoadingSkeleton } from './components/ui/DataDisplay';
import { hasPermission, type Permission } from './utils/rbac';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--gf-bg)] flex items-center justify-center p-6">
        <div className="w-full max-w-md clay-surface p-6">
          <LoadingSkeleton rows={4} />
        </div>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function RequirePermission({
  permission,
  allowMember = false,
  children,
}: {
  permission: Permission;
  allowMember?: boolean;
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  if (allowMember && user?.role === 'member') return <>{children}</>;
  if (!hasPermission(user?.role, permission)) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route
          path="members"
          element={
            <RequirePermission permission="manage_members">
              <MembersPage />
            </RequirePermission>
          }
        />
        <Route
          path="members/:memberId"
          element={
            <RequirePermission permission="manage_members" allowMember>
              <MemberDetailsPage />
            </RequirePermission>
          }
        />
        <Route path="memberships" element={<MembershipsPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="trainers" element={<TrainersPage />} />
        <Route path="workouts" element={<WorkoutsPage />} />
        <Route path="classes" element={<ClassesPage />} />
        <Route path="equipment" element={<EquipmentPage />} />
        <Route
          path="reports"
          element={
            <RequirePermission permission="view_reports">
              <ReportsPage />
            </RequirePermission>
          }
        />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <GymDataProvider>
              <BrowserRouter>
                <AppRoutes />
              </BrowserRouter>
            </GymDataProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
