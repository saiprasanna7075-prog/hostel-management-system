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
  KeyRound,
  GraduationCap,
  ShieldCheck,
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();

  // Stage 1: 3D Welcome Board -> Stage 2: Single Unified Sign-In + New Student Password Creation
  const [enteredPortal, setEnteredPortal] = useState(false);
  const [activeTab, setActiveTab] = useState<'signin' | 'activate'>('signin');

  // 3D Mouse Tilt State
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 });

  // Unified Sign-In Form State (Admin, Warden & Students all sign in here)
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // New Student Password Creation Form State
  const [rollNumber, setRollNumber] = useState('');
  const [verification, setVerification] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showActivatePassword, setShowActivatePassword] = useState(false);
  const [activating, setActivating] = useState(false);

  // Feedback
  const [error, setError] = useState<{ code?: string; message?: string } | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('expired') === '1') {
        setEnteredPortal(true);
        setError({
          code: 'SESSION_EXPIRED',
          message: 'Your session expired or was signed out. Please sign in again to continue.',
        });
      }
    }
  }, []);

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

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!username.trim()) {
      setError({ code: 'ERR_MANDATORY', message: 'Username / Roll Number is required' });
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
        body: JSON.stringify({ username, password }),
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
    if (!verification.trim()) {
      setError({
        code: 'ERR_MANDATORY',
        message: 'Please enter your registered Full Name or Email',
      });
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
          verification: verification.trim(),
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
          `Password created! Sign in now with Username (Roll Number): ${assignedUsername}`
        );
        setUsername(assignedUsername);
        setPassword('');
        setRollNumber('');
        setVerification('');
        setNewPassword('');
        setConfirmPassword('');
        setActiveTab('signin');
      }
    } catch {
      setError({ message: 'Network error connecting to the server' });
    } finally {
      setActivating(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#0A0A0C] text-[#E2E8F0] flex items-center justify-center p-4 sm:p-6 overflow-hidden">
      {/* 3D 4K Obsidian + Chrome Silver + Laser Crimson Backdrop Layer */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <img
          src="/images/welcome-obsidian-crimson.jpg"
          alt="3D Obsidian Architectural Hostel Scene"
          className={`w-full h-full object-cover object-center transition-all duration-700 ${
            enteredPortal ? 'opacity-20 scale-105 blur-sm' : 'opacity-90 scale-105'
          }`}
        />
        {/* Clean negative-space center vignette & dynamic crimson ambient aura */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(10,10,12,0.42)_0%,rgba(10,10,12,0.78)_68%,rgba(10,10,12,0.94)_100%)]" />
        <div className="absolute -top-32 left-1/4 w-[460px] h-[460px] rounded-full bg-[#FF003C]/16 blur-[130px] animate-pulse" />
        <div className="absolute -bottom-32 right-1/4 w-[460px] h-[460px] rounded-full bg-[#E2E8F0]/12 blur-[140px] animate-pulse" />

        {/* Animated Scanning Crimson Laser Horizon Beams */}
        {!enteredPortal && (
          <>
            <div className="absolute top-[22%] inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#FF003C]/35 to-transparent overflow-hidden">
              <div className="w-1/3 h-full bg-gradient-to-r from-transparent via-[#FF003C] to-transparent animate-laser-sweep" />
            </div>
            <div className="absolute bottom-[20%] inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#E2E8F0]/25 to-transparent overflow-hidden">
              <div
                className="w-1/3 h-full bg-gradient-to-r from-transparent via-[#E2E8F0] to-transparent animate-laser-sweep"
                style={{ animationDelay: '1.8s' }}
              />
            </div>

            {/* Subtle Floating Accent Nodes */}
            <span className="hidden sm:block absolute top-[18%] left-[12%] w-2 h-2 rounded-full bg-[#FF003C] shadow-[0_0_14px_#FF003C] animate-ping" />
            <span
              className="hidden sm:block absolute bottom-[24%] right-[14%] w-2 h-2 rounded-full bg-[#E2E8F0] shadow-[0_0_14px_#E2E8F0] animate-ping"
              style={{ animationDelay: '1.2s' }}
            />
          </>
        )}
      </div>

      {/* ===================================================================== */}
      {/* STAGE 1: INTERACTIVE ANIMATED 3D OBSIDIAN / CHROME / CRIMSON WELCOME  */}
      {/* ===================================================================== */}
      {!enteredPortal ? (
        <div
          className="relative z-10 w-full max-w-2xl"
          style={{ perspective: '1200px' }}
          onMouseMove={handleBoardMouseMove}
          onMouseLeave={resetBoardTilt}
        >
          {/* Floating 3D Chrome/Crimson Telemetry Badges (Desktop/Tablet Periphery) */}
          <div className="hidden lg:flex pointer-events-none absolute -top-7 -left-12 z-20 items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0A0A0C]/85 backdrop-blur-md border border-[#E2E8F0]/25 shadow-[0_12px_30px_rgba(0,0,0,0.65)] animate-float-card">
            <span className="w-2 h-2 rounded-full bg-[#FF003C] animate-pulse shadow-[0_0_10px_#FF003C]" />
            <span className="text-[11px] font-semibold text-[#E2E8F0] tracking-wide">
              Smart-Lock Access Control
            </span>
          </div>

          <div className="hidden lg:flex pointer-events-none absolute -bottom-6 -right-10 z-20 items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0A0A0C]/85 backdrop-blur-md border border-[#FF003C]/40 shadow-[0_12px_30px_rgba(255,0,60,0.22)] animate-float-card-delayed">
            <KeyRound className="w-3.5 h-3.5 text-[#FF003C]" />
            <span className="text-[11px] font-semibold text-[#E2E8F0] tracking-wide">
              Block-Scoped Live Grid
            </span>
          </div>

          <div
            className="relative rounded-3xl bg-[#0A0A0C]/72 backdrop-blur-xl border border-[#E2E8F0]/22 shadow-[0_30px_110px_-20px_rgba(255,0,60,0.45),0_0_60px_-20px_rgba(226,232,240,0.22)] px-5 py-8 sm:p-12 text-center transition-transform duration-200 ease-out overflow-hidden"
            style={{
              transform: `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
              transformStyle: 'preserve-3d',
            }}
          >
            {/* Dynamic 3D Chrome & Crimson Specular Sheen */}
            <div
              className="pointer-events-none absolute inset-0 rounded-3xl opacity-80 transition-opacity duration-300"
              style={{
                background: `radial-gradient(circle at ${tilt.glowX}% ${tilt.glowY}%, rgba(255, 0, 60, 0.2), rgba(226, 232, 240, 0.08) 38%, transparent 68%)`,
              }}
            />

            {/* Animated Laser Crimson Top Scanline */}
            <div className="absolute inset-x-0 top-0 h-[2px] overflow-hidden">
              <div className="w-full h-full bg-gradient-to-r from-transparent via-[#FF003C]/70 to-transparent" />
              <div className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white to-transparent animate-laser-sweep" />
            </div>

            {/* Orbiting Dual Smart-Lock Rings + Floating 3D Emblem */}
            <div
              className="relative mx-auto mb-6 sm:mb-7 w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center animate-float-slow"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {/* Outer Dashed Chrome Orbit */}
              <div className="absolute inset-0 rounded-full border border-dashed border-[#E2E8F0]/35 animate-orbit-spin" />
              {/* Inner Laser Crimson Orbit Ring with Node */}
              <div className="absolute inset-2 rounded-full border border-[#FF003C]/50 animate-orbit-reverse">
                <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#FF003C] shadow-[0_0_12px_#FF003C]" />
              </div>

              <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-[#E2E8F0] via-slate-400 to-[#FF003C] p-[1.5px] shadow-[0_20px_45px_-10px_rgba(255,0,60,0.65)]">
                <div className="w-full h-full rounded-[14px] bg-[#0A0A0C] flex items-center justify-center">
                  <Building2 className="w-8 h-8 sm:w-9 sm:h-9 text-[#E2E8F0] drop-shadow-[0_0_14px_rgba(255,0,60,0.85)]" />
                </div>
              </div>
            </div>

            {/* Chrome Silver Pill */}
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#E2E8F0]/10 border border-[#E2E8F0]/30 text-[#E2E8F0] text-[11px] sm:text-xs font-semibold mb-4 tracking-wide animate-fade-up"
              style={{ transform: 'translateZ(32px)' }}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#FF003C] animate-pulse" />
              <span>Obsidian Edition &bull; Smart Hostel Portal</span>
            </div>

            {/* Crisp Negative-Space 3D Hero Title */}
            <h1
              className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight animate-fade-up"
              style={{ transform: 'translateZ(40px)', animationDelay: '0.08s' }}
            >
              Welcome to{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-[#E2E8F0] to-[#FF003C]">
                Hostel MS Pro
              </span>
            </h1>

            <p
              className="mt-3.5 sm:mt-4 text-xs sm:text-base text-[#E2E8F0]/85 max-w-lg mx-auto leading-relaxed animate-fade-up"
              style={{ transform: 'translateZ(26px)', animationDelay: '0.16s' }}
            >
              Unified smart-key hostel command portal for building administration, warden-scoped blocks, and student room selection.
            </p>

            <div
              className="mt-6 sm:mt-7 flex flex-wrap items-center justify-center gap-2 text-[11px] sm:text-xs animate-fade-up"
              style={{ transform: 'translateZ(24px)', animationDelay: '0.24s' }}
            >
              <span className="px-3 py-1.5 rounded-xl bg-[#0A0A0C]/85 border border-[#E2E8F0]/25 text-[#E2E8F0] font-medium hover:border-[#FF003C]/60 transition">
                Unified Sign In
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-[#0A0A0C]/85 border border-[#E2E8F0]/25 text-[#E2E8F0] font-medium hover:border-[#FF003C]/60 transition">
                Roll-Number Password Setup
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-[#0A0A0C]/85 border border-[#FF003C]/45 text-rose-200 font-medium">
                Scoped Block Access
              </span>
            </div>

            {/* Laser Crimson Shimmer "Good to Go" CTA Button */}
            <div
              className="mt-8 sm:mt-9 animate-fade-up"
              style={{ transform: 'translateZ(52px)', animationDelay: '0.32s' }}
            >
              <button
                type="button"
                onClick={() => {
                  setEnteredPortal(true);
                  setError(null);
                }}
                className="relative overflow-hidden group inline-flex items-center justify-center gap-3 w-full sm:w-auto px-8 py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-[#FF003C] via-rose-600 to-[#B9002B] hover:brightness-110 text-white font-bold text-sm sm:text-base border border-[#E2E8F0]/35 shadow-[0_14px_45px_-6px_rgba(255,0,60,0.85)] hover:shadow-[0_18px_55px_-4px_rgba(255,0,60,1)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
              >
                {/* Animated Light Sweep */}
                <span className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer-btn" />
                <span className="relative z-10">Good to Go</span>
                <ArrowRight className="relative z-10 w-5 h-5 group-hover:translate-x-1.5 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* =================================================================== */
        /* STAGE 2: ONE UNIFIED LOGIN + STUDENT PASSWORD CREATION              */
        /* =================================================================== */
        <div className="relative z-10 w-full max-w-md mx-auto">
          <div className="rounded-2xl bg-[#0A0A0C]/90 backdrop-blur-2xl border border-[#E2E8F0]/20 shadow-[0_24px_80px_-15px_rgba(255,0,60,0.35)] overflow-hidden">
            {/* Laser Crimson + Chrome Silver Top Bar */}
            <div className="h-1 w-full bg-gradient-to-r from-[#E2E8F0]/60 via-[#FF003C] to-[#E2E8F0]/60" />

            {/* Clean Header */}
            <div className="px-5 sm:px-7 pt-5 pb-4 border-b border-[#E2E8F0]/12 space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setEnteredPortal(false);
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#E2E8F0]/70 hover:text-[#FF003C] transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Welcome Board</span>
                </button>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#E2E8F0]">
                  <Building2 className="w-3.5 h-3.5 text-[#FF003C]" />
                  <span>Hostel MS Pro</span>
                </div>
              </div>

              {/* Clean 2-Tab Switcher: Unified Sign In | New Student Create Password */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-950 border border-[#E2E8F0]/15">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('signin');
                    setError(null);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                    activeTab === 'signin'
                      ? 'bg-gradient-to-r from-[#FF003C] to-[#B9002B] text-white shadow'
                      : 'text-[#E2E8F0]/60 hover:text-white'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('activate');
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                    activeTab === 'activate'
                      ? 'bg-[#E2E8F0] text-[#0A0A0C] shadow'
                      : 'text-[#E2E8F0]/60 hover:text-white'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Create Password</span>
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-7 pt-5">
              {successMsg && (
                <div className="mb-4 p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-400" />
                  <span>{successMsg}</span>
                </div>
              )}

              {error && (
                <div className="mb-4 p-3.5 rounded-xl bg-[#FF003C]/15 border border-[#FF003C]/45 text-rose-200 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-[#FF003C]" />
                  <div>
                    <span className="font-bold block text-rose-300">
                      {error.code ? `[${error.code}]` : 'Notice'}
                    </span>
                    <span className="mt-0.5 block">{error.message}</span>
                  </div>
                </div>
              )}

              {activeTab === 'signin' ? (
                <form onSubmit={handleSignIn} className="space-y-4">
                  <p className="text-[11px] text-[#E2E8F0]/70 text-center">
                    Single portal login for <strong>Admin</strong>, <strong>Warden</strong>, and <strong>Students</strong> (use your Roll Number).
                  </p>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#E2E8F0] mb-1.5">
                      Roll Number / Username
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E2E8F0]">
                        <User className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Enter Roll Number or Staff Username"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-zinc-950/90 border border-[#E2E8F0]/20 rounded-xl text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#FF003C]/50 focus:border-[#FF003C] transition"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#E2E8F0] mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#FF003C]">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-10 pr-10 py-2.5 bg-zinc-950/90 border border-[#E2E8F0]/20 rounded-xl text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#FF003C]/50 focus:border-[#FF003C] transition"
                        disabled={loading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-400 hover:text-white transition"
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full mt-2 py-3 px-4 bg-gradient-to-r from-[#FF003C] to-[#B9002B] hover:brightness-110 text-white font-semibold text-sm rounded-xl border border-[#E2E8F0]/20 shadow-lg shadow-[#FF003C]/30 flex items-center justify-center gap-2 transition disabled:opacity-50"
                  >
                    {loading ? (
                      <span>Signing In...</span>
                    ) : (
                      <>
                        <span>Sign In to Portal</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <div className="pt-3 border-t border-[#E2E8F0]/10 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('activate');
                        setError(null);
                      }}
                      className="text-xs text-[#E2E8F0] hover:text-[#FF003C] font-semibold transition"
                    >
                      New student? Type your Roll Number &amp; create password &rarr;
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleActivateStudent} className="space-y-3.5">
                  <div className="p-3 rounded-xl bg-[#E2E8F0]/10 border border-[#E2E8F0]/20 text-[11px] text-[#E2E8F0] leading-relaxed">
                    Enter the <strong>Roll Number</strong> given by Admin and verify your <strong>Full Name</strong> (or Email) to create your password. Your Roll Number becomes your login username.
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#E2E8F0]">
                        Roll Number (Username) *
                      </label>
                      {rollNumber.trim() && (
                        <span className="text-[10px] font-mono text-[#FF003C]">
                          Username: {rollNumber.trim()}
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E2E8F0]">
                        <GraduationCap className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        required
                        value={rollNumber}
                        onChange={(e) => setRollNumber(e.target.value)}
                        placeholder="Roll Number given by Admin"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-zinc-950/90 border border-[#E2E8F0]/20 rounded-xl text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#FF003C]/50 focus:border-[#FF003C] transition"
                        disabled={activating}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#E2E8F0] mb-1">
                      Registered Full Name or Email *
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E2E8F0]">
                        <User className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        required
                        value={verification}
                        onChange={(e) => setVerification(e.target.value)}
                        placeholder="Full Name or Email entered by Admin"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-zinc-950/90 border border-[#E2E8F0]/20 rounded-xl text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#FF003C]/50 focus:border-[#FF003C] transition"
                        disabled={activating}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#E2E8F0] mb-1">
                        Create Password *
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#FF003C]">
                          <KeyRound className="w-3.5 h-3.5" />
                        </div>
                        <input
                          type={showActivatePassword ? 'text' : 'password'}
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Min 6 chars"
                          className="w-full pl-9 pr-8 py-2.5 bg-zinc-950/90 border border-[#E2E8F0]/20 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#FF003C]/50 transition"
                          disabled={activating}
                        />
                        <button
                          type="button"
                          onClick={() => setShowActivatePassword(!showActivatePassword)}
                          className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-zinc-400 hover:text-white"
                          tabIndex={-1}
                        >
                          {showActivatePassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#E2E8F0] mb-1">
                        Confirm Password *
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#FF003C]">
                          <Lock className="w-3.5 h-3.5" />
                        </div>
                        <input
                          type={showActivatePassword ? 'text' : 'password'}
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          className="w-full pl-9 pr-3 py-2.5 bg-zinc-950/90 border border-[#E2E8F0]/20 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#FF003C]/50 transition"
                          disabled={activating}
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={activating}
                    className="w-full mt-2 py-3 px-4 bg-[#E2E8F0] hover:bg-white text-[#0A0A0C] font-bold text-sm rounded-xl shadow-lg flex items-center justify-center gap-2 transition disabled:opacity-50"
                  >
                    {activating ? (
                      <span>Creating Password...</span>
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
