import { Eye, EyeOff, Lock, Phone, ShieldCheck, User as UserIcon } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { User } from '../types';
import { apiFetch, setAuthToken } from '../utils/api';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAControls';
import { useToast } from './Toast';

interface LoginScreenProps {
  onAuthenticated: (user: User) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onAuthenticated }) => {
  const { showToast } = useToast();
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [defaultAdminEmail, setDefaultAdminEmail] = useState('admin@pit.com');

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // First-run admin bootstrap state
  const [setupFullName, setSetupFullName] = useState('PIT Administrator');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');

  useEffect(() => {
    let active = true;
    apiFetch<{ needsAdminSetup: boolean; defaultAdminEmail: string }>('/api/auth/status')
      .then((res) => {
        if (!active) return;
        setNeedsAdminSetup(res.needsAdminSetup);
        setDefaultAdminEmail(res.defaultAdminEmail || 'admin@pit.com');
      })
      .catch(() => {
        // Fallback silently to standard login form
      })
      .finally(() => {
        if (active) setCheckingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      setAuthToken(res.token);
      showToast(`Welcome back, ${res.user.fullName}`, 'success');
      onAuthenticated(res.user);
    } catch (err: any) {
      const msg = err?.message || 'Unable to sign in. Please verify your credentials.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (setupPassword.length < 6) {
      setErrorMsg('Admin password must be at least 6 characters.');
      return;
    }
    if (setupPassword !== setupConfirm) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/auth/bootstrap', {
        method: 'POST',
        body: JSON.stringify({
          fullName: setupFullName.trim() || 'PIT Administrator',
          email: defaultAdminEmail,
          password: setupPassword,
        }),
      });
      setAuthToken(res.token);
      showToast('Admin account initialized. Welcome to PIT LMS.', 'success');
      onAuthenticated(res.user);
    } catch (err: any) {
      const msg = err?.message || 'Failed to initialize admin account.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white grid grid-cols-1 lg:grid-cols-12 items-stretch">
      {/* Left Architectural Showcase Panel (Desktop) */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-[#0B1F3A]">
        <img
          src="/src/assets/images/pit_campus_architecture_1797485143292.jpg"
          alt="Panda Institute of Technology modern study hall"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F3A] via-[#0B1F3A]/65 to-[#0B1F3A]/35" />
        <div className="relative z-10 flex flex-col justify-between p-12 text-white w-full">
          <BrandMark inverted />

          <div className="max-w-lg space-y-5">
            <p className="text-xs font-mono tracking-wider uppercase text-sky-300">
              Closed Academic Portal
            </p>
            <h1 className="font-display text-4xl font-bold leading-tight text-balance">
              Focused engineering and science instruction for enrolled PIT cohorts.
            </h1>
            <p className="text-base text-slate-200 leading-relaxed">
              Access batch lectures, structured weekly modules, downloadable study notes, and real-time faculty announcements from any device.
            </p>
            <div className="pt-4 border-t border-white/15 flex items-center gap-6 text-sm text-slate-300">
              <span>Role-Based Access</span>
              <span aria-hidden="true">·</span>
              <span>Progress Tracking</span>
              <span aria-hidden="true">·</span>
              <span>Installable PWA</span>
            </div>
          </div>

          <p className="text-xs text-slate-400">
            Panda Institute of Technology (PIT) · Academic Learning Management System
          </p>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="lg:col-span-6 flex flex-col justify-between bg-slate-50 lg:bg-white min-h-screen">
        {/* Top bar */}
        <header className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white lg:border-b-0">
          <div className="lg:hidden">
            <BrandMark compact />
          </div>
          <div className="hidden lg:block text-xs font-mono text-slate-500">
            PIT Student &amp; Admin Portal
          </div>
          <PWAInstallButton />
        </header>

        <main className="flex-1 flex items-center justify-center px-5 py-8 sm:px-10">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs lg:border-0 lg:shadow-none lg:p-0">
            {checkingStatus ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-7 bg-slate-200 rounded w-2/3" />
                <div className="h-4 bg-slate-100 rounded w-full" />
                <div className="h-11 bg-slate-100 rounded-lg w-full mt-6" />
                <div className="h-11 bg-slate-100 rounded-lg w-full" />
              </div>
            ) : needsAdminSetup ? (
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B1F3A] mb-3">
                  <ShieldCheck className="w-4 h-4 text-sky-600" />
                  <span>First-Time Institute Setup</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-[#0B1F3A] text-balance">
                  Activate PIT Administrator Account
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Set the initial administrator password for{' '}
                  <span className="font-mono font-medium text-[#0B1F3A]">{defaultAdminEmail}</span> to
                  unlock student enrollment and curriculum publishing.
                </p>

                {errorMsg && (
                  <div
                    role="alert"
                    className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                  >
                    {errorMsg}
                  </div>
                )}

                <form onSubmit={handleAdminSetup} className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="setup-name"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Administrator Name
                    </label>
                    <input
                      id="setup-name"
                      type="text"
                      value={setupFullName}
                      onChange={(e) => setSetupFullName(e.target.value)}
                      required
                      className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="setup-password"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Choose Admin Password
                    </label>
                    <div className="relative">
                      <input
                        id="setup-password"
                        type={showPassword ? 'text' : 'password'}
                        value={setupPassword}
                        onChange={(e) => setSetupPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        required
                        minLength={6}
                        className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white pl-3.5 pr-11 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="setup-confirm"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="setup-confirm"
                      type={showPassword ? 'text' : 'password'}
                      value={setupConfirm}
                      onChange={(e) => setSetupConfirm(e.target.value)}
                      placeholder="Re-enter admin password"
                      required
                      minLength={6}
                      className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[48px] rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#14335E] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {submitting ? 'Activating Account...' : 'Activate & Enter Admin Dashboard'}
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => {
                    setNeedsAdminSetup(false);
                    setErrorMsg('');
                  }}
                  className="mt-4 w-full text-center text-xs font-medium text-slate-500 hover:text-[#0B1F3A]"
                >
                  Already configured? Switch to Sign In
                </button>
              </div>
            ) : (
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] text-balance">
                  Sign in to PIT LMS
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Enter your institute-issued email or phone ID and password.
                </p>

                {errorMsg && (
                  <div
                    role="alert"
                    className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                  >
                    {errorMsg}
                  </div>
                )}

                <form onSubmit={handleLogin} className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="login-identifier"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Email / Username / Phone
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-identifier"
                        type="text"
                        autoComplete="username"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="e.g. admin@pit.com or student phone/email"
                        required
                        className="w-full min-h-[46px] rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        required
                        className="w-full min-h-[46px] rounded-lg border border-slate-300 bg-white pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[48px] rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#14335E] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {submitting ? 'Signing In...' : 'Sign In'}
                  </button>
                </form>

                <div className="mt-6 pt-5 border-t border-slate-200 flex items-start gap-2.5 text-sm text-slate-600">
                  <Phone className="w-4 h-4 text-[#0B1F3A] shrink-0 mt-0.5" />
                  <p>
                    Forgot password? Contact PIT Admin (
                    <a
                      href="tel:+918926136018"
                      className="font-semibold text-[#0B1F3A] hover:underline whitespace-nowrap"
                    >
                      +91 89261 36018
                    </a>
                    )
                  </p>
                </div>
              </div>
            )}
          </div>
        </main>

        <footer className="px-6 py-4 text-center lg:text-left text-xs text-slate-500 border-t border-slate-200 lg:border-t-0">
          Closed portal · Accounts are provisioned exclusively by PIT Administration.
        </footer>
      </div>
    </div>
  );
};
