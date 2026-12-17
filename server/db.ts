import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import fs from 'fs';
import mongoose from 'mongoose';
import path from 'path';
import {
  AnnouncementModel,
  AttendanceModel,
  CertificateModel,
  CourseModel,
  LessonModel,
  ModuleModel,
  ProgressModel,
  UserModel,
} from './models.ts';
import type {
  AnnouncementRecord,
  AttendanceRecord,
  AttendanceStatus,
  CertificateRecord,
  CertificateStatus,
  CourseRecord,
  LessonRecord,
  LessonStatus,
  ModuleRecord,
  ProgressRecord,
  SafeUser,
  UserRecord,
  UserRole,
} from './types.ts';

interface LocalStoreSchema {
  users: UserRecord[];
  courses: CourseRecord[];
  modules: ModuleRecord[];
  lessons: LessonRecord[];
  announcements: AnnouncementRecord[];
  progress: ProgressRecord[];
  certificates: CertificateRecord[];
  attendance: AttendanceRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'pit_lms_store.json');

let useMongo = false;

function newId(): string {
  return crypto.randomBytes(12).toString('hex');
}

function nowIso(): string {
  return new Date().toISOString();
}

function readLocalStore(): LocalStoreSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const empty: LocalStoreSchema = {
      users: [],
      courses: [],
      modules: [],
      lessons: [],
      announcements: [],
      progress: [],
      certificates: [],
      attendance: [],
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(empty, null, 2), 'utf8');
    return empty;
  }
  const raw = fs.readFileSync(STORE_PATH, 'utf8');
  const parsed = JSON.parse(raw) as Partial<LocalStoreSchema>;
  return {
    users: parsed.users || [],
    courses: parsed.courses || [],
    modules: parsed.modules || [],
    lessons: parsed.lessons || [],
    announcements: parsed.announcements || [],
    progress: parsed.progress || [],
    certificates: parsed.certificates || [],
    attendance: parsed.attendance || [],
  };
}

