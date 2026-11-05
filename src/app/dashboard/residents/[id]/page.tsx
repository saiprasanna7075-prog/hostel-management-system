'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  User,
  Building2,
  CreditCard,
  CalendarDays,
  Edit,
  Save,
  CheckCircle2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';

export default function ResidentDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [resident, setResident] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<any>({});
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadResident = () => {
    fetch(`/api/residents/${params.id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setResident(data.resident);
          setEditForm({
            name: data.resident.name,
            phone: data.resident.phone,
            department: data.resident.department,
            course: data.resident.course,
            gender: data.resident.gender,
            emergencyContact: data.resident.emergencyContact || '',
            eligibilityStatus: data.resident.eligibilityStatus,
            status: data.resident.status,
          });
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadResident();
  }, [params.id]);

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);

    try {
      const res = await fetch(`/api/residents/${params.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.message || 'Failed to update record' });
      } else {
        setMessage({ type: 'success', text: 'Resident record updated successfully!' });
        setIsEditing(false);
        loadResident();
      }
    } catch {
      setMessage({ type: 'error', text: 'Network communication error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-xs text-slate-500">
        <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
        Loading resident dossier...
      </div>
    );
  }

  if (!resident) {
    return (
      <div className="bg-white p-8 rounded-xl border border-slate-200 text-center">
        <p className="text-sm font-semibold text-slate-700">Resident record not found.</p>
        <Link href="/dashboard/residents" className="text-xs text-teal-600 hover:underline mt-2 inline-block">
          &larr; Back to Residents list
        </Link>
      </div>
    );
  }

  const activeAlloc = resident.allocations?.find((a: any) => a.status === 'ACTIVE');

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/residents"
            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">{resident.name}</h1>
            <p className="text-xs text-slate-500">
              Student ID: <span className="font-mono font-medium text-slate-800">{resident.studentId}</span> &bull; {resident.department}
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsEditing(!isEditing)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition"
        >
          <Edit className="w-3.5 h-3.5" />
          <span>{isEditing ? 'Cancel Editing' : 'Edit Profile'}</span>
        </button>
      </div>

      {message && (
        <div
          className={`p-3 text-xs rounded-lg flex items-center gap-2 ${
            message.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border border-rose-200 text-rose-800'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Main Details & Edit Mode */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Personal Profile Form / Info */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 pb-2 border-b border-slate-100">
            Personal & Academic Profile
          </h2>

          {isEditing ? (
            <form onSubmit={handleUpdateSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    required
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department</label>
                  <input
                    type="text"
                    required
                    value={editForm.department}
                    onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Course</label>
                  <input
                    type="text"
                    required
                    value={editForm.course}
                    onChange={(e) => setEditForm({ ...editForm, course: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                  <select
                    value={editForm.gender}
                    onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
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
                    value={editForm.eligibilityStatus}
                    onChange={(e) => setEditForm({ ...editForm, eligibilityStatus: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  >
                    <option value="ELIGIBLE">Eligible</option>
                    <option value="INELIGIBLE">Ineligible</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Account Status</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Emergency Contact</label>
                <input
                  type="text"
                  value={editForm.emergencyContact}
                  onChange={(e) => setEditForm({ ...editForm, emergencyContact: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-none"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-teal-600 text-white rounded-lg font-semibold hover:bg-teal-500 shadow-sm disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Save Updates'}
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-xs">
              <div>
                <span className="text-slate-400 block font-medium">Student ID</span>
                <span className="font-mono font-semibold text-slate-900 text-sm">{resident.studentId}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Email Address</span>
                <span className="text-slate-800 font-medium">{resident.email}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Phone Number</span>
                <span className="text-slate-800 font-medium">{resident.phone}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Gender</span>
                <span className="text-slate-800 font-medium capitalize">{resident.gender?.toLowerCase()}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Department</span>
                <span className="text-slate-800 font-medium">{resident.department}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Course / Program</span>
                <span className="text-slate-800 font-medium">{resident.course}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Eligibility for Hostel</span>
                <span
                  className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-bold ${
                    resident.eligibilityStatus === 'ELIGIBLE'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {resident.eligibilityStatus}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Emergency Contact</span>
                <span className="text-slate-800 font-medium">{resident.emergencyContact || 'Not recorded'}</span>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Current Allocation Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 pb-2 border-b border-slate-100">
            Accommodation Status
          </h2>
          {activeAlloc ? (
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 block">
                  Current Active Bed
                </span>
                <p className="text-xl font-bold text-blue-900 mt-0.5">
                  Bed {activeAlloc.bed.bedNumber} &bull; Room {activeAlloc.bed.room.roomNumber}
                </p>
                <p className="text-xs text-blue-700 mt-0.5">
                  {activeAlloc.bed.room.floor.block.name} (Floor {activeAlloc.bed.room.floor.floorNumber})
                </p>
              </div>

              <div className="divide-y divide-slate-100 text-[11px] pt-1">
                <div className="py-2 flex justify-between">
                  <span className="text-slate-500">Allocation Date:</span>
                  <span className="font-medium text-slate-800">{formatDate(activeAlloc.allocationDate)}</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-slate-500">Check-In Status:</span>
                  <span className="font-semibold text-emerald-700">
                    {activeAlloc.checkInDate ? `Checked in on ${formatDate(activeAlloc.checkInDate)}` : 'Pending Check-In'}
                  </span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-slate-500">Allocated By:</span>
                  <span className="font-medium text-slate-800">{activeAlloc.allocatedBy}</span>
                </div>
              </div>

              <Link
                href="/dashboard/allocations"
                className="mt-3 block w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-center font-semibold rounded-lg text-xs transition"
              >
                Manage Allocation / Check-Out
              </Link>
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-slate-500">
              <Building2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="font-medium text-slate-700">No active bed allocation.</p>
              <p className="text-[11px] text-slate-400 mt-1">This resident is currently not occupying any bed.</p>
              <Link
                href="/dashboard/allocations"
                className="mt-4 inline-block px-4 py-1.5 bg-teal-600 hover:bg-teal-500 text-white font-semibold rounded-lg text-xs transition"
              >
                Allocate Bed
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Allocation History & Fee Records */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Allocation History */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
            Allocation History
          </h2>
          {resident.allocations?.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-4">No allocation history available.</p>
          ) : (
            <div className="space-y-3">
              {resident.allocations.map((a: any) => (
                <div key={a.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">
                      Room {a.bed?.room?.roomNumber} - Bed {a.bed?.bedNumber}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                        a.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {a.status}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 space-y-0.5">
                    <p>Allocated: {formatDate(a.allocationDate)}</p>
                    {a.checkInDate && <p>Checked In: {formatDate(a.checkInDate)}</p>}
                    {a.checkOutDate && <p>Checked Out: {formatDate(a.checkOutDate)}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Fee Records Summary */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
            Fee & Payment Records
          </h2>
          {resident.feeRecords?.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-4">No fee records found for resident.</p>
          ) : (
            <div className="space-y-3">
              {resident.feeRecords.map((f: any) => (
                <div key={f.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">{f.feeType}</span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                        f.status === 'PAID'
                          ? 'bg-emerald-100 text-emerald-800'
                          : f.status === 'PARTIALLY_PAID'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {f.status}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-600">
                    <span>Due: {formatCurrency(f.totalAmount)}</span>
                    <span>Paid: {formatCurrency(f.amountPaid)}</span>
                    <span className="font-semibold text-rose-600">Balance: {formatCurrency(f.balance)}</span>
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
