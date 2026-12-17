import bcrypt from 'bcryptjs';
import { Router } from 'express';
import {
  asSafeHttpUrl,
  asString,
  generateSessionId,
  isAdmin,
  signAuthToken,
  verifyToken,
  type AuthenticatedRequest,
} from './auth.ts';
import { db, sanitizeUser } from './db.ts';
import type { AttendanceStatus, CertificateStatus, LessonStatus, UserRole } from './types.ts';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'pit-lms-api' });
});

apiRouter.get('/auth/status', async (_req, res) => {
  const hasAdmin = await db.hasAnyAdmin();
  const defaultAdminEmail = (process.env.ADMIN_EMAIL || 'admin@pit.com').trim().toLowerCase();
  res.json({
    needsAdminSetup: !hasAdmin && !(process.env.ADMIN_PASSWORD || '').trim(),
    defaultAdminEmail,
  });
});

apiRouter.post('/auth/bootstrap', async (req, res) => {
  try {
    if ((process.env.ADMIN_PASSWORD || '').trim()) {
      res.status(409).json({ error: 'Admin account is already configured via environment settings.' });
      return;
    }
    const hasAdmin = await db.hasAnyAdmin();
    if (hasAdmin) {
      res.status(409).json({ error: 'Admin account already initialized. Please sign in.' });
      return;
    }

    const fullName = asString(req.body?.fullName) || 'PIT Administrator';
    const email = (asString(req.body?.email) || process.env.ADMIN_EMAIL || 'admin@pit.com').toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (password.length < 6) {
      res.status(400).json({ error: 'Admin password must be at least 6 characters.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await db.createUser({
      fullName,
      identifier: email,
      email,
      phone: '+91 89261 36018',
      designation: 'Principal Administrator',
      passwordHash,
      role: 'admin',
      isActive: true,
      singleActiveSession: false,
      assignedCourseIds: [],
    });

    const sessionId = generateSessionId();
    const updated = (await db.updateUser(created.id, { activeSessionId: sessionId })) || created;
    const token = signAuthToken({ userId: updated.id, role: updated.role, sessionId });

    res.status(201).json({
      token,
      user: sanitizeUser(updated),
    });
  } catch (err) {
    console.error('Bootstrap error:', err);
    res.status(500).json({ error: 'Failed to initialize admin account.' });
  }
});

apiRouter.post('/auth/login', async (req, res) => {
  try {
    const identifier = asString(req.body?.identifier).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!identifier || !password) {
      res.status(400).json({ error: 'Email/username and password are required.' });
      return;
    }

    const user = await db.findUserByIdentifier(identifier);
    if (!user) {
      res.status(401).json({ error: 'Invalid credentials. Please check your login details.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({
        error: 'Account access is currently disabled. Contact PIT Admin (+91 89261 36018).',
      });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid credentials. Please check your login details.' });
      return;
    }

    const sessionId = generateSessionId();
    const updated = (await db.updateUser(user.id, { activeSessionId: sessionId })) || user;
    const token = signAuthToken({ userId: updated.id, role: updated.role, sessionId });

    res.json({
      token,
      user: sanitizeUser(updated),
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

apiRouter.post('/auth/logout', verifyToken, async (req: AuthenticatedRequest, res) => {
  if (req.authUser) {
    await db.updateUser(req.authUser.id, { activeSessionId: null });
  }
  res.json({ ok: true });
});

apiRouter.get('/auth/me', verifyToken, (req: AuthenticatedRequest, res) => {
  res.json({ user: sanitizeUser(req.authUser!) });
});

apiRouter.post('/auth/change-password', verifyToken, async (req: AuthenticatedRequest, res) => {
  try {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'Current password and a new password (min 6 characters) are required.' });
      return;
    }

    const user = req.authUser!;
    const matches = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!matches) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await db.updateUser(user.id, { passwordHash });
    res.json({ ok: true, message: 'Password updated successfully.' });
  } catch {
    res.status(500).json({ error: 'Failed to update password.' });
  }
});

// ================= ADMIN OVERVIEW =================

apiRouter.get('/admin/overview', verifyToken, isAdmin, async (_req, res) => {
  const [allUsers, courses, lessons, announcements, certificates] = await Promise.all([
    db.listAllUsers(),
    db.listCourses(),
    db.listAllLessons(),
    db.listAnnouncements(),
    db.listAllCertificates(),
  ]);

  const students = allUsers.filter((u) => u.role === 'student');
  const admins = allUsers.filter((u) => u.role === 'admin');

  res.json({
    totalStudents: students.length,
    activeStudents: students.filter((s) => s.isActive).length,
    totalStaff: admins.length,
    totalCourses: courses.length,
    totalPublishedVideos: lessons.filter((l) => l.status === 'Published').length,
    totalDraftVideos: lessons.filter((l) => l.status === 'Draft').length,
    totalAnnouncements: announcements.length,
    totalCertificates: certificates.filter((c) => c.status === 'Issued').length,
  });
});

// ================= INSTITUTE USER MANAGEMENT (ADMINS, STAFF & STUDENTS) =================

apiRouter.get('/admin/users', verifyToken, isAdmin, async (req, res) => {
  const search = asString(req.query.search).toLowerCase();
  const roleFilter = asString(req.query.role);
  let users = await db.listAllUsers();

  if (roleFilter === 'admin' || roleFilter === 'student') {
    users = users.filter((u) => u.role === roleFilter);
  }
  if (search) {
    users = users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(search) ||
        u.identifier.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search) ||
        u.phone.toLowerCase().includes(search) ||
        u.designation.toLowerCase().includes(search)
    );
  }

  res.json({ users: users.map(sanitizeUser) });
});

