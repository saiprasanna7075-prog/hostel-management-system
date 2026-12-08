'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  UserPlus,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Eye,
  Edit,
  Phone,
  Mail,
  GraduationCap,
  AlertCircle,
  X,
  Building2,
} from 'lucide-react';

export default function ResidentsPage() {
  const [residents, setResidents] = useState<any[]>([]);
  const [wardenScope, setWardenScope] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [eligibilityFilter, setEligibilityFilter] = useState('');
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [registerForm, setRegisterForm] = useState({
    studentId: '',
    name: '',
    email: '',
    phone: '',
    department: '',
    course: '',
    gender: 'MALE',
    emergencyContact: '',
    eligibilityStatus: 'ELIGIBLE',
    createUserAccount: false,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadResidents = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (deptFilter) params.append('department', deptFilter);
    if (eligibilityFilter) params.append('eligibilityStatus', eligibilityFilter);

    fetch(`/api/residents?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setResidents(data.residents || []);
          setWardenScope(data.wardenScope || null);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadResidents();
  }, [deptFilter, eligibilityFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadResidents();
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/residents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registerForm),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setFormError(data.message || 'Failed to register resident');
      } else {
        setSuccessMessage(`Resident ${data.resident.name} registered successfully!`);
        setShowRegisterModal(false);
        setRegisterForm({
          studentId: '',
          name: '',
          email: '',
          phone: '',
          department: '',
          course: '',
          gender: 'MALE',
          emergencyContact: '',
          eligibilityStatus: 'ELIGIBLE',
          createUserAccount: false,
        });
        loadResidents();
        setTimeout(() => setSuccessMessage(null), 4000);
      }
    } catch {
      setFormError('Network communication error');
    } finally {
      setSubmitting(false);
    }
  };

  const departments = Array.from(new Set(residents.map((r) => r.department))).filter(Boolean);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Resident Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Register students, manage profiles, accommodation status and room assignments.
          </p>
        </div>
        <button
          onClick={() => setShowRegisterModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm transition"
        >
          <UserPlus className="w-4 h-4" />
          <span>Register New Resident</span>
        </button>
      </div>

      {successMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {wardenScope && (
        <div className="p-3.5 bg-slate-900 border border-rose-500/30 text-slate-100 text-xs rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <div>
              <span className="font-bold text-white">Warden Block Scope Active:</span>{' '}
              {wardenScope.assignments?.length > 0 ? (
                <span className="text-slate-300">
                  Showing only students assigned to{' '}
                  {wardenScope.assignments
                    .map((a: any) =>
                      a.blockName ? `${a.hostelName} • ${a.blockName}` : `${a.hostelName} (All Blocks)`
                    )
                    .join(', ')}
                </span>
              ) : (
                <span className="text-amber-300 font-semibold">
                  You have no assigned Building or Block yet. Ask Administrator to assign your scope.
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student ID, name, email or phone..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent transition"
          />
        </form>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={eligibilityFilter}
            onChange={(e) => setEligibilityFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="">All Eligibility</option>
            <option value="ELIGIBLE">Eligible</option>
            <option value="INELIGIBLE">Ineligible</option>
          </select>

          <button
            onClick={loadResidents}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Residents Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-xs text-slate-500">
            <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            Loading resident records...
          </div>
        ) : residents.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-500">
            No resident records found matching criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Student ID</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Department &amp; Course</th>
                  <th className="py-3 px-4">Building, Block &amp; Room</th>
                  <th className="py-3 px-4">Eligibility</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {residents.map((r) => {
                  const activeAlloc = r.allocations?.[0];
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900">{r.studentId}</td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-900 block">{r.name}</span>
                        <span className="text-[11px] text-slate-400 capitalize">{r.gender?.toLowerCase()}</span>
                      </td>
                      <td className="py-3 px-4 text-[11px]">
                        <div className="flex items-center gap-1 text-slate-600">
                          <Mail className="w-3 h-3 text-slate-400" />
                          <span>{r.email}</span>
                        </div>
                        <div className="flex items-center gap-1 text-slate-500 mt-0.5">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{r.phone}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="block font-medium text-slate-800">{r.department}</span>
                        <span className="text-[11px] text-slate-400">{r.course}</span>
                      </td>
                      <td className="py-3 px-4">
                        {activeAlloc ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded text-[10px] font-bold uppercase tracking-wide">
                              <Building2 className="w-2.5 h-2.5" />
                              {activeAlloc.bed.room.floor.block.hostel?.name || 'Hostel'} &bull;{' '}
                              {activeAlloc.bed.room.floor.block.name}
                            </span>
                            <span className="block text-[11px] font-medium text-slate-600">
                              Room {activeAlloc.bed.room.roomNumber} (Bed {activeAlloc.bed.bedNumber})
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px] italic">Not Allocated</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-semibold rounded ${
                            r.eligibilityStatus === 'ELIGIBLE'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {r.eligibilityStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/dashboard/residents/${r.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded font-medium text-[11px] transition"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Details</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Registration Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Register New Resident
              </h2>
              <button
                onClick={() => setShowRegisterModal(false)}
                className="text-slate-400 hover:text-slate-600 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="p-6 space-y-4 text-xs">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Roll Number / Student ID *</label>
                  <input
                    type="text"
                    required
                    value={registerForm.studentId}
                    onChange={(e) => setRegisterForm({ ...registerForm, studentId: e.target.value })}
                    placeholder="e.g. 24CS001"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={registerForm.name}
                    onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                    placeholder="e.g. Aditi Rao"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                    placeholder="aditi@student.edu"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={registerForm.phone}
                    onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department *</label>
                  <input
                    type="text"
                    required
                    value={registerForm.department}
                    onChange={(e) => setRegisterForm({ ...registerForm, department: e.target.value })}
                    placeholder="Computer Science"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Course / Degree *</label>
                  <input
                    type="text"
                    required
                    value={registerForm.course}
                    onChange={(e) => setRegisterForm({ ...registerForm, course: e.target.value })}
                    placeholder="B.Tech CSE"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                  <select
                    value={registerForm.gender}
                    onChange={(e) => setRegisterForm({ ...registerForm, gender: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Eligibility Status</label>
                  <select
                    value={registerForm.eligibilityStatus}
                    onChange={(e) => setRegisterForm({ ...registerForm, eligibilityStatus: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  >
                    <option value="ELIGIBLE">Eligible</option>
                    <option value="INELIGIBLE">Ineligible</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Emergency Contact</label>
                  <input
                    type="tel"
                    value={registerForm.emergencyContact}
                    onChange={(e) => setRegisterForm({ ...registerForm, emergencyContact: e.target.value })}
                    placeholder="+91 ..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 space-y-2">
                <p className="text-[11px] text-teal-800 leading-relaxed">
                  <strong>Student Login Setup:</strong> Once registered, the student can open the Sign-In portal, verify their <strong>Roll Number &amp; Email</strong>, and create their own password. Their login username will be their <strong>Roll Number</strong>.
                </p>
                <label className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={registerForm.createUserAccount}
                    onChange={(e) => setRegisterForm({ ...registerForm, createUserAccount: e.target.checked })}
                    className="rounded border-slate-300"
                  />
                  <span>Or pre-create login immediately with default password</span>
                </label>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold shadow-sm disabled:opacity-50"
                >
                  {submitting ? 'Registering...' : 'Confirm Registration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
