import { Award, CheckCircle2, Plus, Printer, Slash, X } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import type { Certificate, Course, User } from '../../types';
import { apiFetch } from '../../utils/api';
import { CertificateModal } from '../CertificateModal';
import { useToast } from '../Toast';

interface AdminCertificatesViewProps {
  courses: Course[];
  onDataChanged: () => void;
}

export const AdminCertificatesView: React.FC<AdminCertificatesViewProps> = ({
  courses,
  onDataChanged,
}) => {
  const { showToast } = useToast();
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCert, setActiveCert] = useState<Certificate | null>(null);

  const [issueOpen, setIssueOpen] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [courseId, setCourseId] = useState(courses[0]?.id || '');
  const [issuing, setIssuing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, sRes] = await Promise.all([
        apiFetch<{ certificates: Certificate[] }>('/api/admin/certificates'),
        apiFetch<{ students: User[] }>('/api/admin/students'),
      ]);
      setCertificates(cRes.certificates);
      setStudents(sRes.students);
      if (sRes.students.length > 0 && !studentId) {
        setStudentId(sRes.students[0].id);
      }
      if (courses.length > 0 && !courseId) {
        setCourseId(courses[0].id);
      }
    } catch (err: any) {
      showToast(err?.message || 'Unable to load certificates.', 'error');
    } finally {
      setLoading(false);
    }
  }, [courses, courseId, studentId, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !courseId) return;
    setIssuing(true);
    try {
      await apiFetch('/api/admin/certificates', {
        method: 'POST',
        body: JSON.stringify({ studentId, courseId }),
      });
      showToast('Certificate issued to student profile.', 'success');
      setIssueOpen(false);
      await loadData();
      onDataChanged();
    } catch (err: any) {
      showToast(err?.message || 'Failed to issue certificate.', 'error');
    } finally {
      setIssuing(false);
    }
  };

  const handleToggleStatus = async (cert: Certificate) => {
    const nextStatus = cert.status === 'Issued' ? 'Revoked' : 'Issued';
    try {
      await apiFetch(`/api/admin/certificates/${cert.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      showToast(`Certificate ${cert.certificateNumber} is now ${nextStatus}.`, 'success');
      await loadData();
      onDataChanged();
    } catch (err: any) {
      showToast(err?.message || 'Failed to update certificate.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-[#0B1F3A]">
            Course Completion Certificates
          </h2>
          <p className="text-xs text-slate-500">
            Certificates auto-initiate upon 100% course completion for students with an active profile, or issue manually here.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIssueOpen(true)}
          disabled={students.length === 0 || courses.length === 0}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#14335E] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Issue Certificate</span>
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 animate-pulse">
          {[1, 2].map((i) => (
            <div key={i} className="h-14 bg-slate-100 rounded-lg" />
          ))}
        </div>
      ) : certificates.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <Award className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
            No certificates issued yet
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            When a student completes all published lectures in a batch, their certificate appears here automatically.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {certificates.map((cert) => (
            <div
              key={cert.id}
              className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono">
                  <span className="font-semibold text-[#0B1F3A]">{cert.certificateNumber}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {new Date(cert.issuedAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <p className="font-display font-bold text-[#0B1F3A]">
                  {cert.studentName}{' '}
                  <span className="font-normal text-sm text-slate-500">
                    ({cert.studentIdentifier})
                  </span>
                </p>
                <p className="text-xs text-slate-600">
                  {cert.courseTitle} · {cert.courseCode}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleStatus(cert)}
                  className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                    cert.status === 'Issued'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-red-200 bg-red-50 text-red-700'
                  }`}
                >
                  {cert.status === 'Issued' ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Issued</span>
                    </>
                  ) : (
                    <>
                      <Slash className="w-3.5 h-3.5" />
                      <span>Revoked</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveCert(cert)}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#14335E] cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Preview</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {issueOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
                Initiate Student Certificate
              </h3>
              <button
                type="button"
                onClick={() => setIssueOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleIssue} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Student Profile
                </label>
                <select
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 text-sm"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.identifier})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Course / Batch
                </label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 text-sm"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIssueOpen(false)}
                  className="min-h-[44px] px-4 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={issuing}
                  className="min-h-[44px] px-5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold"
                >
                  {issuing ? 'Issuing...' : 'Issue Certificate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeCert && (
        <CertificateModal certificate={activeCert} onClose={() => setActiveCert(null)} />
      )}
    </div>
  );
};
