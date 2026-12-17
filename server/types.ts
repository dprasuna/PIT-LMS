export type UserRole = 'admin' | 'student';
export type LessonStatus = 'Draft' | 'Published';
export type AttendanceStatus = 'Present' | 'Absent' | 'Late';
export type CertificateStatus = 'Issued' | 'Revoked';

export interface UserRecord {
  id: string;
  fullName: string;
  identifier: string;
  email: string;
  phone: string;
  designation: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  singleActiveSession: boolean;
  activeSessionId: string | null;
  assignedCourseIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SafeUser {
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

export interface CourseRecord {
  id: string;
  title: string;
  code: string;
  description: string;
  syllabusText: string;
  syllabusUrl: string;
  instructor: string;
  coverImage: string;
  createdAt: string;
  updatedAt: string;
}

export interface ModuleRecord {
  id: string;
  courseId: string;
  title: string;
  order: number;
  createdAt: string;
}

export interface LessonRecord {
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
  createdAt: string;
  updatedAt: string;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  message: string;
  courseId: string | null;
  authorName: string;
  createdAt: string;
}

export interface ProgressRecord {
  id: string;
  studentId: string;
  courseId: string;
  lessonId: string;
  completedAt: string;
}

export interface CertificateRecord {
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

export interface AttendanceRecord {
  id: string;
  courseId: string;
  date: string; // YYYY-MM-DD
  studentId: string;
  status: AttendanceStatus;
  remarks: string;
  markedBy: string;
  updatedAt: string;
}
