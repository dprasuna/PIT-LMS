export type UserRole = 'admin' | 'student';
export type LessonStatus = 'Draft' | 'Published';
export type AttendanceStatus = 'Present' | 'Absent' | 'Late';
export type CertificateStatus = 'Issued' | 'Revoked';

export interface User {
  id: string;
  fullName: string;
  identifier: string;
  email: string;
  phone: string;
  designation: string;
  role: UserRole;
  isActive: boolean;
  singleActiveSession: boolean;
  assignedCourseIds: string[];
  createdAt: string;
}

export interface Certificate {
  id: string;
  certificateNumber: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  courseId: string;
  courseTitle: string;
  courseCode: string;
  instructor: string;
  issuedAt: string;
  status: CertificateStatus;
}

export interface Course {
  id: string;
  title: string;
  code: string;
  description: string;
  syllabusText: string;
  syllabusUrl: string;
  instructor: string;
  coverImage: string;
  createdAt?: string;
  enrolledCount?: number;
  publishedLessonCount?: number;
  draftLessonCount?: number;
  totalLessons?: number;
  completedLessons?: number;
  certificate?: Certificate | null;
}

export interface CourseModule {
  id: string;
  courseId: string;
  title: string;
  order: number;
  createdAt?: string;
}

export interface Lesson {
  id: string;
  courseId: string;
  moduleId: string;
  title: string;
  description: string;
  order: number;
  videoUrl: string;
  pdfNotesUrl: string;
  durationLabel: string;
  status: LessonStatus;
  createdAt?: string;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  courseId: string | null;
  courseTitle?: string;
  authorName: string;
  createdAt: string;
}

export interface AdminOverview {
  totalStudents: number;
  activeStudents: number;
  totalStaff: number;
  totalCourses: number;
  totalPublishedVideos: number;
  totalDraftVideos: number;
  totalAnnouncements: number;
  totalCertificates: number;
}

export interface AttendanceRow {
  student: User;
  todayStatus: AttendanceStatus | null;
  todayRemarks: string;
  totalClasses: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  attendanceRate: number;
}

export interface StudentAttendanceSummary {
  courseId: string;
  courseTitle: string;
  courseCode: string;
  totalClasses: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  attendanceRate: number;
}

export interface StudentAttendanceRecord {
  id: string;
  courseId: string;
  courseTitle?: string;
  date: string;
  studentId: string;
  status: AttendanceStatus;
  remarks: string;
  markedBy: string;
}
