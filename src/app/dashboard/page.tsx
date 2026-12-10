'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  Building2,
  BedDouble,
  CalendarDays,
  MessageSquareWarning,
  Activity,
  Clock,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Wrench,
  CreditCard,
  Zap,
  UserPlus,
  ChevronRight,
  ArrowRight,
  DoorOpen,
  LayoutGrid,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { FeeCollectionRing } from '@/components/Charts';

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function formatRelativeTime(dateInput: string | Date | undefined): string {
  if (!dateInput) return 'just now';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr${diffHr > 1 ? 's' : ''} ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  return date.toLocaleDateString();
}

function parseJsonSafe(raw: unknown): any {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return null;
}

function formatAuditEntry(log: any): {
  title: string;
  detail: string;
  tone: 'emerald' | 'slate' | 'rose' | 'indigo' | 'amber';
  kind: 'resident' | 'bed' | 'complaint' | 'maintenance' | 'leave' | 'fee' | 'default';
} {
  const parsed = parseJsonSafe(log.newValue);
  const action = String(log.action || '').toUpperCase();

  if (action.includes('RESIDENT')) {
    const name = parsed?.name || parsed?.studentId || log.entityId || 'Resident record';
    return {
      title: action.includes('CREATE') || action.includes('REGISTER') ? 'New resident added' : 'Resident updated',
      detail: typeof name === 'string' ? name : 'Hostel directory',
      tone: 'emerald',
      kind: 'resident',
    };
  }
  if (action.includes('ALLOCAT') || action.includes('CHECK_IN') || action.includes('CHECK_OUT')) {
    const roomLabel = parsed?.bedNumber || parsed?.bedId || '';
    return {
      title: action.includes('CHECK_IN')
        ? 'Resident checked in'
        : action.includes('CHECK_OUT')
        ? 'Room vacated'
        : 'Bed allocated',
      detail: roomLabel ? `Bed ${roomLabel}` : log.username || 'Hostel Allocation',
      tone: 'slate',
      kind: 'bed',
    };
  }
  if (action.includes('COMPLAINT')) {
    const title = parsed?.title || parsed?.category || 'Grievance ticket';
    return {
      title: action.includes('UPDATE') ? 'Complaint updated' : 'Complaint raised',
      detail: typeof title === 'string' ? title : 'Support queue',
      tone: 'rose',
      kind: 'complaint',
    };
  }
  if (action.includes('MAINTENANCE')) {
    const loc = parsed?.location || parsed?.category || 'Facility ticket';
    return {
      title: action.includes('UPDATE') ? 'Maintenance updated' : 'Maintenance request',
      detail: typeof loc === 'string' ? loc : 'Facility ops',
      tone: 'indigo',
      kind: 'maintenance',
    };
  }
  if (action.includes('LEAVE')) {
    const passType = parsed?.passType === 'DAY_PASS' ? 'Day Pass' : 'Home Pass';
    return {
      title: action.includes('APPROVED')
        ? `${passType} approved`
        : action.includes('REJECTED')
        ? `${passType} rejected`
        : `${passType} requested`,
      detail: log.username || 'Leave Registry',
      tone: 'amber',
      kind: 'leave',
    };
  }
  if (action.includes('FEE') || action.includes('PAYMENT')) {
    return {
      title: action.includes('PAYMENT') ? 'Fee payment recorded' : 'Fee record created',
      detail: parsed?.feeType || log.username || 'Accounts',
      tone: 'emerald',
      kind: 'fee',
    };
  }
  if (action.includes('WARDEN') || action.includes('BULK') || action.includes('SAVE_')) {
    return {
      title: action.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()),
      detail: log.entityType || log.username || 'Infrastructure',
      tone: 'indigo',
      kind: 'bed',
    };
  }

  return {
    title: action.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) || 'System event',
    detail: log.username ? `by ${log.username}` : log.entityType || 'Hostel MS',
    tone: 'slate',
    kind: 'default',
  };
}

