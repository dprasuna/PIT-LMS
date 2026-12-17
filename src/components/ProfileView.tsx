import { Award, KeyRound, LogOut, Shield, User as UserIcon } from 'lucide-react';
import React, { useState } from 'react';
import type { Certificate, Course, User } from '../types';
import { apiFetch } from '../utils/api';
import { CertificateModal } from './CertificateModal';
import { PWAInstallButton } from './PWAControls';
import { useToast } from './Toast';

interface ProfileViewProps {
  user: User;
  assignedCourses?: Course[];
  certificates?: Certificate[];
  onLogout: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  assignedCourses = [],
  certificates = [],
  onLogout,
}) => {
  const { showToast } = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [activeCertificate, setActiveCertificate] = useState<Certificate | null>(null);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }

    setSaving(true);
    try {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not update password.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Identity Card */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#0B1F3A] text-white flex items-center justify-center shrink-0">
              <UserIcon className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#0B1F3A] truncate">
                {user.fullName}
              </h2>
              <p className="text-sm text-slate-500 truncate">
                {user.designation || (user.role === 'admin' ? 'Administrator' : 'Student')} ·{' '}
                {user.identifier}
              </p>
            </div>
          </div>

          <dl className="divide-y divide-slate-100 text-sm">
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-500">Login ID</dt>
              <dd className="font-mono text-slate-900">{user.identifier}</dd>
            </div>
            {user.email && (
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-slate-500">Email</dt>
                <dd className="text-slate-900">{user.email}</dd>
              </div>
            )}
            {user.phone && (
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-slate-500">Phone</dt>
                <dd className="font-mono text-slate-900">{user.phone}</dd>
              </div>
            )}
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-500">Session Security</dt>
              <dd className="inline-flex items-center gap-1.5 text-slate-900 font-medium">
                <Shield className="w-4 h-4 text-sky-600" />
                {user.singleActiveSession ? 'Single Active Device' : 'Standard'}
              </dd>
            </div>
          </dl>

          {user.role === 'student' && (
            <div className="pt-2">
              <h3 className="text-xs font-semibold text-slate-500 mb-2">Assigned Batches / Courses</h3>
              {assignedCourses.length === 0 ? (
                <p className="text-sm text-slate-500">No batches assigned yet.</p>
              ) : (
                <ul className="space-y-2">
                  {assignedCourses.map((c) => (
                    <li
                      key={c.id}
                      className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm flex items-center justify-between gap-2"
                    >
                      <span className="font-medium text-[#0B1F3A]">{c.title}</span>
                      <span className="text-xs font-mono text-slate-500">{c.code}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <PWAInstallButton />
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm font-semibold hover:bg-red-100 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out</span>
            </button>
          </div>
        </div>

        {/* Right Column: Certificates + Change Password */}
        <div className="lg:col-span-7 space-y-6">
          {user.role === 'student' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <Award className="w-5 h-5 text-[#0B1F3A]" />
                  <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
                    My Earned Certificates
                  </h3>
                </div>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {certificates.length} issued
                </span>
              </div>

              {certificates.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Complete 100% of a course’s published lectures to automatically receive your verified PIT Completion Certificate.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {certificates.map((cert) => (
                    <div
                      key={cert.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-sm text-[#0B1F3A]">{cert.courseTitle}</p>
                        <p className="text-xs font-mono text-slate-500">
                          {cert.certificateNumber} · Issued{' '}
                          {new Date(cert.issuedAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveCertificate(cert)}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#14335E] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Award className="w-4 h-4 text-sky-300" />
                        <span>View / Print</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center gap-2.5 mb-1">
              <KeyRound className="w-5 h-5 text-[#0B1F3A]" />
              <h3 className="font-display text-lg font-bold text-[#0B1F3A]">Change Password</h3>
            </div>
            <p className="text-sm text-slate-500 mb-5">
              Update your PIT LMS password regularly to keep your account secure.
            </p>

            <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Current Password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  New Password
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Minimum 6 characters"
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] px-5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#14335E] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {saving ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      </div>

      {activeCertificate && (
        <CertificateModal
          certificate={activeCertificate}
          onClose={() => setActiveCertificate(null)}
        />
      )}
    </div>
  );
};
