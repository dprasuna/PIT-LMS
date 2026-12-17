import {
  Award,
  Bell,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  Clock,
  Home,
  Play,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import type {
  Announcement,
  Certificate,
  Course,
  StudentAttendanceRecord,
  StudentAttendanceSummary,
  User,
} from '../types';
import { apiFetch } from '../utils/api';
import { AppShell, type NavItem } from './AppShell';
import { CertificateModal } from './CertificateModal';
import { CourseCoverImage } from './CourseCoverImage';
import { CoursePlayerView } from './CoursePlayerView';
import { ProfileView } from './ProfileView';
import { useToast } from './Toast';

interface StudentPortalProps {
  user: User;
  onLogout: () => void;
}

export const StudentPortal: React.FC<StudentPortalProps> = ({ user, onLogout }) => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<
    'home' | 'courses' | 'attendance' | 'announcements' | 'profile'
  >('home');
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<Course[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [activeCertificate, setActiveCertificate] = useState<Certificate | null>(null);

  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceSummary, setAttendanceSummary] = useState<StudentAttendanceSummary[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<StudentAttendanceRecord[]>([]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{
        courses: Course[];
        announcements: Announcement[];
        certificates: Certificate[];
      }>('/api/student/dashboard');
      setCourses(res.courses);
      setAnnouncements(res.announcements);
      setCertificates(res.certificates || []);
    } catch (err: any) {
      showToast(err?.message || 'Unable to load student dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const loadAttendance = useCallback(async () => {
    setAttendanceLoading(true);
    try {
      const res = await apiFetch<{
        summary: StudentAttendanceSummary[];
        records: StudentAttendanceRecord[];
      }>('/api/student/attendance');
      setAttendanceSummary(res.summary);
      setAttendanceRecords(res.records);
    } catch (err: any) {
      showToast(err?.message || 'Unable to load attendance records.', 'error');
    } finally {
      setAttendanceLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const navItems: NavItem[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-5 h-5" /> },
    { id: 'courses', label: 'Courses', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'attendance', label: 'Attendance', icon: <CalendarCheck className="w-5 h-5" /> },
    { id: 'announcements', label: 'Notices', icon: <Bell className="w-5 h-5" /> },
    { id: 'profile', label: 'Profile', icon: <UserIcon className="w-5 h-5" /> },
  ];

  const handleSelectTab = (id: string) => {
    setSelectedCourseId(null);
    setActiveTab(id as any);
    if (id === 'home' || id === 'courses' || id === 'profile') {
      loadDashboard();
    } else if (id === 'attendance') {
      loadAttendance();
    }
  };

  const pageTitle = selectedCourseId
    ? 'Course Lectures'
    : activeTab === 'home'
    ? `Welcome, ${user.fullName.split(' ')[0]}`
    : activeTab === 'courses'
    ? 'My Enrolled Batches'
    : activeTab === 'attendance'
    ? 'My Attendance Register'
    : activeTab === 'announcements'
    ? 'Institute Announcements'
    : 'My Profile';

  const renderCoursesGrid = () => {
    if (loading) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="aspect-video bg-slate-200" />
              <div className="p-5 space-y-3">
                <div className="h-4 bg-slate-200 rounded w-1/3" />
                <div className="h-6 bg-slate-200 rounded w-3/4" />
                <div className="h-2 bg-slate-100 rounded w-full" />
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (courses.length === 0) {
      return (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
            No batches assigned yet
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
            Your account is active, but no courses are assigned yet. Contact PIT Admin (+91 89261 36018) to enroll in a batch.
          </p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {courses.map((course) => {
          const total = course.totalLessons ?? 0;
          const completed = course.completedLessons ?? 0;
          const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

          return (
            <div
              key={course.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col hover:border-[#0B1F3A]/40 transition-colors"
            >
              <button
                type="button"
                onClick={() => setSelectedCourseId(course.id)}
                className="group text-left flex-1 flex flex-col cursor-pointer"
              >
                <div className="overflow-hidden w-full">
                  <CourseCoverImage
                    src={course.coverImage}
                    alt={course.title}
                    code={course.code}
                    className="aspect-video w-full group-hover:scale-[1.02] transition-transform duration-200"
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4 w-full">
                  <div>
                    <div className="text-xs text-slate-500 font-mono">
                      {course.code} · {course.instructor}
                    </div>
                    <h3 className="mt-1 font-display text-lg font-bold text-[#0B1F3A] group-hover:text-sky-800 transition-colors">
                      {course.title}
                    </h3>
                    {course.description && (
                      <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">
                        {course.description}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                      <span>
                        {completed} of {total} lessons completed
                      </span>
                      <span className="font-mono font-semibold text-[#0B1F3A]">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-[#0B1F3A]" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="pt-1 flex items-center justify-between text-sm font-semibold text-[#0B1F3A]">
                      <span className="inline-flex items-center gap-1.5">
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Open Course
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </div>
              </button>

              {course.certificate && (
                <div className="px-5 py-3 bg-emerald-50/70 border-t border-emerald-100 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                    <Award className="w-4 h-4" />
                    Certificate Earned
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveCertificate(course.certificate!)}
                    className="text-xs font-semibold text-[#0B1F3A] hover:underline cursor-pointer"
                  >
                    View / Print
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderAttendanceView = () => {
    if (attendanceLoading) {
      return (
        <div className="space-y-4 animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-white rounded-2xl border border-slate-200" />
            ))}
          </div>
          <div className="h-64 bg-white rounded-2xl border border-slate-200" />
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {attendanceSummary.map((item) => (
            <div
              key={item.courseId}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
            >
              <div>
                <div className="text-xs font-mono text-slate-500">{item.courseCode}</div>
                <h3 className="font-display font-bold text-[#0B1F3A]">{item.courseTitle}</h3>
              </div>
              <div className="flex items-baseline justify-between tabular-nums">
                <span className="font-display text-3xl font-bold text-[#0B1F3A]">
                  {item.attendanceRate}%
                </span>
                <span className="text-xs text-slate-500">
                  {item.presentCount} Present · {item.lateCount} Late · {item.absentCount} Absent
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-[#0B1F3A]"
                  style={{ width: `${item.attendanceRate}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#0B1F3A]">Attendance Log</h3>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {attendanceRecords.length} sessions
            </span>
          </div>

          {attendanceRecords.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No attendance sessions recorded for your batches yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {attendanceRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[#0B1F3A]">{rec.courseTitle}</p>
                    <p className="text-xs font-mono text-slate-500 tabular-nums">
                      {rec.date}
                      {rec.remarks ? ` · ${rec.remarks}` : ''}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 ${
                      rec.status === 'Present'
                        ? 'text-emerald-700'
                        : rec.status === 'Late'
                        ? 'text-amber-700'
                        : 'text-red-700'
                    }`}
                  >
                    {rec.status === 'Present' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : rec.status === 'Late' ? (
                      <Clock className="w-4 h-4" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )}
                    <span>{rec.status}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderAnnouncementsList = (limit?: number) => {
    const items = limit ? announcements.slice(0, limit) : announcements;
    if (items.length === 0) {
      return (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No announcements posted for your batches yet.
        </div>
      );
    }

    return (
      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
        {items.map((item) => (
          <article key={item.id} className="p-5 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-[#0B1F3A]">
                {item.courseTitle || 'Global Notice'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{item.authorName}</span>
              <span aria-hidden="true">·</span>
              <time className="font-mono tabular-nums">
                {new Date(item.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </time>
            </div>
            <h4 className="font-display text-base font-bold text-[#0B1F3A]">{item.title}</h4>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {item.message}
            </p>
          </article>
        ))}
      </div>
    );
  };

  return (
    <AppShell
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      pageTitle={pageTitle}
      onLogout={onLogout}
    >
      {selectedCourseId ? (
        <CoursePlayerView
          courseId={selectedCourseId}
          onBack={() => {
            setSelectedCourseId(null);
            loadDashboard();
          }}
        />
      ) : activeTab === 'home' ? (
        <div className="space-y-8">
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0B1F3A]">My Courses &amp; Batches</h2>
              {courses.length > 0 && (
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {courses.length} assigned
                </span>
              )}
            </div>
            {renderCoursesGrid()}
          </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                Latest Admin Announcements
              </h2>
              {announcements.length > 3 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('announcements')}
                  className="text-xs font-semibold text-[#0B1F3A] hover:underline cursor-pointer"
                >
                  View all notices
                </button>
              )}
            </div>
            {renderAnnouncementsList(3)}
          </section>
        </div>
      ) : activeTab === 'courses' ? (
        renderCoursesGrid()
      ) : activeTab === 'attendance' ? (
        renderAttendanceView()
      ) : activeTab === 'announcements' ? (
        renderAnnouncementsList()
      ) : (
        <ProfileView
          user={user}
          assignedCourses={courses}
          certificates={certificates}
          onLogout={onLogout}
        />
      )}

      {activeCertificate && (
        <CertificateModal
          certificate={activeCertificate}
          onClose={() => setActiveCertificate(null)}
        />
      )}
    </AppShell>
  );
};