function writeLocalStore(data: LocalStoreSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function toSafeUserDoc(doc: any): UserRecord {
  return {
    id: String(doc._id || doc.id),
    fullName: String(doc.fullName || ''),
    identifier: String(doc.identifier || '').toLowerCase(),
    email: String(doc.email || ''),
    phone: String(doc.phone || ''),
    designation: String(doc.designation || (doc.role === 'admin' ? 'Administrator' : 'Student')),
    passwordHash: String(doc.passwordHash || ''),
    role: doc.role === 'admin' ? 'admin' : 'student',
    isActive: doc.isActive !== false,
    singleActiveSession: doc.singleActiveSession !== false,
    activeSessionId: doc.activeSessionId ? String(doc.activeSessionId) : null,
    assignedCourseIds: Array.isArray(doc.assignedCourseIds) ? doc.assignedCourseIds.map(String) : [],
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : nowIso(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : nowIso(),
  };
}

export function sanitizeUser(user: UserRecord): SafeUser {
  return {
    id: user.id,
    fullName: user.fullName,
    identifier: user.identifier,
    email: user.email,
    phone: user.phone,
    designation: user.designation || (user.role === 'admin' ? 'Administrator' : 'Student'),
    role: user.role,
    isActive: user.isActive,
    singleActiveSession: user.singleActiveSession,
    assignedCourseIds: user.assignedCourseIds,
    createdAt: user.createdAt,
  };
}

function toCourseRecord(doc: any): CourseRecord {
  return {
    id: String(doc._id || doc.id),
    title: String(doc.title || ''),
    code: String(doc.code || ''),
    description: String(doc.description || ''),
    syllabusText: String(doc.syllabusText || ''),
    syllabusUrl: String(doc.syllabusUrl || ''),
    instructor: String(doc.instructor || 'PIT Faculty'),
    coverImage: String(doc.coverImage || ''),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : nowIso(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : nowIso(),
  };
}

function toModuleRecord(doc: any): ModuleRecord {
  return {
    id: String(doc._id || doc.id),
    courseId: String(doc.courseId),
    title: String(doc.title || ''),
    order: Number(doc.order || 1),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : nowIso(),
  };
}

function toLessonRecord(doc: any): LessonRecord {
  return {
    id: String(doc._id || doc.id),
    courseId: String(doc.courseId),
    moduleId: String(doc.moduleId),
    title: String(doc.title || ''),
    description: String(doc.description || ''),
    order: Number(doc.order || 1),
    videoUrl: String(doc.videoUrl || ''),
    pdfNotesUrl: String(doc.pdfNotesUrl || ''),
    durationLabel: String(doc.durationLabel || ''),
    status: doc.status === 'Published' ? 'Published' : 'Draft',
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : nowIso(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : nowIso(),
  };
}

function toAnnouncementRecord(doc: any): AnnouncementRecord {
  return {
    id: String(doc._id || doc.id),
    title: String(doc.title || ''),
    message: String(doc.message || ''),
    courseId: doc.courseId ? String(doc.courseId) : null,
    authorName: String(doc.authorName || 'PIT Administration'),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : nowIso(),
  };
}

function toProgressRecord(doc: any): ProgressRecord {
  return {
    id: String(doc._id || doc.id),
    studentId: String(doc.studentId),
    courseId: String(doc.courseId),
    lessonId: String(doc.lessonId),
    completedAt: doc.completedAt ? new Date(doc.completedAt).toISOString() : nowIso(),
  };
}

function toCertificateRecord(doc: any): CertificateRecord {
  return {
    id: String(doc._id || doc.id),
    certificateNumber: String(doc.certificateNumber || ''),
    studentId: String(doc.studentId),
    studentName: String(doc.studentName || ''),
    studentIdentifier: String(doc.studentIdentifier || ''),
    courseId: String(doc.courseId),
    courseTitle: String(doc.courseTitle || ''),
    courseCode: String(doc.courseCode || ''),
    instructor: String(doc.instructor || 'PIT Faculty'),
    issuedAt: doc.issuedAt ? new Date(doc.issuedAt).toISOString() : nowIso(),
    status: doc.status === 'Revoked' ? 'Revoked' : 'Issued',
  };
}

function toAttendanceRecord(doc: any): AttendanceRecord {
  const rawStatus = doc.status;
  const status: AttendanceStatus =
    rawStatus === 'Absent' ? 'Absent' : rawStatus === 'Late' ? 'Late' : 'Present';
  return {
    id: String(doc._id || doc.id),
    courseId: String(doc.courseId),
    date: String(doc.date),
    studentId: String(doc.studentId),
    status,
    remarks: String(doc.remarks || ''),
    markedBy: String(doc.markedBy || 'PIT Admin'),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : nowIso(),
  };
}

function isValidPercentEncoded(value: string): boolean {
  // Check if every '%' is part of a valid %XX hex escape and decode succeeds
  if (!/%/.test(value)) return false;
  if (/%(?![0-9A-Fa-f]{2})/.test(value)) return false;
  try {
    decodeURIComponent(value);
    return true;
  } catch {
    return false;
  }
}

function encodeMongoCredential(value: string): string {
  if (isValidPercentEncoded(value)) {
    return value;
  }
  return encodeURIComponent(value);
}

function buildMongoUriCandidates(rawInput: string): {
  candidates: string[];
  warning?: string;
} {
  let cleaned = rawInput.trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'")) ||
    (cleaned.startsWith('`') && cleaned.endsWith('`'))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }

  if (!cleaned) {
    return { candidates: [] };
  }

  if (/<(?:db_)?password>|<username>|<user>/i.test(cleaned)) {
    return {
      candidates: [],
      warning:
        'MONGODB_URI contains an unreplaced placeholder (such as <db_password>). Update the Secret with your actual MongoDB Atlas database user password.',
    };
  }

  const schemeMatch = /^(mongodb(?:\+srv)?:\/\/)(.+)$/i.exec(cleaned);
  if (!schemeMatch) {
    return {
      candidates: [],
      warning:
        'MONGODB_URI does not start with mongodb:// or mongodb+srv://. Verify the connection string in Secrets.',
    };
  }

  const scheme = schemeMatch[1];
  const rest = schemeMatch[2];
  const credMatch = /^([^:@]+):(.+)@([^/@?#]+(?:,[^/@?#]+)*(?:\/.*|\?.*)?)$/.exec(rest);

  if (!credMatch) {
    return { candidates: [cleaned] };
  }

  const rawUser = credMatch[1];
  const rawPass = credMatch[2];
  const hostAndRest = credMatch[3];

  const encodedUser = encodeMongoCredential(rawUser);
  const encodedPass = encodeMongoCredential(rawPass);
  const encodedUri = `${scheme}${encodedUser}:${encodedPass}@${hostAndRest}`;

  // If password contains unencoded URI structural delimiters, only the encoded URI is valid
  if (/[:/@?#\s]/.test(rawPass)) {
    return { candidates: [encodedUri] };
  }

  if (encodedUri !== cleaned) {
    return { candidates: [cleaned, encodedUri] };
  }

  return { candidates: [cleaned] };
}

export async function initDatabase(): Promise<void> {
  const rawMongoUri = process.env.MONGODB_URI || '';
  const { candidates, warning } = buildMongoUriCandidates(rawMongoUri);

  if (warning) {
    useMongo = false;
    console.warn(`${warning} Using local persistent store in data/pit_lms_store.json.`);
  } else if (candidates.length > 0) {
    let connected = false;
    let lastErrorMessage = '';

    for (const candidate of candidates) {
      try {
        await mongoose.connect(candidate, { serverSelectionTimeoutMS: 8000 });
        useMongo = true;
        connected = true;
        console.log('Connected to MongoDB via MONGODB_URI');
        break;
      } catch (err) {
        lastErrorMessage = err instanceof Error ? err.message : String(err);
        try {
          if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
          }
        } catch {
          // ignore disconnect cleanup errors
        }
      }
    }

    if (!connected) {
      useMongo = false;
      const isAuthError = /bad auth|authentication failed|auth failed/i.test(lastErrorMessage);
      if (isAuthError) {
        console.warn(
          'MongoDB authentication failed for MONGODB_URI. Verify your Atlas Database Access username/password in Secrets. Falling back to local persistent store.'
        );
      } else {
        console.warn(
          `MongoDB connection unavailable (${lastErrorMessage}). Verify Atlas Network Access allows 0.0.0.0/0. Falling back to local persistent store.`
        );
      }
    }
  } else {
    useMongo = false;
    console.log('MONGODB_URI not configured; using local persistent store in data/pit_lms_store.json');
  }

  await seedCurriculumIfEmpty();
  await syncEnvAdminIfConfigured();
}

async function syncEnvAdminIfConfigured(): Promise<void> {
  const envPass = (process.env.ADMIN_PASSWORD || '').trim();
  if (!envPass) return;
  const envEmail = (process.env.ADMIN_EMAIL || 'admin@pit.com').trim().toLowerCase();
  const hash = await bcrypt.hash(envPass, 10);

  const existing = await db.findUserByIdentifier(envEmail);
  if (existing) {
    await db.updateUser(existing.id, {
      passwordHash: hash,
      role: 'admin',
      isActive: true,
    });
  } else {
    await db.createUser({
      fullName: 'PIT Administrator',
      identifier: envEmail,
      email: envEmail,
      phone: '+91 89261 36018',
      designation: 'Principal Administrator',
      passwordHash: hash,
      role: 'admin',
      isActive: true,
      singleActiveSession: false,
      assignedCourseIds: [],
    });
  }
}

async function seedCurriculumIfEmpty(): Promise<void> {
  const courses = await db.listCourses();
  if (courses.length > 0) return;

  const mern = await db.createCourse({
    title: 'Full-Stack MERN Engineering',
    code: 'PIT-MERN-26',
    description:
      'Production web engineering covering MongoDB schema modeling, Express REST APIs, React 19 state architecture, and JWT security.',
    syllabusText:
      'Week 1: Node.js Runtime & Express REST Architecture\nWeek 2: MongoDB Schema Design, Indexing & Mongoose\nWeek 3: JWT Authentication, Role-Based Access & Security\nWeek 4: React 19 Component Architecture & Production Deployment',
    syllabusUrl: 'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs',
    instructor: 'Prof. Aarav Panda',
    coverImage: '/src/assets/images/course_fullstack_mern_1797485146175.jpg',
  });

  const science = await db.createCourse({
    title: 'CBSE Class 10 Science',
    code: 'PIT-SCI-10',
    description:
      'Complete board examination curriculum covering Chemical Reactions, Optics & Refraction, Electricity, and Life Processes.',
    syllabusText:
      'Unit 1: Chemical Substances — Nature and Behaviour\nUnit 2: World of Living & Life Processes\nUnit 3: Natural Phenomena — Reflection, Refraction & Prism Dispersion\nUnit 4: Effects of Current & Magnetic Circuits',
    syllabusUrl: 'https://ncert.nic.in/textbook.php',
    instructor: 'Dr. Meera Kulkarni',
    coverImage: '/src/assets/images/course_science_cbse_1797485142114.jpg',
  });

  const pythonAi = await db.createCourse({
    title: 'Python & Applied AI',
    code: 'PIT-AI-26',
    description:
      'Hands-on numerical computing with Python, vector representations, neural architectures, and applied machine learning pipelines.',
    syllabusText:
      'Module 1: Python Foundations & Vector Algebra\nModule 2: Gradient Descent & Loss Optimization\nModule 3: Neural Networks & Classification Pipelines\nModule 4: Capstone Model Evaluation',
    syllabusUrl: '',
    instructor: 'Prof. Rohan Verma',
    coverImage: '/src/assets/images/course_python_ai_1797485143867.jpg',
  });

  const mernMod1 = await db.createModule({
    courseId: mern.id,
    title: 'Week 1: Node.js & Express Foundations',
    order: 1,
  });
  const mernMod2 = await db.createModule({
    courseId: mern.id,
    title: 'Week 2: MongoDB & JWT Authentication',
    order: 2,
  });

  await db.createLesson({
    courseId: mern.id,
    moduleId: mernMod1.id,
    title: '01. REST Architecture & Express Middleware',
    description:
      'Understand the request-response lifecycle, modular Express routers, and error-handling middleware patterns used in production systems.',
    order: 1,
    videoUrl: 'https://www.youtube.com/watch?v=Oe421EPjeBE',
    pdfNotesUrl: 'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs',
    durationLabel: '32 min',
    status: 'Published',
  });

  await db.createLesson({
    courseId: mern.id,
    moduleId: mernMod1.id,
    title: '02. Designing Clean API Contracts',
    description:
      'Learn status codes, input sanitization, and payload validation before building multi-role endpoints.',
    order: 2,
    videoUrl: 'https://vimeo.com/76979871',
    pdfNotesUrl: '',
    durationLabel: '26 min',
    status: 'Published',
  });

  await db.createLesson({
    courseId: mern.id,
    moduleId: mernMod2.id,
    title: '03. Mongoose Schemas & Password Hashing',
    description:
      'Implement bcrypt password hashing, Mongoose indexes, and role-based access middleware.',
    order: 1,
    videoUrl: 'https://www.youtube.com/watch?v=7nafaH9SddU',
    pdfNotesUrl: '',
    durationLabel: '41 min',
    status: 'Draft',
  });

  const sciMod1 = await db.createModule({
    courseId: science.id,
    title: 'Chapter 1: Light — Reflection & Refraction',
    order: 1,
  });

  await db.createLesson({
    courseId: science.id,
    moduleId: sciMod1.id,
    title: '01. Snell’s Law & Glass Prism Dispersion',
    description:
      'Visual derivation of refractive index, angle of deviation through a triangular glass prism, and ray diagrams for board exams.',
    order: 1,
    videoUrl: 'https://vimeo.com/1084537',
    pdfNotesUrl: 'https://ncert.nic.in/textbook.php',
    durationLabel: '28 min',
    status: 'Published',
  });

  const aiMod1 = await db.createModule({
    courseId: pythonAi.id,
    title: 'Module 1: Linear Algebra & Python Vectors',
    order: 1,
  });

  await db.createLesson({
    courseId: pythonAi.id,
    moduleId: aiMod1.id,
    title: '01. Tensors, Dot Products & Gradient Descent',
    description:
      'Core intuition behind matrix multiplications and loss minimization in Python.',
    order: 1,
    videoUrl: 'https://www.youtube.com/watch?v=aircAruvnKk',
    pdfNotesUrl: '',
    durationLabel: '19 min',
    status: 'Published',
  });

  await db.createAnnouncement({
    title: 'Welcome to Panda Institute of Technology (PIT)',
    message:
      'All enrolled batch lectures, downloadable study notes, syllabi, attendance records, and completion certificates are now live. Contact PIT Administration at +91 89261 36018 for batch allocation queries.',
    courseId: null,
    authorName: 'PIT Administration',
  });

  await db.createAnnouncement({
    title: 'MERN Batch: Live Doubt-Clearing Schedule',
    message:
      'Weekly architecture review and API debugging session takes place every Saturday at 7:00 PM IST. Complete Week 1 lectures beforehand.',
    courseId: mern.id,
    authorName: 'Prof. Aarav Panda',
  });
}

export const db = {
  async hasAnyAdmin(): Promise<boolean> {
    if (useMongo) {
      const count = await UserModel.countDocuments({ role: 'admin' });
      return count > 0;
    }
    const store = readLocalStore();
    return store.users.some((u) => u.role === 'admin');
  },

  async findUserByIdentifier(identifier: string): Promise<UserRecord | null> {
    const clean = identifier.trim().toLowerCase();
    if (useMongo) {
      const doc = await UserModel.findOne({ identifier: clean }).lean();
      return doc ? toSafeUserDoc(doc) : null;
    }
    const store = readLocalStore();
    const user = store.users.find((u) => u.identifier === clean);
    return user ? toSafeUserDoc(user) : null;
  },

  async findUserById(id: string): Promise<UserRecord | null> {
    if (useMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await UserModel.findById(id).lean();
      return doc ? toSafeUserDoc(doc) : null;
    }
    const store = readLocalStore();
    const user = store.users.find((u) => u.id === id);
    return user ? toSafeUserDoc(user) : null;
  },

  async listAllUsers(): Promise<UserRecord[]> {
    if (useMongo) {
      const docs = await UserModel.find().sort({ role: 1, createdAt: -1 }).lean();
      return docs.map(toSafeUserDoc);
    }
    const store = readLocalStore();
    return store.users
      .map(toSafeUserDoc)
      .sort((a, b) => a.role.localeCompare(b.role) || b.createdAt.localeCompare(a.createdAt));
  },

  async listStudents(): Promise<UserRecord[]> {
    if (useMongo) {
      const docs = await UserModel.find({ role: 'student' }).sort({ createdAt: -1 }).lean();
      return docs.map(toSafeUserDoc);
    }
    const store = readLocalStore();
    return store.users
      .filter((u) => u.role === 'student')
      .map(toSafeUserDoc)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createUser(input: {
    fullName: string;
    identifier: string;
    email: string;
    phone: string;
    designation?: string;
    passwordHash: string;
    role: UserRole;
    isActive: boolean;
    singleActiveSession: boolean;
    assignedCourseIds: string[];
  }): Promise<UserRecord> {
    const cleanId = input.identifier.trim().toLowerCase();
    const designation =
      input.designation?.trim() || (input.role === 'admin' ? 'Institute Staff / Admin' : 'Student');
    if (useMongo) {
      const created = await UserModel.create({
        ...input,
        designation,
        identifier: cleanId,
      });
      return toSafeUserDoc(created);
    }
    const store = readLocalStore();
    if (store.users.some((u) => u.identifier === cleanId)) {
      throw new Error('DUPLICATE_IDENTIFIER');
    }
    const ts = nowIso();
    const record: UserRecord = {
      id: newId(),
      fullName: input.fullName,
      identifier: cleanId,
      email: input.email,
      phone: input.phone,
      designation,
      passwordHash: input.passwordHash,
      role: input.role,
      isActive: input.isActive,
      singleActiveSession: input.singleActiveSession,
      activeSessionId: null,
      assignedCourseIds: input.assignedCourseIds,
      createdAt: ts,
      updatedAt: ts,
    };
    store.users.push(record);
    writeLocalStore(store);
    return record;
  },

  async updateUser(
    id: string,
    patch: Partial<{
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
    }>
  ): Promise<UserRecord | null> {
    if (useMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updated = await UserModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      return updated ? toSafeUserDoc(updated) : null;
    }
    const store = readLocalStore();
    const idx = store.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    if (patch.identifier) {
      const cleanId = patch.identifier.trim().toLowerCase();
      if (store.users.some((u) => u.id !== id && u.identifier === cleanId)) {
        throw new Error('DUPLICATE_IDENTIFIER');
      }
      patch.identifier = cleanId;
    }
    store.users[idx] = {
      ...store.users[idx],
      ...patch,
      updatedAt: nowIso(),
    };
    writeLocalStore(store);
    return toSafeUserDoc(store.users[idx]);
  },

  async deleteUser(id: string): Promise<boolean> {
    if (useMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await UserModel.deleteOne({ _id: id });
      await ProgressModel.deleteMany({ studentId: id });
      await AttendanceModel.deleteMany({ studentId: id });
      await CertificateModel.deleteMany({ studentId: id });
      return res.deletedCount > 0;
    }
    const store = readLocalStore();
    const before = store.users.length;
    store.users = store.users.filter((u) => u.id !== id);
    store.progress = store.progress.filter((p) => p.studentId !== id);
    store.attendance = store.attendance.filter((a) => a.studentId !== id);
    store.certificates = store.certificates.filter((c) => c.studentId !== id);
    if (store.users.length === before) return false;
    writeLocalStore(store);
    return true;
  },

  async listCourses(): Promise<CourseRecord[]> {
    if (useMongo) {
      const docs = await CourseModel.find().sort({ createdAt: 1 }).lean();
      return docs.map(toCourseRecord);
    }
    const store = readLocalStore();
    return [...store.courses].map(toCourseRecord).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  async findCourseById(id: string): Promise<CourseRecord | null> {
    if (useMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await CourseModel.findById(id).lean();
      return doc ? toCourseRecord(doc) : null;
    }
    const store = readLocalStore();
    const found = store.courses.find((c) => c.id === id);
    return found ? toCourseRecord(found) : null;
  },

  async createCourse(input: {
    title: string;
    code: string;
    description: string;
    syllabusText?: string;
    syllabusUrl?: string;
    instructor: string;
    coverImage: string;
  }): Promise<CourseRecord> {
    const cleanInput = {
      ...input,
      syllabusText: input.syllabusText || '',
      syllabusUrl: input.syllabusUrl || '',
    };
    if (useMongo) {
      const created = await CourseModel.create(cleanInput);
      return toCourseRecord(created);
    }
    const store = readLocalStore();
    const ts = nowIso();
    const record: CourseRecord = {
      id: newId(),
      ...cleanInput,
      createdAt: ts,
      updatedAt: ts,
    };
    store.courses.push(record);
    writeLocalStore(store);
    return record;
  },

  async updateCourse(
    id: string,
    patch: Partial<{
      title: string;
      code: string;
      description: string;
      syllabusText: string;
      syllabusUrl: string;
      instructor: string;
      coverImage: string;
    }>
  ): Promise<CourseRecord | null> {
    if (useMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updated = await CourseModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      return updated ? toCourseRecord(updated) : null;
    }
    const store = readLocalStore();
    const idx = store.courses.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    store.courses[idx] = { ...store.courses[idx], ...patch, updatedAt: nowIso() };
    writeLocalStore(store);
    return toCourseRecord(store.courses[idx]);
  },

  async deleteCourse(id: string): Promise<boolean> {
    if (useMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await CourseModel.deleteOne({ _id: id });
      await ModuleModel.deleteMany({ courseId: id });
      await LessonModel.deleteMany({ courseId: id });
      await ProgressModel.deleteMany({ courseId: id });
      await AnnouncementModel.deleteMany({ courseId: id });
      await AttendanceModel.deleteMany({ courseId: id });
      await CertificateModel.deleteMany({ courseId: id });
      await UserModel.updateMany({}, { $pull: { assignedCourseIds: id } });
      return res.deletedCount > 0;
    }
    const store = readLocalStore();
    const before = store.courses.length;
    store.courses = store.courses.filter((c) => c.id !== id);
    if (store.courses.length === before) return false;
    store.modules = store.modules.filter((m) => m.courseId !== id);
    store.lessons = store.lessons.filter((l) => l.courseId !== id);
    store.progress = store.progress.filter((p) => p.courseId !== id);
    store.announcements = store.announcements.filter((a) => a.courseId !== id);
    store.attendance = store.attendance.filter((a) => a.courseId !== id);
    store.certificates = store.certificates.filter((c) => c.courseId !== id);
    store.users = store.users.map((u) => ({
      ...u,
      assignedCourseIds: u.assignedCourseIds.filter((cid) => cid !== id),
    }));
    writeLocalStore(store);
    return true;
  },

  async listModulesByCourse(courseId: string): Promise<ModuleRecord[]> {
    if (useMongo) {
      const docs = await ModuleModel.find({ courseId }).sort({ order: 1, createdAt: 1 }).lean();
      return docs.map(toModuleRecord);
    }
    const store = readLocalStore();
    return store.modules
      .filter((m) => m.courseId === courseId)
      .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
  },

  async findModuleById(id: string): Promise<ModuleRecord | null> {
    if (useMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await ModuleModel.findById(id).lean();
      return doc ? toModuleRecord(doc) : null;
    }
    const store = readLocalStore();
    return store.modules.find((m) => m.id === id) || null;
  },

  async createModule(input: { courseId: string; title: string; order: number }): Promise<ModuleRecord> {
    if (useMongo) {
      const created = await ModuleModel.create(input);
      return toModuleRecord(created);
    }
    const store = readLocalStore();
    const record: ModuleRecord = {
      id: newId(),
      ...input,
      createdAt: nowIso(),
    };
    store.modules.push(record);
    writeLocalStore(store);
    return record;
  },

  async updateModule(id: string, patch: Partial<{ title: string; order: number }>): Promise<ModuleRecord | null> {
    if (useMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updated = await ModuleModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      return updated ? toModuleRecord(updated) : null;
    }
    const store = readLocalStore();
    const idx = store.modules.findIndex((m) => m.id === id);
    if (idx === -1) return null;
    store.modules[idx] = { ...store.modules[idx], ...patch };
    writeLocalStore(store);
    return store.modules[idx];
  },

  async deleteModule(id: string): Promise<boolean> {
    if (useMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await ModuleModel.deleteOne({ _id: id });
      const lessons = await LessonModel.find({ moduleId: id }).lean();
      const lessonIds = lessons.map((l) => String(l._id));
      await LessonModel.deleteMany({ moduleId: id });
      if (lessonIds.length > 0) {
        await ProgressModel.deleteMany({ lessonId: { $in: lessonIds } });
      }
      return res.deletedCount > 0;
    }
    const store = readLocalStore();
    const before = store.modules.length;
    store.modules = store.modules.filter((m) => m.id !== id);
    if (store.modules.length === before) return false;
    const removedLessonIds = new Set(store.lessons.filter((l) => l.moduleId === id).map((l) => l.id));
    store.lessons = store.lessons.filter((l) => l.moduleId !== id);
    store.progress = store.progress.filter((p) => !removedLessonIds.has(p.lessonId));
    writeLocalStore(store);
    return true;
  },

  async listAllLessons(): Promise<LessonRecord[]> {
    if (useMongo) {
      const docs = await LessonModel.find().sort({ order: 1, createdAt: 1 }).lean();
      return docs.map(toLessonRecord);
    }
    const store = readLocalStore();
    return [...store.lessons].sort((a, b) => a.order - b.order);
  },

  async listLessonsByCourse(courseId: string, onlyPublished = false): Promise<LessonRecord[]> {
    if (useMongo) {
      const query: Record<string, any> = { courseId };
      if (onlyPublished) query.status = 'Published';
      const docs = await LessonModel.find(query).sort({ order: 1, createdAt: 1 }).lean();
      return docs.map(toLessonRecord);
    }
    const store = readLocalStore();
    return store.lessons
      .filter((l) => l.courseId === courseId && (!onlyPublished || l.status === 'Published'))
      .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
  },

  async findLessonById(id: string): Promise<LessonRecord | null> {
    if (useMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await LessonModel.findById(id).lean();
      return doc ? toLessonRecord(doc) : null;
    }
    const store = readLocalStore();
    return store.lessons.find((l) => l.id === id) || null;
  },

  async createLesson(input: {
    courseId: string;
    moduleId: string;
    title: string;
    description: string;
    order: number;
    videoUrl: string;
    pdfNotesUrl: string;
    durationLabel: string;
    status: LessonStatus;
  }): Promise<LessonRecord> {
    if (useMongo) {
      const created = await LessonModel.create(input);
      return toLessonRecord(created);
    }
    const store = readLocalStore();
    const ts = nowIso();
    const record: LessonRecord = {
      id: newId(),
      ...input,
      createdAt: ts,
      updatedAt: ts,
    };
    store.lessons.push(record);
    writeLocalStore(store);
    return record;
  },

  async updateLesson(
    id: string,
    patch: Partial<{
      title: string;
      description: string;
      order: number;
      videoUrl: string;
      pdfNotesUrl: string;
      durationLabel: string;
      status: LessonStatus;
    }>
  ): Promise<LessonRecord | null> {
    if (useMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updated = await LessonModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      return updated ? toLessonRecord(updated) : null;
    }
    const store = readLocalStore();
    const idx = store.lessons.findIndex((l) => l.id === id);
    if (idx === -1) return null;
    store.lessons[idx] = { ...store.lessons[idx], ...patch, updatedAt: nowIso() };
    writeLocalStore(store);
    return store.lessons[idx];
  },

  async deleteLesson(id: string): Promise<boolean> {
    if (useMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await LessonModel.deleteOne({ _id: id });
      await ProgressModel.deleteMany({ lessonId: id });
      return res.deletedCount > 0;
    }
    const store = readLocalStore();
    const before = store.lessons.length;
    store.lessons = store.lessons.filter((l) => l.id !== id);
    if (store.lessons.length === before) return false;
    store.progress = store.progress.filter((p) => p.lessonId !== id);
    writeLocalStore(store);
    return true;
  },

  async listAnnouncements(): Promise<AnnouncementRecord[]> {
    if (useMongo) {
      const docs = await AnnouncementModel.find().sort({ createdAt: -1 }).lean();
      return docs.map(toAnnouncementRecord);
    }
    const store = readLocalStore();
    return [...store.announcements].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createAnnouncement(input: {
    title: string;
    message: string;
    courseId: string | null;
    authorName: string;
  }): Promise<AnnouncementRecord> {
    if (useMongo) {
      const created = await AnnouncementModel.create(input);
      return toAnnouncementRecord(created);
    }
    const store = readLocalStore();
    const record: AnnouncementRecord = {
      id: newId(),
      ...input,
      createdAt: nowIso(),
    };
    store.announcements.push(record);
    writeLocalStore(store);
    return record;
  },

  async deleteAnnouncement(id: string): Promise<boolean> {
    if (useMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await AnnouncementModel.deleteOne({ _id: id });
      return res.deletedCount > 0;
    }
    const store = readLocalStore();
    const before = store.announcements.length;
    store.announcements = store.announcements.filter((a) => a.id !== id);
    if (store.announcements.length === before) return false;
    writeLocalStore(store);
    return true;
  },

  async listProgressByStudent(studentId: string): Promise<ProgressRecord[]> {
    if (useMongo) {
      const docs = await ProgressModel.find({ studentId }).lean();
      return docs.map(toProgressRecord);
    }
    const store = readLocalStore();
    return store.progress.filter((p) => p.studentId === studentId);
  },

  async toggleProgress(studentId: string, courseId: string, lessonId: string): Promise<boolean> {
    if (useMongo) {
      const existing = await ProgressModel.findOne({ studentId, lessonId });
      if (existing) {
        await ProgressModel.deleteOne({ _id: existing._id });
        return false;
      }
      await ProgressModel.create({ studentId, courseId, lessonId, completedAt: new Date() });
      return true;
    }
    const store = readLocalStore();
    const idx = store.progress.findIndex((p) => p.studentId === studentId && p.lessonId === lessonId);
    if (idx !== -1) {
      store.progress.splice(idx, 1);
      writeLocalStore(store);
      return false;
    }
    store.progress.push({
      id: newId(),
      studentId,
      courseId,
      lessonId,
      completedAt: nowIso(),
    });
    writeLocalStore(store);
    return true;
  },

  async setCourseEnrollment(courseId: string, studentIds: string[]): Promise<void> {
    const idSet = new Set(studentIds);
    if (useMongo) {
      const students = await UserModel.find({ role: 'student' });
      for (const s of students) {
        const sid = String(s._id);
        const current = new Set<string>((s.assignedCourseIds || []).map(String));
        if (idSet.has(sid)) current.add(courseId);
        else current.delete(courseId);
        s.assignedCourseIds = Array.from(current);
        await s.save();
      }
      return;
    }
    const store = readLocalStore();
    store.users = store.users.map((u) => {
      if (u.role !== 'student') return u;
      const current = new Set(u.assignedCourseIds);
      if (idSet.has(u.id)) current.add(courseId);
      else current.delete(courseId);
      return { ...u, assignedCourseIds: Array.from(current), updatedAt: nowIso() };
    });
    writeLocalStore(store);
  },

  // ================= CERTIFICATES =================

  async listAllCertificates(): Promise<CertificateRecord[]> {
    if (useMongo) {
      const docs = await CertificateModel.find().sort({ issuedAt: -1 }).lean();
      return docs.map(toCertificateRecord);
    }
    const store = readLocalStore();
    return [...store.certificates].sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
  },

  async listCertificatesByStudent(studentId: string): Promise<CertificateRecord[]> {
    if (useMongo) {
      const docs = await CertificateModel.find({ studentId, status: 'Issued' })
        .sort({ issuedAt: -1 })
        .lean();
      return docs.map(toCertificateRecord);
    }
    const store = readLocalStore();
    return store.certificates
      .filter((c) => c.studentId === studentId && c.status === 'Issued')
      .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
  },

  async findCertificate(studentId: string, courseId: string): Promise<CertificateRecord | null> {
    if (useMongo) {
      const doc = await CertificateModel.findOne({ studentId, courseId }).lean();
      return doc ? toCertificateRecord(doc) : null;
    }
    const store = readLocalStore();
    return (
      store.certificates.find((c) => c.studentId === studentId && c.courseId === courseId) || null
    );
  },

  async issueCertificate(input: {
    studentId: string;
    studentName: string;
    studentIdentifier: string;
    courseId: string;
    courseTitle: string;
    courseCode: string;
    instructor: string;
  }): Promise<CertificateRecord> {
    const existing = await this.findCertificate(input.studentId, input.courseId);
    if (existing) {
      if (existing.status === 'Revoked') {
        const updated = await this.updateCertificateStatus(existing.id, 'Issued');
        return updated || existing;
      }
      return existing;
    }

    const year = new Date().getFullYear();
    const cleanCode = input.courseCode.replace(/[^A-Za-z0-9]/g, '').slice(0, 8).toUpperCase() || 'PIT';
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const certificateNumber = `PIT-${year}-${cleanCode}-${suffix}`;

    if (useMongo) {
      const created = await CertificateModel.create({
        certificateNumber,
        ...input,
        issuedAt: new Date(),
        status: 'Issued',
      });
      return toCertificateRecord(created);
    }

    const store = readLocalStore();
    const record: CertificateRecord = {
      id: newId(),
      certificateNumber,
      ...input,
      issuedAt: nowIso(),
      status: 'Issued',
    };
    store.certificates.push(record);
    writeLocalStore(store);
    return record;
  },

  async updateCertificateStatus(
    id: string,
    status: CertificateStatus
  ): Promise<CertificateRecord | null> {
    if (useMongo) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updated = await CertificateModel.findByIdAndUpdate(
        id,
        { $set: { status } },
        { new: true }
      ).lean();
      return updated ? toCertificateRecord(updated) : null;
    }
    const store = readLocalStore();
    const idx = store.certificates.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    store.certificates[idx] = { ...store.certificates[idx], status };
    writeLocalStore(store);
    return store.certificates[idx];
  },

  // ================= ATTENDANCE =================

  async listAttendanceByCourse(courseId: string): Promise<AttendanceRecord[]> {
    if (useMongo) {
      const docs = await AttendanceModel.find({ courseId }).sort({ date: -1 }).lean();
      return docs.map(toAttendanceRecord);
    }
    const store = readLocalStore();
    return store.attendance
      .filter((a) => a.courseId === courseId)
      .sort((a, b) => b.date.localeCompare(a.date));
  },

  async listAttendanceByStudent(studentId: string): Promise<AttendanceRecord[]> {
    if (useMongo) {
      const docs = await AttendanceModel.find({ studentId }).sort({ date: -1 }).lean();
      return docs.map(toAttendanceRecord);
    }
    const store = readLocalStore();
    return store.attendance
      .filter((a) => a.studentId === studentId)
      .sort((a, b) => b.date.localeCompare(a.date));
  },

  async upsertAttendanceBulk(
    courseId: string,
    date: string,
    markedBy: string,
    entries: Array<{ studentId: string; status: AttendanceStatus; remarks: string }>
  ): Promise<AttendanceRecord[]> {
    if (useMongo) {
      const results: AttendanceRecord[] = [];
      for (const entry of entries) {
        const doc = await AttendanceModel.findOneAndUpdate(
          { courseId, date, studentId: entry.studentId },
          {
            $set: {
              status: entry.status,
              remarks: entry.remarks,
              markedBy,
            },
          },
          { upsert: true, new: true }
        ).lean();
        if (doc) results.push(toAttendanceRecord(doc));
      }
      return results;
    }

    const store = readLocalStore();
    const ts = nowIso();
    const saved: AttendanceRecord[] = [];
    for (const entry of entries) {
      const idx = store.attendance.findIndex(
        (a) => a.courseId === courseId && a.date === date && a.studentId === entry.studentId
      );
      if (idx !== -1) {
        store.attendance[idx] = {
          ...store.attendance[idx],
          status: entry.status,
          remarks: entry.remarks,
          markedBy,
          updatedAt: ts,
        };
        saved.push(store.attendance[idx]);
      } else {
        const rec: AttendanceRecord = {
          id: newId(),
          courseId,
          date,
          studentId: entry.studentId,
          status: entry.status,
          remarks: entry.remarks,
          markedBy,
          updatedAt: ts,
        };
        store.attendance.push(rec);
        saved.push(rec);
      }
    }
    writeLocalStore(store);
    return saved;
  },
};
