'use client';

import React, { useState, useEffect } from 'react';
import {
  MessageSquareWarning,
  Plus,
  CheckCircle2,
  AlertCircle,
  Clock,
  Check,
  Send,
  X,
  User,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';

export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState<any[]>([]);
  const [residentsList, setResidentsList] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  // Submit Modal
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitForm, setSubmitForm] = useState({
    residentId: '',
    category: 'Facilities',
    title: '',
    description: '',
    priority: 'MEDIUM',
  });
  const [submitting, setSubmitting] = useState(false);

  // Update Status Modal for Staff
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);
  const [newStatus, setNewStatus] = useState<'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED'>('RESOLVED');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [updating, setUpdating] = useState(false);

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [userRes, compRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch(`/api/complaints${statusFilter ? `?status=${statusFilter}` : ''}`),
      ]);

      const [userData, compData] = await Promise.all([userRes.json(), compRes.json()]);

      if (userData.success) {
        setCurrentUser(userData.user);
        if (userData.user?.role !== 'RESIDENT') {
          const resRes = await fetch('/api/residents');
          const resData = await resRes.json();
          if (resData.success) {
            setResidentsList(resData.residents || []);
          }
        }
      }
      if (compData.success) setComplaints(compData.complaints || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    const filingForStaff = currentUser?.role !== 'RESIDENT';
    if (filingForStaff && !submitForm.residentId) {
      setMessage({ type: 'error', text: 'Please select a resident for whom this grievance is raised' });
      return;
    }
    if (!submitForm.title.trim() || !submitForm.description.trim()) {
      setMessage({ type: 'error', text: 'Title and description are mandatory' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submitForm),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.message || 'Failed to file grievance' });
      } else {
        setMessage({ type: 'success', text: 'Grievance ticket submitted successfully as OPEN!' });
        setShowSubmitModal(false);
        setSubmitForm({ residentId: '', category: 'Facilities', title: '', description: '', priority: 'MEDIUM' });
        loadData();
      }
    } catch {
      setMessage({ type: 'error', text: 'Network communication failure' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) return;

    setUpdating(true);
    try {
      const res = await fetch(`/api/complaints/${selectedComplaint.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          resolutionNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.message || 'Failed to update complaint' });
      } else {
        setMessage({ type: 'success', text: `Complaint ticket updated to ${newStatus}!` });
        setSelectedComplaint(null);
        setResolutionNotes('');
        loadData();
      }
    } catch {
      setMessage({ type: 'error', text: 'Network communication failure' });
    } finally {
      setUpdating(false);
    }
  };

  const isStaff = currentUser?.role === 'ADMIN' || currentUser?.role === 'WARDEN';

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Complaint & Grievance Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Log resident issues, assign resolution priority, track progress, and record final resolutions.
          </p>
        </div>

        <button
          onClick={() => setShowSubmitModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>Lodge Complaint</span>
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
          All ({complaints.length})
        </button>
        <button
          onClick={() => setStatusFilter('OPEN')}
          className={`px-3 py-1.5 font-semibold rounded-lg transition ${
            statusFilter === 'OPEN' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Open
        </button>
        <button
          onClick={() => setStatusFilter('IN_PROGRESS')}
          className={`px-3 py-1.5 font-semibold rounded-lg transition ${
            statusFilter === 'IN_PROGRESS' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          In Progress
        </button>
        <button
          onClick={() => setStatusFilter('RESOLVED')}
          className={`px-3 py-1.5 font-semibold rounded-lg transition ${
            statusFilter === 'RESOLVED' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Resolved
        </button>
      </div>

      {/* Complaints Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-xs text-slate-500">
            <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            Loading complaints...
          </div>
        ) : complaints.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-500">
            No complaints recorded under this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Resident</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Complaint Title & Details</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4">Status & Notes</th>
                  {isStaff && <th className="py-3 px-4 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {complaints.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900 block">{c.resident?.name}</span>
                      <span className="font-mono text-[11px] text-slate-500">{c.resident?.studentId}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                        {c.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 max-w-sm">
                      <span className="font-bold text-slate-900 block">{c.title}</span>
                      <p className="text-slate-600 text-[11px] line-clamp-2 mt-0.5">{c.description}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{formatDate(c.createdAt)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded ${
                          c.status === 'RESOLVED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : c.status === 'IN_PROGRESS'
                            ? 'bg-blue-100 text-blue-800'
                            : c.status === 'REJECTED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {c.status}
                      </span>
                      {c.resolutionNotes && (
                        <p className="text-[10px] text-slate-400 mt-1 italic">
                          Notes: {c.resolutionNotes}
                        </p>
                      )}
                    </td>
                    {isStaff && (
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedComplaint(c);
                            setNewStatus(c.status === 'OPEN' ? 'IN_PROGRESS' : 'RESOLVED');
                            setResolutionNotes(c.resolutionNotes || '');
                          }}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded font-semibold text-[11px] border border-slate-300 transition"
                        >
                          Update Status
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Submit Complaint Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Lodge Grievance / Complaint
              </h2>
              <button onClick={() => setShowSubmitModal(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitComplaint} className="p-6 space-y-4 text-xs">
              {isStaff && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Select Resident *</label>
                  <select
                    required
                    value={submitForm.residentId}
                    onChange={(e) => setSubmitForm({ ...submitForm, residentId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none text-slate-900"
                  >
                    <option value="">-- Choose Resident --</option>
                    {residentsList.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.studentId})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category *</label>
                  <select
                    value={submitForm.category}
                    onChange={(e) => setSubmitForm({ ...submitForm, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                  >
                    <option value="Facilities">Facilities & Washrooms</option>
                    <option value="Internet">Wi-Fi & Internet</option>
                    <option value="Cleanliness">Cleanliness & Hygiene</option>
                    <option value="Noise">Noise Disturbance</option>
                    <option value="Roommate">Roommate Conflict</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Priority</label>
                  <select
                    value={submitForm.priority}
                    onChange={(e) => setSubmitForm({ ...submitForm, priority: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Grievance Subject / Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Washroom tap leaking on Floor 1"
                  value={submitForm.title}
                  onChange={(e) => setSubmitForm({ ...submitForm, title: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Provide precise details of the issue..."
                  value={submitForm.description}
                  onChange={(e) => setSubmitForm({ ...submitForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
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
                  <span>{submitting ? 'Submitting...' : 'File Complaint'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Staff Update Status Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Update Complaint Resolution
              </h2>
              <button onClick={() => setSelectedComplaint(null)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateStatus} className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                <p className="font-bold text-slate-900 text-sm">{selectedComplaint.title}</p>
                <p className="text-slate-500 text-[11px]">
                  Resident: {selectedComplaint.resident?.name} &bull; Category: {selectedComplaint.category}
                </p>
                <p className="text-slate-700 mt-1 italic">&ldquo;{selectedComplaint.description}&rdquo;</p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Updated Status *</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                >
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="REJECTED">Rejected / Invalid</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Resolution Action / Remarks</label>
                <textarea
                  rows={2}
                  placeholder="Record what action was taken to solve or inspect the issue..."
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                ></textarea>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedComplaint(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold shadow-sm disabled:opacity-50"
                >
                  {updating ? 'Saving...' : 'Update Status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
