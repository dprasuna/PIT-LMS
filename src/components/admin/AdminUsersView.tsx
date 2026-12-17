import {
  CheckCircle2,
  Edit3,
  KeyRound,
  Plus,
  Search,
  Shield,
  Slash,
  Trash2,
  UserCog,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import type { Course, User, UserRole } from '../../types';
import { apiFetch } from '../../utils/api';
import { useToast } from '../Toast';

interface AdminUsersViewProps {
  currentUserId: string;
  courses: Course[];
  onDataChanged: () => void;
}

export const AdminUsersView: React.FC<AdminUsersViewProps> = ({
  currentUserId,
  courses,
  onDataChanged,
}) => {
  const { showToast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'student'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<User | null>(null);

  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('admin');
  const [designation, setDesignation] = useState('Faculty / Coordinator');
  const [password, setPassword] = useState('');
  const [assignedCourseIds, setAssignedCourseIds] = useState<string[]>([]);
  const [singleActiveSession, setSingleActiveSession] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (roleFilter !== 'all') params.set('role', roleFilter);
      const res = await apiFetch<{ users: User[] }>(`/api/admin/users?${params.toString()}`);
      setUsers(res.users);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load institute users.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, showToast]);

  useEffect(() => {
    const t = setTimeout(loadUsers, 150);
    return () => clearTimeout(t);
  }, [loadUsers]);

  const openCreateModal = () => {
    setEditingUser(null);
    setFullName('');
    setIdentifier('');
    setEmail('');
    setPhone('');
    setRole('admin');
    setDesignation('Faculty / Instructor');
    setPassword('');
    setAssignedCourseIds([]);
    setSingleActiveSession(false);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (u: User) => {
    setEditingUser(u);
    setFullName(u.fullName);
    setIdentifier(u.identifier);
    setEmail(u.email);
    setPhone(u.phone);
    setRole(u.role);
    setDesignation(u.designation || (u.role === 'admin' ? 'Administrator' : 'Student'));
    setPassword('');
    setAssignedCourseIds(u.assignedCourseIds || []);
    setSingleActiveSession(u.singleActiveSession);
    setIsActive(u.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        identifier: identifier.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role,
        designation: designation.trim(),
        assignedCourseIds: role === 'student' ? assignedCourseIds : [],
        singleActiveSession,
        isActive,
        ...(editingUser
          ? password
            ? { newPassword: password }
            : {}
          : { password }),
      };

      if (editingUser) {
        await apiFetch(`/api/admin/users/${editingUser.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast(`Updated user ${fullName.trim()}`, 'success');
      } else {
        await apiFetch('/api/admin/users', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast(`Created account for ${fullName.trim()}`, 'success');
      }
      setModalOpen(false);
      await loadUsers();
      onDataChanged();
    } catch (err: any) {
      showToast(err?.message || 'Unable to save user.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (u: User) => {
    try {
      await apiFetch(`/api/admin/users/${u.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      showToast(`${u.fullName} is now ${!u.isActive ? 'active' : 'deactivated'}.`, 'success');
      await loadUsers();
      onDataChanged();
    } catch (err: any) {
      showToast(err?.message || 'Failed to update status.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await apiFetch(`/api/admin/users/${confirmDelete.id}`, { method: 'DELETE' });
      showToast(`Deleted user ${confirmDelete.fullName}`, 'success');
      setConfirmDelete(null);
      await loadUsers();
      onDataChanged();
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete user.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, role, email, or phone..."
              className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
            />
          </div>

          <div className="inline-flex p-1 rounded-lg bg-slate-100 gap-1 self-start">
            {(
              [
                { id: 'all', label: 'All Users' },
                { id: 'admin', label: 'Admins & Faculty' },
                { id: 'student', label: 'Students' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoleFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  roleFilter === tab.id
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#14335E] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Institute User</span>
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 bg-slate-100 rounded-lg" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <UserCog className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-[#0B1F3A]">No users found</h3>
          <p className="mt-1 text-sm text-slate-500">
            Add administrators, faculty coordinators, or student accounts here.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                  <th className="py-3.5 px-5">Name &amp; Designation</th>
                  <th className="py-3.5 px-4">Login ID</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Access</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {users.map((u) => {
                  const isSelf = u.id === currentUserId;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-[#0B1F3A]">
                          {u.fullName} {isSelf ? '(You)' : ''}
                        </div>
                        <div className="text-xs text-slate-500">{u.designation}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700">
                        {u.identifier}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-slate-700 capitalize">
                        <span className="inline-flex items-center gap-1.5">
                          <Shield className="w-3.5 h-3.5 text-sky-600" />
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => handleToggleActive(u)}
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                            u.isActive ? 'text-emerald-700' : 'text-red-700'
                          } ${isSelf ? 'opacity-60 cursor-default' : 'cursor-pointer'}`}
                        >
                          {u.isActive ? (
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
                            onClick={() => openEditModal(u)}
                            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A] cursor-pointer"
                            aria-label={`Edit ${u.fullName}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(u)}
                              className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                              aria-label={`Delete ${u.fullName}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit User Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
                {editingUser ? 'Edit Institute User' : 'Add Institute User'}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Account Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => {
                      const next = e.target.value as UserRole;
                      setRole(next);
                      if (next === 'admin' && designation === 'Student') {
                        setDesignation('Faculty / Instructor');
                      } else if (next === 'student' && designation !== 'Student') {
                        setDesignation('Student');
                      }
                    }}
                    disabled={editingUser?.id === currentUserId}
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                  >
                    <option value="admin">Admin / Institute Staff</option>
                    <option value="student">Student</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Designation / Title
                  </label>
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="e.g. Faculty, Coordinator"
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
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
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1">
                  <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                  {editingUser ? 'Reset Password (optional)' : 'Initial Password *'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={editingUser ? 'Leave blank to keep current password' : 'Minimum 6 characters'}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              {role === 'student' && courses.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Assigned Batches
                  </label>
                  <div className="space-y-1.5 max-h-32 overflow-y-auto rounded-lg border border-slate-200 p-3">
                    {courses.map((c) => (
                      <label
                        key={c.id}
                        className="flex items-center gap-2.5 text-sm text-slate-800 cursor-pointer py-0.5"
                      >
                        <input
                          type="checkbox"
                          checked={assignedCourseIds.includes(c.id)}
                          onChange={() =>
                            setAssignedCourseIds((prev) =>
                              prev.includes(c.id)
                                ? prev.filter((id) => id !== c.id)
                                : [...prev, c.id]
                            )
                          }
                          className="w-4 h-4 accent-[#0B1F3A]"
                        />
                        <span className="truncate">{c.title}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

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
                    disabled={editingUser?.id === currentUserId}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="w-4 h-4 accent-[#0B1F3A]"
                  />
                  <span>Account Active</span>
                </label>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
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
                  {saving ? 'Saving...' : editingUser ? 'Save Changes' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4">
            <h3 className="font-display text-lg font-bold text-[#0B1F3A]">Delete User Account?</h3>
            <p className="text-sm text-slate-600">
              Remove <strong>{confirmDelete.fullName}</strong> ({confirmDelete.identifier})?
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
