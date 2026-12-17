import { BookOpen, Edit3, FolderKanban, Plus, Trash2, Users, X } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import type { Course, User } from '../../types';
import { apiFetch } from '../../utils/api';
import { CourseCoverImage } from '../CourseCoverImage';
import { useToast } from '../Toast';
import { AdminCourseBuilder } from './AdminCourseBuilder';

interface AdminCoursesViewProps {
  onCoursesUpdated: () => void;
}

const COVER_PRESETS = [
  { label: 'MERN Engineering', url: '/src/assets/images/course_fullstack_mern_1797485146175.jpg' },
  { label: 'Science & Optics', url: '/src/assets/images/course_science_cbse_1797485142114.jpg' },
  { label: 'Python & AI', url: '/src/assets/images/course_python_ai_1797485143867.jpg' },
];

export const AdminCoursesView: React.FC<AdminCoursesViewProps> = ({ onCoursesUpdated }) => {
  const { showToast } = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [allStudents, setAllStudents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Course | null>(null);

  // Course Form
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [instructor, setInstructor] = useState('');
  const [description, setDescription] = useState('');
  const [syllabusText, setSyllabusText] = useState('');
  const [syllabusUrl, setSyllabusUrl] = useState('');
  const [coverImage, setCoverImage] = useState(COVER_PRESETS[0].url);
  const [enrolledStudentIds, setEnrolledStudentIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, sRes] = await Promise.all([
        apiFetch<{ courses: Course[] }>('/api/admin/courses'),
        apiFetch<{ students: User[] }>('/api/admin/students'),
      ]);
      setCourses(cRes.courses);
      setAllStudents(sRes.students);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load courses.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingCourse(null);
    setTitle('');
    setCode('PIT-BATCH-26');
    setInstructor('PIT Faculty');
    setDescription('');
    setSyllabusText('');
    setSyllabusUrl('');
    setCoverImage(COVER_PRESETS[0].url);
    setEnrolledStudentIds([]);
    setModalOpen(true);
  };

  const openEditModal = (course: Course) => {
    setEditingCourse(course);
    setTitle(course.title);
    setCode(course.code);
    setInstructor(course.instructor);
    setDescription(course.description);
    setSyllabusText(course.syllabusText || '');
    setSyllabusUrl(course.syllabusUrl || '');
    setCoverImage(course.coverImage || COVER_PRESETS[0].url);
    setEnrolledStudentIds(
      allStudents.filter((s) => s.assignedCourseIds.includes(course.id)).map((s) => s.id)
    );
    setModalOpen(true);
  };

  const toggleStudent = (sid: string) => {
    setEnrolledStudentIds((prev) =>
      prev.includes(sid) ? prev.filter((id) => id !== sid) : [...prev, sid]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        code: code.trim(),
        instructor: instructor.trim(),
        description: description.trim(),
        syllabusText: syllabusText.trim(),
        syllabusUrl: syllabusUrl.trim(),
        coverImage: coverImage.trim(),
        studentIds: enrolledStudentIds,
      };
      if (editingCourse) {
        await apiFetch(`/api/admin/courses/${editingCourse.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast(`Updated "${payload.title}"`, 'success');
      } else {
        await apiFetch('/api/admin/courses', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast(`Created course "${payload.title}"`, 'success');
      }
      setModalOpen(false);
      await loadData();
      onCoursesUpdated();
    } catch (err: any) {
      showToast(err?.message || 'Unable to save course.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await apiFetch(`/api/admin/courses/${confirmDelete.id}`, { method: 'DELETE' });
      showToast(`Deleted "${confirmDelete.title}"`, 'success');
      setConfirmDelete(null);
      await loadData();
      onCoursesUpdated();
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete course.', 'error');
    }
  };

  if (selectedCourseId) {
    return (
      <AdminCourseBuilder
        courseId={selectedCourseId}
        onBack={() => {
          setSelectedCourseId(null);
          loadData();
        }}
        onDataChanged={() => {
          loadData();
          onCoursesUpdated();
        }}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 p-4">
        <div>
          <h2 className="font-display text-base font-bold text-[#0B1F3A]">
            Institute Courses &amp; Batches
          </h2>
          <p className="text-xs text-slate-500">
            Create batches, enroll students, and organize video modules.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#14335E] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Course / Batch</span>
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 bg-white rounded-2xl border border-slate-200" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-[#0B1F3A]">No courses yet</h3>
          <p className="mt-1 text-sm text-slate-500">
            Create your first course or batch to start publishing lectures.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map((course) => (
            <div
              key={course.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col"
            >
              <CourseCoverImage
                src={course.coverImage}
                alt={course.title}
                code={course.code}
              />

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="text-xs font-mono text-slate-500">
                    {course.code} · {course.instructor}
                  </div>
                  <h3 className="mt-1 font-display text-lg font-bold text-[#0B1F3A]">
                    {course.title}
                  </h3>
                  {course.description && (
                    <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">
                      {course.description}
                    </p>
                  )}
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      {course.enrolledCount ?? 0} students
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{course.publishedLessonCount ?? 0} published</span>
                    <span aria-hidden="true">·</span>
                    <span>{course.draftLessonCount ?? 0} drafts</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedCourseId(course.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#14335E] cursor-pointer"
                    >
                      <FolderKanban className="w-4 h-4" />
                      <span>Manage Modules</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(course)}
                      className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-[#0B1F3A] cursor-pointer"
                      aria-label={`Edit ${course.title}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(course)}
                      className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                      aria-label={`Delete ${course.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Course Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
                {editingCourse ? 'Edit Course & Enrollment' : 'Create Course / Batch'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Course / Batch Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Full-Stack MERN Engineering"
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Batch Code
                  </label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="PIT-MERN-26"
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm font-mono focus:border-[#0B1F3A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Instructor
                  </label>
                  <input
                    type="text"
                    value={instructor}
                    onChange={(e) => setInstructor(e.target.value)}
                    placeholder="Prof. Aarav Panda"
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Course Syllabus Overview (Topics / Modules)
                </label>
                <textarea
                  rows={3}
                  value={syllabusText}
                  onChange={(e) => setSyllabusText(e.target.value)}
                  placeholder="Week 1: Foundations&#10;Week 2: Core Modules..."
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Syllabus PDF External Link (Optional)
                </label>
                <input
                  type="url"
                  value={syllabusUrl}
                  onChange={(e) => setSyllabusUrl(e.target.value)}
                  placeholder="https://drive.google.com/... or PDF link"
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Cover Visual Preset
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {COVER_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setCoverImage(preset.url)}
                      className={`rounded-lg border p-1 text-left transition-colors cursor-pointer ${
                        coverImage === preset.url
                          ? 'border-[#0B1F3A] ring-2 ring-[#0B1F3A]/20'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="aspect-video w-full object-cover rounded"
                      />
                      <span className="block mt-1 text-[11px] font-medium text-slate-700 truncate px-0.5">
                        {preset.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Assign Students to Batch ({enrolledStudentIds.length} selected)
                </label>
                {allStudents.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No student accounts created yet. You can assign students anytime.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto rounded-lg border border-slate-200 p-3">
                    {allStudents.map((s) => (
                      <label
                        key={s.id}
                        className="flex items-center gap-2.5 text-sm text-slate-800 cursor-pointer py-1"
                      >
                        <input
                          type="checkbox"
                          checked={enrolledStudentIds.includes(s.id)}
                          onChange={() => toggleStudent(s.id)}
                          className="w-4 h-4 accent-[#0B1F3A]"
                        />
                        <span className="flex-1 truncate">{s.fullName}</span>
                        <span className="text-xs font-mono text-slate-400">{s.identifier}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 flex justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] px-5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold"
                >
                  {saving ? 'Saving...' : editingCourse ? 'Save Course' : 'Create Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4">
            <h3 className="font-display text-lg font-bold text-[#0B1F3A]">Delete Course / Batch?</h3>
            <p className="text-sm text-slate-600">
              Deleting <strong>{confirmDelete.title}</strong> removes all its modules, lectures, and student progress records.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="min-h-[44px] px-4 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="min-h-[44px] px-4 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
