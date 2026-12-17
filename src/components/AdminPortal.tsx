import {
  Award,
  Bell,
  BookOpen,
  CalendarCheck,
  LayoutDashboard,
  PlaySquare,
  User as UserIcon,
  UserCog,
  Users,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import type { AdminOverview, Course, User } from '../types';
import { apiFetch } from '../utils/api';
import { AppShell, type NavItem } from './AppShell';
import { ProfileView } from './ProfileView';
import { useToast } from './Toast';
import { AdminAnnouncementsView } from './admin/AdminAnnouncementsView';
import { AdminAttendanceView } from './admin/AdminAttendanceView';
import { AdminCertificatesView } from './admin/AdminCertificatesView';
import { AdminCoursesView } from './admin/AdminCoursesView';
import { AdminStudentsView } from './admin/AdminStudentsView';
import { AdminUsersView } from './admin/AdminUsersView';

interface AdminPortalProps {
  user: User;
  onLogout: () => void;
}

type AdminTab =
  | 'overview'
  | 'courses'
  | 'certificates'
  | 'announcements'
  | 'users'
  | 'students'
  | 'attendance'
  | 'profile';

export const AdminPortal: React.FC<AdminPortalProps> = ({ user, onLogout }) => {
  const { showToast } = useToast();
  const [workspace, setWorkspace] = useState<'lms' | 'admin'>('lms');
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, cRes] = await Promise.all([
        apiFetch<AdminOverview>('/api/admin/overview'),
        apiFetch<{ courses: Course[] }>('/api/admin/courses'),
      ]);
      setOverview(ov);
      setCourses(cRes.courses);
    } catch (err: any) {
      showToast(err?.message || 'Unable to load admin summary.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const lmsTabs: NavItem[] = [
    {
      id: 'overview',
      label: 'Overview',
      icon: <LayoutDashboard className="w-5 h-5" />,
      group: 'LMS & Curriculum',
    },
    {
      id: 'courses',
      label: 'Courses',
      icon: <BookOpen className="w-5 h-5" />,
      group: 'LMS & Curriculum',
    },
    {
      id: 'certificates',
      label: 'Certificates',
      icon: <Award className="w-5 h-5" />,
      group: 'LMS & Curriculum',
    },
    {
      id: 'announcements',
      label: 'Notices',
      icon: <Bell className="w-5 h-5" />,
      group: 'LMS & Curriculum',
    },
  ];

  const adminTabs: NavItem[] = [
    {
      id: 'users',
      label: 'Institute Users',
      icon: <UserCog className="w-5 h-5" />,
      group: 'Institute Administration',
    },
    {
      id: 'students',
      label: 'Students',
      icon: <Users className="w-5 h-5" />,
      group: 'Institute Administration',
    },
    {
      id: 'attendance',
      label: 'Attendance',
      icon: <CalendarCheck className="w-5 h-5" />,
      group: 'Institute Administration',
    },
    {
      id: 'profile',
      label: 'Account',
      icon: <UserIcon className="w-5 h-5" />,
      group: 'Institute Administration',
    },
  ];

  const allNavItems: NavItem[] = [...lmsTabs, ...adminTabs];
  const mobileNavItems: NavItem[] = workspace === 'lms' ? lmsTabs : adminTabs;

  const handleSelectTab = (id: string) => {
    const next = id as AdminTab;
    setActiveTab(next);
    if (['overview', 'courses', 'certificates', 'announcements'].includes(next)) {
      setWorkspace('lms');
    } else {
      setWorkspace('admin');
    }
  };

  const handleSwitchWorkspace = (nextWs: 'lms' | 'admin') => {
    setWorkspace(nextWs);
    if (nextWs === 'lms' && !['overview', 'courses', 'certificates', 'announcements'].includes(activeTab)) {
      setActiveTab('courses');
    } else if (nextWs === 'admin' && !['users', 'students', 'attendance', 'profile'].includes(activeTab)) {
      setActiveTab('users');
    }
  };

  const pageTitle =
    activeTab === 'overview'
      ? 'PIT Overview'
      : activeTab === 'courses'
      ? 'LMS Courses, Syllabus & Videos'
      : activeTab === 'certificates'
      ? 'Completion Certificates'
      : activeTab === 'announcements'
      ? 'Announcements Board'
      : activeTab === 'users'
      ? 'Institute User Management'
      : activeTab === 'students'
      ? 'Student Batch Directory'
      : activeTab === 'attendance'
      ? 'Batch Attendance Register'
      : 'Administrator Account';

  const workspaceSwitcher = (
    <div className="inline-flex p-1 rounded-lg bg-slate-100 gap-1" role="group" aria-label="Workspace Switcher">
      <button
        type="button"
        onClick={() => handleSwitchWorkspace('lms')}
        className={`px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
          workspace === 'lms'
            ? 'bg-[#0B1F3A] text-white'
            : 'text-slate-600 hover:text-[#0B1F3A]'
        }`}
      >
        LMS Courses
      </button>
      <button
        type="button"
        onClick={() => handleSwitchWorkspace('admin')}
        className={`px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
          workspace === 'admin'
            ? 'bg-[#0B1F3A] text-white'
            : 'text-slate-600 hover:text-[#0B1F3A]'
        }`}
      >
        Administration
      </button>
    </div>
  );

  return (
    <AppShell
      user={user}
      navItems={allNavItems}
      mobileNavItems={mobileNavItems}
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      pageTitle={pageTitle}
      headerAction={workspaceSwitcher}
      onLogout={onLogout}
    >
      {activeTab === 'overview' ? (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Total Students</span>
                <Users className="w-4 h-4 text-[#0B1F3A]" />
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
                {loading ? '—' : overview?.totalStudents ?? 0}
              </div>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {overview?.activeStudents ?? 0} active · {overview?.totalStaff ?? 1} staff/admins
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Courses / Batches</span>
                <BookOpen className="w-4 h-4 text-[#0B1F3A]" />
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
                {loading ? '—' : overview?.totalCourses ?? 0}
              </div>
              <p className="mt-1 text-xs text-slate-500">Syllabus &amp; modules live</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Published Videos</span>
                <PlaySquare className="w-4 h-4 text-[#0B1F3A]" />
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
                {loading ? '—' : overview?.totalPublishedVideos ?? 0}
              </div>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {overview?.totalDraftVideos ?? 0} drafts pending review
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Certificates Issued</span>
                <Award className="w-4 h-4 text-[#0B1F3A]" />
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
                {loading ? '—' : overview?.totalCertificates ?? 0}
              </div>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {overview?.totalAnnouncements ?? 0} announcements posted
              </p>
            </div>
          </div>

          {/* Two Pillars Quick Access */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                  LMS Courses &amp; Enrollment
                </h2>
                <button
                  type="button"
                  onClick={() => handleSelectTab('courses')}
                  className="text-xs font-semibold text-[#0B1F3A] hover:underline cursor-pointer"
                >
                  Manage Courses
                </button>
              </div>
              {courses.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No courses created yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {courses.map((c) => (
                    <div
                      key={c.id}
                      className="px-5 py-4 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-mono text-slate-500">{c.code}</div>
                        <div className="font-semibold text-sm text-[#0B1F3A] truncate">
                          {c.title}
                        </div>
                      </div>
                      <div className="text-right text-xs text-slate-600 tabular-nums shrink-0">
                        <div>{c.enrolledCount ?? 0} students</div>
                        <div className="text-slate-400">
                          {c.publishedLessonCount ?? 0} published · {c.draftLessonCount ?? 0} draft
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                Workspace Shortcuts
              </h2>
              <p className="text-xs text-slate-500">
                Switch seamlessly between LMS content publishing and Institute Administration.
              </p>
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => handleSelectTab('courses')}
                  className="w-full min-h-[44px] px-4 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#14335E] text-left flex items-center justify-between cursor-pointer"
                >
                  <span>LMS: Courses, Syllabus &amp; Video Links</span>
                  <BookOpen className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectTab('users')}
                  className="w-full min-h-[44px] px-4 rounded-lg border border-slate-200 text-[#0B1F3A] text-sm font-semibold hover:bg-slate-50 text-left flex items-center justify-between cursor-pointer"
                >
                  <span>Admin: Institute Users &amp; Staff</span>
                  <UserCog className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectTab('attendance')}
                  className="w-full min-h-[44px] px-4 rounded-lg border border-slate-200 text-[#0B1F3A] text-sm font-semibold hover:bg-slate-50 text-left flex items-center justify-between cursor-pointer"
                >
                  <span>Admin: Mark Batch Attendance</span>
                  <CalendarCheck className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectTab('certificates')}
                  className="w-full min-h-[44px] px-4 rounded-lg border border-slate-200 text-[#0B1F3A] text-sm font-semibold hover:bg-slate-50 text-left flex items-center justify-between cursor-pointer"
                >
                  <span>LMS: Completion Certificates</span>
                  <Award className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : activeTab === 'courses' ? (
        <AdminCoursesView onCoursesUpdated={loadSummary} />
      ) : activeTab === 'certificates' ? (
        <AdminCertificatesView courses={courses} onDataChanged={loadSummary} />
      ) : activeTab === 'announcements' ? (
        <AdminAnnouncementsView courses={courses} onDataChanged={loadSummary} />
      ) : activeTab === 'users' ? (
        <AdminUsersView
          currentUserId={user.id}
          courses={courses}
          onDataChanged={loadSummary}
        />
      ) : activeTab === 'students' ? (
        <AdminStudentsView courses={courses} onDataChanged={loadSummary} />
      ) : activeTab === 'attendance' ? (
        <AdminAttendanceView courses={courses} />
      ) : (
        <ProfileView user={user} onLogout={onLogout} />
      )}
    </AppShell>
  );
};
