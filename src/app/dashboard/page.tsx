'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  Building2,
  Grid3X3,
  CheckSquare,
  CreditCard,
  CalendarDays,
  MessageSquareWarning,
  Shield,
  Activity,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileBarChart,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { OccupancyDonutChart, BlockCapacityBarChart, FeeCollectionRing } from '@/components/Charts';

export default function DashboardPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [residentData, setResidentData] = useState<any>(null);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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
            const [occRes, availRes, resRes, leaveRes, compRes, maintRes, feesRes, usersRes, auditRes] =
              await Promise.all([
                fetch('/api/reports?type=occupancy'),
                fetch('/api/availability'),
                fetch('/api/residents'),
                fetch('/api/leave?status=PENDING'),
                fetch('/api/complaints?status=OPEN'),
                fetch('/api/maintenance?status=PENDING'),
                fetch('/api/fees'),
                userData.user.role === 'ADMIN' ? fetch('/api/users') : Promise.resolve(null),
                fetch('/api/audit?limit=6'),
              ]);

            const [
              occData,
              availData,
              residentsData,
              leavesData,
              complaintsData,
              maintenanceData,
              feesData,
              usersData,
              auditData,
            ] = await Promise.all([
              occRes.json(),
              availRes.json(),
              resRes.json(),
              leaveRes.json(),
              compRes.json(),
              maintRes.json(),
              feesRes.json(),
              usersRes ? usersRes.json() : Promise.resolve(null),
              auditRes.json(),
            ]);

            const bedsList = availData?.beds || [];
            const allocatedBedsCount = bedsList.filter((b: any) => b.status === 'ALLOCATED').length;
            const unavailableBedsCount = bedsList.filter((b: any) => b.status === 'UNAVAILABLE').length;
            const feeList = feesData?.feeRecords || [];
            const feeTotalBilled = feeList.reduce((acc: number, f: any) => acc + f.totalAmount, 0);
            const feeTotalPaid = feeList.reduce((acc: number, f: any) => acc + f.amountPaid, 0);

            setStats({
              totalResidents: residentsData.residents?.length || 0,
              totalBeds: occData.data?.totalBeds || 0,
              occupiedBeds: occData.data?.occupiedBeds || 0,
              availableBeds: occData.data?.availableBeds || 0,
              allocatedBeds: allocatedBedsCount,
              unavailableBeds: unavailableBedsCount,
              occupancyPercentage: occData.data?.occupancyPercentage || 0,
              breakdownByBlock: occData.data?.breakdownByBlock || [],
              pendingLeaves: leavesData.requests?.length || 0,
              openComplaints: complaintsData.complaints?.length || 0,
              pendingMaintenance: maintenanceData.requests?.length || 0,
              feeTotalBilled,
              feeTotalPaid,
              totalUsers: usersData?.users?.length || 0,
              totalWardens: usersData?.users?.filter((u: any) => u.role === 'WARDEN')?.length || 0,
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
      <div className="py-20 text-center">
        <div className="w-8 h-8 border-4 border-[#FF003C] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs text-slate-500 font-medium">Loading live hostel telemetry...</p>
      </div>
    );
  }

  if (!currentUser) return null;

  /* ========================================================================= */
  /* RESIDENT DASHBOARD VIEW — MODERN BENTO FORMAT                             */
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
        {/* Top Command Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#FF003C]">
              <span className="w-2 h-2 rounded-full bg-[#FF003C] animate-pulse shadow-[0_0_8px_#FF003C]" />
              <span>Student Workspace</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 mt-0.5">
              Welcome, {currentUser.name}
            </h1>
            <p className="text-xs text-slate-500">
              Roll No: <span className="font-mono font-bold text-slate-800">{residentData?.studentId || 'N/A'}</span> &bull; {residentData?.department} ({residentData?.course})
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard/choose-block"
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:border-[#FF003C]/50 text-xs font-bold text-slate-800 flex items-center gap-1.5 transition"
            >
              <Building2 className="w-3.5 h-3.5 text-[#FF003C]" />
              <span>My Block &amp; Room</span>
            </Link>
            <Link
              href="/dashboard/leave"
              className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 transition"
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Apply Home / Day Pass</span>
            </Link>
          </div>
        </div>

        {/* 12-Col Modern Bento Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Smart Room Key Card (Col 1-7) */}
          <div className="lg:col-span-7 rounded-2xl bg-gradient-to-br from-[#0A0A0C] via-[#121218] to-[#21060D] border border-[#E2E8F0]/20 p-6 text-white shadow-xl flex flex-col justify-between gap-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#FF003C] block">
                  Smart Room Pass
                </span>
                {activeAlloc ? (
                  <div className="mt-1">
                    <h2 className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight">
                      Room {activeAlloc.bed?.room?.roomNumber} &bull; Bed {activeAlloc.bed?.bedNumber}
                    </h2>
                    <p className="text-xs text-slate-300 mt-1">
                      {activeAlloc.bed?.room?.floor?.block?.hostel?.name || 'Hostel'} &bull;{' '}
                      {activeAlloc.bed?.room?.floor?.block?.name} &bull; {activeAlloc.bed?.room?.floor?.name}
                    </p>
                  </div>
                ) : (
                  <div className="mt-1">
                    <h2 className="text-xl font-bold text-amber-300">No Room Assigned Yet</h2>
                    <p className="text-xs text-slate-300 mt-1">
                      Select an eligible hostel block and bed in one click.
                    </p>
                  </div>
                )}
              </div>
              <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/20 text-[10px] font-bold uppercase tracking-wider">
                {activeAlloc ? (activeAlloc.checkInDate ? 'Checked In' : 'Allocated') : 'Unassigned'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
              <Link
                href="/dashboard/block-mates"
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition"
              >
                Block Mates Directory &rarr;
              </Link>
              {!activeAlloc && (
                <Link
                  href="/dashboard/choose-block"
                  className="px-3 py-1.5 rounded-lg bg-[#FF003C] hover:brightness-110 text-xs font-bold text-white transition"
                >
                  Select Room Now &rarr;
                </Link>
              )}
            </div>
          </div>

          {/* Fee & Action Pulse Bento (Col 8-12) */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  Fee Balance
                </span>
                <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                  {formatCurrency(totalDue)}
                </p>
                <Link
                  href="/dashboard/fees"
                  className="inline-flex items-center gap-1 text-[11px] text-rose-500 font-semibold mt-1 hover:underline"
                >
                  <span>Receipts &amp; Dues</span>
                  <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
              <FeeCollectionRing paid={totalPaid} total={totalBilled} />
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-200">
              <Link
                href="/dashboard/leave"
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#FF003C]/40 transition"
              >
                <span className="text-[10px] font-bold uppercase text-slate-500 block">Pending Passes</span>
                <span className="text-lg font-extrabold text-slate-900 tabular-nums">{pendingLeaves}</span>
              </Link>
              <Link
                href="/dashboard/complaints"
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#FF003C]/40 transition"
              >
                <span className="text-[10px] font-bold uppercase text-slate-500 block">Open Tickets</span>
                <span className="text-lg font-extrabold text-slate-900 tabular-nums">{openComplaints}</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Passes & Grievances */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Recent Home &amp; Day Passes</h2>
              <Link href="/dashboard/leave" className="text-xs text-rose-500 hover:underline font-semibold">
                View All
              </Link>
            </div>
            {leaveRequests.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No pass applications yet.</p>
            ) : (
              <div className="space-y-2.5">
                {leaveRequests.slice(0, 3).map((l: any) => (
                  <div key={l.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-200 text-slate-800">
                          {l.passType === 'DAY_PASS' ? 'DAY PASS' : 'HOME PASS'}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {formatDate(l.fromDate)} &rarr; {formatDate(l.toDate)}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                          l.status === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : l.status === 'REJECTED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {l.status}
                      </span>
                    </div>
                    <p className="text-slate-600 mt-1 line-clamp-1">{l.reason}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Active Complaints</h2>
              <Link href="/dashboard/complaints" className="text-xs text-rose-500 hover:underline font-semibold">
                Submit New
              </Link>
            </div>
            {complaints.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No active grievances filed.</p>
            ) : (
              <div className="space-y-2.5">
                {complaints.slice(0, 3).map((c: any) => (
                  <div key={c.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">{c.title}</span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                          c.status === 'RESOLVED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : c.status === 'IN_PROGRESS'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>
                    <p className="text-slate-600 mt-1 line-clamp-1">{c.description}</p>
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
  /* WARDEN & ADMINISTRATOR — MODERN BENTO COMMAND HUD FORMAT                  */
  /* ========================================================================= */
  const isAdmin = currentUser.role === 'ADMIN';
  const totalQueue = (stats?.pendingLeaves || 0) + (stats?.openComplaints || 0) + (stats?.pendingMaintenance || 0);
  const occPct = stats?.occupancyPercentage || 0;

  return (
    <div className="space-y-5">
      {/* Compact Command Header + Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#FF003C]">
            <span className="w-2 h-2 rounded-full bg-[#FF003C] animate-pulse shadow-[0_0_8px_#FF003C]" />
            <span>{isAdmin ? 'Live Command HUD' : 'Warden Scoped HUD'}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 mt-0.5">
            {isAdmin ? 'Hostel Control Center' : 'Assigned Block Operations'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/structure"
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:border-[#FF003C]/50 text-xs font-bold text-slate-800 flex items-center gap-1.5 transition"
          >
            <Building2 className="w-3.5 h-3.5 text-[#FF003C]" />
            <span>Structure Setup</span>
          </Link>
          <Link
            href="/dashboard/allocations"
            className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 transition"
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>Allocate Bed</span>
          </Link>
        </div>
      </div>

      {/* 12-Col Telemetry Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Main Telemetry Capacity Bento Card (Col 1-8) */}
        <div className="lg:col-span-8 rounded-2xl bg-gradient-to-br from-[#0A0A0C] via-[#121218] to-[#20060D] border border-[#E2E8F0]/20 p-5 sm:p-6 text-white shadow-xl flex flex-col justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#E2E8F0]/60 block">
                Real-Time Accommodation Utilization
              </span>
              <div className="flex items-baseline gap-2.5 mt-1">
                <span className="text-3xl sm:text-4xl font-extrabold tabular-nums text-white">{occPct}%</span>
                <span className="text-xs text-[#FF003C] font-semibold">
                  {stats?.occupiedBeds || 0} of {stats?.totalBeds || 0} beds active
                </span>
              </div>
            </div>
            <Link
              href="/dashboard/availability"
              className="self-start px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-[#E2E8F0] transition"
            >
              Open Bed Matrix &rarr;
            </Link>
          </div>

          {/* Slim Laser Crimson Progress Track */}
          <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#FF003C] to-rose-400 transition-all duration-500 shadow-[0_0_12px_#FF003C]"
              style={{ width: `${Math.min(100, occPct)}%` }}
            />
          </div>

          {/* 4 Inline Compact Metrics Inside One Unified Card */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/10">
            <Link href="/dashboard/residents" className="group">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Residents</span>
              <span className="text-xl font-extrabold text-white group-hover:text-[#FF003C] tabular-nums transition">
                {stats?.totalResidents || 0}
              </span>
            </Link>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Occupied</span>
              <span className="text-xl font-extrabold text-[#FF003C] tabular-nums">{stats?.occupiedBeds || 0}</span>
            </div>
            <Link href="/dashboard/availability" className="group">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Free Beds</span>
              <span className="text-xl font-extrabold text-emerald-400 group-hover:underline tabular-nums">
                {stats?.availableBeds || 0}
              </span>
            </Link>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Total Capacity</span>
              <span className="text-xl font-extrabold text-[#E2E8F0] tabular-nums">{stats?.totalBeds || 0}</span>
            </div>
          </div>
        </div>

        {/* Financial & Action Queue Bento Card (Col 9-12) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Fee Collection
              </span>
              <p className="text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                {formatCurrency(stats?.feeTotalPaid || 0)}
              </p>
              <p className="text-[11px] text-slate-500">
                of {formatCurrency(stats?.feeTotalBilled || 0)} billed
              </p>
            </div>
            <FeeCollectionRing paid={stats?.feeTotalPaid || 0} total={stats?.feeTotalBilled || 0} />
          </div>

          <div className="pt-3 border-t border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                Pending Action Queue
              </span>
              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold text-[10px]">
                {totalQueue} items
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <Link
                href="/dashboard/leave"
                className="p-2 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#FF003C]/50 transition"
              >
                <span className="block text-sm font-extrabold text-slate-900 tabular-nums">
                  {stats?.pendingLeaves || 0}
                </span>
                <span className="text-[10px] text-slate-500">Passes</span>
              </Link>
              <Link
                href="/dashboard/complaints"
                className="p-2 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#FF003C]/50 transition"
              >
                <span className="block text-sm font-extrabold text-slate-900 tabular-nums">
                  {stats?.openComplaints || 0}
                </span>
                <span className="text-[10px] text-slate-500">Issues</span>
              </Link>
              <Link
                href="/dashboard/maintenance"
                className="p-2 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#FF003C]/50 transition"
              >
                <span className="block text-sm font-extrabold text-slate-900 tabular-nums">
                  {stats?.pendingMaintenance || 0}
                </span>
                <span className="text-[10px] text-slate-500">Repairs</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Unified Obsidian Quick Workspace Modules (Replaces old multi-color row) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Link
          href="/dashboard/residents"
          className="group bg-white p-4 rounded-2xl border border-slate-200 hover:border-[#FF003C]/60 transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#FF003C]/12 text-[#FF003C]">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">Students Directory</p>
              <p className="text-[11px] text-slate-500">Building &amp; block roster</p>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#FF003C] transition" />
        </Link>

        <Link
          href="/dashboard/fees"
          className="group bg-white p-4 rounded-2xl border border-slate-200 hover:border-[#FF003C]/60 transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-slate-200/20 text-slate-400">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">Fee Ledger &amp; Receipts</p>
              <p className="text-[11px] text-slate-500">Dues &amp; payments</p>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#FF003C] transition" />
        </Link>

        {isAdmin ? (
          <Link
            href="/dashboard/users"
            className="group bg-white p-4 rounded-2xl border border-slate-200 hover:border-[#FF003C]/60 transition flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#FF003C]/12 text-[#FF003C]">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">Warden Block Scope</p>
                <p className="text-[11px] text-slate-500">
                  {stats?.totalWardens || 0} Wardens &bull; {stats?.totalUsers || 0} Users
                </p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#FF003C] transition" />
          </Link>
        ) : (
          <Link
            href="/dashboard/leave"
            className="group bg-white p-4 rounded-2xl border border-slate-200 hover:border-[#FF003C]/60 transition flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#FF003C]/12 text-[#FF003C]">
                <CalendarDays className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">Home &amp; Day Passes</p>
                <p className="text-[11px] text-slate-500">Approve student passes</p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#FF003C] transition" />
          </Link>
        )}

        <Link
          href="/dashboard/reports"
          className="group bg-white p-4 rounded-2xl border border-slate-200 hover:border-[#FF003C]/60 transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-slate-200/20 text-slate-300">
              <FileBarChart className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">10 Live Reports</p>
              <p className="text-[11px] text-slate-500">Analytics &amp; CSV exports</p>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#FF003C] transition" />
        </Link>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Bed Status Distribution
              </h2>
              <p className="text-[11px] text-slate-500">Hover any segment to inspect</p>
            </div>
            <Link href="/dashboard/availability" className="text-xs text-rose-500 font-semibold hover:underline">
              Bed Matrix &rarr;
            </Link>
          </div>
          <OccupancyDonutChart
            available={stats?.availableBeds || 0}
            occupied={stats?.occupiedBeds || 0}
            allocated={stats?.allocatedBeds || 0}
            unavailable={stats?.unavailableBeds || 0}
            total={stats?.totalBeds || 0}
          />
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Block Capacity Comparison
              </h2>
              <p className="text-[11px] text-slate-500">Occupied vs free across blocks</p>
            </div>
            <Link href="/dashboard/structure" className="text-xs text-rose-500 font-semibold hover:underline">
              Structure &rarr;
            </Link>
          </div>
          <BlockCapacityBarChart blocks={stats?.breakdownByBlock || []} />
        </div>
      </div>

      {/* Live Timeline Activity Stream */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Recent System Timeline
          </h2>
          <Link href="/dashboard/audit" className="text-xs text-rose-500 font-semibold hover:underline">
            Full Audit Log &rarr;
          </Link>
        </div>
        {recentActivities.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">No recent administrative actions recorded.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {recentActivities.map((act) => (
              <div
                key={act.id}
                className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs hover:border-[#FF003C]/40 transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[#FF003C] flex-shrink-0 shadow-[0_0_6px_#FF003C]" />
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">
                      {act.action} &bull; <span className="text-slate-500 font-semibold">{act.entityType}</span>
                    </p>
                    <p className="text-slate-500 text-[11px] truncate">by {act.username}</p>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap ml-2">
                  {new Date(act.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
