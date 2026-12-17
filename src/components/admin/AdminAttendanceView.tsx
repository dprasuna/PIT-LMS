import { CalendarCheck, CheckCheck, Save, Users } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import type { AttendanceRow, AttendanceStatus, Course } from '../../types';
import { apiFetch } from '../../utils/api';
import { useToast } from '../Toast';

interface AdminAttendanceViewProps {
  courses: Course[];
}

export const AdminAttendanceView: React.FC<AdminAttendanceViewProps> = ({ courses }) => {
  const { showToast } = useToast();
  const [selectedCourseId, setSelectedCourseId] = useState(courses[0]?.id || '');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [recordedDates, setRecordedDates] = useState<string[]>([]);
  const [draftStatuses, setDraftStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [draftRemarks, setDraftRemarks] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!selectedCourseId && courses.length > 0) {
      setSelectedCourseId(courses[0].id);
    }
  }, [courses, selectedCourseId]);

  const loadAttendance = useCallback(async () => {
    if (!selectedCourseId) return;
    setLoading(true);
    try {
      const res = await apiFetch<{
        rows: AttendanceRow[];
        recordedDates: string[];
      }>(`/api/admin/attendance?courseId=${encodeURIComponent(selectedCourseId)}&date=${encodeURIComponent(date)}`);

      setRows(res.rows);
      setRecordedDates(res.recordedDates);

      const statuses: Record<string, AttendanceStatus> = {};
      const remarks: Record<string, string> = {};
      res.rows.forEach((r) => {
        statuses[r.student.id] = r.todayStatus || 'Present';
        remarks[r.student.id] = r.todayRemarks || '';
      });
      setDraftStatuses(statuses);
      setDraftRemarks(remarks);
    } catch (err: any) {
      showToast(err?.message || 'Unable to load batch attendance.', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedCourseId, date, showToast]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  const handleMarkAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    rows.forEach((r) => {
      next[r.student.id] = 'Present';
    });
    setDraftStatuses(next);
  };

  const handleSave = async () => {
    if (!selectedCourseId || rows.length === 0) return;
    setSaving(true);
    try {
      const records = rows.map((r) => ({
        studentId: r.student.id,
        status: draftStatuses[r.student.id] || 'Present',
        remarks: draftRemarks[r.student.id] || '',
      }));

      await apiFetch('/api/admin/attendance', {
        method: 'POST',
        body: JSON.stringify({ courseId: selectedCourseId, date, records }),
      });

      showToast(`Attendance saved for ${date}.`, 'success');
      await loadAttendance();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save attendance.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (courses.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
        <CalendarCheck className="w-10 h-10 text-slate-300 mx-auto mb-3" />
        <h3 className="font-display text-lg font-bold text-[#0B1F3A]">No batches available</h3>
        <p className="mt-1 text-sm text-slate-500">
          Create a course/batch and enroll students before marking attendance.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Controls Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            aria-label="Select course batch"
            className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-[#0B1F3A] focus:border-[#0B1F3A] focus:outline-none"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({c.code})
              </option>
            ))}
          </select>

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Select attendance date"
            className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-mono text-[#0B1F3A] focus:border-[#0B1F3A] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={handleMarkAllPresent}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            <CheckCheck className="w-4 h-4 text-emerald-600" />
            <span>Mark All Present</span>
          </button>

          <button
            type="button"
            disabled={saving || rows.length === 0}
            onClick={handleSave}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#14335E] disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Attendance'}</span>
          </button>
        </div>
      </div>

      {/* Previously Recorded Dates */}
      {recordedDates.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="font-medium text-slate-500">Recent sessions:</span>
          {recordedDates.slice(0, 6).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDate(d)}
              className={`px-2.5 py-1 rounded-md font-mono transition-colors cursor-pointer ${
                d === date
                  ? 'bg-[#0B1F3A] text-white font-semibold'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      )}

      {/* Register Table */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 bg-slate-100 rounded-lg" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
            No students enrolled in this batch
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Assign students to this course from Students or Courses to track their attendance.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {rows.map((row) => {
            const currentStatus = draftStatuses[row.student.id] || 'Present';
            return (
              <div
                key={row.student.id}
                className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-[#0B1F3A]">
                    {row.student.fullName}
                  </div>
                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                    {row.student.identifier} · Overall: {row.attendanceRate}% ({row.presentCount + row.lateCount}/{row.totalClasses} classes)
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="inline-flex p-1 rounded-lg bg-slate-100 gap-1 self-start">
                    {(['Present', 'Late', 'Absent'] as AttendanceStatus[]).map((st) => {
                      const active = currentStatus === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            setDraftStatuses((prev) => ({ ...prev, [row.student.id]: st }))
                          }
                          className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? st === 'Present'
                                ? 'bg-emerald-600 text-white'
                                : st === 'Late'
                                ? 'bg-amber-600 text-white'
                                : 'bg-red-600 text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    value={draftRemarks[row.student.id] || ''}
                    onChange={(e) =>
                      setDraftRemarks((prev) => ({
                        ...prev,
                        [row.student.id]: e.target.value,
                      }))
                    }
                    placeholder="Remarks (optional)"
                    className="min-h-[40px] sm:w-48 rounded-lg border border-slate-200 px-3 text-xs text-slate-800 focus:border-[#0B1F3A] focus:outline-none"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