function ActivityIconBadge({ kind, tone }: { kind: string; tone: string }) {
  const toneClasses: Record<string, string> = {
    emerald: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
    slate: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/25',
    rose: 'bg-[#F43F5E]/15 text-[#F43F5E] border-[#F43F5E]/25',
    indigo: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/25',
    amber: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
  };

  const cls = toneClasses[tone] || toneClasses.slate;

  return (
    <div className={`w-8 h-8 rounded-full border flex items-center justify-center flex-shrink-0 ${cls}`}>
      {kind === 'resident' && <UserPlus strokeWidth={1.75} className="w-3.5 h-3.5" />}
      {kind === 'bed' && <BedDouble strokeWidth={1.75} className="w-3.5 h-3.5" />}
      {kind === 'complaint' && <AlertCircle strokeWidth={1.75} className="w-3.5 h-3.5" />}
      {kind === 'maintenance' && <Wrench strokeWidth={1.75} className="w-3.5 h-3.5" />}
      {kind === 'leave' && <CalendarDays strokeWidth={1.75} className="w-3.5 h-3.5" />}
      {kind === 'fee' && <CreditCard strokeWidth={1.75} className="w-3.5 h-3.5" />}
      {kind === 'default' && <Activity strokeWidth={1.75} className="w-3.5 h-3.5" />}
    </div>
  );
}