apiRouter.post('/admin/users', verifyToken, isAdmin, async (req, res) => {
  try {
    const fullName = asString(req.body?.fullName);
    const identifier = asString(req.body?.identifier).toLowerCase();
    const email = asString(req.body?.email);
    const phone = asString(req.body?.phone);
    const designation = asString(req.body?.designation);
    const role: UserRole = req.body?.role === 'admin' ? 'admin' : 'student';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const assignedCourseIds = Array.isArray(req.body?.assignedCourseIds)
      ? req.body.assignedCourseIds.filter((x: unknown): x is string => typeof x === 'string')
      : [];
    const singleActiveSession = req.body?.singleActiveSession !== false;
    const isActive = req.body?.isActive !== false;

    if (!fullName || !identifier || password.length < 6) {
      res.status(400).json({
        error: 'Full name, login ID, and a password (min 6 characters) are required.',
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await db.createUser({
      fullName,
      identifier,
      email: email || (identifier.includes('@') ? identifier : ''),
      phone: phone || (!identifier.includes('@') ? identifier : ''),
      designation: designation || (role === 'admin' ? 'Faculty / Admin' : 'Student'),
      passwordHash,
      role,
      isActive,
      singleActiveSession,
      assignedCourseIds: role === 'student' ? assignedCourseIds : [],
    });

    res.status(201).json({ user: sanitizeUser(created) });
  } catch (err: any) {
    if (err?.message === 'DUPLICATE_IDENTIFIER' || err?.code === 11000) {
      res.status(409).json({ error: 'An account with this login ID already exists.' });
      return;
    }
    res.status(500).json({ error: 'Failed to create institute user.' });
  }
});

apiRouter.put('/admin/users/:id', verifyToken, isAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const id = asString(req.params.id);
    const existing = await db.findUserById(id);
    if (!existing) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const patch: Record<string, any> = {};
    if (typeof req.body?.fullName === 'string' && req.body.fullName.trim()) {
      patch.fullName = req.body.fullName.trim();
    }
    if (typeof req.body?.identifier === 'string' && req.body.identifier.trim()) {
      patch.identifier = req.body.identifier.trim().toLowerCase();
    }
    if (typeof req.body?.email === 'string') patch.email = req.body.email.trim();
    if (typeof req.body?.phone === 'string') patch.phone = req.body.phone.trim();
    if (typeof req.body?.designation === 'string') patch.designation = req.body.designation.trim();
    if (req.body?.role === 'admin' || req.body?.role === 'student') {
      if (id === req.authUser?.id && req.body.role !== 'admin') {
        res.status(400).json({ error: 'You cannot downgrade your own admin role.' });
        return;
      }
      patch.role = req.body.role;
    }
    if (typeof req.body?.isActive === 'boolean') {
      if (id === req.authUser?.id && !req.body.isActive) {
        res.status(400).json({ error: 'You cannot deactivate your own logged-in account.' });
        return;
      }
      patch.isActive = req.body.isActive;
      if (!req.body.isActive) patch.activeSessionId = null;
    }
    if (typeof req.body?.singleActiveSession === 'boolean') {
      patch.singleActiveSession = req.body.singleActiveSession;
    }
    if (Array.isArray(req.body?.assignedCourseIds)) {
      patch.assignedCourseIds = req.body.assignedCourseIds.filter(
        (x: unknown): x is string => typeof x === 'string'
      );
    }
    if (typeof req.body?.newPassword === 'string' && req.body.newPassword.length > 0) {
      if (req.body.newPassword.length < 6) {
        res.status(400).json({ error: 'Reset password must be at least 6 characters.' });
        return;
      }
      patch.passwordHash = await bcrypt.hash(req.body.newPassword, 10);
      patch.activeSessionId = null;
    }

    const updated = await db.updateUser(id, patch);
    res.json({ user: sanitizeUser(updated!) });
  } catch (err: any) {
    if (err?.message === 'DUPLICATE_IDENTIFIER' || err?.code === 11000) {
      res.status(409).json({ error: 'Another account already uses that login ID.' });
      return;
    }
    res.status(500).json({ error: 'Failed to update user.' });
  }
});

apiRouter.delete('/admin/users/:id', verifyToken, isAdmin, async (req: AuthenticatedRequest, res) => {
  const id = asString(req.params.id);
  if (id === req.authUser?.id) {
    res.status(400).json({ error: 'You cannot delete your own active admin account.' });
    return;
  }
  const existing = await db.findUserById(id);
  if (!existing) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  await db.deleteUser(id);
  res.json({ ok: true });
});

// ================= STUDENT DIRECTORY ROUTES =================

apiRouter.get('/admin/students', verifyToken, isAdmin, async (req, res) => {
  const search = asString(req.query.search).toLowerCase();
  const courseId = asString(req.query.courseId);
  let students = await db.listStudents();

  if (search) {
    students = students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(search) ||
        s.identifier.toLowerCase().includes(search) ||
        s.email.toLowerCase().includes(search) ||
        s.phone.toLowerCase().includes(search)
    );
  }
  if (courseId && courseId !== 'all') {
    students = students.filter((s) => s.assignedCourseIds.includes(courseId));
  }

  res.json({ students: students.map(sanitizeUser) });
});

