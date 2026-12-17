import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  FileText,
  Film,
  Lock,
  PlayCircle,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import type { Certificate, Course, CourseModule, Lesson } from '../types';
import { apiFetch } from '../utils/api';
import { isSafeExternalUrl, resolveVideoEmbed } from '../utils/videoEmbed';
import { CertificateModal } from './CertificateModal';
import { useToast } from './Toast';

interface CoursePlayerViewProps {
  courseId: string;
  onBack: () => void;
}

export const CoursePlayerView: React.FC<CoursePlayerViewProps> = ({ courseId, onBack }) => {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [showCertificate, setShowCertificate] = useState(false);
  const [showSyllabus, setShowSyllabus] = useState(false);

  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const [toggling, setToggling] = useState(false);
  const [claimingCert, setClaimingCert] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch<{
      course: Course;
      modules: CourseModule[];
      lessons: Lesson[];
      completedLessonIds: string[];
      certificate: Certificate | null;
    }>(`/api/student/courses/${courseId}`)
      .then((res) => {
        if (!active) return;
        setCourse(res.course);
        setModules(res.modules);
        setLessons(res.lessons);
        setCompletedIds(res.completedLessonIds);
        setCertificate(res.certificate || null);

        const expanded: Record<string, boolean> = {};
        res.modules.forEach((m) => {
          expanded[m.id] = true;
        });
        setExpandedModules(expanded);

        if (res.lessons.length > 0) {
          const firstIncomplete = res.lessons.find(
            (l) => !res.completedLessonIds.includes(l.id)
          );
          setActiveLessonId((firstIncomplete || res.lessons[0]).id);
        }
      })
      .catch((err: any) => {
        showToast(err?.message || 'Failed to load course curriculum.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [courseId, showToast]);

  const orderedLessons = useMemo(() => {
    const modOrderMap = new Map(modules.map((m) => [m.id, m.order]));
    return [...lessons].sort((a, b) => {
      const ma = modOrderMap.get(a.moduleId) ?? 0;
      const mb = modOrderMap.get(b.moduleId) ?? 0;
      if (ma !== mb) return ma - mb;
      return a.order - b.order;
    });
  }, [modules, lessons]);

  const activeLesson = useMemo(
    () => orderedLessons.find((l) => l.id === activeLessonId) || orderedLessons[0] || null,
    [orderedLessons, activeLessonId]
  );

  const activeModule = useMemo(
    () => modules.find((m) => m.id === activeLesson?.moduleId) || null,
    [modules, activeLesson]
  );

  const activeIndex = activeLesson
    ? orderedLessons.findIndex((l) => l.id === activeLesson.id)
    : -1;

  const completedCount = useMemo(() => {
    const publishedSet = new Set(lessons.map((l) => l.id));
    return completedIds.filter((id) => publishedSet.has(id)).length;
  }, [lessons, completedIds]);

  const progressPct =
    lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;
  const isCourseCompleted = lessons.length > 0 && completedCount === lessons.length;

  const handleToggleComplete = async () => {
    if (!activeLesson || toggling) return;
    setToggling(true);
    try {
      const res = await apiFetch<{
        completed: boolean;
        completedLessonIds: string[];
        certificate: Certificate | null;
        certificateNewlyIssued: boolean;
      }>(`/api/student/lessons/${activeLesson.id}/toggle-complete`, { method: 'POST' });
      setCompletedIds(res.completedLessonIds);
      if (res.certificate) {
        setCertificate(res.certificate);
      }
      if (res.certificateNewlyIssued) {
        showToast(
          'Course completed! Your PIT Completion Certificate has been issued.',
          'success'
        );
      } else {
        showToast(
          res.completed ? 'Lecture marked as completed.' : 'Lecture marked as incomplete.',
          'success'
        );
      }
    } catch (err: any) {
      showToast(err?.message || 'Unable to update progress.', 'error');
    } finally {
      setToggling(false);
    }
  };

  const handleClaimCertificate = async () => {
    if (claimingCert) return;
    setClaimingCert(true);
    try {
      const res = await apiFetch<{ certificate: Certificate }>(
        `/api/student/courses/${courseId}/claim-certificate`,
        { method: 'POST' }
      );
      setCertificate(res.certificate);
      setShowCertificate(true);
      showToast('Certificate ready!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Unable to initiate certificate.', 'error');
    } finally {
      setClaimingCert(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-9 bg-slate-200 rounded-lg w-40" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 aspect-video bg-slate-200 rounded-2xl" />
          <div className="lg:col-span-4 h-80 bg-slate-200 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
        <p className="text-slate-600">Course could not be loaded.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Courses
        </button>
      </div>
    );
  }

  const embed = activeLesson ? resolveVideoEmbed(activeLesson.videoUrl) : null;
  const isCompleted = activeLesson ? completedIds.includes(activeLesson.id) : false;

  return (
    <div className="space-y-5">
      {/* Top Course Header & Progress Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors shrink-0 cursor-pointer"
              aria-label="Back to My Courses"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="text-xs text-slate-500 font-mono">
                {course.code} · {course.instructor}
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#0B1F3A]">
                {course.title}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {(course.syllabusText || course.syllabusUrl) && (
              <button
                type="button"
                onClick={() => setShowSyllabus((v) => !v)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-sky-600" />
                <span>{showSyllabus ? 'Hide Syllabus' : 'Batch Syllabus'}</span>
              </button>
            )}

            <div className="sm:w-56 shrink-0">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-1.5 tabular-nums">
                <span>
                  {completedCount} of {lessons.length} lessons
                </span>
                <span className="font-mono font-semibold text-[#0B1F3A]">{progressPct}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-[#0B1F3A] transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Collapsible Batch Syllabus Panel */}
        {showSyllabus && (
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                Course Syllabus &amp; Curriculum Plan
              </h3>
              {course.syllabusUrl && isSafeExternalUrl(course.syllabusUrl) && (
                <a
                  href={course.syllabusUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
                >
                  <FileText className="w-3.5 h-3.5 text-sky-600" />
                  Open Syllabus Document
                </a>
              )}
            </div>
            {course.syllabusText ? (
              <p className="text-sm text-slate-600 whitespace-pre-line leading-relaxed bg-slate-50 rounded-xl p-4 border border-slate-100">
                {course.syllabusText}
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                Syllabus document attached above.
              </p>
            )}
          </div>
        )}

        {/* Completion Certificate Banner */}
        {isCourseCompleted && (
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0B1F3A]">
                  Course Completed — Certificate Unlocked
                </p>
                <p className="text-xs text-slate-500">
                  {certificate
                    ? `Certificate ID: ${certificate.certificateNumber}`
                    : 'Click to generate your verified profile certificate.'}
                </p>
              </div>
            </div>

            {certificate ? (
              <button
                type="button"
                onClick={() => setShowCertificate(true)}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#14335E] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Award className="w-4 h-4 text-sky-300" />
                <span>View &amp; Print Certificate</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleClaimCertificate}
                disabled={claimingCert}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#14335E] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Award className="w-4 h-4 text-sky-300" />
                <span>{claimingCert ? 'Generating...' : 'Initiate Certificate'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {orderedLessons.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <Film className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
            No published lectures yet
          </h3>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            Your instructor is preparing lectures for this batch. Check back soon or contact PIT Admin.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Video Player & Lecture Details */}
          <div className="lg:col-span-8 space-y-4">
            {activeLesson && embed && (
              <>
                <div
                  className="video-protected relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 shadow-xs"
                  onContextMenu={(e) => e.preventDefault()}
                  onDragStart={(e) => e.preventDefault()}
                >
                  {embed.provider === 'invalid' ? (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 p-6 text-center">
                      <Lock className="w-8 h-8 mb-2 text-slate-400" />
                      <p className="text-sm font-medium">Video source unavailable</p>
                    </div>
                  ) : embed.provider === 'mp4' ? (
                    <video
                      key={embed.embedUrl}
                      src={embed.embedUrl}
                      controls
                      controlsList="nodownload"
                      disablePictureInPicture
                      className="w-full h-full object-contain bg-black"
                    />
                  ) : (
                    <iframe
                      key={embed.embedUrl}
                      src={embed.embedUrl}
                      title={activeLesson.title}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  )}
                </div>

                {/* Below Video Info & Actions */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{activeModule?.title || 'Module'}</span>
                        {activeLesson.durationLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {activeLesson.durationLabel}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{embed.providerLabel}</span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#0B1F3A]">
                        {activeLesson.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={handleToggleComplete}
                      disabled={toggling}
                      className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isCompleted
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                          : 'bg-[#0B1F3A] text-white hover:bg-[#14335E]'
                      }`}
                    >
                      {isCompleted ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Completed</span>
                        </>
                      ) : (
                        <>
                          <Circle className="w-4 h-4" />
                          <span>Mark as Completed</span>
                        </>
                      )}
                    </button>
                  </div>

                  {activeLesson.description && (
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                      {activeLesson.description}
                    </p>
                  )}

                  <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      {activeLesson.pdfNotesUrl && isSafeExternalUrl(activeLesson.pdfNotesUrl) ? (
                        <a
                          href={activeLesson.pdfNotesUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-[#0B1F3A] hover:bg-slate-50 transition-colors"
                        >
                          <FileText className="w-4 h-4 text-sky-600" />
                          <span>Download PDF Notes</span>
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">No PDF notes attached</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={activeIndex <= 0}
                        onClick={() => {
                          if (activeIndex > 0) setActiveLessonId(orderedLessons[activeIndex - 1].id);
                        }}
                        className="inline-flex items-center gap-1 min-h-[44px] px-3.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Previous</span>
                      </button>
                      <button
                        type="button"
                        disabled={activeIndex >= orderedLessons.length - 1}
                        onClick={() => {
                          if (activeIndex < orderedLessons.length - 1) {
                            setActiveLessonId(orderedLessons[activeIndex + 1].id);
                          }
                        }}
                        className="inline-flex items-center gap-1 min-h-[44px] px-3.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <span>Next</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right Module Accordion List */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Course Modules</h3>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {orderedLessons.length} lessons
              </span>
            </div>

            <div className="divide-y divide-slate-200">
              {modules.map((mod) => {
                const modLessons = orderedLessons.filter((l) => l.moduleId === mod.id);
                if (modLessons.length === 0) return null;
                const isOpen = !!expandedModules[mod.id];

                return (
                  <div key={mod.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedModules((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }))
                      }
                      className="w-full px-5 py-3.5 min-h-[52px] flex items-center justify-between gap-3 bg-slate-50/70 hover:bg-slate-100/70 text-left transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-semibold text-[#0B1F3A]">{mod.title}</span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="divide-y divide-slate-100">
                        {modLessons.map((lesson) => {
                          const isCurrent = activeLesson?.id === lesson.id;
                          const done = completedIds.includes(lesson.id);

                          return (
                            <button
                              key={lesson.id}
                              type="button"
                              onClick={() => setActiveLessonId(lesson.id)}
                              className={`w-full px-5 py-3 min-h-[56px] flex items-start gap-3 text-left transition-colors cursor-pointer ${
                                isCurrent ? 'bg-sky-50/80' : 'hover:bg-slate-50'
                              }`}
                            >
                              <span className="mt-0.5 shrink-0">
                                {done ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                ) : isCurrent ? (
                                  <PlayCircle className="w-4 h-4 text-[#0B1F3A]" />
                                ) : (
                                  <Circle className="w-4 h-4 text-slate-300" />
                                )}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p
                                  className={`text-sm leading-snug ${
                                    isCurrent
                                      ? 'font-semibold text-[#0B1F3A]'
                                      : 'font-medium text-slate-700'
                                  }`}
                                >
                                  {lesson.title}
                                </p>
                                {lesson.durationLabel && (
                                  <p className="mt-0.5 text-xs font-mono text-slate-400 tabular-nums">
                                    {lesson.durationLabel}
                                  </p>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {showCertificate && certificate && (
        <CertificateModal certificate={certificate} onClose={() => setShowCertificate(false)} />
      )}
    </div>
  );
};
