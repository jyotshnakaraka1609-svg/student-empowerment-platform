import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  Briefcase,
  Building2,
  Compass,
  GraduationCap,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Shield,
  Target,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function AppLayout() {
  const { user, context, unreadCount, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const eduLevel = context?.education?.education_level || '';
  const isSchool = /school|10th|12th|class/i.test(eduLevel);
  const hasActiveRoadmap = (context?.activeRoadmapsCount || 0) > 0;

  const navItems: { to: string; label: string; icon: React.ReactNode; show: boolean; badge?: number }[] = [
    { to: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" />, show: true },
    { to: '/career-paths', label: 'Career Paths', icon: <Compass className="h-4 w-4" />, show: true },
    { to: '/scholarships', label: 'Scholarships', icon: <Award className="h-4 w-4" />, show: true },
    { to: '/government-exams', label: 'Government Exams', icon: <Landmark className="h-4 w-4" />, show: true },
    { to: '/internships', label: 'Internships', icon: <Briefcase className="h-4 w-4" />, show: !isSchool },
    { to: '/jobs', label: 'Jobs', icon: <Building2 className="h-4 w-4" />, show: !isSchool },
    { to: '/higher-studies', label: 'Entrance Exams & Higher Studies', icon: <GraduationCap className="h-4 w-4" />, show: true },
    { to: '/notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" />, show: true, badge: unreadCount },
    { to: '/progress', label: 'My Progress', icon: <Target className="h-4 w-4" />, show: hasActiveRoadmap },
    { to: '/profile', label: 'My Profile', icon: <User className="h-4 w-4" />, show: true },
    { to: '/settings', label: 'Settings', icon: <Settings className="h-4 w-4" />, show: true },
    { to: '/admin', label: 'Admin Console', icon: <Shield className="h-4 w-4" />, show: user?.role === 'admin' },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const displayName = context?.profile?.full_name || user?.email?.split('@')[0] || 'Student';
  const courseSubtitle = [context?.education?.education_level, context?.education?.branch_or_department || context?.education?.current_class_or_course]
    .filter(Boolean)
    .join(' · ');

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-[#E3E8EF]">
      {/* Brand */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-[#E3E8EF]">
        <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#203A5F] text-white shrink-0">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold text-[#203A5F]">Student Empower</div>
            <div className="text-[11px] text-[#687385]">Opportunity Platform</div>
          </div>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-lg p-1 text-[#687385] hover:bg-[#F7F9FC]"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {navItems
          .filter((item) => item.show)
          .map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[#DCE8F5] text-[#203A5F]'
                    : 'text-[#687385] hover:bg-[#F7F9FC] hover:text-[#263238]'
                }`
              }
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="shrink-0">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#4F8A87] px-1.5 text-[11px] font-semibold text-white">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </NavLink>
          ))}
      </nav>

      {/* Footer note & logout */}
      <div className="border-t border-[#E3E8EF] p-3 space-y-2">
        {!hasActiveRoadmap && (
          <Link
            to="/career-paths"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg bg-[#F7F9FC] border border-[#E3E8EF] p-2.5 text-xs text-[#687385] hover:border-[#4F8A87] transition-colors"
          >
            <div className="font-medium text-[#203A5F]">Activate My Progress</div>
            <div className="mt-0.5 text-[11px]">Select a career path or higher studies goal to generate your roadmap.</div>
          </Link>
        )}
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#687385] hover:bg-red-50 hover:text-red-700 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F9FC] text-[#263238]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">{SidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#E3E8EF] bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg border border-[#E3E8EF] p-1.5 text-[#203A5F]"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-semibold text-[#263238] truncate">
                Welcome, {displayName}
              </h1>
              {courseSubtitle && (
                <p className="text-xs text-[#687385] truncate">{courseSubtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Profile completion indicator */}
            <Link
              to="/profile"
              className="hidden sm:flex items-center gap-2 rounded-lg border border-[#E3E8EF] bg-[#F7F9FC] px-3 py-1.5 hover:border-[#203A5F] transition-colors"
              title="Complete your profile for sharper recommendations"
            >
              <div className="text-[11px] font-medium text-[#687385]">Profile</div>
              <div className="h-1.5 w-16 rounded-full bg-[#E3E8EF] overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    (context?.profileCompletionPct || 0) === 100 ? 'bg-emerald-600' : 'bg-[#4F8A87]'
                  }`}
                  style={{ width: `${context?.profileCompletionPct || 0}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-[#203A5F]">
                {context?.profileCompletionPct || 0}%
              </span>
            </Link>

            <Link
              to="/notifications"
              className="relative rounded-lg border border-[#E3E8EF] p-2 text-[#203A5F] hover:bg-[#F7F9FC]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#4F8A87] px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>

            <Link
              to="/profile"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#203A5F] text-xs font-semibold text-white"
              title="My Profile"
            >
              {displayName.charAt(0).toUpperCase()}
            </Link>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
