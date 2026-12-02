'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Lock,
  User,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  Sparkles,
  Grid3X3,
  FileBarChart,
  CheckCircle2,
  Shield,
  GraduationCap,
} from 'lucide-react';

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
    } catch {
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
    <div className="relative min-h-screen bg-[#050811] text-slate-100 flex items-center justify-center p-4 overflow-hidden">
      {/* Ambient Colorful Dark Mesh Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-36 -left-36 w-[500px] h-[500px] rounded-full bg-cyan-500/20 blur-[120px] animate-pulse-slow" />
        <div className="absolute -bottom-36 -right-36 w-[520px] h-[520px] rounded-full bg-violet-600/20 blur-[120px] animate-pulse-slow" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full bg-emerald-500/10 blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left Feature Showcase Panel */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between p-8 rounded-2xl bg-slate-900/50 backdrop-blur-xl border border-slate-800/80 shadow-2xl space-y-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-xs font-semibold mb-5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Enterprise Campus Edition &bull; SRS v1.1</span>
            </div>

            <div className="flex items-center gap-3.5 mb-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 via-teal-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/25">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-white">
                  Hostel <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-violet-400">MS Pro</span>
                </h1>
                <p className="text-xs text-slate-400">Dormitory & Resident Command Center</p>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              Manage campus housing, concurrency-locked bed allocations, fee collections, leave approvals, and governance audits from a unified dark command center.
            </p>
          </div>

          {/* Colorful Capabilities Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/5 border border-emerald-500/30">
              <Grid3X3 className="w-5 h-5 text-emerald-400 mb-2" />
              <p className="text-xs font-bold text-white">Visual Bed Matrix</p>
              <p className="text-[11px] text-slate-400 mt-0.5">4-color live occupancy map across wings</p>
            </div>

            <div className="p-3.5 rounded-xl bg-gradient-to-br from-cyan-500/15 to-blue-500/5 border border-cyan-500/30">
              <CheckCircle2 className="w-5 h-5 text-cyan-400 mb-2" />
              <p className="text-xs font-bold text-white">Race-Lock Engine</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Zero double-booking via DB unique lock</p>
            </div>

            <div className="p-3.5 rounded-xl bg-gradient-to-br from-violet-500/15 to-fuchsia-500/5 border border-violet-500/30">
              <Shield className="w-5 h-5 text-violet-400 mb-2" />
              <p className="text-xs font-bold text-white">3-Role RBAC Guard</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Strict Admin, Warden & Student portals</p>
            </div>

            <div className="p-3.5 rounded-xl bg-gradient-to-br from-amber-500/15 to-orange-500/5 border border-amber-500/30">
              <FileBarChart className="w-5 h-5 text-amber-400 mb-2" />
              <p className="text-xs font-bold text-white">10 Executive Reports</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Instant analytics & CSV data exports</p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-800/80 text-[11px] text-slate-400">
            <span>Normalized 3NF SQLite + Prisma</span>
            <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              System Online
            </span>
          </div>
        </div>

        {/* Right Glassmorphic Login Form Card */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto">
          <div className="rounded-2xl bg-[#0b1121]/90 backdrop-blur-2xl border border-slate-800 shadow-[0_20px_60px_-15px_rgba(6,182,212,0.22)] overflow-hidden">
            {/* Vibrant Gradient Top Accent Bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-cyan-400 via-violet-500 to-emerald-400" />

            {/* Mobile/Compact Header */}
            <div className="px-8 pt-7 pb-5 border-b border-slate-800/80 text-center">
              <div className="lg:hidden inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 mb-3 shadow-lg shadow-cyan-500/25">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-xl font-bold tracking-tight text-white">Sign In to Portal</h2>
              <p className="text-slate-400 text-xs mt-1">
                Enter your assigned username, Student ID, or email
              </p>
            </div>

            <div className="p-8 pt-6">
              {error && (
                <div className="mb-5 p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
                  <div>
                    <span className="font-bold block text-rose-300">
                      {error.code ? `[${error.code}]` : 'Authentication Error'}
                    </span>
                    <span className="mt-0.5 block">{error.message}</span>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    Username / Student ID / Email
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-cyan-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="e.g. admin, warden1, student1"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-slate-900/90 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 transition"
                      disabled={loading}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-violet-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-900/90 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-400 transition"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-cyan-300 transition"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 py-3 px-4 bg-gradient-to-r from-cyan-500 via-teal-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-semibold text-sm rounded-xl shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2 transition disabled:opacity-50"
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

              {/* Vibrant 1-Click Demo Credentials */}
              <div className="mt-6 pt-5 border-t border-slate-800/80">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300 uppercase tracking-wider mb-3">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>1-Click Evaluation Role Switcher</span>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('admin', 'Admin@123')}
                    className="group p-2.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/35 hover:border-violet-400 text-left transition"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <Shield className="w-3.5 h-3.5 text-violet-400" />
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-violet-500/30 text-violet-200">
                        SYS
                      </span>
                    </div>
                    <span className="block text-xs font-bold text-white">Admin</span>
                    <span className="block text-[10px] font-mono text-violet-300 mt-0.5">admin</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('warden1', 'Warden@123')}
                    className="group p-2.5 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/35 hover:border-teal-400 text-left transition"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <Building2 className="w-3.5 h-3.5 text-teal-400" />
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-teal-500/30 text-teal-200">
                        STAFF
                      </span>
                    </div>
                    <span className="block text-xs font-bold text-white">Warden</span>
                    <span className="block text-[10px] font-mono text-teal-300 mt-0.5">warden1</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('student1', 'Student@123')}
                    className="group p-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 hover:border-cyan-400 text-left transition"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <GraduationCap className="w-3.5 h-3.5 text-cyan-400" />
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-cyan-500/30 text-cyan-200">
                        USER
                      </span>
                    </div>
                    <span className="block text-xs font-bold text-white">Resident</span>
                    <span className="block text-[10px] font-mono text-cyan-300 mt-0.5">student1</span>
                  </button>
                </div>

                <p className="text-[11px] text-slate-500 mt-2.5 text-center">
                  Click any role card to fill credentials, then click Sign In.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
