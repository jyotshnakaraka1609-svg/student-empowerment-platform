import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { AppLayout } from '@/components/AppLayout';
import { LoadingState } from '@/components/ui';
import { LandingPage } from '@/pages/LandingPage';
import { ForgotPasswordPage, LoginPage, SignupPage } from '@/pages/AuthPages';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { CareerPathDetailPage, CareerPathsListPage } from '@/pages/CareerPathsPage';
import { ScholarshipDetailPage, ScholarshipsListPage } from '@/pages/ScholarshipsPage';
import { GovernmentExamDetailPage, GovernmentExamsListPage } from '@/pages/GovernmentExamsPage';
import { InternshipDetailPage, InternshipsListPage } from '@/pages/InternshipsPage';
import { JobDetailPage, JobsListPage } from '@/pages/JobsPage';
import { HigherStudiesPage, UniversityDetailPage } from '@/pages/HigherStudiesPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { ProgressPage } from '@/pages/ProgressPage';
import { ProfilePage, SettingsPage } from '@/pages/ProfileSettingsPage';
import { AdminPage } from '@/pages/AdminPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F9FC]">
        <LoadingState label="Checking session..." />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Conditional Onboarding */}
      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            <OnboardingPage />
          </ProtectedRoute>
        }
      />

      {/* Authenticated Student / Admin Workspace */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/career-paths" element={<CareerPathsListPage />} />
        <Route path="/career-paths/:slug" element={<CareerPathDetailPage />} />
        <Route path="/scholarships" element={<ScholarshipsListPage />} />
        <Route path="/scholarships/:id" element={<ScholarshipDetailPage />} />
        <Route path="/government-exams" element={<GovernmentExamsListPage />} />
        <Route path="/government-exams/:id" element={<GovernmentExamDetailPage />} />
        <Route path="/internships" element={<InternshipsListPage />} />
        <Route path="/internships/:id" element={<InternshipDetailPage />} />
        <Route path="/jobs" element={<JobsListPage />} />
        <Route path="/jobs/:id" element={<JobDetailPage />} />
        <Route path="/higher-studies" element={<HigherStudiesPage />} />
        <Route path="/higher-studies/universities/:id" element={<UniversityDetailPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
export default App;
