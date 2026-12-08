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
  /* RESIDENT DASHBOARD VIEW                                                   */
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
      <div className="space-y-6">
        {/* Obsidian + Chrome + Laser Crimson Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0A0A0C] via-[#121217] to-[#1D060D] border border-[#E2E8F0]/20 text-white p-5 sm:p-6 shadow-xl">
          <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-[#FF003C]/20 blur-2xl pointer-events-none" />
          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[#FF003C] text-[11px] font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                Resident Personal Portal
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1 text-white">
                Welcome back, {currentUser.name}!
              </h1>
              <p className="text-slate-300 text-xs mt-1">
                Student ID: <span className="font-mono text-[#E2E8F0] font-bold">{residentData?.studentId || 'N/A'}</span> &bull; {residentData?.department} ({residentData?.course})
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 bg-[#E2E8F0]/10 text-[#E2E8F0] border border-[#E2E8F0]/25 text-xs font-bold rounded-full">
                Status: {residentData?.status || 'ACTIVE'}
              </span>
              <Link
                href="/dashboard/leave"
                className="px-3.5 py-1.5 bg-gradient-to-r from-[#FF003C] to-[#B9002B] text-white text-xs font-semibold rounded-xl shadow hover:brightness-110 transition"
              >
                + Apply Leave
              </Link>
            </div>
          </div>
        </div>

        {/* Resident Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Room & Bed */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 border-t-4 border-t-[#FF003C] shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Allocated Bed</span>
              <div className="p-2 rounded-lg bg-[#FF003C]/15 text-[#FF003C]">
                <Building2 className="w-4 h-4" />
              </div>
            </div>
            {activeAlloc ? (
              <div>
                <p className="text-2xl font-extrabold text-slate-900 font-mono">{activeAlloc.bed?.bedNumber}</p>
                <p className="text-xs text-slate-500 mt-1">
                  Room {activeAlloc.bed?.room?.roomNumber} &bull; {activeAlloc.bed?.room?.floor?.block?.name}
                </p>
                <span className="inline-block mt-2 px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-blue-100 text-blue-800">
                  {activeAlloc.checkInDate ? 'CHECKED IN' : 'ALLOCATED'}
                </span>
              </div>
            ) : (
              <div>
                <p className="text-sm font-bold text-amber-600">No Bed Allocated</p>
                <p className="text-xs text-slate-400 mt-1">Select an available room in your hostel block</p>
                <Link
                  href="/dashboard/choose-block"
                  className="inline-flex items-center gap-1 text-xs text-cyan-500 font-bold mt-2 hover:underline"
                >
                  <span>Choose Block &amp; Bed</span>
                  <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
            )}
          </div>

          {/* Fee Balance with Ring */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 border-t-4 border-t-emerald-500 shadow-sm flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-1">Fee Balance</span>
              <p className="text-2xl font-extrabold text-slate-900 tabular-nums">{formatCurrency(totalDue)}</p>
              <Link
                href="/dashboard/fees"
                className="inline-flex items-center gap-1 text-xs text-teal-600 font-semibold mt-2 hover:underline"
              >
                <span>View fee receipts</span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
            <FeeCollectionRing paid={totalPaid} total={totalBilled} />
          </div>

          {/* Pending Leaves */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 border-t-4 border-t-violet-500 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Leave Requests</span>
              <div className="p-2 rounded-lg bg-violet-500/15 text-violet-400">
                <CalendarDays className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 tabular-nums">{pendingLeaves}</p>
            <p className="text-xs text-slate-500 mt-1">Requests awaiting warden review</p>
            <Link
              href="/dashboard/leave"
              className="inline-flex items-center gap-1 text-xs text-teal-600 font-semibold mt-2 hover:underline"
            >
              <span>Manage leave requests</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Active Complaints */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 border-t-4 border-t-rose-500 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Open Grievances</span>
              <div className="p-2 rounded-lg bg-rose-500/15 text-rose-400">
                <MessageSquareWarning className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 tabular-nums">{openComplaints}</p>
            <p className="text-xs text-slate-500 mt-1">Active tickets under review</p>
            <Link
              href="/dashboard/complaints"
              className="inline-flex items-center gap-1 text-xs text-teal-600 font-semibold mt-2 hover:underline"
            >
              <span>Track or file complaint</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Recent Leave Status & Complaints Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Recent Leave Applications</h2>
              <Link href="/dashboard/leave" className="text-xs text-teal-600 hover:underline font-semibold">
                View All
              </Link>
            </div>
            {leaveRequests.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No leave requests submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {leaveRequests.slice(0, 3).map((l: any) => (
                  <div key={l.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">
                        {formatDate(l.fromDate)} &rarr; {formatDate(l.toDate)}
                      </span>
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
                    {l.reviewComments && (
                      <p className="text-slate-500 text-[11px] mt-1 italic">Remarks: {l.reviewComments}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Active Complaints</h2>
              <Link href="/dashboard/complaints" className="text-xs text-teal-600 hover:underline font-semibold">
                Submit New
              </Link>
            </div>
            {complaints.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No active grievances filed.</p>
            ) : (
              <div className="space-y-3">
                {complaints.slice(0, 3).map((c: any) => (
                  <div key={c.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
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
                    <span className="text-[10px] text-slate-400 mt-1 block">Category: {c.category}</span>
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
  /* WARDEN & ADMINISTRATOR DASHBOARDS                                         */
  /* ========================================================================= */
  const isAdmin = currentUser.role === 'ADMIN';

  return (
    <div className="space-y-6">
      {/* Obsidian + Chrome + Laser Crimson Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0A0A0C] via-[#121217] to-[#20060D] border border-[#E2E8F0]/20 p-5 sm:p-6 shadow-xl text-white">
        <div className="absolute -right-10 -top-10 w-56 h-56 rounded-full bg-[#FF003C]/20 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[#FF003C] text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              {isAdmin ? 'System Administration Command' : 'Warden Scoped Block Command'}
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white mt-1">
              {isAdmin ? 'Hostel Executive Overview' : 'Assigned Block Management'}
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">
              Live database monitoring of rooms, bed availability, financial dues, and workflow queues.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/dashboard/allocations"
              className="px-4 py-2 bg-gradient-to-r from-[#FF003C] to-[#B9002B] hover:brightness-110 text-white text-xs font-bold rounded-xl shadow-lg shadow-[#FF003C]/30 flex items-center gap-1.5 transition"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>Allocate Bed</span>
            </Link>
            <Link
              href="/dashboard/availability"
              className="px-4 py-2 bg-[#E2E8F0]/10 hover:bg-[#E2E8F0]/20 border border-[#E2E8F0]/30 text-[#E2E8F0] text-xs font-bold rounded-xl flex items-center gap-1.5 transition"
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              <span>Bed Grid</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Primary KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Residents */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 border-t-4 border-t-[#FF003C] shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Registered Residents</span>
            <div className="p-2 rounded-lg bg-[#FF003C]/15 text-[#FF003C]">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 tabular-nums">{stats?.totalResidents || 0}</p>
          <Link href="/dashboard/residents" className="inline-flex items-center gap-1 text-[11px] text-rose-500 font-semibold mt-2 hover:underline">
            <span>Manage residents</span>
            <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>

        {/* Occupancy Rate */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 border-t-4 border-t-slate-300 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Hostel Occupancy</span>
            <div className="p-2 rounded-lg bg-slate-200/15 text-slate-300">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 tabular-nums">{stats?.occupancyPercentage || 0}%</p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {stats?.occupiedBeds} occupied / {stats?.totalBeds} total beds
          </p>
        </div>

        {/* Available Beds */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 border-t-4 border-t-emerald-500 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Available Beds</span>
            <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-emerald-600 tabular-nums">{stats?.availableBeds || 0}</p>
          <Link href="/dashboard/availability" className="inline-flex items-center gap-1 text-[11px] text-teal-600 font-semibold mt-2 hover:underline">
            <span>Inspect free beds</span>
            <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>

        {/* Fee Collection Status */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 border-t-4 border-t-amber-500 shadow-sm flex items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Pending Action</span>
            <div className="flex items-baseline gap-1.5">
              <p className="text-3xl font-extrabold text-amber-600 tabular-nums">
                {(stats?.pendingLeaves || 0) + (stats?.openComplaints || 0) + (stats?.pendingMaintenance || 0)}
              </p>
              <span className="text-xs text-slate-500">items</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {stats?.pendingLeaves} leave &bull; {stats?.openComplaints} comp &bull; {stats?.pendingMaintenance} repair
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-400 self-start">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Admin Vibrant Dark Gradient Highlight Row */}
      {isAdmin && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            href="/dashboard/users"
            className="group p-5 rounded-2xl bg-gradient-to-br from-violet-950/90 via-[#151238] to-slate-900 border border-violet-500/40 hover:border-violet-400 text-white shadow-lg transition"
          >
            <div className="flex items-center justify-between text-violet-300 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">User Accounts & Logins</span>
              <Shield className="w-5 h-5 text-violet-400 group-hover:scale-110 transition" />
            </div>
            <p className="text-2xl font-extrabold tabular-nums">{stats?.totalUsers || 0}</p>
            <p className="text-xs text-slate-300 mt-1">
              {stats?.totalWardens} Wardens &bull; Bulk Student Provisioning &rarr;
            </p>
          </Link>

          <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-950/90 via-[#0d2729] to-slate-900 border border-emerald-500/40 text-white shadow-lg flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-300 block mb-1">
                Fee Collection Rate
              </span>
              <p className="text-xl font-extrabold tabular-nums">{formatCurrency(stats?.feeTotalPaid || 0)}</p>
              <p className="text-[11px] text-slate-300 mt-0.5">
                of {formatCurrency(stats?.feeTotalBilled || 0)} billed
              </p>
            </div>
            <FeeCollectionRing paid={stats?.feeTotalPaid || 0} total={stats?.feeTotalBilled || 0} />
          </div>

          <Link
            href="/dashboard/reports"
            className="group p-5 rounded-2xl bg-gradient-to-br from-cyan-950/90 via-[#0b233a] to-slate-900 border border-cyan-500/40 hover:border-cyan-400 text-white shadow-lg transition"
          >
            <div className="flex items-center justify-between text-cyan-300 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Analytics & CSV Center</span>
              <FileBarChart className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition" />
            </div>
            <p className="text-2xl font-extrabold">10 Live Reports</p>
            <p className="text-xs text-cyan-300 mt-1 font-semibold">
              Inspect financials & export datasets &rarr;
            </p>
          </Link>
        </div>
      )}

      {/* Interactive SVG Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bed Status Donut Chart */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Live Bed Status Distribution
              </h2>
              <p className="text-[11px] text-slate-500">Hover any segment or legend row to inspect counts</p>
            </div>
            <Link href="/dashboard/availability" className="text-xs text-teal-600 font-semibold hover:underline">
              Open Bed Matrix &rarr;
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

        {/* Block Capacity Grouped Bar Chart */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Block Capacity Comparison
              </h2>
              <p className="text-[11px] text-slate-500">Occupied vs free beds across residential wings</p>
            </div>
            <Link href="/dashboard/structure" className="text-xs text-teal-600 font-semibold hover:underline">
              Structure &rarr;
            </Link>
          </div>
          <BlockCapacityBarChart blocks={stats?.breakdownByBlock || []} />
        </div>
      </div>

      {/* Recent Audit Activities */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Recent System Activities
          </h2>
          <Link href="/dashboard/audit" className="text-xs text-teal-600 font-semibold hover:underline">
            View Full Audit Trail &rarr;
          </Link>
        </div>
        {recentActivities.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">No recent administrative actions recorded.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {recentActivities.map((act) => (
              <div
                key={act.id}
                className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-start justify-between text-xs hover:border-cyan-500/40 transition"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-cyan-500/15 text-cyan-500 mt-0.5">
                    <Clock className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">
                      {act.action} &bull; <span className="text-indigo-500 dark:text-indigo-300 font-semibold">{act.entityType}</span>
                    </p>
                    <p className="text-slate-500 text-[11px] mt-0.5">
                      Performed by <span className="font-semibold text-slate-700">{act.username}</span>
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap">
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
