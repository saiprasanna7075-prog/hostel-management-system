'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Lock, User, Eye, EyeOff, ShieldCheck, AlertCircle, ArrowRight } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ code?: string; message?: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Client-side quick check
    if (!username.trim()) {
      setError({ code: 'ERR_MANDATORY', message: 'Username is mandatory and cannot be empty' });
      return;
    }
    if (!password.trim()) {
      setError({ code: 'ERR_MANDATORY', message: 'Password is mandatory and cannot be empty' });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError({
          code: data.code || 'ERR_INVALID',
          message: data.message || 'Login failed. Please check your credentials.',
        });
      } else {
        router.push('/dashboard');
        router.refresh();
      }
    } catch (err) {
      setError({ message: 'Network error connecting to the server' });
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
        {/* Header Branding */}
        <div className="bg-slate-900 px-8 py-6 text-white text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-teal-600 mb-3 shadow-inner">
            <Building2 className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Hostel Management System</h1>
          <p className="text-slate-400 text-xs mt-1">Centralized Administrative & Resident Portal</p>
        </div>

        {/* Login Form */}
        <div className="p-8">
          {error && (
            <div className="mb-5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-rose-600" />
              <div>
                <span className="font-semibold block">{error.code ? `[${error.code}]` : 'Authentication Error'}</span>
                <span>{error.message}</span>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                Username / Student ID
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. admin, warden1, student1"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent transition"
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent transition"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white font-medium text-sm rounded-lg shadow-sm flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              {loading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <span>Sign In to Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Switcher for Evaluation */}
          <div className="mt-6 pt-5 border-t border-slate-200">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2.5">
              <ShieldCheck className="w-4 h-4 text-teal-600" />
              <span>Demo Role Evaluation Credentials</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin('admin', 'Admin@123')}
                className="py-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs rounded border border-slate-300 font-medium transition text-center"
              >
                Admin
                <span className="block text-[10px] text-slate-500 font-normal">admin</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('warden1', 'Warden@123')}
                className="py-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs rounded border border-slate-300 font-medium transition text-center"
              >
                Warden
                <span className="block text-[10px] text-slate-500 font-normal">warden1</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('student1', 'Student@123')}
                className="py-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs rounded border border-slate-300 font-medium transition text-center"
              >
                Resident
                <span className="block text-[10px] text-slate-500 font-normal">student1</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-2 text-center">
              Click any role above to pre-fill verified academic demo accounts.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 text-center text-xs text-slate-500">
        Academic Software Engineering Evaluation Build &bull; SRS v1.1
      </div>
    </div>
  );
}