function OccupancyRingCard({
  occupied,
  available,
  total,
  pct,
}: {
  occupied: number;
  available: number;
  total: number;
  pct: number;
}) {
  const safePct = Math.max(0, Math.min(100, pct));
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (safePct / 100) * circumference;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
      {/* Crisp Crimson Donut Ring */}
      <div className="relative w-32 h-32 flex-shrink-0">
        <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-slate-200 dark:text-[#27272A]"
            strokeWidth="12"
          />
          {total > 0 && (
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke="#F43F5E"
              strokeWidth="12"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-700 ease-out"
            />
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-2xl font-bold text-slate-900 dark:text-[#F4F4F5] tabular-nums leading-none">
            {safePct}%
          </span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-[#A1A1AA] mt-1">Occupied</span>
        </div>
      </div>

      {/* Breakdown Metrics */}
      <div className="flex-1 w-full space-y-2.5 text-xs">
        <div className="flex items-center justify-between px-1">
          <span className="flex items-center gap-2 text-slate-600 dark:text-[#A1A1AA]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F43F5E]" />
            <span>Occupied</span>
          </span>
          <span className="font-semibold text-slate-900 dark:text-[#F4F4F5] tabular-nums">{occupied}</span>
        </div>

        <div className="flex items-center justify-between px-1">
          <span className="flex items-center gap-2 text-slate-600 dark:text-[#A1A1AA]">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span>Available</span>
          </span>
          <span className="font-semibold text-slate-900 dark:text-[#F4F4F5] tabular-nums">{available}</span>
        </div>

        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-[#1C1C22]/80 border border-slate-200 dark:border-[#27272A]">
          <span className="text-slate-600 dark:text-[#A1A1AA] font-medium">Total Beds</span>
          <span className="font-bold text-slate-900 dark:text-[#F4F4F5] tabular-nums text-sm">{total}</span>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [residentData, setResidentData] = useState<any>(null);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [greeting, setGreeting] = useState('Welcome');

  useEffect(() => {
    setGreeting(getTimeGreeting());

    fetch('/api/auth/me')
      .then((res) => res.json())
      .then(async (userData) => {
        if (userData.success) {
          setCurrentUser(userData.user);

          if (userData.user.role === 'RESIDENT') {
            if (userData.user.resident?.id) {
              const resRes = await fetch(`/api/residents/${userData.user.resident.id}`);
              const resJson = await resRes.json();
              if (resJson.success) {
                setResidentData(resJson.resident);
              }
            }
          } else {
            const [occRes, structRes, resRes, leaveRes, compRes, maintRes, feesRes, auditRes] =
              await Promise.all([
                fetch('/api/reports?type=occupancy'),
                fetch('/api/structure'),
                fetch('/api/residents'),
                fetch('/api/leave?status=PENDING'),
                fetch('/api/complaints?status=OPEN'),
                fetch('/api/maintenance?status=PENDING'),
                fetch('/api/fees'),
                fetch('/api/audit?limit=6'),
              ]);

            const [
              occData,
              structData,
              residentsData,
              leavesData,
              complaintsData,
              maintenanceData,
              feesData,
              auditData,
            ] = await Promise.all([
              occRes.json(),
              structRes.json(),
              resRes.json(),
              leaveRes.json(),
              compRes.json(),
              maintRes.json(),
              feesRes.json(),
              auditRes.json(),
            ]);

            const structureList = structData?.structure || [];
            const totalBuildings = structureList.length;
            const totalBlocks = structureList.reduce(
              (sum: number, hostel: any) => sum + (hostel.blocks?.length || 0),
              0
            );

            const residentsList = residentsData?.residents || [];
            const eligibleResidents = residentsList.filter(
              (r: any) => r.eligibilityStatus === 'ELIGIBLE'
            ).length;

            const feeList = feesData?.feeRecords || [];
            const dueFeeCount = feeList.filter((f: any) => Number(f.balance || 0) > 0).length;

            setStats({
              totalResidents: residentsList.length,
              eligibleResidents,
              totalBuildings,
              totalBlocks,
              totalBuildingsAndBlocks: totalBuildings + totalBlocks,
              totalBeds: occData.data?.totalBeds || 0,
              occupiedBeds: occData.data?.occupiedBeds || 0,
              availableBeds: occData.data?.availableBeds || 0,
              occupancyPercentage: occData.data?.occupancyPercentage || 0,
              pendingLeaves: leavesData.requests?.length || 0,
              openComplaints: complaintsData.complaints?.length || 0,
              pendingMaintenance: maintenanceData.requests?.length || 0,
              dueFeeCount,
            });

            if (auditData.success) {
              setRecentActivities(auditData.logs || []);
            }
          }
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-24 text-center">
        <div className="w-8 h-8 border-2 border-[#F43F5E] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs text-slate-500 dark:text-[#A1A1AA] font-medium">
          Loading live hostel workspace...
        </p>
      </div>
    );
  }

  if (!currentUser) return null;

  /* ========================================================================= */
  /* STUDENT RESIDENT VIEW (ADAPTIVE DARK + LIGHT)                             */
  /* ========================================================================= */
  if (currentUser.role === 'RESIDENT') {
    const activeAlloc = residentData?.allocations?.find((a: any) => a.status === 'ACTIVE');
    const feeRecords = residentData?.feeRecords || [];
    const totalBilled = feeRecords.reduce((acc: number, f: any) => acc + f.totalAmount, 0);
    const totalPaid = feeRecords.reduce((acc: number, f: any) => acc + f.amountPaid, 0);
    const totalDue = feeRecords.reduce((acc: number, f: any) => acc + f.balance, 0);
    const leaveRequests = residentData?.leaveRequests || [];
    const pendingLeaves = leaveRequests.filter((l: any) => l.status === 'PENDING').length;
    const complaints = residentData?.complaints || [];
    const openComplaints = complaints.filter((c: any) => c.status === 'OPEN' || c.status === 'IN_PROGRESS').length;

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-[#F4F4F5]">
              {greeting}, <span className="text-[#F43F5E]">{currentUser.name}</span> 👋
            </h1>
            <p className="text-xs text-slate-500 dark:text-[#A1A1AA] mt-1">
              Roll No:{' '}
              <span className="font-mono font-semibold text-slate-800 dark:text-[#F4F4F5]">
                {residentData?.studentId || 'N/A'}
              </span>{' '}
              &bull; {residentData?.department || 'Resident Portal'} {residentData?.course ? `(${residentData.course})` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard/choose-block"
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#111115] hover:border-[#F43F5E]/50 text-xs font-medium text-slate-800 dark:text-[#F4F4F5] flex items-center gap-1.5 transition"
            >
              <Building2 className="w-3.5 h-3.5 text-[#F43F5E]" />
              <span>My Block &amp; Room</span>
            </Link>
            <Link
              href="/dashboard/leave"
              className="px-3.5 py-2 rounded-xl bg-[#F43F5E] hover:bg-[#E11D48] text-white text-xs font-medium flex items-center gap-1.5 transition"
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Apply Home / Day Pass</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] p-6 flex flex-col justify-between gap-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#F43F5E] block">
                  Smart Room Pass
                </span>
                {activeAlloc ? (
                  <div className="mt-1">
                    <h2 className="text-2xl sm:text-3xl font-semibold font-mono tracking-tight text-slate-900 dark:text-[#F4F4F5]">
                      Room {activeAlloc.bed?.room?.roomNumber} &bull; Bed {activeAlloc.bed?.bedNumber}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-[#A1A1AA] mt-1">
                      {activeAlloc.bed?.room?.floor?.block?.hostel?.name || 'Hostel'} &bull;{' '}
                      {activeAlloc.bed?.room?.floor?.block?.name} &bull; {activeAlloc.bed?.room?.floor?.name}
                    </p>
                  </div>
                ) : (
                  <div className="mt-1">
                    <h2 className="text-xl font-semibold text-amber-500 dark:text-amber-400">No Room Assigned Yet</h2>
                    <p className="text-xs text-slate-500 dark:text-[#A1A1AA] mt-1">
                      Select an eligible hostel block and bed in one click.
                    </p>
                  </div>
                )}
              </div>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-[#1C1C22] border border-slate-200 dark:border-[#27272A] text-[10px] font-medium uppercase tracking-wider text-slate-700 dark:text-[#F4F4F5]">
                {activeAlloc ? (activeAlloc.checkInDate ? 'Checked In' : 'Allocated') : 'Unassigned'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-[#27272A]">
              <Link
                href="/dashboard/block-mates"
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1C1C22] hover:bg-slate-200 dark:hover:bg-[#27272A] border border-slate-200 dark:border-[#27272A] text-xs font-medium text-slate-800 dark:text-[#F4F4F5] transition-colors"
              >
                Block Mates Directory &rarr;
              </Link>
              {!activeAlloc && (
                <Link
                  href="/dashboard/choose-block"
                  className="px-3 py-1.5 rounded-lg bg-[#F43F5E] hover:bg-[#E11D48] text-xs font-medium text-white transition-colors"
                >
                  Select Room Now &rarr;
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#111115] rounded-2xl border border-slate-200 dark:border-[#27272A] p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#A1A1AA] block">
                  Fee Balance
                </span>
                <p className="text-2xl font-bold text-slate-900 dark:text-[#F4F4F5] tabular-nums mt-0.5">
                  {formatCurrency(totalDue)}
                </p>
                <Link
                  href="/dashboard/fees"
                  className="inline-flex items-center gap-1 text-[11px] text-[#F43F5E] font-semibold mt-1 hover:underline"
                >
                  <span>Receipts &amp; Dues</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <FeeCollectionRing paid={totalPaid} total={totalBilled} />
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100 dark:border-[#27272A]">
              <Link
                href="/dashboard/leave"
                className="p-3 rounded-xl bg-slate-50 dark:bg-[#1C1C22] border border-slate-200 dark:border-[#27272A] hover:border-[#F43F5E]/40 transition"
              >
                <span className="text-[10px] font-semibold uppercase text-slate-500 dark:text-[#A1A1AA] block">
                  Pending Passes
                </span>
                <span className="text-lg font-bold text-slate-900 dark:text-[#F4F4F5] tabular-nums">
                  {pendingLeaves}
                </span>
              </Link>
              <Link
                href="/dashboard/complaints"
                className="p-3 rounded-xl bg-slate-50 dark:bg-[#1C1C22] border border-slate-200 dark:border-[#27272A] hover:border-[#F43F5E]/40 transition"
              >
                <span className="text-[10px] font-semibold uppercase text-slate-500 dark:text-[#A1A1AA] block">
                  Open Tickets
                </span>
                <span className="text-lg font-bold text-slate-900 dark:text-[#F4F4F5] tabular-nums">
                  {openComplaints}
                </span>
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-[#111115] rounded-2xl border border-slate-200 dark:border-[#27272A] p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-xs font-semibold text-slate-900 dark:text-[#F4F4F5] uppercase tracking-wider">
                Recent Home &amp; Day Passes
              </h2>
              <Link href="/dashboard/leave" className="text-xs text-[#F43F5E] hover:underline font-medium">
                View All &rarr;
              </Link>
            </div>
            {leaveRequests.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-[#A1A1AA] py-6 text-center">No pass applications yet.</p>
            ) : (
              <div className="space-y-2.5">
                {leaveRequests.slice(0, 3).map((l: any) => (
                  <div
                    key={l.id}
                    className="p-3 bg-slate-50 dark:bg-[#1C1C22] rounded-xl border border-slate-200 dark:border-[#27272A] text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-slate-200 dark:bg-[#27272A] text-slate-800 dark:text-[#F4F4F5]">
                          {l.passType === 'DAY_PASS' ? 'DAY PASS' : 'HOME PASS'}
                        </span>
                        <span className="font-medium text-slate-900 dark:text-[#F4F4F5]">
                          {formatDate(l.fromDate)} &rarr; {formatDate(l.toDate)}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded-full ${
                          l.status === 'APPROVED'
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : l.status === 'REJECTED'
                            ? 'bg-rose-500/15 text-rose-500'
                            : 'bg-amber-500/15 text-amber-500'
                        }`}
                      >
                        {l.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-[#111115] rounded-2xl border border-slate-200 dark:border-[#27272A] p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-xs font-semibold text-slate-900 dark:text-[#F4F4F5] uppercase tracking-wider">
                Support &amp; Complaints
              </h2>
              <Link href="/dashboard/complaints" className="text-xs text-[#F43F5E] hover:underline font-medium">
                View All &rarr;
              </Link>
            </div>
            {complaints.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-[#A1A1AA] py-6 text-center">No active support tickets.</p>
            ) : (
              <div className="space-y-2.5">
                {complaints.slice(0, 3).map((c: any) => (
                  <div
                    key={c.id}
                    className="p-3 bg-slate-50 dark:bg-[#1C1C22] rounded-xl border border-slate-200 dark:border-[#27272A] text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-900 dark:text-[#F4F4F5] truncate">{c.title}</span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded-full ${
                          c.status === 'RESOLVED'
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : c.status === 'IN_PROGRESS'
                            ? 'bg-blue-500/15 text-blue-500'
                            : 'bg-amber-500/15 text-amber-500'
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ========================================================================= */
  /* ADMIN & WARDEN EXECUTIVE SaaS OVERVIEW (MATCHING TARGET SCREENSHOT)       */
  /* ========================================================================= */
  const displayName = currentUser.role === 'ADMIN' ? 'Administrator' : currentUser.name;
  const openComplaintsCount = stats?.openComplaints || 0;
  const pendingMaintCount = stats?.pendingMaintenance || 0;
  const dueFeeCount = stats?.dueFeeCount || 0;
  const pendingLeavesCount = stats?.pendingLeaves || 0;

  return (
    <div className="space-y-5">
      {/* Greeting Header */}
      <div>
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-[#F4F4F5]">
          {greeting}, <span className="text-[#F43F5E]">{displayName}</span>{' '}
          <span aria-hidden="true">👋</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-[#A1A1AA] mt-1">
          Manage hostel residents, accommodation, services and reports &mdash; all in one place.
        </p>
      </div>

      {/* Hero Architectural Banner Card */}
      <section
        aria-label="Hostel Management Simplified"
        className="relative overflow-hidden rounded-2xl bg-[#111115] border border-[#27272A] min-h-[175px] sm:min-h-[195px] flex items-center"
      >
        {/* Architectural Hostel Right-Aligned Background Render */}
        <img
          src="/images/hero-hostel-banner.jpg"
          alt="Modern illuminated hostel building"
          className="absolute inset-0 w-full h-full object-cover object-right select-none pointer-events-none"
        />

        {/* Smooth Left-to-Right Obsidian Scrim for High-Contrast Typography */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#111115] via-[#111115]/90 sm:via-[#111115]/75 to-transparent"
        />

        {/* Subtle Flowing Crimson Wave Accent along Bottom Edge */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 w-full h-14 pointer-events-none opacity-75"
        >
          <path
            d="M0,90 C220,120 380,45 620,82 C850,115 1020,38 1200,72 L1200,120 L0,120 Z"
            fill="url(#crimsonWave)"
          />
          <defs>
            <linearGradient id="crimsonWave" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.22" />
              <stop offset="50%" stopColor="#E11D48" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#F43F5E" stopOpacity="0.18" />
            </linearGradient>
          </defs>
        </svg>

        {/* Banner Content */}
        <div className="relative z-10 p-6 sm:p-8 max-w-xl">
          <div className="pl-4 border-l-[3px] border-[#F43F5E]">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F4F4F5] leading-tight">
              Hostel Management
              <span className="block text-[#F43F5E]">Simplified</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1AA] mt-2.5 leading-relaxed max-w-md">
              A complete solution for hostel accommodation, services, and administration.
            </p>
          </div>
        </div>
      </section>

      {/* Row 1: 4 Primary KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Residents */}
        <Link
          href="/dashboard/residents"
          className="group relative overflow-hidden rounded-2xl bg-white dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] hover:border-[#F43F5E]/40 p-5 flex items-center gap-4 transition-colors"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-[#F43F5E]/10 blur-xl"
          />
          <div className="w-12 h-12 rounded-xl bg-[#F43F5E]/15 border border-[#F43F5E]/25 flex items-center justify-center flex-shrink-0 text-[#F43F5E]">
            <BedDouble strokeWidth={1.75} className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 dark:text-[#A1A1AA]">Total Residents</p>
            <div className="flex items-baseline gap-2.5 mt-0.5">
              <span className="text-2xl sm:text-[26px] font-bold text-slate-900 dark:text-[#F4F4F5] tabular-nums leading-none">
                {stats?.totalResidents ?? 0}
              </span>
              <span className="text-[11px] font-semibold text-emerald-500 dark:text-emerald-400">
                {stats?.occupiedBeds ?? 0} housed
              </span>
            </div>
          </div>
        </Link>

        {/* Card 2: Buildings & Blocks */}
        <Link
          href="/dashboard/structure"
          className="group relative overflow-hidden rounded-2xl bg-white dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] hover:border-indigo-500/40 p-5 flex items-center gap-4 transition-colors"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-indigo-500/10 blur-xl"
          />
          <div className="w-12 h-12 rounded-xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center flex-shrink-0 text-indigo-500 dark:text-indigo-400">
            <Building2 strokeWidth={1.75} className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 dark:text-[#A1A1AA]">Buildings &amp; Blocks</p>
            <div className="flex items-baseline gap-2.5 mt-0.5">
              <span className="text-2xl sm:text-[26px] font-bold text-slate-900 dark:text-[#F4F4F5] tabular-nums leading-none">
                {stats?.totalBuildingsAndBlocks ?? 0}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-[#A1A1AA]">
                {stats?.totalBuildings ?? 0}B &middot; {stats?.totalBlocks ?? 0} Blk
              </span>
            </div>
          </div>
        </Link>

        {/* Card 3: Beds Available */}
        <Link
          href="/dashboard/availability"
          className="group relative overflow-hidden rounded-2xl bg-white dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] hover:border-emerald-500/40 p-5 flex items-center gap-4 transition-colors"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-emerald-500/10 blur-xl"
          />
          <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center flex-shrink-0 text-emerald-500 dark:text-emerald-400">
            <LayoutGrid strokeWidth={1.75} className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 dark:text-[#A1A1AA]">Beds Available</p>
            <div className="flex items-baseline gap-2.5 mt-0.5">
              <span className="text-2xl sm:text-[26px] font-bold text-slate-900 dark:text-[#F4F4F5] tabular-nums leading-none">
                {stats?.availableBeds ?? 0}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-[#A1A1AA]">
                of {stats?.totalBeds ?? 0} beds
              </span>
            </div>
          </div>
        </Link>

        {/* Card 4: Occupancy Rate */}
        <Link
          href="/dashboard/allocations"
          className="group relative overflow-hidden rounded-2xl bg-white dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] hover:border-amber-500/40 p-5 flex items-center gap-4 transition-colors"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-amber-500/10 blur-xl"
          />
          <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center flex-shrink-0 text-amber-500 dark:text-amber-400">
            <Users strokeWidth={1.75} className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 dark:text-[#A1A1AA]">Occupancy Rate</p>
            <div className="flex items-baseline gap-2.5 mt-0.5">
              <span className="text-2xl sm:text-[26px] font-bold text-slate-900 dark:text-[#F4F4F5] tabular-nums leading-none">
                {stats?.occupancyPercentage ?? 0}%
              </span>
            </div>
          </div>
        </Link>
      </div>

      {/* Row 2: Quick Actions & Hostel Occupancy Ring */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Quick Actions Card (Col 1-7) */}
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] p-5 flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-4">
            <Zap strokeWidth={1.75} className="w-4 h-4 text-[#F43F5E]" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F4F4F5]">Quick Actions</h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
            <Link
              href="/dashboard/allocations"
              className="group rounded-xl bg-slate-50 dark:bg-[#1C1C22]/75 hover:bg-[#F43F5E]/10 border border-slate-200 dark:border-[#27272A] hover:border-[#F43F5E]/40 p-4 flex flex-col items-center justify-center text-center gap-2.5 transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F43F5E]/15 text-[#F43F5E] flex items-center justify-center group-hover:scale-105 transition-transform">
                <BedDouble strokeWidth={1.75} className="w-4 h-4" />
              </div>
              <span className="text-xs font-medium text-slate-800 dark:text-[#F4F4F5]">Allocate Bed</span>
            </Link>

            <Link
              href="/dashboard/leave"
              className="group rounded-xl bg-slate-50 dark:bg-[#1C1C22]/75 hover:bg-indigo-500/10 border border-slate-200 dark:border-[#27272A] hover:border-indigo-500/40 p-4 flex flex-col items-center justify-center text-center gap-2.5 transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-500 dark:text-indigo-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <CalendarDays strokeWidth={1.75} className="w-4 h-4" />
              </div>
              <span className="text-xs font-medium text-slate-800 dark:text-[#F4F4F5]">Issue Day Pass</span>
            </Link>

            <Link
              href="/dashboard/complaints"
              className="group rounded-xl bg-slate-50 dark:bg-[#1C1C22]/75 hover:bg-amber-500/10 border border-slate-200 dark:border-[#27272A] hover:border-amber-500/40 p-4 flex flex-col items-center justify-center text-center gap-2.5 transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-500 dark:text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <MessageSquareWarning strokeWidth={1.75} className="w-4 h-4" />
              </div>
              <span className="text-xs font-medium text-slate-800 dark:text-[#F4F4F5]">Raise Complaint</span>
            </Link>

            <Link
              href="/dashboard/residents"
              className="group rounded-xl bg-slate-50 dark:bg-[#1C1C22]/75 hover:bg-emerald-500/10 border border-slate-200 dark:border-[#27272A] hover:border-emerald-500/40 p-4 flex flex-col items-center justify-center text-center gap-2.5 transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <UserPlus strokeWidth={1.75} className="w-4 h-4" />
              </div>
              <span className="text-xs font-medium text-slate-800 dark:text-[#F4F4F5]">Add Resident</span>
            </Link>
          </div>
        </div>

        {/* Hostel Occupancy Ring Card (Col 8-12) */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <DoorOpen strokeWidth={1.75} className="w-4 h-4 text-[#F43F5E]" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F4F4F5]">Hostel Occupancy</h2>
            </div>
            <Link
              href="/dashboard/availability"
              className="text-xs text-[#F43F5E] hover:underline font-medium"
            >
              Bed Matrix &rarr;
            </Link>
          </div>

          <OccupancyRingCard
            occupied={stats?.occupiedBeds ?? 0}
            available={stats?.availableBeds ?? 0}
            total={stats?.totalBeds ?? 0}
            pct={stats?.occupancyPercentage ?? 0}
          />
        </div>
      </div>

      {/* Row 3: Recent Activities & Upcoming / Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Recent Activities Feed (Col 1-6) */}
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock strokeWidth={1.75} className="w-4 h-4 text-[#F43F5E]" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F4F4F5]">Recent Activities</h2>
            </div>
            <Link
              href="/dashboard/audit"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#F43F5E] hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {recentActivities.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-[#A1A1AA]">
              No recent system activity recorded yet.
            </div>
          ) : (
            <div className="space-y-3">
              {recentActivities.slice(0, 4).map((log) => {
                const formatted = formatAuditEntry(log);
                return (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-[#27272A]/60 last:border-b-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ActivityIconBadge kind={formatted.kind} tone={formatted.tone} />
                      <div className="min-w-0 text-xs">
                        <p className="text-slate-800 dark:text-[#F4F4F5] truncate">
                          <span className="font-semibold">{formatted.title}</span>
                          <span className="text-slate-400 dark:text-[#71717A] mx-1.5">&ndash;</span>
                          <span className="text-slate-600 dark:text-[#A1A1AA]">{formatted.detail}</span>
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400 dark:text-[#71717A] whitespace-nowrap flex-shrink-0">
                      {formatRelativeTime(log.createdAt)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming & Alerts Panel (Col 7-12) */}
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#111115] border border-slate-200 dark:border-[#27272A] p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertCircle strokeWidth={1.75} className="w-4 h-4 text-[#F43F5E]" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F4F4F5]">Upcoming &amp; Alerts</h2>
            </div>
            <Link
              href="/dashboard/reports"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#F43F5E] hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-3">
            <Link
              href="/dashboard/complaints"
              className="flex items-center justify-between px-4 py-3.5 rounded-xl bg-[#F43F5E]/10 hover:bg-[#F43F5E]/15 border border-[#F43F5E]/25 transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-[#F43F5E]/20 text-[#F43F5E] flex items-center justify-center flex-shrink-0">
                  <AlertCircle strokeWidth={1.75} className="w-4 h-4" />
                </div>
                <span className="text-xs sm:text-sm font-medium text-slate-900 dark:text-[#F4F4F5] truncate">
                  {openComplaintsCount} Pending Complaint{openComplaintsCount === 1 ? '' : 's'}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 dark:text-[#A1A1AA] group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
            </Link>

            <Link
              href="/dashboard/maintenance"
              className="flex items-center justify-between px-4 py-3.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/25 transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-500 dark:text-amber-400 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle strokeWidth={1.75} className="w-4 h-4" />
                </div>
                <span className="text-xs sm:text-sm font-medium text-slate-900 dark:text-[#F4F4F5] truncate">
                  {pendingMaintCount} Maintenance Request{pendingMaintCount === 1 ? '' : 's'}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 dark:text-[#A1A1AA] group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
            </Link>

            <Link
              href="/dashboard/fees"
              className="flex items-center justify-between px-4 py-3.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/25 transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-500 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                  <CreditCard strokeWidth={1.75} className="w-4 h-4" />
                </div>
                <span className="text-xs sm:text-sm font-medium text-slate-900 dark:text-[#F4F4F5] truncate">
                  Fee Due Reminders ({dueFeeCount})
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 dark:text-[#A1A1AA] group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
            </Link>

            {pendingLeavesCount > 0 && (
              <Link
                href="/dashboard/leave"
                className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/15 border border-indigo-500/25 transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-500 dark:text-indigo-400 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 strokeWidth={1.75} className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-medium text-slate-900 dark:text-[#F4F4F5] truncate">
                    {pendingLeavesCount} Pending Home / Day Pass{pendingLeavesCount === 1 ? '' : 'es'}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 dark:text-[#A1A1AA] group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
