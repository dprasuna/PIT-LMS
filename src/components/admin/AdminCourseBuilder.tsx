import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  EyeOff,
  FileText,
  FolderPlus,
  Plus,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import type { Course, CourseModule, Lesson, LessonStatus } from '../../types';
import { apiFetch } from '../../utils/api';
import { resolveVideoEmbed } from '../../utils/videoEmbed';
import { useToast } from '../Toast';

interface AdminCourseBuilderProps {
  courseId: string;
  onBack: () => void;
  onDataChanged: () => void;
}

export const AdminCourseBuilder: React.FC<AdminCourseBuilderProps> = ({
  courseId,
  onBack,
  onDataChanged,
}) => {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);

  // Module modal
  const [modModalOpen, setModModalOpen] = useState(false);
  const [editingMod, setEditingMod] = useState<CourseModule | null>(null);
  const [modTitle, setModTitle] = useState('');
  const [modOrder, setModOrder] = useState(1);

  // Lesson modal
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [targetModuleId, setTargetModuleId] = useState('');
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonDesc, setLessonDesc] = useState('');
  const [lessonOrder, setLessonOrder] = useState(1);
  const [lessonVideoUrl, setLessonVideoUrl] = useState('');
  const [lessonPdfUrl, setLessonPdfUrl] = useState('');
  const [lessonDuration, setLessonDuration] = useState('');
  const [lessonStatus, setLessonStatus] = useState<LessonStatus>('Published');
  const [saving, setSaving] = useState(false);

  const loadCurriculum = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{
        course: Course;
        modules: CourseModule[];
        lessons: Lesson[];
      }>(`/api/admin/courses/${courseId}/curriculum`);
      setCourse(res.course);
      setModules(res.modules);
      setLessons(res.lessons);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load curriculum.', 'error');
    } finally {
      setLoading(false);
    }
  }, [courseId, showToast]);

  useEffect(() => {
    loadCurriculum();
  }, [loadCurriculum]);

  const openNewModuleModal = () => {
    setEditingMod(null);
    setModTitle('');
    setModOrder(modules.length + 1);
    setModModalOpen(true);
  };

  const openEditModuleModal = (mod: CourseModule) => {
    setEditingMod(mod);
    setModTitle(mod.title);
    setModOrder(mod.order);
    setModModalOpen(true);
  };

  const handleSaveModule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingMod) {
        await apiFetch(`/api/admin/modules/${editingMod.id}`, {
          method: 'PUT',
          body: JSON.stringify({ title: modTitle.trim(), order: Number(modOrder) || 1 }),
        });
        showToast('Module updated.', 'success');
      } else {
        await apiFetch(`/api/admin/courses/${courseId}/modules`, {
          method: 'POST',
          body: JSON.stringify({ title: modTitle.trim(), order: Number(modOrder) || 1 }),
        });
        showToast('Module created.', 'success');
      }
      setModModalOpen(false);
      await loadCurriculum();
      onDataChanged();
    } catch (err: any) {
      showToast(err?.message || 'Unable to save module.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteModule = async (mod: CourseModule) => {
    try {
      await apiFetch(`/api/admin/modules/${mod.id}`, { method: 'DELETE' });
      showToast(`Deleted module "${mod.title}"`, 'success');
      await loadCurriculum();
      onDataChanged();
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete module.', 'error');
    }
  };

  const openNewLessonModal = (moduleId: string) => {
    const existingInMod = lessons.filter((l) => l.moduleId === moduleId);
    setTargetModuleId(moduleId);
    setEditingLesson(null);
    setLessonTitle('');
    setLessonDesc('');
    setLessonOrder(existingInMod.length + 1);
    setLessonVideoUrl('');
    setLessonPdfUrl('');
    setLessonDuration('');
    setLessonStatus('Published');
    setLessonModalOpen(true);
  };

  const openEditLessonModal = (lesson: Lesson) => {
    setTargetModuleId(lesson.moduleId);
    setEditingLesson(lesson);
    setLessonTitle(lesson.title);
    setLessonDesc(lesson.description);
    setLessonOrder(lesson.order);
    setLessonVideoUrl(lesson.videoUrl);
    setLessonPdfUrl(lesson.pdfNotesUrl);
    setLessonDuration(lesson.durationLabel);
    setLessonStatus(lesson.status);
    setLessonModalOpen(true);
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: lessonTitle.trim(),
        description: lessonDesc.trim(),
        order: Number(lessonOrder) || 1,
        videoUrl: lessonVideoUrl.trim(),
        pdfNotesUrl: lessonPdfUrl.trim(),
        durationLabel: lessonDuration.trim(),
        status: lessonStatus,
      };
      if (editingLesson) {
        await apiFetch(`/api/admin/lessons/${editingLesson.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Lecture updated.', 'success');
      } else {
        await apiFetch(`/api/admin/modules/${targetModuleId}/lessons`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Lecture added to module.', 'success');
      }
      setLessonModalOpen(false);
      await loadCurriculum();
      onDataChanged();
    } catch (err: any) {
      showToast(err?.message || 'Unable to save lecture.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleLessonStatus = async (lesson: Lesson) => {
    const nextStatus: LessonStatus = lesson.status === 'Published' ? 'Draft' : 'Published';
    try {
      await apiFetch(`/api/admin/lessons/${lesson.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      showToast(
        nextStatus === 'Published'
          ? `"${lesson.title}" is now Published to students.`
          : `"${lesson.title}" moved to Draft.`,
        'success'
      );
      await loadCurriculum();
      onDataChanged();
    } catch (err: any) {
      showToast(err?.message || 'Failed to update lecture status.', 'error');
    }
  };

  const handleDeleteLesson = async (lesson: Lesson) => {
    try {
      await apiFetch(`/api/admin/lessons/${lesson.id}`, { method: 'DELETE' });
      showToast(`Deleted lecture "${lesson.title}"`, 'success');
      await loadCurriculum();
      onDataChanged();
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete lecture.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-14 bg-slate-200 rounded-2xl" />
        <div className="h-48 bg-slate-200 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            aria-label="Back to Courses"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="text-xs font-mono text-slate-500">
              {course?.code} · Curriculum &amp; Video Publishing
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#0B1F3A]">
              {course?.title}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={openNewModuleModal}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#14335E] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FolderPlus className="w-4 h-4" />
          <span>Add Module</span>
        </button>
      </div>

      {/* Modules & Lectures */}
      {modules.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <FolderPlus className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-[#0B1F3A]">No modules yet</h3>
          <p className="mt-1 text-sm text-slate-500">
            Create your first module folder (e.g., “Week 1: Basics”) to begin adding video lectures.
          </p>
          <button
            type="button"
            onClick={openNewModuleModal}
            className="mt-4 inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold"
          >
            <FolderPlus className="w-4 h-4" />
            Create Module
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {modules.map((mod) => {
            const modLessons = lessons
              .filter((l) => l.moduleId === mod.id)
              .sort((a, b) => a.order - b.order);

            return (
              <section
                key={mod.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
              >
                <div className="px-5 py-4 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                      Module {mod.order}
                    </span>
                    <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                      {mod.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openNewLessonModal(mod.id)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#14335E] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Lecture</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModuleModal(mod)}
                      className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#0B1F3A] cursor-pointer"
                      aria-label={`Edit module ${mod.title}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteModule(mod)}
                      className="p-2 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-red-700 cursor-pointer"
                      aria-label={`Delete module ${mod.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {modLessons.length === 0 ? (
                  <div className="px-5 py-6 text-sm text-slate-500 flex items-center justify-between">
                    <span>No lectures in this module yet.</span>
                    <button
                      type="button"
                      onClick={() => openNewLessonModal(mod.id)}
                      className="text-xs font-semibold text-[#0B1F3A] hover:underline"
                    >
                      + Add video lecture
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {modLessons.map((lesson) => {
                      const parsed = resolveVideoEmbed(lesson.videoUrl);
                      const isPublished = lesson.status === 'Published';

                      return (
                        <div
                          key={lesson.id}
                          className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <span className="font-mono text-xs font-semibold text-slate-400 mt-1 tabular-nums shrink-0">
                              #{lesson.order}
                            </span>
                            <div className="min-w-0 space-y-1">
                              <h4 className="font-semibold text-sm text-[#0B1F3A]">
                                {lesson.title}
                              </h4>
                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                <span className="inline-flex items-center gap-1">
                                  <Video className="w-3.5 h-3.5" />
                                  {parsed.providerLabel}
                                </span>
                                {lesson.durationLabel && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono tabular-nums">
                                      {lesson.durationLabel}
                                    </span>
                                  </>
                                )}
                                {lesson.pdfNotesUrl && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center gap-1 text-sky-700">
                                      <FileText className="w-3.5 h-3.5" />
                                      PDF Notes
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleToggleLessonStatus(lesson)}
                              className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                                isPublished
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                              }`}
                            >
                              {isPublished ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Published</span>
                                </>
                              ) : (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" />
                                  <span>Draft</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditLessonModal(lesson)}
                              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A] cursor-pointer"
                              aria-label={`Edit ${lesson.title}`}
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteLesson(lesson)}
                              className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                              aria-label={`Delete ${lesson.title}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Module Modal */}
      {modModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
                {editingMod ? 'Edit Module' : 'New Module'}
              </h3>
              <button
                type="button"
                onClick={() => setModModalOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModule} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Module Title *
                </label>
                <input
                  type="text"
                  required
                  value={modTitle}
                  onChange={(e) => setModTitle(e.target.value)}
                  placeholder="e.g. Week 1: Basics"
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Order Number
                </label>
                <input
                  type="number"
                  min={1}
                  value={modOrder}
                  onChange={(e) => setModOrder(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm font-mono focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] px-5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold"
                >
                  {saving ? 'Saving...' : 'Save Module'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lecture Modal */}
      {lessonModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
                {editingLesson ? 'Edit Video Lecture' : 'Add Video Lecture'}
              </h3>
              <button
                type="button"
                onClick={() => setLessonModalOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveLesson} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Lecture Title *
                </label>
                <input
                  type="text"
                  required
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  placeholder="e.g. 01. Express Middleware & Routing"
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  External Video URL / Embed Link *
                </label>
                <input
                  type="url"
                  required
                  value={lessonVideoUrl}
                  onChange={(e) => setLessonVideoUrl(e.target.value)}
                  placeholder="YouTube unlisted, Vimeo, Bunny.net, Google Drive, or Loom link"
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Videos stream via external links directly inside the web player (supports YouTube, Vimeo, Bunny.net, Google Drive, Loom, and MP4).
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Order Number
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={lessonOrder}
                    onChange={(e) => setLessonOrder(Number(e.target.value))}
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm font-mono focus:border-[#0B1F3A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Duration (Optional)
                  </label>
                  <input
                    type="text"
                    value={lessonDuration}
                    onChange={(e) => setLessonDuration(e.target.value)}
                    placeholder="e.g. 32 min"
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  PDF Notes Link (Optional)
                </label>
                <input
                  type="url"
                  value={lessonPdfUrl}
                  onChange={(e) => setLessonPdfUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={lessonDesc}
                  onChange={(e) => setLessonDesc(e.target.value)}
                  placeholder="Key topics covered in this lecture..."
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Publishing Status
                </label>
                <div className="inline-flex p-1 rounded-lg bg-slate-100 gap-1">
                  {(['Draft', 'Published'] as LessonStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setLessonStatus(st)}
                      className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                        lessonStatus === st
                          ? 'bg-white text-[#0B1F3A] shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setLessonModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] px-5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold"
                >
                  {saving ? 'Saving...' : editingLesson ? 'Save Lecture' : 'Add Lecture'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
