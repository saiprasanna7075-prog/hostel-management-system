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
  Wrench,
  Shield,
  Activity,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  FileBarChart,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';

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
            // Load resident personal dashboard
            if (userData.user.resident?.id) {
              const resRes = await fetch(`/api/residents/${userData.user.resident.id}`);
              const resJson = await resRes.json();
              if (resJson.success) {
                setResidentData(resJson.resident);
              }
            }
          } else {
            // Load staff/admin dashboard stats from DB
            const [occRes, resRes, leaveRes, compRes, maintRes, usersRes, auditRes] = await Promise.all([
              fetch('/api/reports?type=occupancy'),
              fetch('/api/residents'),
              fetch('/api/leave?status=PENDING'),
              fetch('/api/complaints?status=OPEN'),
              fetch('/api/maintenance?status=PENDING'),
              userData.user.role === 'ADMIN' ? fetch('/api/users') : Promise.resolve(null),
              fetch('/api/audit?limit=6'),
            ]);

            const occData = await occRes.json();
            const residentsData = await resRes.json();
            const leavesData = await leaveRes.json();
            const complaintsData = await compRes.json();
            const maintenanceData = await maintRes.json();
            const usersData = usersRes ? await usersRes.json() : null;
            const auditData = await auditRes.json();

            setStats({
              totalResidents: residentsData.residents?.length || 0,
              totalBeds: occData.data?.totalBeds || 0,
              occupiedBeds: occData.data?.occupiedBeds || 0,
              availableBeds: occData.data?.availableBeds || 0,
              occupancyPercentage: occData.data?.occupancyPercentage || 0,
              breakdownByBlock: occData.data?.breakdownByBlock || [],
              pendingLeaves: leavesData.requests?.length || 0,
              openComplaints: complaintsData.complaints?.length || 0,
              pendingMaintenance: maintenanceData.requests?.length || 0,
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
        <div className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-xs text-slate-500 font-medium">Loading live dashboard metrics...</p>
      </div>
    );
  }

  if (!currentUser) return null;

  /* ========================================================================= */
  /* RESIDENT DASHBOARD VIEW                                                  */
  /* ========================================================================= */
  if (currentUser.role === 'RESIDENT') {
    const activeAlloc = residentData?.allocations?.find((a: any) => a.status === 'ACTIVE');
    const feeRecords = residentData?.feeRecords || [];
    const totalDue = feeRecords.reduce((acc: number, f: any) => acc + f.balance, 0);
    const leaveRequests = residentData?.leaveRequests || [];
    const pendingLeaves = leaveRequests.filter((l: any) => l.status === 'PENDING').length;
    const complaints = residentData?.complaints || [];
    const openComplaints = complaints.filter((c: any) => c.status === 'OPEN' || c.status === 'IN_PROGRESS').length;
    const maintenance = residentData?.maintenanceRequests || [];

    return (
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-xl p-6 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="text-teal-400 text-xs font-semibold uppercase tracking-wider">Resident Portal</span>
              <h1 className="text-2xl font-bold tracking-tight mt-1">Welcome back, {currentUser.name}!</h1>
              <p className="text-slate-300 text-xs mt-1">
                Student ID: <span className="font-mono text-white">{residentData?.studentId || 'N/A'}</span> &bull; {residentData?.department} ({residentData?.course})
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-semibold rounded-full">
                Status: {residentData?.status || 'ACTIVE'}
              </span>
            </div>
          </div>
        </div>

        {/* Resident Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Room & Bed */}
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Allocated Bed</span>
              <Building2 className="w-4 h-4 text-teal-600" />
            </div>
            {activeAlloc ? (
              <div>
                <p className="text-2xl font-bold text-slate-900">{activeAlloc.bed?.bedNumber}</p>
                <p className="text-xs text-slate-500 mt-1">
                  Room {activeAlloc.bed?.room?.roomNumber} &bull; {activeAlloc.bed?.room?.floor?.block?.name}
                </p>
                <span className="inline-block mt-2 px-2 py-0.5 text-[10px] font-semibold rounded bg-blue-100 text-blue-800">
                  {activeAlloc.checkInDate ? 'CHECKED IN' : 'ALLOCATED'}
                </span>
              </div>
            ) : (
              <div>
                <p className="text-sm font-semibold text-amber-600">No Bed Allocated</p>
                <p className="text-xs text-slate-400 mt-1">Contact hostel warden for room assignment</p>
              </div>
            )}
          </div>

          {/* Fee Balance */}
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Fee Balance</span>
              <CreditCard className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalDue)}</p>
            <p className="text-xs text-slate-500 mt-1">
              {totalDue === 0 ? 'All dues cleared' : 'Outstanding term balance'}
            </p>
            <Link
              href="/dashboard/fees"
              className="inline-flex items-center gap-1 text-xs text-teal-600 font-semibold mt-2 hover:underline"
            >
              <span>View fee details</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Pending Leaves */}
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Leave Requests</span>
              <CalendarDays className="w-4 h-4 text-indigo-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{pendingLeaves}</p>
            <p className="text-xs text-slate-500 mt-1">Requests currently in review</p>
            <Link
              href="/dashboard/leave"
              className="inline-flex items-center gap-1 text-xs text-teal-600 font-semibold mt-2 hover:underline"
            >
              <span>Submit or view leave</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Active Complaints */}
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Complaints & Repairs</span>
              <MessageSquareWarning className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{openComplaints}</p>
            <p className="text-xs text-slate-500 mt-1">Open tickets undergoing action</p>
            <Link
              href="/dashboard/complaints"
              className="inline-flex items-center gap-1 text-xs text-teal-600 font-semibold mt-2 hover:underline"
            >
              <span>Track resolution</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Recent Leave Status & Complaints Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Leave Applications */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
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
                  <div key={l.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200/60 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800">
                        {formatDate(l.fromDate)} &rarr; {formatDate(l.toDate)}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded ${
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

          {/* Grievance & Maintenance Tracking */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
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
                  <div key={c.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200/60 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800">{c.title}</span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded ${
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
      {/* Top Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-teal-600 text-xs font-semibold uppercase tracking-wider">
            {isAdmin ? 'System Administration' : 'Warden Operations'} Dashboard
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            {isAdmin ? 'Hostel Executive Overview' : 'Daily Hostel Management'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Centralized monitoring of rooms, bed availability, allocations, and requests.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/allocations"
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm flex items-center gap-1.5 transition"
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>Allocate Bed</span>
          </Link>
          <Link
            href="/dashboard/availability"
            className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold rounded-lg shadow-sm flex items-center gap-1.5 transition"
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            <span>Bed Grid</span>
          </Link>
        </div>
      </div>

      {/* Primary Metric KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Residents */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Registered Residents</span>
            <Users className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{stats?.totalResidents || 0}</p>
          <Link href="/dashboard/residents" className="inline-flex items-center gap-1 text-[11px] text-teal-600 font-medium mt-2 hover:underline">
            <span>Manage residents</span>
            <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>

        {/* Occupancy Rate */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Hostel Occupancy</span>
            <Activity className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{stats?.occupancyPercentage || 0}%</p>
          <p className="text-xs text-slate-500 mt-1">
            {stats?.occupiedBeds} occupied / {stats?.totalBeds} total beds
          </p>
        </div>

        {/* Available Beds */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Available Beds</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-emerald-600">{stats?.availableBeds || 0}</p>
          <Link href="/dashboard/availability" className="inline-flex items-center gap-1 text-[11px] text-teal-600 font-medium mt-2 hover:underline">
            <span>View free beds grid</span>
            <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>

        {/* Action Pending Items */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Pending Action</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-3xl font-bold text-amber-600">
              {(stats?.pendingLeaves || 0) + (stats?.openComplaints || 0)}
            </p>
            <span className="text-xs text-slate-500">requests</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {stats?.pendingLeaves} leave &bull; {stats?.openComplaints} complaints &bull; {stats?.pendingMaintenance} repairs
          </p>
        </div>
      </div>

      {/* Admin Extra Metrics if Administrator */}
      {isAdmin && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-900 text-white p-5 rounded-xl border border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Total Accounts</span>
              <Shield className="w-4 h-4 text-teal-400" />
            </div>
            <p className="text-2xl font-bold text-white">{stats?.totalUsers || 0}</p>
            <p className="text-xs text-slate-400 mt-1">
              {stats?.totalWardens} Staff Wardens &bull; System Administrators &bull; Students
            </p>
          </div>
          <div className="bg-slate-900 text-white p-5 rounded-xl border border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Hostel Blocks</span>
              <Building2 className="w-4 h-4 text-teal-400" />
            </div>
            <p className="text-2xl font-bold text-white">{stats?.breakdownByBlock?.length || 0}</p>
            <p className="text-xs text-slate-400 mt-1">Configured residential wings</p>
          </div>
          <div className="bg-slate-900 text-white p-5 rounded-xl border border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Reports & Audit</span>
              <FileBarChart className="w-4 h-4 text-teal-400" />
            </div>
            <p className="text-2xl font-bold text-white">10 Reports</p>
            <Link href="/dashboard/reports" className="text-xs text-teal-400 hover:underline font-semibold mt-1 inline-block">
              Generate administrative analytics &rarr;
            </Link>
          </div>
        </div>
      )}

      {/* Block Breakdown & Recent Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Block Breakdown */}
        <div className="lg:col-span-1 bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
            Occupancy by Block
          </h2>
          {stats?.breakdownByBlock?.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No hostel blocks created yet.</p>
          ) : (
            <div className="space-y-4">
              {stats?.breakdownByBlock?.map((b: any, idx: number) => (
                <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-800 mb-1.5">
                    <span>{b.blockName}</span>
                    <span className="text-teal-600">{b.occupancyPercentage}%</span>
                  </div>
                  {/* Progress bar */}
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-teal-600 rounded-full transition-all"
                      style={{ width: `${b.occupancyPercentage}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500 mt-1.5">
                    <span>{b.occupiedBeds} occupied</span>
                    <span>{b.availableBeds} free</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Audit Activities */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Recent System Activities
            </h2>
            <Link href="/dashboard/audit" className="text-xs text-teal-600 font-semibold hover:underline">
              View Audit Log
            </Link>
          </div>
          {recentActivities.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No recent administrative actions recorded.</p>
          ) : (
            <div className="space-y-3">
              {recentActivities.map((act) => (
                <div
                  key={act.id}
                  className="p-3 bg-slate-50 rounded-lg border border-slate-200/80 flex items-start justify-between text-xs"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-1.5 rounded bg-slate-200 text-slate-700 mt-0.5">
                      <Clock className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">
                        {act.action} &bull; <span className="text-slate-600 font-normal">{act.entityType}</span>
                      </p>
                      <p className="text-slate-500 text-[11px] mt-0.5">
                        Performed by <span className="font-medium text-slate-700">{act.username}</span>
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 whitespace-nowrap">
                    {new Date(act.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
