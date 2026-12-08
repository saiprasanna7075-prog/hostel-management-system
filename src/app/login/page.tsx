'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  Mail,
  KeyRound,
  GraduationCap,
  Shield,
} from 'lucide-react';

type SelectedPortalRole = 'ADMIN' | 'WARDEN' | 'RESIDENT';

export default function LoginPage() {
  const router = useRouter();

  // Stage 1: 3D Welcome Board -> Stage 2: 3-Role Portal (ADMIN / WARDEN / STUDENT)
  const [enteredPortal, setEnteredPortal] = useState(false);
  const [selectedRole, setSelectedRole] = useState<SelectedPortalRole>('RESIDENT');
  const [studentMode, setStudentMode] = useState<'signin' | 'activate'>('signin');

  // 3D Mouse Tilt State
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 });

  // Sign-In Form State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Student Activation Form State
  const [rollNumber, setRollNumber] = useState('');
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showActivatePassword, setShowActivatePassword] = useState(false);
  const [activating, setActivating] = useState(false);

  // Feedback
  const [error, setError] = useState<{ code?: string; message?: string } | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleBoardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rotateX: (0.5 - y) * 14,
      rotateY: (x - 0.5) * 14,
      glowX: x * 100,
      glowY: y * 100,
    });
  };

  const resetBoardTilt = () => {
    setTilt({ rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 });
  };

  const handleRoleSwitch = (role: SelectedPortalRole) => {
    setSelectedRole(role);
    setError(null);
    setSuccessMsg(null);
    if (role !== 'RESIDENT') {
      setStudentMode('signin');
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!username.trim()) {
      setError({
        code: 'ERR_MANDATORY',
        message: selectedRole === 'RESIDENT' ? 'Roll Number is required' : 'Username is required',
      });
      return;
    }
    if (!password.trim()) {
      setError({ code: 'ERR_MANDATORY', message: 'Password is required' });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          password,
          expectedRole: selectedRole,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError({
          code: data.code || 'ERR_INVALID',
          message: data.message || 'Sign in failed. Please check your credentials.',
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

  const handleActivateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!rollNumber.trim()) {
      setError({ code: 'ERR_MANDATORY', message: 'Roll Number is required' });
      return;
    }
    if (!email.trim()) {
      setError({ code: 'ERR_MANDATORY', message: 'Registered Email address is required' });
      return;
    }
    if (newPassword.length < 6) {
      setError({ code: 'ERR_VALIDATION', message: 'Password must be at least 6 characters long' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setError({ code: 'ERR_VALIDATION', message: 'Password and confirmation do not match' });
      return;
    }

    setActivating(true);
    try {
      const res = await fetch('/api/auth/activate-student', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rollNumber: rollNumber.trim(),
          email: email.trim(),
          password: newPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError({
          code: data.code || 'ERR_ACTIVATION',
          message: data.message || 'Could not create student password.',
        });
      } else {
        const assignedUsername = data.username || rollNumber.trim();
        setSuccessMsg(
          `Password created! Sign in now with Roll Number (Username): ${assignedUsername}`
        );
        setUsername(assignedUsername);
        setPassword('');
        setRollNumber('');
        setEmail('');
        setNewPassword('');
        setConfirmPassword('');
        setStudentMode('signin');
      }
    } catch {
      setError({ message: 'Network error connecting to the server' });
    } finally {
      setActivating(false);
    }
  };

  const roleButtonMeta = [
    {
      id: 'ADMIN' as SelectedPortalRole,
      label: 'ADMIN',
      sub: 'Full Control',
      icon: Shield,
      activeClass: 'bg-gradient-to-br from-violet-600/35 to-purple-700/25 border-violet-400 text-white shadow-[0_0_20px_-6px_rgba(139,92,246,0.7)]',
      iconColor: 'text-violet-400',
    },
    {
      id: 'WARDEN' as SelectedPortalRole,
      label: 'WARDEN',
      sub: 'Staff Operations',
      icon: Building2,
      activeClass: 'bg-gradient-to-br from-teal-500/35 to-emerald-600/25 border-teal-400 text-white shadow-[0_0_20px_-6px_rgba(20,184,166,0.7)]',
      iconColor: 'text-teal-400',
    },
    {
      id: 'RESIDENT' as SelectedPortalRole,
      label: 'STUDENT',
      sub: 'Roll No. Portal',
      icon: GraduationCap,
      activeClass: 'bg-gradient-to-br from-cyan-500/35 to-blue-600/25 border-cyan-400 text-white shadow-[0_0_20px_-6px_rgba(6,182,212,0.7)]',
      iconColor: 'text-cyan-400',
    },
  ];

  return (
    <div className="relative min-h-screen bg-[#050811] text-slate-100 flex items-center justify-center p-4 overflow-hidden">
      {/* Ambient Colorful Dark Mesh Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[540px] h-[540px] rounded-full bg-cyan-500/20 blur-[130px] animate-pulse-slow" />
        <div className="absolute -bottom-40 -right-40 w-[540px] h-[540px] rounded-full bg-violet-600/20 blur-[130px] animate-pulse-slow" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[460px] h-[460px] rounded-full bg-emerald-500/10 blur-[140px]" />
      </div>

      {/* ===================================================================== */}
      {/* STAGE 1: INTERACTIVE 3D WELCOME BOARD                                 */}
      {/* ===================================================================== */}
      {!enteredPortal ? (
        <div
          className="relative z-10 w-full max-w-2xl"
          style={{ perspective: '1200px' }}
          onMouseMove={handleBoardMouseMove}
          onMouseLeave={resetBoardTilt}
        >
          <div
            className="relative rounded-3xl bg-gradient-to-br from-[#0c1428]/95 via-[#0a1020]/95 to-[#140e2b]/95 backdrop-blur-2xl border border-cyan-400/30 shadow-[0_30px_90px_-20px_rgba(6,182,212,0.35),0_0_50px_-15px_rgba(139,92,246,0.3)] p-8 sm:p-12 text-center transition-transform duration-200 ease-out"
            style={{
              transform: `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
              transformStyle: 'preserve-3d',
            }}
          >
            {/* Dynamic 3D Specular Light Sheen */}
            <div
              className="pointer-events-none absolute inset-0 rounded-3xl opacity-50 transition-opacity duration-300"
              style={{
                background: `radial-gradient(circle at ${tilt.glowX}% ${tilt.glowY}%, rgba(56, 189, 248, 0.16), transparent 60%)`,
              }}
            />

            {/* Top Glowing 3D Gradient Edge */}
            <div className="absolute inset-x-10 top-0 h-1 rounded-b-full bg-gradient-to-r from-cyan-400 via-violet-500 to-emerald-400" />

            {/* Floating 3D Emblem */}
            <div
              className="relative mx-auto mb-7 w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-500 via-teal-500 to-indigo-600 p-[2px] shadow-[0_20px_40px_-10px_rgba(6,182,212,0.55)]"
              style={{ transform: 'translateZ(48px)' }}
            >
              <div className="w-full h-full rounded-[14px] bg-[#070d1d] flex items-center justify-center">
                <Building2 className="w-10 h-10 text-cyan-300 drop-shadow-[0_0_12px_rgba(34,211,238,0.7)]" />
              </div>
            </div>

            {/* Welcome Pill */}
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 text-xs font-semibold mb-4"
              style={{ transform: 'translateZ(32px)' }}
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
              <span>Hostel &amp; Dormitory Portal</span>
            </div>

            {/* 3D Main Title */}
            <h1
              className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight"
              style={{ transform: 'translateZ(40px)' }}
            >
              Welcome to{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-teal-300 to-violet-400">
                Hostel MS Pro
              </span>
            </h1>

            <p
              className="mt-4 text-sm sm:text-base text-slate-300 max-w-lg mx-auto leading-relaxed"
              style={{ transform: 'translateZ(26px)' }}
            >
              Role-isolated dormitory platform for <strong>Admin</strong>, <strong>Warden</strong>, and <strong>Student</strong> access.
            </p>

            {/* 3 Role Option Preview Chips */}
            <div
              className="mt-7 flex flex-wrap items-center justify-center gap-2.5 text-xs"
              style={{ transform: 'translateZ(24px)' }}
            >
              <span className="px-3.5 py-1.5 rounded-xl bg-violet-500/15 border border-violet-500/35 text-violet-200 font-semibold">
                ADMIN Portal
              </span>
              <span className="px-3.5 py-1.5 rounded-xl bg-teal-500/15 border border-teal-500/35 text-teal-200 font-semibold">
                WARDEN Portal
              </span>
              <span className="px-3.5 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-500/35 text-cyan-200 font-semibold">
                STUDENT Portal (Roll No.)
              </span>
            </div>

            {/* Prominent "Good to Go" CTA Button */}
            <div className="mt-9" style={{ transform: 'translateZ(52px)' }}>
              <button
                type="button"
                onClick={() => {
                  setEnteredPortal(true);
                  setError(null);
                }}
                className="group inline-flex items-center gap-3 px-8 py-4 rounded-2xl bg-gradient-to-r from-cyan-500 via-teal-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold text-base shadow-[0_14px_35px_-8px_rgba(6,182,212,0.65)] hover:shadow-[0_18px_45px_-6px_rgba(6,182,212,0.85)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
              >
                <span>Good to Go</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* =================================================================== */
        /* STAGE 2: 3-ROLE SELECTOR PORTAL (ADMIN / WARDEN / STUDENT)          */
        /* =================================================================== */
        <div className="relative z-10 w-full max-w-md mx-auto">
          <div className="rounded-2xl bg-[#0b1121]/95 backdrop-blur-2xl border border-slate-800 shadow-[0_24px_70px_-15px_rgba(6,182,212,0.28)] overflow-hidden">
            {/* Vibrant Top Gradient Strip */}
            <div className="h-1.5 w-full bg-gradient-to-r from-violet-500 via-teal-400 to-cyan-400" />

            {/* Header with Back to Welcome Board */}
            <div className="px-7 pt-5 pb-4 border-b border-slate-800/80 space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setEnteredPortal(false);
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 hover:text-cyan-300 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Welcome Board</span>
                </button>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-cyan-300">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Hostel MS Pro</span>
                </div>
              </div>

              {/* 3 Role Option Selector Cards: ADMIN | WARDEN | STUDENT */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2 text-center">
                  Select Login Portal Role
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {roleButtonMeta.map((r) => {
                    const Icon = r.icon;
                    const isSelected = selectedRole === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => handleRoleSwitch(r.id)}
                        className={`p-2.5 rounded-xl border text-center transition-all ${
                          isSelected
                            ? r.activeClass
                            : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                        }`}
                      >
                        <Icon className={`w-4 h-4 mx-auto mb-1 ${isSelected ? 'text-white' : r.iconColor}`} />
                        <span className="block text-[11px] font-extrabold tracking-wide">{r.label}</span>
                        <span className="block text-[9px] opacity-75 mt-0.5">{r.sub}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Student-only Sign In vs Create Password sub-tabs */}
              {selectedRole === 'RESIDENT' && (
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-900/90 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setStudentMode('signin');
                      setError(null);
                    }}
                    className={`py-1.5 px-3 rounded-lg text-xs font-bold transition ${
                      studentMode === 'signin'
                        ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Student Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStudentMode('activate');
                      setError(null);
                      setSuccessMsg(null);
                    }}
                    className={`py-1.5 px-3 rounded-lg text-xs font-bold transition ${
                      studentMode === 'activate'
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Create Password
                  </button>
                </div>
              )}
            </div>

            <div className="p-7 pt-5">
              {successMsg && (
                <div className="mb-4 p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-400" />
                  <span>{successMsg}</span>
                </div>
              )}

              {error && (
                <div className="mb-4 p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
                  <div>
                    <span className="font-bold block text-rose-300">
                      {error.code ? `[${error.code}]` : 'Notice'}
                    </span>
                    <span className="mt-0.5 block">{error.message}</span>
                  </div>
                </div>
              )}

              {selectedRole !== 'RESIDENT' || studentMode === 'signin' ? (
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 text-[11px] text-slate-300 text-center">
                    {selectedRole === 'ADMIN'
                      ? 'Administrator Portal — Full access to all hostel modules & settings'
                      : selectedRole === 'WARDEN'
                      ? 'Warden Portal — Access to all hostel operations & student management'
                      : 'Student Portal — Personal room, fees, leave & grievances'}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                      {selectedRole === 'RESIDENT' ? 'Roll Number' : 'Username / Email'}
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-cyan-400">
                        <User className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder={
                          selectedRole === 'RESIDENT'
                            ? 'Enter your Roll Number'
                            : selectedRole === 'ADMIN'
                            ? 'Enter Admin username'
                            : 'Enter Warden username'
                        }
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
                    className={`w-full mt-2 py-3 px-4 text-white font-semibold text-sm rounded-xl shadow-lg flex items-center justify-center gap-2 transition disabled:opacity-50 ${
                      selectedRole === 'ADMIN'
                        ? 'bg-gradient-to-r from-violet-600 to-indigo-600 hover:brightness-110 shadow-violet-500/25'
                        : selectedRole === 'WARDEN'
                        ? 'bg-gradient-to-r from-teal-500 to-emerald-600 hover:brightness-110 shadow-teal-500/25'
                        : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 shadow-cyan-500/25'
                    }`}
                  >
                    {loading ? (
                      <span>Signing In...</span>
                    ) : (
                      <>
                        <span>
                          Sign In as {selectedRole === 'RESIDENT' ? 'Student' : selectedRole}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  {selectedRole === 'RESIDENT' && (
                    <div className="pt-3 border-t border-slate-800/80 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setStudentMode('activate');
                          setError(null);
                        }}
                        className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold transition"
                      >
                        First-time student? Create your password with Roll Number &rarr;
                      </button>
                    </div>
                  )}
                </form>
              ) : (
                <form onSubmit={handleActivateStudent} className="space-y-3.5">
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-200 leading-relaxed">
                    Enter your <strong>Roll Number</strong> and <strong>Registered Email</strong> added by Admin/Warden to create your password. Your Roll Number becomes your login username.
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                        Roll Number *
                      </label>
                      {rollNumber.trim() && (
                        <span className="text-[10px] font-mono text-emerald-300">
                          Username: {rollNumber.trim()}
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-400">
                        <GraduationCap className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        required
                        value={rollNumber}
                        onChange={(e) => setRollNumber(e.target.value)}
                        placeholder="e.g. 24CS001"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-slate-900/90 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-400 transition"
                        disabled={activating}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                      Registered Email *
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-cyan-400">
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email registered by Admin/Warden"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-slate-900/90 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 transition"
                        disabled={activating}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                        Create Password *
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-violet-400">
                          <KeyRound className="w-3.5 h-3.5" />
                        </div>
                        <input
                          type={showActivatePassword ? 'text' : 'password'}
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Min 6 chars"
                          className="w-full pl-9 pr-8 py-2.5 bg-slate-900/90 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 transition"
                          disabled={activating}
                        />
                        <button
                          type="button"
                          onClick={() => setShowActivatePassword(!showActivatePassword)}
                          className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-cyan-300"
                          tabIndex={-1}
                        >
                          {showActivatePassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                        Confirm Password *
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-violet-400">
                          <Lock className="w-3.5 h-3.5" />
                        </div>
                        <input
                          type={showActivatePassword ? 'text' : 'password'}
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          className="w-full pl-9 pr-3 py-2.5 bg-slate-900/90 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 transition"
                          disabled={activating}
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={activating}
                    className="w-full mt-2 py-3 px-4 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-semibold text-sm rounded-xl shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition disabled:opacity-50"
                  >
                    {activating ? (
                      <span>Activating Account...</span>
                    ) : (
                      <>
                        <span>Create Password &amp; Activate</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
