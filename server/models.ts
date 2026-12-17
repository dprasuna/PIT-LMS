import mongoose, { Schema } from 'mongoose';

const userSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    identifier: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, default: '', trim: true },
    phone: { type: String, default: '', trim: true },
    designation: { type: String, default: '', trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'student'], required: true, default: 'student' },
    isActive: { type: Boolean, default: true },
    singleActiveSession: { type: Boolean, default: true },
    activeSessionId: { type: String, default: null },
    assignedCourseIds: [{ type: String }],
  },
  { timestamps: true }
);

const courseSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    syllabusText: { type: String, default: '' },
    syllabusUrl: { type: String, default: '' },
    instructor: { type: String, default: 'PIT Faculty' },
    coverImage: { type: String, default: '' },
  },
  { timestamps: true }
);

const moduleSchema = new Schema(
  {
    courseId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    order: { type: Number, required: true, default: 1 },
  },
  { timestamps: true }
);

const lessonSchema = new Schema(
  {
    courseId: { type: String, required: true, index: true },
    moduleId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    order: { type: Number, required: true, default: 1 },
    videoUrl: { type: String, required: true },
    pdfNotesUrl: { type: String, default: '' },
    durationLabel: { type: String, default: '' },
    status: { type: String, enum: ['Draft', 'Published'], default: 'Draft' },
  },
  { timestamps: true }
);

const announcementSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true },
    courseId: { type: String, default: null },
    authorName: { type: String, default: 'PIT Administration' },
  },
  { timestamps: true }
);

const progressSchema = new Schema(
  {
    studentId: { type: String, required: true, index: true },
    courseId: { type: String, required: true, index: true },
    lessonId: { type: String, required: true },
    completedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

progressSchema.index({ studentId: 1, lessonId: 1 }, { unique: true });

const certificateSchema = new Schema(
  {
    certificateNumber: { type: String, required: true, unique: true },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    studentIdentifier: { type: String, required: true },
    courseId: { type: String, required: true, index: true },
    courseTitle: { type: String, required: true },
    courseCode: { type: String, required: true },
    instructor: { type: String, default: 'PIT Faculty' },
    issuedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['Issued', 'Revoked'], default: 'Issued' },
  },
  { timestamps: true }
);

certificateSchema.index({ studentId: 1, courseId: 1 }, { unique: true });

const attendanceSchema = new Schema(
  {
    courseId: { type: String, required: true, index: true },
    date: { type: String, required: true, index: true },
    studentId: { type: String, required: true, index: true },
    status: { type: String, enum: ['Present', 'Absent', 'Late'], required: true, default: 'Present' },
    remarks: { type: String, default: '' },
    markedBy: { type: String, default: 'PIT Admin' },
  },
  { timestamps: true }
);

attendanceSchema.index({ courseId: 1, date: 1, studentId: 1 }, { unique: true });

export const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
export const CourseModel = mongoose.models.Course || mongoose.model('Course', courseSchema);
export const ModuleModel = mongoose.models.Module || mongoose.model('Module', moduleSchema);
export const LessonModel = mongoose.models.Lesson || mongoose.model('Lesson', lessonSchema);
export const AnnouncementModel = mongoose.models.Announcement || mongoose.model('Announcement', announcementSchema);
export const ProgressModel = mongoose.models.Progress || mongoose.model('Progress', progressSchema);
export const CertificateModel = mongoose.models.Certificate || mongoose.model('Certificate', certificateSchema);
export const AttendanceModel = mongoose.models.Attendance || mongoose.model('Attendance', attendanceSchema);
