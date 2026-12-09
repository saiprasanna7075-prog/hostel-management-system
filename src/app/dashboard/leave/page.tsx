'use client';

import React, { useState, useEffect } from 'react';
import {
  CalendarDays,
  Plus,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  User,
  Check,
  X,
  Send,
  Home,
  Sun,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';

export default function LeavePage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [residentsList, setResidentsList] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  // Submit Modal
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitForm, setSubmitForm] = useState({
    residentId: '',
    passType: 'HOME_PASS' as 'HOME_PASS' | 'DAY_PASS',
    fromDate: '',
    toDate: '',
    outTime: '09:00',
    inTime: '18:00',
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);

  // Review Modal for Staff
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [reviewDecision, setReviewDecision] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [reviewComments, setReviewComments] = useState('');
  const [reviewing, setReviewing] = useState(false);

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [userRes, leaveRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch(`/api/leave${statusFilter ? `?status=${statusFilter}` : ''}`),
      ]);

      const [userData, leaveData] = await Promise.all([userRes.json(), leaveRes.json()]);

      if (userData.success) {
        setCurrentUser(userData.user);
        if (userData.user?.role === 'ADMIN' || userData.user?.role === 'WARDEN') {
          fetch('/api/residents')
            .then((r) => r.json())
            .then((rd) => {
              if (rd.success) setResidentsList(rd.residents || []);
            })
            .catch(() => {});
        }
      }
      if (leaveData.success) setRequests(leaveData.requests || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    const effectiveToDate =
      submitForm.passType === 'DAY_PASS' ? submitForm.fromDate : submitForm.toDate;

    // Validation (WB-LV-01..04)
    if (isStaff && !submitForm.residentId) {
      setMessage({ type: 'error', text: 'Please select a student for this pass application' });
      return;
    }
    if (!submitForm.reason.trim()) {
      setMessage({ type: 'error', text: 'Reason for leave is mandatory' });
      return;
    }
    if (!submitForm.fromDate || !effectiveToDate) {
      setMessage({
        type: 'error',
        text:
          submitForm.passType === 'DAY_PASS'
            ? 'Outing date is required for Day Pass'
            : 'Both departure and return dates are required for Home Pass',
      });
      return;
    }
    if (new Date(effectiveToDate).getTime() < new Date(submitForm.fromDate).getTime()) {
      setMessage({ type: 'error', text: 'Return date cannot be earlier than departure date' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...submitForm,
          toDate: effectiveToDate,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.message || 'Failed to submit pass request' });
      } else {
        setMessage({
          type: 'success',
          text: `${submitForm.passType === 'DAY_PASS' ? 'Day Pass' : 'Home Pass'} submitted successfully as PENDING!`,
        });
        setShowSubmitModal(false);
        setSubmitForm({
          residentId: '',
          passType: 'HOME_PASS',
          fromDate: '',
          toDate: '',
          outTime: '09:00',
          inTime: '18:00',
          reason: '',
        });
        loadData();
      }
    } catch {
      setMessage({ type: 'error', text: 'Network communication failure' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;

    setReviewing(true);
    try {
      const res = await fetch(`/api/leave/${selectedRequest.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision: reviewDecision,
          comments: reviewComments,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.message || 'Failed to submit decision' });
      } else {
        setMessage({
          type: 'success',
          text: `Leave request for ${selectedRequest.resident?.name} has been ${reviewDecision}!`,
        });
        setSelectedRequest(null);
        setReviewComments('');
        loadData();
      }
    } catch {
      setMessage({ type: 'error', text: 'Network communication failure' });
    } finally {
      setReviewing(false);
    }
  };

  const isStaff = currentUser?.role === 'ADMIN' || currentUser?.role === 'WARDEN';

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Leave Request Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {isStaff
              ? 'Review, verify reasons, and authorize or reject resident out-of-station leave.'
              : 'Submit hostel leave applications with destination dates, reason, and track approval status.'}
          </p>
        </div>

        <button
          onClick={() => setShowSubmitModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>Apply for Leave</span>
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
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 text-xs">
        <button
          onClick={() => setStatusFilter('')}
          className={`px-3 py-1.5 font-semibold rounded-lg transition ${
            statusFilter === '' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          All Requests ({requests.length})
        </button>
        <button
          onClick={() => setStatusFilter('PENDING')}
          className={`px-3 py-1.5 font-semibold rounded-lg transition ${
            statusFilter === 'PENDING' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Pending Review
        </button>
        <button
          onClick={() => setStatusFilter('APPROVED')}
          className={`px-3 py-1.5 font-semibold rounded-lg transition ${
            statusFilter === 'APPROVED' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Approved
        </button>
        <button
          onClick={() => setStatusFilter('REJECTED')}
          className={`px-3 py-1.5 font-semibold rounded-lg transition ${
            statusFilter === 'REJECTED' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Rejected
        </button>
      </div>

      {/* Leave Requests Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-xs text-slate-500">
            <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            Loading leave records...
          </div>
        ) : requests.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-500">
            No leave requests recorded in this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Resident</th>
                  <th className="py-3 px-4">Pass Type</th>
                  <th className="py-3 px-4">Leave Duration</th>
                  <th className="py-3 px-4">Reason for Leave</th>
                  <th className="py-3 px-4">Applied Date</th>
                  <th className="py-3 px-4">Status &amp; Remarks</th>
                  {isStaff && <th className="py-3 px-4 text-right">Review Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((l) => {
                  const isDayPass = l.passType === 'DAY_PASS';
                  return (
                  <tr key={l.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900 block">{l.resident?.name}</span>
                      <span className="font-mono text-[11px] text-slate-500">{l.resident?.studentId}</span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded border ${
                          isDayPass
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                        }`}
                      >
                        {isDayPass ? <Sun className="w-3 h-3" /> : <Home className="w-3 h-3" />}
                        <span>{isDayPass ? 'DAY PASS' : 'HOME PASS'}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {isDayPass ? (
                        <div>
                          <span className="font-semibold text-slate-800 block">{formatDate(l.fromDate)}</span>
                          {(l.outTime || l.inTime) && (
                            <span className="text-[11px] text-slate-500 font-mono">
                              {l.outTime || '09:00'} &rarr; {l.inTime || '18:00'}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="font-semibold text-slate-800">
                          {formatDate(l.fromDate)} &rarr; {formatDate(l.toDate)}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <p className="text-slate-700 line-clamp-2">{l.reason}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{formatDate(l.createdAt)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded ${
                          l.status === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : l.status === 'REJECTED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {l.status}
                      </span>
                      {l.reviewedBy && (
                        <p className="text-[10px] text-slate-400 mt-1">
                          By {l.reviewedBy} {l.reviewComments && `(${l.reviewComments})`}
                        </p>
                      )}
                    </td>
                    {isStaff && (
                      <td className="py-3 px-4 text-right">
                        {l.status === 'PENDING' ? (
                          <button
                            onClick={() => {
                              setSelectedRequest(l);
                              setReviewDecision('APPROVED');
                              setReviewComments('');
                            }}
                            className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded font-semibold text-[11px] shadow-xs transition"
                          >
                            Decide
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">Decided</span>
                        )}
                      </td>
                    )}
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Submit Leave Application Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Submit Leave Application
              </h2>
              <button onClick={() => setShowSubmitModal(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitLeave} className="p-6 space-y-4 text-xs">
              {/* Two Clear Leave Options: Home Pass & Day Pass */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Pass Type *</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSubmitForm({ ...submitForm, passType: 'HOME_PASS' })}
                    className={`p-3 rounded-xl border text-left transition flex items-start gap-2.5 ${
                      submitForm.passType === 'HOME_PASS'
                        ? 'bg-rose-50 border-[#FF003C] text-slate-900 ring-1 ring-[#FF003C]/40'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Home className={`w-4 h-4 mt-0.5 flex-shrink-0 ${submitForm.passType === 'HOME_PASS' ? 'text-[#FF003C]' : 'text-slate-400'}`} />
                    <div>
                      <span className="font-bold block">Home Pass</span>
                      <span className="text-[10px] text-slate-500 block">Overnight / Home Visit</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSubmitForm({
                        ...submitForm,
                        passType: 'DAY_PASS',
                        toDate: submitForm.fromDate || submitForm.toDate,
                      })
                    }
                    className={`p-3 rounded-xl border text-left transition flex items-start gap-2.5 ${
                      submitForm.passType === 'DAY_PASS'
                        ? 'bg-rose-50 border-[#FF003C] text-slate-900 ring-1 ring-[#FF003C]/40'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Sun className={`w-4 h-4 mt-0.5 flex-shrink-0 ${submitForm.passType === 'DAY_PASS' ? 'text-[#FF003C]' : 'text-slate-400'}`} />
                    <div>
                      <span className="font-bold block">Day Pass</span>
                      <span className="text-[10px] text-slate-500 block">Same-Day City Outing</span>
                    </div>
                  </button>
                </div>
              </div>

              {isStaff && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Select Student *</label>
                  <select
                    required
                    value={submitForm.residentId}
                    onChange={(e) => setSubmitForm({ ...submitForm, residentId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                  >
                    <option value="">-- Choose Student --</option>
                    {residentsList.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.studentId} - {r.name} ({r.department})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {submitForm.passType === 'DAY_PASS' ? (
                <div className="space-y-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Outing Date *</label>
                    <input
                      type="date"
                      required
                      value={submitForm.fromDate}
                      onChange={(e) =>
                        setSubmitForm({ ...submitForm, fromDate: e.target.value, toDate: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF003C]/40"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Departure Time *</label>
                      <input
                        type="time"
                        required
                        value={submitForm.outTime}
                        onChange={(e) => setSubmitForm({ ...submitForm, outTime: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Return Time *</label>
                      <input
                        type="time"
                        required
                        value={submitForm.inTime}
                        onChange={(e) => setSubmitForm({ ...submitForm, inTime: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      From Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={submitForm.fromDate}
                      onChange={(e) => setSubmitForm({ ...submitForm, fromDate: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF003C]/40"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      To Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={submitForm.toDate}
                      onChange={(e) => setSubmitForm({ ...submitForm, toDate: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF003C]/40"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {submitForm.passType === 'DAY_PASS' ? 'Destination & Purpose *' : 'Reason for Home Pass *'}
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder={
                    submitForm.passType === 'DAY_PASS'
                      ? 'Specify local destination and purpose...'
                      : 'Specify genuine academic, family, or medical reason...'
                  }
                  value={submitForm.reason}
                  onChange={(e) => setSubmitForm({ ...submitForm, reason: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF003C]/40"
                ></textarea>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold shadow-sm flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {submitting
                      ? 'Submitting...'
                      : submitForm.passType === 'DAY_PASS'
                      ? 'Submit Day Pass'
                      : 'Submit Home Pass'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Staff Review Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Warden Leave Authorization
              </h2>
              <button onClick={() => setSelectedRequest(null)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleReviewSubmit} className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-slate-900 text-sm">{selectedRequest.resident?.name}</p>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    {selectedRequest.passType === 'DAY_PASS' ? 'DAY PASS' : 'HOME PASS'}
                  </span>
                </div>
                <p className="text-slate-500 text-[11px]">
                  Duration: {formatDate(selectedRequest.fromDate)} to {formatDate(selectedRequest.toDate)}
                  {selectedRequest.passType === 'DAY_PASS' && selectedRequest.outTime
                    ? ` (${selectedRequest.outTime} - ${selectedRequest.inTime || '18:00'})`
                    : ''}
                </p>
                <p className="text-slate-700 mt-1 italic">&ldquo;{selectedRequest.reason}&rdquo;</p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Decision *</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setReviewDecision('APPROVED')}
                    className={`py-2 px-3 rounded-lg border font-semibold flex items-center justify-center gap-1.5 transition ${
                      reviewDecision === 'APPROVED'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-400'
                        : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewDecision('REJECTED')}
                    className={`py-2 px-3 rounded-lg border font-semibold flex items-center justify-center gap-1.5 transition ${
                      reviewDecision === 'REJECTED'
                        ? 'bg-rose-50 border-rose-500 text-rose-800 ring-2 ring-rose-400'
                        : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <X className="w-4 h-4 text-rose-600" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Warden Remarks / Conditions</label>
                <input
                  type="text"
                  value={reviewComments}
                  onChange={(e) => setReviewComments(e.target.value)}
                  placeholder="e.g. Approved upon verified parental consent"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedRequest(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewing}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold shadow-sm disabled:opacity-50"
                >
                  {reviewing ? 'Saving...' : 'Finalize Decision'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
