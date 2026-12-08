'use client';

import React, { useState, useEffect } from 'react';
import {
  Shield,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Lock,
  UserCheck,
  UserX,
  X,
  Search,
  KeyRound,
  Download,
  Users,
  GraduationCap,
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  Building2,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [unprovisioned, setUnprovisioned] = useState<any[]>([]);
  const [buildings, setBuildings] = useState<any[]>([]);
  const [currentUserRole, setCurrentUserRole] = useState<string>('ADMIN');
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedUserForReset, setSelectedUserForReset] = useState<any | null>(null);
  const [selectedWardenForScope, setSelectedWardenForScope] = useState<any | null>(null);
  const [selectedHostelScopes, setSelectedHostelScopes] = useState<string[]>([]);
  const [selectedBlockScopes, setSelectedBlockScopes] = useState<string[]>([]);

  // Forms
  const [createForm, setCreateForm] = useState({
    username: '',
    password: '',
    name: '',
    role: 'RESIDENT',
    email: '',
    phone: '',
    residentId: '',
    wardenHostelId: '',
    wardenBlockId: '',
  });

  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [bulkPasswordValue, setBulkPasswordValue] = useState('Student@123');

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadData = () => {
    setLoading(true);
    Promise.all([fetch('/api/auth/me').then((r) => r.json()), fetch('/api/users').then((r) => r.json())])
      .then(([meData, data]) => {
        if (meData.success && meData.user) {
          setCurrentUserRole(meData.user.role);
        }
        if (data.success) {
          setUsers(data.users || []);
          setUnprovisioned(data.unprovisionedResidents || []);
          setBuildings(data.buildings || []);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCopyUsername = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.username.trim() || !createForm.password.trim() || !createForm.name.trim()) {
      setMessage({ type: 'error', text: 'Username, password and full name are mandatory' });
      return;
    }

    setSubmitting(true);
    try {
      const assignments =
        createForm.role === 'WARDEN' && (createForm.wardenBlockId || createForm.wardenHostelId)
          ? [
              {
                hostelId: createForm.wardenHostelId || null,
                blockId: createForm.wardenBlockId || null,
              },
            ]
          : undefined;

      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: createForm.username,
          password: createForm.password,
          name: createForm.name,
          role: createForm.role,
          email: createForm.email,
          phone: createForm.phone,
          residentId: createForm.residentId,
          assignments,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.message || 'Failed to create user account' });
      } else {
        setMessage({ type: 'success', text: `Account for ${data.user?.username || createForm.username} created successfully!` });
        setShowCreateModal(false);
        setCreateForm({
          username: '',
          password: '',
          name: '',
          role: 'RESIDENT',
          email: '',
          phone: '',
          residentId: '',
          wardenHostelId: '',
          wardenBlockId: '',
        });
        loadData();
      }
    } catch {
      setMessage({ type: 'error', text: 'Network communication failure' });
    } finally {
      setSubmitting(false);
    }
  };

  const openAssignScopeModal = (u: any) => {
    const existingHostelWhole: string[] = [];
    const existingBlocks: string[] = [];
    for (const a of u.wardenAssignments || []) {
      if (a.blockId) {
        existingBlocks.push(a.blockId);
      } else if (a.hostelId) {
        existingHostelWhole.push(a.hostelId);
      }
    }
    setSelectedWardenForScope(u);
    setSelectedHostelScopes(existingHostelWhole);
    setSelectedBlockScopes(existingBlocks);
    setShowAssignModal(true);
  };

  const handleSaveWardenScope = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWardenForScope) return;

    const assignments = [
      ...selectedHostelScopes.map((hostelId) => ({ hostelId, blockId: null })),
      ...selectedBlockScopes.map((blockId) => ({ blockId })),
    ];

    setSubmitting(true);
    try {
      const res = await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ASSIGN_WARDEN',
          userId: selectedWardenForScope.id,
          assignments,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.message || 'Failed to assign warden scope' });
      } else {
        setMessage({ type: 'success', text: data.message || 'Warden block/building scope updated!' });
        setShowAssignModal(false);
        setSelectedWardenForScope(null);
        loadData();
      }
    } catch {
      setMessage({ type: 'error', text: 'Network communication failure' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForReset || !resetPasswordValue.trim() || resetPasswordValue.length < 6) {
      setMessage({ type: 'error', text: 'Password must be at least 6 characters long' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'RESET_PASSWORD',
          userId: selectedUserForReset.id,
          newPassword: resetPasswordValue.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.message || 'Failed to reset password' });
      } else {
        setMessage({
          type: 'success',
          text: `Password for ${selectedUserForReset.username} was reset successfully to: ${resetPasswordValue}`,
        });
        setShowResetModal(false);
        setSelectedUserForReset(null);
        setResetPasswordValue('');
      }
    } catch {
      setMessage({ type: 'error', text: 'Network communication failure' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkProvision = async () => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'BULK_PROVISION',
          defaultPassword: bulkPasswordValue || 'Student@123',
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.message || 'Failed to bulk-provision accounts' });
      } else {
        setMessage({
          type: 'success',
          text: data.message || 'Bulk student credentials generated successfully!',
        });
        setShowBulkModal(false);
        loadData();
      }
    } catch {
      setMessage({ type: 'error', text: 'Network communication failure' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (userId: string, currentStatus: string, username: string) => {
    const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    if (!confirm(`Change account status for ${username} to ${newStatus}?`)) return;

    try {
      const res = await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, status: newStatus }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.message || 'Failed to update account status' });
      } else {
        setMessage({ type: 'success', text: `Account for ${username} is now ${newStatus}!` });
        loadData();
      }
    } catch {
      setMessage({ type: 'error', text: 'Network communication failure' });
    }
  };

  const handleExportCSV = () => {
    const studentUsers = users.filter((u) => u.role === 'RESIDENT');
    if (studentUsers.length === 0) {
      alert('No student accounts found to export.');
      return;
    }

    const headers = ['Student ID', 'Full Name', 'Username', 'Email', 'Phone', 'Department', 'Course', 'Status'];
    const rows = studentUsers.map((u) => [
      `"${u.resident?.studentId || '-'}"`,
      `"${u.name}"`,
      `"${u.username}"`,
      `"${u.email || ''}"`,
      `"${u.phone || ''}"`,
      `"${u.resident?.department || ''}"`,
      `"${u.resident?.course || ''}"`,
      `"${u.status}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `student_login_credentials_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // KPI calculations
  const totalUsers = users.length;
  const studentCount = users.filter((u) => u.role === 'RESIDENT').length;
  const wardenCount = users.filter((u) => u.role === 'WARDEN').length;
  const adminCount = users.filter((u) => u.role === 'ADMIN').length;
  const unprovisionedCount = unprovisioned.length;

  // Filtered users
  const filteredUsers = users.filter((u) => {
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    const matchesStatus = statusFilter === 'ALL' || u.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.username.toLowerCase().includes(q) ||
      u.name.toLowerCase().includes(q) ||
      (u.email && u.email.toLowerCase().includes(q)) ||
      (u.resident?.studentId && u.resident.studentId.toLowerCase().includes(q));

    return matchesRole && matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-teal-600" />
            <span>User Accounts & Credential Management</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Admin hub to provision student logins in bulk, issue warden accounts, and manage passwords.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Export CSV */}
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold rounded-lg shadow-2xs transition"
            title="Download CSV of student credentials for distribution"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export Student Credentials</span>
          </button>

          {/* Bulk Provision (Admin only) */}
          {currentUserRole === 'ADMIN' && (
            <>
              <button
                onClick={() => setShowBulkModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-2xs transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Bulk Provision Students</span>
                {unprovisionedCount > 0 && (
                  <span className="ml-1 px-1.5 py-0.2 bg-white text-teal-800 text-[10px] font-bold rounded-full">
                    {unprovisionedCount} pending
                  </span>
                )}
              </button>

              {/* Create User Button */}
              <button
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-2xs transition"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Issue New Credentials</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[11px] font-medium text-slate-500">Total System Logins</p>
          <p className="text-xl font-bold text-slate-900 mt-1">{totalUsers}</p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[11px] font-medium text-slate-500 flex items-center justify-between">
            <span>Student Logins</span>
            <GraduationCap className="w-3.5 h-3.5 text-indigo-500" />
          </p>
          <p className="text-xl font-bold text-indigo-600 mt-1">{studentCount}</p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[11px] font-medium text-slate-500 flex items-center justify-between">
            <span>Hostel Wardens</span>
            <Shield className="w-3.5 h-3.5 text-teal-600" />
          </p>
          <p className="text-xl font-bold text-teal-700 mt-1">{wardenCount}</p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[11px] font-medium text-slate-500 flex items-center justify-between">
            <span>Administrators</span>
            <KeyRound className="w-3.5 h-3.5 text-purple-600" />
          </p>
          <p className="text-xl font-bold text-purple-700 mt-1">{adminCount}</p>
        </div>

        <div
          className={`p-3.5 rounded-xl border shadow-2xs transition ${
            unprovisionedCount > 0
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <p className="text-[11px] font-medium">Unprovisioned Students</p>
          <p className="text-xl font-bold mt-1">
            {unprovisionedCount > 0 ? `${unprovisionedCount} Pending` : 'All Provisioned ✓'}
          </p>
        </div>
      </div>

      {/* Notification Banner */}
      {message && (
        <div
          className={`p-3 text-xs rounded-lg flex items-center justify-between gap-2 shadow-2xs ${
            message.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage(null)} className="text-slate-400 hover:text-slate-600">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filters & Search */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search username, name, student ID or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 transition"
          />
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mr-1">Role:</span>
          {(['ALL', 'RESIDENT', 'WARDEN', 'ADMIN'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition ${
                roleFilter === r
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              {r === 'ALL' ? 'All Roles' : r === 'RESIDENT' ? 'Students' : r === 'WARDEN' ? 'Wardens' : 'Admins'}
            </button>
          ))}

          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider ml-2 mr-1">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2 py-1 text-xs bg-slate-100 border border-slate-200 rounded-md text-slate-700 focus:outline-none"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-xs text-slate-500">
            <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            Loading accounts and credentials...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-500">
            No accounts match the current search or filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Username / Login ID</th>
                  <th className="py-3 px-4">Full Name & Contact</th>
                  <th className="py-3 px-4">Roll No / Assigned Scope</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Account Status</th>
                  <th className="py-3 px-4">Created Date</th>
                  <th className="py-3 px-4 text-right">Credential & Access Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => {
                  const isActive = u.status === 'ACTIVE';
                  const isResident = u.role === 'RESIDENT';

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/80 transition">
                      {/* Username with Copy Tool */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-semibold text-slate-900 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                            {u.username}
                          </span>
                          <button
                            onClick={() => handleCopyUsername(u.username, u.id)}
                            title="Copy username to clipboard"
                            className="text-slate-400 hover:text-slate-600 transition"
                          >
                            {copiedId === u.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Full Name & Email */}
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-900 block">{u.name}</span>
                        <span className="text-[11px] text-slate-500 block">{u.email || u.phone || 'No email provided'}</span>
                      </td>

                      {/* Student ID / Assigned Warden Scope */}
                      <td className="py-3 px-4">
                        {isResident && u.resident ? (
                          <div>
                            <span className="font-mono font-bold text-indigo-700 block">
                              {u.resident.studentId}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {u.resident.department} ({u.resident.course})
                            </span>
                          </div>
                        ) : u.role === 'WARDEN' ? (
                          u.wardenAssignments && u.wardenAssignments.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {u.wardenAssignments.map((wa: any) => (
                                <span
                                  key={wa.id}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-semibold"
                                >
                                  <Building2 className="w-2.5 h-2.5 text-rose-500" />
                                  {wa.block
                                    ? `${wa.block.hostel?.name || ''} • ${wa.block.name}`
                                    : `${wa.hostel?.name || ''} (All Blocks)`}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold">
                              Unassigned (0 Blocks)
                            </span>
                          )
                        ) : (
                          <span className="text-slate-500 font-medium text-[11px]">All Buildings & Blocks</span>
                        )}
                      </td>

                      {/* Role Badge */}
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase ${
                            u.role === 'ADMIN'
                              ? 'bg-purple-100 text-purple-800 border border-purple-200'
                              : u.role === 'WARDEN'
                              ? 'bg-teal-100 text-teal-800 border border-teal-200'
                              : 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                          }`}
                        >
                          {u.role === 'RESIDENT' ? 'STUDENT' : u.role}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isActive
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-rose-100 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{formatDate(u.createdAt)}</td>

                      {/* Action Buttons */}
                      <td className="py-3 px-4 text-right">
                        {currentUserRole === 'ADMIN' ? (
                          <div className="inline-flex flex-wrap justify-end items-center gap-1.5">
                            {u.role === 'WARDEN' && (
                              <button
                                onClick={() => openAssignScopeModal(u)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded transition"
                                title="Assign Warden to specific Building(s) or Block(s)"
                              >
                                <Building2 className="w-3 h-3" />
                                <span>Assign Scope</span>
                              </button>
                            )}
                            {/* Reset Password Button */}
                            <button
                              onClick={() => {
                                setSelectedUserForReset(u);
                                setResetPasswordValue(u.role === 'RESIDENT' ? 'Student@123' : 'Pass@2026');
                                setShowResetModal(true);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded transition"
                              title="Reset password for this account"
                            >
                              <KeyRound className="w-3 h-3 text-slate-500" />
                              <span>Reset Password</span>
                            </button>

                            {/* Toggle Active / Inactive */}
                            <button
                              onClick={() => handleToggleStatus(u.id, u.status, u.username)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded transition ${
                                isActive
                                  ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                              }`}
                            >
                              {isActive ? (
                                <>
                                  <UserX className="w-3 h-3" />
                                  <span>Deactivate</span>
                                </>
                              ) : (
                                <>
                                  <UserCheck className="w-3 h-3" />
                                  <span>Activate</span>
                                </>
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">View Only (Admin Controls)</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL 1: Create Account / Issue Credentials */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-teal-600" />
                <span>Issue New Login Credentials</span>
              </h2>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Account Role *</label>
                <select
                  value={createForm.role}
                  onChange={(e) => {
                    const r = e.target.value;
                    setCreateForm({
                      ...createForm,
                      role: r,
                      password: r === 'RESIDENT' ? 'Student@123' : 'Staff@2026',
                    });
                  }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                >
                  <option value="RESIDENT">Student / Resident (Resident Portal Access)</option>
                  <option value="WARDEN">Hostel Staff / Warden (Block-Scoped Operations)</option>
                  <option value="ADMIN">System Administrator (Full Oversight Access)</option>
                </select>
              </div>

              {createForm.role === 'WARDEN' && buildings.length > 0 && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
                  <label className="block font-semibold text-slate-800">
                    Assign Building &amp; Block (Optional — Admin Only)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <select
                      value={createForm.wardenHostelId}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, wardenHostelId: e.target.value, wardenBlockId: '' })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:outline-none"
                    >
                      <option value="">-- Select Building --</option>
                      {buildings.map((h: any) => (
                        <option key={h.id} value={h.id}>
                          {h.name} ({h.code})
                        </option>
                      ))}
                    </select>
                    <select
                      value={createForm.wardenBlockId}
                      onChange={(e) => setCreateForm({ ...createForm, wardenBlockId: e.target.value })}
                      disabled={!createForm.wardenHostelId}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:outline-none disabled:opacity-50"
                    >
                      <option value="">All Blocks in Building</option>
                      {(buildings.find((h: any) => h.id === createForm.wardenHostelId)?.blocks || []).map(
                        (b: any) => (
                          <option key={b.id} value={b.id}>
                            {b.name} ({b.code} • {b.gender})
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>
              )}

              {/* If Resident Role selected and unprovisioned students exist, allow 1-click select */}
              {createForm.role === 'RESIDENT' && unprovisioned.length > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <label className="block font-semibold text-amber-900 mb-1">
                    Select from Registered Students Awaiting Credentials ({unprovisioned.length})
                  </label>
                  <select
                    onChange={(e) => {
                      const resId = e.target.value;
                      const res = unprovisioned.find((r) => r.id === resId);
                      if (res) {
                        setCreateForm({
                          ...createForm,
                          residentId: res.id,
                          name: res.name,
                          username: res.studentId.toLowerCase(),
                          email: res.email || '',
                          phone: res.phone || '',
                        });
                      }
                    }}
                    className="w-full px-3 py-2 bg-white border border-amber-300 rounded-lg text-xs text-amber-900 focus:outline-none"
                  >
                    <option value="">-- Choose a student to auto-populate --</option>
                    {unprovisioned.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.studentId} - {s.name} ({s.department})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Username / Login ID *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. stu-2026-001 or warden1"
                    value={createForm.username}
                    onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Temporary Password *</label>
                  <input
                    type="text"
                    required
                    placeholder="••••••••"
                    value={createForm.password}
                    onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Kumar"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    placeholder="user@hostel.edu"
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91 98765 00000"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 font-semibold"
                >
                  {submitting ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Reset Password Modal */}
      {showResetModal && selectedUserForReset && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-teal-600" />
                <span>Reset User Password</span>
              </h2>
              <button onClick={() => setShowResetModal(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleResetPassword} className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <p className="text-slate-500">
                  Target Account: <strong className="text-slate-900">{selectedUserForReset.name}</strong>
                </p>
                <p className="text-slate-500">
                  Username: <strong className="font-mono text-slate-900">{selectedUserForReset.username}</strong>
                </p>
                <p className="text-slate-500">
                  Role: <strong className="text-teal-700">{selectedUserForReset.role}</strong>
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">New Password (min 6 chars) *</label>
                <input
                  type="text"
                  required
                  value={resetPasswordValue}
                  onChange={(e) => setResetPasswordValue(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setResetPasswordValue('Student@123')}
                  className="px-2.5 py-1 text-[11px] bg-slate-100 hover:bg-slate-200 rounded font-semibold text-slate-700"
                >
                  Use &quot;Student@123&quot;
                </button>
                <button
                  type="button"
                  onClick={() => setResetPasswordValue(`Pass@${Math.floor(1000 + Math.random() * 9000)}`)}
                  className="px-2.5 py-1 text-[11px] bg-slate-100 hover:bg-slate-200 rounded font-semibold text-slate-700"
                >
                  Generate Random
                </button>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 font-semibold"
                >
                  {submitting ? 'Updating...' : 'Set New Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Bulk Provision Students */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-teal-600" />
                <span>Bulk Student Credential Generator</span>
              </h2>
              <button onClick={() => setShowBulkModal(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg text-teal-900">
                <p className="font-semibold text-sm mb-1">Automated Credential Provisioning</p>
                <p className="text-xs text-teal-700">
                  This tool scans the resident database and automatically generates login credentials for all registered students who do not currently have a user account.
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-2">
                <div className="flex justify-between items-center text-slate-700">
                  <span>Currently Registered Students:</span>
                  <strong className="text-slate-900">{studentCount + unprovisionedCount}</strong>
                </div>
                <div className="flex justify-between items-center text-slate-700">
                  <span>Students with Login Credentials:</span>
                  <strong className="text-emerald-700 font-bold">{studentCount}</strong>
                </div>
                <div className="flex justify-between items-center text-slate-700">
                  <span>Students Awaiting Credentials:</span>
                  <strong className="text-amber-700 font-bold">{unprovisionedCount}</strong>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Default Initial Password for Generated Accounts
                </label>
                <input
                  type="text"
                  value={bulkPasswordValue}
                  onChange={(e) => setBulkPasswordValue(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Username format will be the lowercase Student ID (e.g. <span className="font-mono">stu-2026-001</span>). Students can also sign in with their registered email.
                </p>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowBulkModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleBulkProvision}
                  disabled={submitting}
                  className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 font-semibold flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Provisioning...' : 'Generate All Credentials'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Admin Assign Warden to Building(s) & Block(s) */}
      {showAssignModal && selectedWardenForScope && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Building2 className="w-4 h-4 text-rose-600" />
                <span>Assign Warden Building &amp; Block Scope</span>
              </h2>
              <button onClick={() => setShowAssignModal(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveWardenScope} className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-slate-500">
                  Warden: <strong className="text-slate-900">{selectedWardenForScope.name}</strong> (
                  <span className="font-mono">{selectedWardenForScope.username}</span>)
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  This warden will ONLY see students, rooms, beds, and allocations inside the selected Building(s) or Block(s).
                </p>
              </div>

              {buildings.length === 0 ? (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-800">
                  No hostel buildings or blocks exist yet. Create Buildings &amp; Blocks in Infrastructure Setup first.
                </div>
              ) : (
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {buildings.map((h: any) => {
                    const wholeSelected = selectedHostelScopes.includes(h.id);
                    return (
                      <div key={h.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2">
                        <label className="flex items-center justify-between cursor-pointer font-semibold text-slate-900">
                          <span className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={wholeSelected}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedHostelScopes((prev) => [...prev, h.id]);
                                  const childBlockIds = new Set((h.blocks || []).map((b: any) => b.id));
                                  setSelectedBlockScopes((prev) => prev.filter((bid) => !childBlockIds.has(bid)));
                                } else {
                                  setSelectedHostelScopes((prev) => prev.filter((hid) => hid !== h.id));
                                }
                              }}
                              className="rounded border-slate-300"
                            />
                            <span>
                              {h.name} ({h.code})
                            </span>
                          </span>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                            Entire Building
                          </span>
                        </label>

                        {(h.blocks || []).length > 0 && (
                          <div className="pl-6 grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                            {h.blocks.map((b: any) => {
                              const blockChecked = wholeSelected || selectedBlockScopes.includes(b.id);
                              return (
                                <label
                                  key={b.id}
                                  className={`flex items-center gap-2 p-1.5 rounded border text-[11px] cursor-pointer ${
                                    blockChecked
                                      ? 'bg-rose-50 border-rose-200 text-rose-800 font-semibold'
                                      : 'bg-white border-slate-200 text-slate-600'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={blockChecked}
                                    disabled={wholeSelected}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setSelectedBlockScopes((prev) => [...prev, b.id]);
                                      } else {
                                        setSelectedBlockScopes((prev) => prev.filter((id) => id !== b.id));
                                      }
                                    }}
                                    className="rounded border-slate-300"
                                  />
                                  <span>
                                    {b.name} ({b.gender})
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-rose-600 text-white rounded-lg hover:bg-rose-700 font-semibold"
                >
                  {submitting ? 'Saving...' : 'Save Warden Scope'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}