apiRouter.post('/admin/students', verifyToken, isAdmin, async (req, res) => {
  try {
    const fullName = asString(req.body?.fullName);
    const identifier = asString(req.body?.identifier).toLowerCase();
    const email = asString(req.body?.email);
    const phone = asString(req.body?.phone);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const assignedCourseIds = Array.isArray(req.body?.assignedCourseIds)
      ? req.body.assignedCourseIds.filter((x: unknown): x is string => typeof x === 'string')
      : [];
    const singleActiveSession = req.body?.singleActiveSession !== false;
    const isActive = req.body?.isActive !== false;

    if (!fullName || !identifier || password.length < 6) {
      res.status(400).json({
        error: 'Full name, email/phone login ID, and a password (min 6 characters) are required.',
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await db.createUser({
      fullName,
      identifier,
      email: email || (identifier.includes('@') ? identifier : ''),
      phone: phone || (!identifier.includes('@') ? identifier : ''),
      designation: 'Student',
      passwordHash,
      role: 'student',
      isActive,
      singleActiveSession,
      assignedCourseIds,
    });

    res.status(201).json({ student: sanitizeUser(created) });
  } catch (err: any) {
    if (err?.message === 'DUPLICATE_IDENTIFIER' || err?.code === 11000) {
      res.status(409).json({ error: 'A student with this email or phone login already exists.' });
      return;
    }
    res.status(500).json({ error: 'Failed to create student account.' });
  }
});

apiRouter.put('/admin/students/:id', verifyToken, isAdmin, async (req, res) => {
  try {
    const id = asString(req.params.id);
    const existing = await db.findUserById(id);
    if (!existing || existing.role !== 'student') {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }

    const patch: Record<string, any> = {};
    if (typeof req.body?.fullName === 'string' && req.body.fullName.trim()) {
      patch.fullName = req.body.fullName.trim();
    }
    if (typeof req.body?.identifier === 'string' && req.body.identifier.trim()) {
      patch.identifier = req.body.identifier.trim().toLowerCase();
    }
    if (typeof req.body?.email === 'string') patch.email = req.body.email.trim();
    if (typeof req.body?.phone === 'string') patch.phone = req.body.phone.trim();
    if (typeof req.body?.isActive === 'boolean') {
      patch.isActive = req.body.isActive;
      if (!req.body.isActive) patch.activeSessionId = null;
    }
    if (typeof req.body?.singleActiveSession === 'boolean') {
      patch.singleActiveSession = req.body.singleActiveSession;
    }
    if (Array.isArray(req.body?.assignedCourseIds)) {
      patch.assignedCourseIds = req.body.assignedCourseIds.filter(
        (x: unknown): x is string => typeof x === 'string'
      );
    }
    if (typeof req.body?.newPassword === 'string' && req.body.newPassword.length > 0) {
      if (req.body.newPassword.length < 6) {
        res.status(400).json({ error: 'Reset password must be at least 6 characters.' });
        return;
      }
      patch.passwordHash = await bcrypt.hash(req.body.newPassword, 10);
      patch.activeSessionId = null;
    }

    const updated = await db.updateUser(id, patch);
    res.json({ student: sanitizeUser(updated!) });
  } catch (err: any) {
    if (err?.message === 'DUPLICATE_IDENTIFIER' || err?.code === 11000) {
      res.status(409).json({ error: 'Another account already uses that login ID.' });
      return;
    }
    res.status(500).json({ error: 'Failed to update student.' });
  }
});

apiRouter.delete('/admin/students/:id', verifyToken, isAdmin, async (req, res) => {
  const id = asString(req.params.id);
  const existing = await db.findUserById(id);
  if (!existing || existing.role !== 'student') {
    res.status(404).json({ error: 'Student not found.' });
    return;
  }
  await db.deleteUser(id);
  res.json({ ok: true });
});

// ================= COURSES, SYLLABUS, MODULES & LECTURES =================

apiRouter.get('/admin/courses', verifyToken, isAdmin, async (_req, res) => {
  const [courses, students, lessons] = await Promise.all([
    db.listCourses(),
    db.listStudents(),
    db.listAllLessons(),
  ]);

  const enriched = courses.map((course) => {
    const courseLessons = lessons.filter((l) => l.courseId === course.id);
    return {
      ...course,
      enrolledCount: students.filter((s) => s.assignedCourseIds.includes(course.id)).length,
      publishedLessonCount: courseLessons.filter((l) => l.status === 'Published').length,
      draftLessonCount: courseLessons.filter((l) => l.status === 'Draft').length,
    };
  });

  res.json({ courses: enriched });
});

apiRouter.post('/admin/courses', verifyToken, isAdmin, async (req, res) => {
  const title = asString(req.body?.title);
  const code = asString(req.body?.code) || `PIT-${Math.floor(100 + Math.random() * 900)}`;
  const description = asString(req.body?.description);
  const syllabusText = asString(req.body?.syllabusText);
  const safeSyllabusUrl = asSafeHttpUrl(req.body?.syllabusUrl ?? '');
  const instructor = asString(req.body?.instructor) || 'PIT Faculty';
  const coverImage = asString(req.body?.coverImage);

  if (!title) {
    res.status(400).json({ error: 'Course/Batch title is required.' });
    return;
  }
  if (safeSyllabusUrl === null) {
    res.status(400).json({ error: 'Syllabus link must use http:// or https://.' });
    return;
  }

  const course = await db.createCourse({
    title,
    code,
    description,
    syllabusText,
    syllabusUrl: safeSyllabusUrl,
    instructor,
    coverImage,
  });

  if (Array.isArray(req.body?.studentIds)) {
    const ids = req.body.studentIds.filter((x: unknown): x is string => typeof x === 'string');
    await db.setCourseEnrollment(course.id, ids);
  }

  res.status(201).json({ course });
});

apiRouter.put('/admin/courses/:id', verifyToken, isAdmin, async (req, res) => {
  const id = asString(req.params.id);
  const existing = await db.findCourseById(id);
  if (!existing) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  const patch: Record<string, string> = {};
  if (typeof req.body?.title === 'string' && req.body.title.trim()) patch.title = req.body.title.trim();
  if (typeof req.body?.code === 'string' && req.body.code.trim()) patch.code = req.body.code.trim();
  if (typeof req.body?.description === 'string') patch.description = req.body.description.trim();
  if (typeof req.body?.syllabusText === 'string') patch.syllabusText = req.body.syllabusText.trim();
  if (typeof req.body?.syllabusUrl === 'string') {
    const safeSyllabusUrl = asSafeHttpUrl(req.body.syllabusUrl);
    if (safeSyllabusUrl === null) {
      res.status(400).json({ error: 'Syllabus link must use http:// or https://.' });
      return;
    }
    patch.syllabusUrl = safeSyllabusUrl;
  }
  if (typeof req.body?.instructor === 'string' && req.body.instructor.trim()) {
    patch.instructor = req.body.instructor.trim();
  }
  if (typeof req.body?.coverImage === 'string') patch.coverImage = req.body.coverImage.trim();

  const updated = await db.updateCourse(id, patch);

  if (Array.isArray(req.body?.studentIds)) {
    const ids = req.body.studentIds.filter((x: unknown): x is string => typeof x === 'string');
    await db.setCourseEnrollment(id, ids);
  }

  res.json({ course: updated });
});

apiRouter.delete('/admin/courses/:id', verifyToken, isAdmin, async (req, res) => {
  const id = asString(req.params.id);
  const ok = await db.deleteCourse(id);
  if (!ok) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }
  res.json({ ok: true });
});

apiRouter.get('/admin/courses/:courseId/curriculum', verifyToken, isAdmin, async (req, res) => {
  const courseId = asString(req.params.courseId);
  const course = await db.findCourseById(courseId);
  if (!course) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  const [modules, lessons, students] = await Promise.all([
    db.listModulesByCourse(courseId),
    db.listLessonsByCourse(courseId, false),
    db.listStudents(),
  ]);

  const enrolledStudentIds = students
    .filter((s) => s.assignedCourseIds.includes(courseId))
    .map((s) => s.id);

  res.json({ course, modules, lessons, enrolledStudentIds });
});

apiRouter.post('/admin/courses/:courseId/modules', verifyToken, isAdmin, async (req, res) => {
  const courseId = asString(req.params.courseId);
  const course = await db.findCourseById(courseId);
  if (!course) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  const title = asString(req.body?.title);
  const order = Number(req.body?.order) || 1;
  if (!title) {
    res.status(400).json({ error: 'Module title is required.' });
    return;
  }

  const mod = await db.createModule({ courseId, title, order });
  res.status(201).json({ module: mod });
});

apiRouter.put('/admin/modules/:id', verifyToken, isAdmin, async (req, res) => {
  const id = asString(req.params.id);
  const patch: Record<string, any> = {};
  if (typeof req.body?.title === 'string' && req.body.title.trim()) patch.title = req.body.title.trim();
  if (typeof req.body?.order === 'number' && Number.isFinite(req.body.order)) patch.order = req.body.order;

  const updated = await db.updateModule(id, patch);
  if (!updated) {
    res.status(404).json({ error: 'Module not found.' });
    return;
  }
  res.json({ module: updated });
});

apiRouter.delete('/admin/modules/:id', verifyToken, isAdmin, async (req, res) => {
  const id = asString(req.params.id);
  const ok = await db.deleteModule(id);
  if (!ok) {
    res.status(404).json({ error: 'Module not found.' });
    return;
  }
  res.json({ ok: true });
});

apiRouter.post('/admin/modules/:moduleId/lessons', verifyToken, isAdmin, async (req, res) => {
  const moduleId = asString(req.params.moduleId);
  const mod = await db.findModuleById(moduleId);
  if (!mod) {
    res.status(404).json({ error: 'Module not found.' });
    return;
  }

  const title = asString(req.body?.title);
  const description = asString(req.body?.description);
  const order = Number(req.body?.order) || 1;
  const durationLabel = asString(req.body?.durationLabel);
  const status: LessonStatus = req.body?.status === 'Published' ? 'Published' : 'Draft';

  const safeVideoUrl = asSafeHttpUrl(req.body?.videoUrl);
  if (!title || !safeVideoUrl) {
    res.status(400).json({ error: 'Lecture title and a valid http/https external video URL are required.' });
    return;
  }

  const safePdfUrl = asSafeHttpUrl(req.body?.pdfNotesUrl ?? '');
  if (safePdfUrl === null) {
    res.status(400).json({ error: 'PDF notes URL must use http:// or https://.' });
    return;
  }

  const lesson = await db.createLesson({
    courseId: mod.courseId,
    moduleId: mod.id,
    title,
    description,
    order,
    videoUrl: safeVideoUrl,
    pdfNotesUrl: safePdfUrl,
    durationLabel,
    status,
  });

  res.status(201).json({ lesson });
});

apiRouter.put('/admin/lessons/:id', verifyToken, isAdmin, async (req, res) => {
  const id = asString(req.params.id);
  const existing = await db.findLessonById(id);
  if (!existing) {
    res.status(404).json({ error: 'Lecture not found.' });
    return;
  }

  const patch: Record<string, any> = {};
  if (typeof req.body?.title === 'string' && req.body.title.trim()) patch.title = req.body.title.trim();
  if (typeof req.body?.description === 'string') patch.description = req.body.description.trim();
  if (typeof req.body?.order === 'number' && Number.isFinite(req.body.order)) patch.order = req.body.order;
  if (typeof req.body?.durationLabel === 'string') patch.durationLabel = req.body.durationLabel.trim();
  if (req.body?.status === 'Published' || req.body?.status === 'Draft') {
    patch.status = req.body.status;
  }
  if (typeof req.body?.videoUrl === 'string') {
    const safeVideo = asSafeHttpUrl(req.body.videoUrl);
    if (!safeVideo) {
      res.status(400).json({ error: 'Video URL must be a valid http:// or https:// URL.' });
      return;
    }
    patch.videoUrl = safeVideo;
  }
  if (typeof req.body?.pdfNotesUrl === 'string') {
    const safePdf = asSafeHttpUrl(req.body.pdfNotesUrl);
    if (safePdf === null) {
      res.status(400).json({ error: 'PDF notes URL must use http:// or https://.' });
      return;
    }
    patch.pdfNotesUrl = safePdf;
  }

  const updated = await db.updateLesson(id, patch);
  res.json({ lesson: updated });
});

apiRouter.delete('/admin/lessons/:id', verifyToken, isAdmin, async (req, res) => {
  const id = asString(req.params.id);
  const ok = await db.deleteLesson(id);
  if (!ok) {
    res.status(404).json({ error: 'Lecture not found.' });
    return;
  }
  res.json({ ok: true });
});

// ================= ANNOUNCEMENTS =================

apiRouter.get('/admin/announcements', verifyToken, isAdmin, async (_req, res) => {
  const announcements = await db.listAnnouncements();
  res.json({ announcements });
});

apiRouter.post('/admin/announcements', verifyToken, isAdmin, async (req: AuthenticatedRequest, res) => {
  const title = asString(req.body?.title);
  const message = asString(req.body?.message);
  const rawCourseId = asString(req.body?.courseId);
  const courseId = rawCourseId && rawCourseId !== 'global' ? rawCourseId : null;

  if (!title || !message) {
    res.status(400).json({ error: 'Announcement title and message are required.' });
    return;
  }

  if (courseId) {
    const course = await db.findCourseById(courseId);
    if (!course) {
      res.status(404).json({ error: 'Target course/batch not found.' });
      return;
    }
  }

  const announcement = await db.createAnnouncement({
    title,
    message,
    courseId,
    authorName: req.authUser?.fullName || 'PIT Administration',
  });

  res.status(201).json({ announcement });
});

apiRouter.delete('/admin/announcements/:id', verifyToken, isAdmin, async (req, res) => {
  const id = asString(req.params.id);
  const ok = await db.deleteAnnouncement(id);
  if (!ok) {
    res.status(404).json({ error: 'Announcement not found.' });
    return;
  }
  res.json({ ok: true });
});

// ================= ADMIN ATTENDANCE REGISTER =================

apiRouter.get('/admin/attendance', verifyToken, isAdmin, async (req, res) => {
  const courseId = asString(req.query.courseId);
  const date = asString(req.query.date) || new Date().toISOString().slice(0, 10);

  if (!courseId) {
    res.status(400).json({ error: 'courseId is required.' });
    return;
  }

  const [students, allRecords] = await Promise.all([
    db.listStudents(),
    db.listAttendanceByCourse(courseId),
  ]);

  const enrolled = students.filter((s) => s.assignedCourseIds.includes(courseId));
  const dateRecords = allRecords.filter((r) => r.date === date);

  // Per-student overall stats in this course
  const summaryByStudent = enrolled.map((student) => {
    const sRecords = allRecords.filter((r) => r.studentId === student.id);
    const total = sRecords.length;
    const present = sRecords.filter((r) => r.status === 'Present').length;
    const late = sRecords.filter((r) => r.status === 'Late').length;
    const absent = sRecords.filter((r) => r.status === 'Absent').length;
    const todayRecord = dateRecords.find((r) => r.studentId === student.id);

    return {
      student: sanitizeUser(student),
      todayStatus: todayRecord?.status || null,
      todayRemarks: todayRecord?.remarks || '',
      totalClasses: total,
      presentCount: present,
      lateCount: late,
      absentCount: absent,
      attendanceRate: total > 0 ? Math.round(((present + late) / total) * 100) : 100,
    };
  });

  const recordedDates = Array.from(new Set(allRecords.map((r) => r.date))).sort((a, b) =>
    b.localeCompare(a)
  );

  res.json({
    courseId,
    date,
    recordedDates,
    rows: summaryByStudent,
  });
});

apiRouter.post('/admin/attendance', verifyToken, isAdmin, async (req: AuthenticatedRequest, res) => {
  const courseId = asString(req.body?.courseId);
  const date = asString(req.body?.date);
  const rawRecords = Array.isArray(req.body?.records) ? req.body.records : [];

  if (!courseId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    res.status(400).json({ error: 'Valid courseId and date (YYYY-MM-DD) are required.' });
    return;
  }

  const course = await db.findCourseById(courseId);
  if (!course) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  const entries: Array<{ studentId: string; status: AttendanceStatus; remarks: string }> = [];
  for (const item of rawRecords) {
    if (!item || typeof item.studentId !== 'string') continue;
    const st: AttendanceStatus =
      item.status === 'Absent' ? 'Absent' : item.status === 'Late' ? 'Late' : 'Present';
    entries.push({
      studentId: item.studentId,
      status: st,
      remarks: typeof item.remarks === 'string' ? item.remarks.trim().slice(0, 200) : '',
    });
  }

  const saved = await db.upsertAttendanceBulk(
    courseId,
    date,
    req.authUser?.fullName || 'PIT Admin',
    entries
  );

  res.json({ ok: true, count: saved.length });
});

// ================= ADMIN CERTIFICATES =================

apiRouter.get('/admin/certificates', verifyToken, isAdmin, async (_req, res) => {
  const certificates = await db.listAllCertificates();
  res.json({ certificates });
});

apiRouter.post('/admin/certificates', verifyToken, isAdmin, async (req, res) => {
  const studentId = asString(req.body?.studentId);
  const courseId = asString(req.body?.courseId);

  if (!studentId || !courseId) {
    res.status(400).json({ error: 'studentId and courseId are required.' });
    return;
  }

  const [student, course] = await Promise.all([
    db.findUserById(studentId),
    db.findCourseById(courseId),
  ]);

  if (!student || !student.fullName) {
    res.status(404).json({ error: 'Student profile not found.' });
    return;
  }
  if (!course) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  const certificate = await db.issueCertificate({
    studentId: student.id,
    studentName: student.fullName,
    studentIdentifier: student.identifier,
    courseId: course.id,
    courseTitle: course.title,
    courseCode: course.code,
    instructor: course.instructor,
  });

  res.status(201).json({ certificate });
});

apiRouter.put('/admin/certificates/:id', verifyToken, isAdmin, async (req, res) => {
  const id = asString(req.params.id);
  const status: CertificateStatus = req.body?.status === 'Revoked' ? 'Revoked' : 'Issued';
  const updated = await db.updateCertificateStatus(id, status);
  if (!updated) {
    res.status(404).json({ error: 'Certificate not found.' });
    return;
  }
  res.json({ certificate: updated });
});

// ================= STUDENT ROUTES =================

apiRouter.get('/student/dashboard', verifyToken, async (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const [allCourses, allLessons, announcements, progress, certificates] = await Promise.all([
    db.listCourses(),
    db.listAllLessons(),
    db.listAnnouncements(),
    db.listProgressByStudent(user.id),
    db.listCertificatesByStudent(user.id),
  ]);

  const assignedSet = new Set(user.assignedCourseIds);
  const courses = allCourses
    .filter((c) => user.role === 'admin' || assignedSet.has(c.id))
    .map((course) => {
      const publishedLessons = allLessons.filter(
        (l) => l.courseId === course.id && l.status === 'Published'
      );
      const publishedIds = new Set(publishedLessons.map((l) => l.id));
      const completedCount = progress.filter(
        (p) => p.courseId === course.id && publishedIds.has(p.lessonId)
      ).length;
      const cert = certificates.find((c) => c.courseId === course.id) || null;

      return {
        ...course,
        totalLessons: publishedLessons.length,
        completedLessons: completedCount,
        certificate: cert,
      };
    });

  const relevantAnnouncements = announcements
    .filter((a) => !a.courseId || user.role === 'admin' || assignedSet.has(a.courseId))
    .map((a) => ({
      ...a,
      courseTitle: a.courseId ? allCourses.find((c) => c.id === a.courseId)?.title || 'Batch' : 'Global Notice',
    }));

  res.json({
    courses,
    announcements: relevantAnnouncements,
    certificates,
  });
});

apiRouter.get('/student/courses/:courseId', verifyToken, async (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const courseId = asString(req.params.courseId);

  if (user.role !== 'admin' && !user.assignedCourseIds.includes(courseId)) {
    res.status(403).json({ error: 'You are not enrolled in this batch/course.' });
    return;
  }

  const course = await db.findCourseById(courseId);
  if (!course) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  const [modules, lessons, progress, existingCert] = await Promise.all([
    db.listModulesByCourse(courseId),
    db.listLessonsByCourse(courseId, true),
    db.listProgressByStudent(user.id),
    db.findCertificate(user.id, courseId),
  ]);

  const completedLessonIds = progress
    .filter((p) => p.courseId === courseId)
    .map((p) => p.lessonId);

  const publishedSet = new Set(lessons.map((l) => l.id));
  const completedPublishedCount = completedLessonIds.filter((id) => publishedSet.has(id)).length;

  let certificate = existingCert && existingCert.status === 'Issued' ? existingCert : null;
  // Auto-initiate certificate if 100% completed and student has an active profile
  if (!existingCert && lessons.length > 0 && completedPublishedCount === lessons.length && user.fullName) {
    certificate = await db.issueCertificate({
      studentId: user.id,
      studentName: user.fullName,
      studentIdentifier: user.identifier,
      courseId: course.id,
      courseTitle: course.title,
      courseCode: course.code,
      instructor: course.instructor,
    });
  }

  res.json({
    course,
    modules,
    lessons,
    completedLessonIds,
    certificate,
  });
});

apiRouter.post('/student/lessons/:lessonId/toggle-complete', verifyToken, async (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const lessonId = asString(req.params.lessonId);

  const lesson = await db.findLessonById(lessonId);
  if (!lesson || lesson.status !== 'Published') {
    res.status(404).json({ error: 'Published lecture not found.' });
    return;
  }

  if (user.role !== 'admin' && !user.assignedCourseIds.includes(lesson.courseId)) {
    res.status(403).json({ error: 'You are not enrolled in this course.' });
    return;
  }

  const completed = await db.toggleProgress(user.id, lesson.courseId, lesson.id);
  const [progress, publishedLessons, course, existingCert] = await Promise.all([
    db.listProgressByStudent(user.id),
    db.listLessonsByCourse(lesson.courseId, true),
    db.findCourseById(lesson.courseId),
    db.findCertificate(user.id, lesson.courseId),
  ]);

  const completedLessonIds = progress
    .filter((p) => p.courseId === lesson.courseId)
    .map((p) => p.lessonId);

  const publishedSet = new Set(publishedLessons.map((l) => l.id));
  const completedCount = completedLessonIds.filter((id) => publishedSet.has(id)).length;

  let certificate = existingCert && existingCert.status === 'Issued' ? existingCert : null;
  let certificateNewlyIssued = false;

  if (
    completed &&
    publishedLessons.length > 0 &&
    completedCount === publishedLessons.length &&
    course &&
    user.fullName &&
    !existingCert
  ) {
    certificate = await db.issueCertificate({
      studentId: user.id,
      studentName: user.fullName,
      studentIdentifier: user.identifier,
      courseId: course.id,
      courseTitle: course.title,
      courseCode: course.code,
      instructor: course.instructor,
    });
    certificateNewlyIssued = true;
  }

  res.json({
    completed,
    completedLessonIds,
    certificate,
    certificateNewlyIssued,
  });
});

apiRouter.post('/student/courses/:courseId/claim-certificate', verifyToken, async (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const courseId = asString(req.params.courseId);

  if (user.role !== 'admin' && !user.assignedCourseIds.includes(courseId)) {
    res.status(403).json({ error: 'You are not enrolled in this course.' });
    return;
  }

  if (!user.fullName) {
    res.status(400).json({ error: 'Complete your student profile before claiming a certificate.' });
    return;
  }

  const [course, publishedLessons, progress] = await Promise.all([
    db.findCourseById(courseId),
    db.listLessonsByCourse(courseId, true),
    db.listProgressByStudent(user.id),
  ]);

  if (!course) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  const completedSet = new Set(
    progress.filter((p) => p.courseId === courseId).map((p) => p.lessonId)
  );
  const allDone =
    publishedLessons.length > 0 && publishedLessons.every((l) => completedSet.has(l.id));

  if (!allDone) {
    res.status(400).json({ error: 'Complete all published lectures to unlock your certificate.' });
    return;
  }

  const existing = await db.findCertificate(user.id, courseId);
  if (existing && existing.status === 'Revoked') {
    res.status(403).json({ error: 'Certificate has been revoked by PIT Administration.' });
    return;
  }

  const certificate = await db.issueCertificate({
    studentId: user.id,
    studentName: user.fullName,
    studentIdentifier: user.identifier,
    courseId: course.id,
    courseTitle: course.title,
    courseCode: course.code,
    instructor: course.instructor,
  });

  res.json({ certificate });
});

apiRouter.get('/student/certificates', verifyToken, async (req: AuthenticatedRequest, res) => {
  const certificates = await db.listCertificatesByStudent(req.authUser!.id);
  res.json({ certificates });
});

apiRouter.get('/student/attendance', verifyToken, async (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const [allCourses, records] = await Promise.all([
    db.listCourses(),
    db.listAttendanceByStudent(user.id),
  ]);

  const assignedSet = new Set(user.assignedCourseIds);
  const enrolledCourses = allCourses.filter(
    (c) => user.role === 'admin' || assignedSet.has(c.id)
  );

  const summary = enrolledCourses.map((course) => {
    const courseRecs = records.filter((r) => r.courseId === course.id);
    const total = courseRecs.length;
    const present = courseRecs.filter((r) => r.status === 'Present').length;
    const late = courseRecs.filter((r) => r.status === 'Late').length;
    const absent = courseRecs.filter((r) => r.status === 'Absent').length;
    return {
      courseId: course.id,
      courseTitle: course.title,
      courseCode: course.code,
      totalClasses: total,
      presentCount: present,
      lateCount: late,
      absentCount: absent,
      attendanceRate: total > 0 ? Math.round(((present + late) / total) * 100) : 100,
    };
  });

  const enrichedRecords = records.map((r) => ({
    ...r,
    courseTitle: allCourses.find((c) => c.id === r.courseId)?.title || 'Batch',
  }));

  res.json({ summary, records: enrichedRecords });
});
