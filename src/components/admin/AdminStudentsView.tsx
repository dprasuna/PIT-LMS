import {
  CheckCircle2,
  Edit3,
  KeyRound,
  Plus,
  Search,
  Shield,
  Slash,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import type { Course, User } from '../../types';
import { apiFetch } from '../../utils/api';
import { useToast } from '../Toast';

interface AdminStudentsViewProps {
  courses: Course[];
  onDataChanged: () => void;
}

export const AdminStudentsView: React.FC<AdminStudentsViewProps> = ({
  courses,
  onDataChanged,
}) => {
  const { showToast } = useToast();
  const [students, setStudents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCourseId, setFilterCourseId] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<User | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<User | null>(null);

  // Form state
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [assignedCourseIds, setAssignedCourseIds] = useState<string[]>([]);
  const [singleActiveSession, setSingleActiveSession] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (filterCourseId !== 'all') params.set('courseId', filterCourseId);
      const res = await apiFetch<{ students: User[] }>(
        `/api/admin/students?${params.toString()}`
      );
      setStudents(res.students);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load students.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, filterCourseId, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadStudents();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadStudents]);

  const openCreateModal = () => {
    setEditingStudent(null);
    setFullName('');
    setIdentifier('');
    setEmail('');
    setPhone('');
    setPassword('');
    setAssignedCourseIds(courses.length > 0 ? [courses[0].id] : []);
    setSingleActiveSession(true);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (student: User) => {
    setEditingStudent(student);
    setFullName(student.fullName);
    setIdentifier(student.identifier);
    setEmail(student.email);
    setPhone(student.phone);
    setPassword('');
    setAssignedCourseIds(student.assignedCourseIds || []);
    setSingleActiveSession(student.singleActiveSession);
    setIsActive(student.isActive);
    setModalOpen(true);
  };

  const toggleCourseSelection = (cid: string) => {
    setAssignedCourseIds((prev) =>
      prev.includes(cid) ? prev.filter((id) => id !== cid) : [...prev, cid]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingStudent) {
        await apiFetch(`/api/admin/students/${editingStudent.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            fullName: fullName.trim(),
            identifier: identifier.trim(),
            email: email.trim(),
            phone: phone.trim(),
            newPassword: password || undefined,
            assignedCourseIds,
            singleActiveSession,
            isActive,
          }),
        });
        showToast(`Updated ${fullName.trim()}`, 'success');
      } else {
        await apiFetch('/api/admin/students', {
          method: 'POST',
          body: JSON.stringify({
            fullName: fullName.trim(),
            identifier: identifier.trim(),
            email: email.trim(),
            phone: phone.trim(),
            password,
            assignedCourseIds,
            singleActiveSession,
            isActive,
          }),
        });
        showToast(`Created student account for ${fullName.trim()}`, 'success');
      }
      setModalOpen(false);
      await loadStudents();
      onDataChanged();
    } catch (err: any) {
      showToast(err?.message || 'Unable to save student.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (student: User) => {
    try {
      await apiFetch(`/api/admin/students/${student.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !student.isActive }),
      });
      showToast(
        `${student.fullName} is now ${!student.isActive ? 'active' : 'deactivated'}.`,
        'success'
      );
      await loadStudents();
      onDataChanged();
    } catch (err: any) {
      showToast(err?.message || 'Failed to update access status.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await apiFetch(`/api/admin/students/${confirmDelete.id}`, { method: 'DELETE' });
      showToast(`Deleted student ${confirmDelete.fullName}`, 'success');
      setConfirmDelete(null);
      await loadStudents();
      onDataChanged();
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete student.', 'error');
    }
  };

  const courseNameMap = new Map(courses.map((c) => [c.id, c.title]));

  return (
    <div className="space-y-5">
      {/* Search, Batch Filter & Create CTA */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, or phone..."
              className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15"
            />
          </div>

          <select
            value={filterCourseId}
            onChange={(e) => setFilterCourseId(e.target.value)}
            aria-label="Filter students by batch"
            className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15"
          >
            <option value="all">All Batches / Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#14335E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Student</span>
        </button>
      </div>

      {/* Student Directory */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-12 bg-slate-100 rounded-lg" />
          ))}
        </div>
      ) : students.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-[#0B1F3A]">No students found</h3>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            {search || filterCourseId !== 'all'
              ? 'No enrolled students match your current search or batch filter.'
              : 'Create your first student account and assign them to an institute batch.'}
          </p>
          {!search && filterCourseId === 'all' && (
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#14335E]"
            >
              <Plus className="w-4 h-4" />
              Create First Student
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                  <th className="py-3.5 px-5">Student</th>
                  <th className="py-3.5 px-4">Login ID &amp; Contact</th>
                  <th className="py-3.5 px-4">Assigned Batches</th>
                  <th className="py-3.5 px-4">Session Lock</th>
                  <th className="py-3.5 px-4">Access</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {students.map((s) => {
                  const batchNames = s.assignedCourseIds
                    .map((id) => courseNameMap.get(id))
                    .filter(Boolean);

                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5 font-semibold text-[#0B1F3A]">
                        {s.fullName}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-xs text-slate-900">{s.identifier}</div>
                        {s.phone && s.phone !== s.identifier && (
                          <div className="text-xs text-slate-500 font-mono">{s.phone}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 max-w-xs">
                        {batchNames.length > 0 ? (
                          <span>{batchNames.join(' · ')}</span>
                        ) : (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Shield className="w-3.5 h-3.5 text-slate-400" />
                          {s.singleActiveSession ? 'Single Device' : 'Multi-Device'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(s)}
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                            s.isActive ? 'text-emerald-700' : 'text-red-700'
                          }`}
                          title="Click to toggle access"
                        >
                          {s.isActive ? (
                            <>
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Active</span>
                            </>
                          ) : (
                            <>
                              <Slash className="w-4 h-4" />
                              <span>Inactive</span>
                            </>
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(s)}
                            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A] cursor-pointer"
                            title="Edit details & reset password"
                            aria-label={`Edit ${s.fullName}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(s)}
                            className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                            title="Delete student"
                            aria-label={`Delete ${s.fullName}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="lg:hidden space-y-3">
            {students.map((s) => {
              const batchNames = s.assignedCourseIds
                .map((id) => courseNameMap.get(id))
                .filter(Boolean);

              return (
                <div
                  key={s.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-[#0B1F3A] truncate">
                        {s.fullName}
                      </h3>
                      <p className="text-xs font-mono text-slate-500 truncate">{s.identifier}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(s)}
                      className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 min-h-[36px] px-2 ${
                        s.isActive ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {s.isActive ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Active</span>
                        </>
                      ) : (
                        <>
                          <Slash className="w-4 h-4" />
                          <span>Inactive</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-xs text-slate-600">
                    Batches: {batchNames.length > 0 ? batchNames.join(' · ') : 'Unassigned'}
                  </p>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">
                      {s.singleActiveSession ? 'Single Device Lock' : 'Multi-Device'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(s)}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B1F3A]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(s)}
                        className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-lg border border-red-200 text-red-700"
                        aria-label={`Delete ${s.fullName}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Create / Edit Student Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
                {editingStudent ? 'Edit Student & Access' : 'Create Student Account'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Ananya Sharma"
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Login ID (Email or Phone) *
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. ananya@pit.com or 9876543210"
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Phone (Optional)
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98..."
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1">
                  <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                  {editingStudent ? 'Reset Password (leave blank to keep current)' : 'Initial Password *'}
                </label>
                <input
                  type="password"
                  required={!editingStudent}
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={editingStudent ? 'Enter new password to reset' : 'Minimum 6 characters'}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Assigned Courses / Batches
                </label>
                {courses.length === 0 ? (
                  <p className="text-xs text-slate-500">Create a course first to assign students.</p>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto rounded-lg border border-slate-200 p-3">
                    {courses.map((c) => {
                      const checked = assignedCourseIds.includes(c.id);
                      return (
                        <label
                          key={c.id}
                          className="flex items-center gap-2.5 text-sm text-slate-800 cursor-pointer py-1"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCourseSelection(c.id)}
                            className="w-4 h-4 accent-[#0B1F3A]"
                          />
                          <span className="flex-1 truncate">{c.title}</span>
                          <span className="text-xs font-mono text-slate-400">{c.code}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 p-3 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={singleActiveSession}
                    onChange={(e) => setSingleActiveSession(e.target.checked)}
                    className="w-4 h-4 accent-[#0B1F3A]"
                  />
                  <span>Single Active Session</span>
                </label>

                <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 p-3 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="w-4 h-4 accent-[#0B1F3A]"
                  />
                  <span>Account Active</span>
                </label>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] px-5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#14335E] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingStudent ? 'Save Changes' : 'Create Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4">
            <h3 className="font-display text-lg font-bold text-[#0B1F3A]">Delete Student Account?</h3>
            <p className="text-sm text-slate-600">
              Permanently remove <strong>{confirmDelete.fullName}</strong> ({confirmDelete.identifier}) and all of their lesson progress?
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
