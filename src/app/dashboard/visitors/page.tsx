'use client';

import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  LogOut,
  User,
  Phone,
  Calendar,
  X,
} from 'lucide-react';
import { formatDate, formatDateTime } from '@/lib/utils';

export default function VisitorsPage() {
  const [visitors, setVisitors] = useState<any[]>([]);
  const [residents, setResidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Add Visitor Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState({
    residentId: '',
    visitorName: '',
    phone: '',
    relationship: 'Parent/Guardian',
    purpose: '',
    idProofType: 'Aadhaar / National ID',
    idProofNumber: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [vRes, rRes] = await Promise.all([
        fetch(`/api/visitors${search ? `?search=${encodeURIComponent(search)}` : ''}`),
        fetch('/api/residents'),
      ]);

      const [vData, rData] = await Promise.all([vRes.json(), rRes.json()]);

      if (vData.success) setVisitors(vData.visitors || []);
      if (rData.success) setResidents(rData.residents || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const handleAddVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.visitorName.trim()) {
      setMessage({ type: 'error', text: 'Visitor name is mandatory' });
      return;
    }
    if (!addForm.residentId) {
      setMessage({ type: 'error', text: 'Select resident being visited' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/visitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(addForm),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.message || 'Failed to record visitor' });
      } else {
        setMessage({ type: 'success', text: `Visitor ${data.visitor.visitorName} entry recorded!` });
        setShowAddModal(false);
        setAddForm({
          residentId: '',
          visitorName: '',
          phone: '',
          relationship: 'Parent/Guardian',
          purpose: '',
          idProofType: 'Aadhaar / National ID',
          idProofNumber: '',
        });
        loadData();
      }
    } catch {
      setMessage({ type: 'error', text: 'Network communication failure' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckOut = async (visitorId: string, visitorName: string) => {
    if (!confirm(`Record check-out departure for visitor ${visitorName}?`)) return;

    try {
      const res = await fetch(`/api/visitors/${visitorId}/check-out`, { method: 'POST' });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.message || 'Failed to record check-out' });
      } else {
        setMessage({ type: 'success', text: `Check-out departure recorded for ${visitorName}!` });
        loadData();
      }
    } catch {
      setMessage({ type: 'error', text: 'Network communication failure' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Hostel Visitor Log</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Security register tracking guest entry times, associated residents, and exit check-outs.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>Record Visitor Entry</span>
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

      {/* Search Bar */}
      <form onSubmit={handleSearchSubmit} className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center gap-2">
        <Search className="w-4 h-4 text-slate-400 ml-2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search visitor name or resident visited..."
          className="w-full px-2 py-1 text-xs bg-transparent focus:outline-none text-slate-800"
        />
        <button
          type="submit"
          className="px-4 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition"
        >
          Search
        </button>
        {search && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              fetch('/api/visitors')
                .then((r) => r.json())
                .then((d) => setVisitors(d.visitors || []));
            }}
            className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-200"
          >
            Clear
          </button>
        )}
      </form>

      {/* Visitors Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-xs text-slate-500">
            <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            Loading visitor logs...
          </div>
        ) : visitors.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-500">
            No visitor entries found in database.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Visitor</th>
                  <th className="py-3 px-4">Resident Visited</th>
                  <th className="py-3 px-4">Purpose</th>
                  <th className="py-3 px-4">Check-In Time</th>
                  <th className="py-3 px-4">Check-Out Time</th>
                  <th className="py-3 px-4 text-right">Departure Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visitors.map((v) => {
                  const isCheckedOut = v.checkOutTime !== null;
                  return (
                    <tr key={v.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-900 block">{v.visitorName}</span>
                        <span className="text-[11px] text-slate-500">
                          {v.relationship} &bull; {v.phone}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-900 block">{v.resident?.name}</span>
                        <span className="font-mono text-[11px] text-slate-500">{v.resident?.studentId}</span>
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <p className="text-slate-700 line-clamp-2">{v.purpose}</p>
                        {v.idProofNumber && (
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            ID: {v.idProofType} ({v.idProofNumber})
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {formatDateTime(v.checkInTime)}
                        <span className="block text-[10px] text-slate-400">by {v.recordedBy}</span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {isCheckedOut ? (
                          <span className="text-slate-700 font-medium">{formatDateTime(v.checkOutTime)}</span>
                        ) : (
                          <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-100 text-emerald-800">
                            ON CAMPUS (Active)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {!isCheckedOut ? (
                          <button
                            onClick={() => handleCheckOut(v.id, v.visitorName)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded font-semibold text-[11px] shadow-xs transition"
                          >
                            <LogOut className="w-3 h-3" />
                            <span>Check Out</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Departed</span>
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

      {/* Record Visitor Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Record Visitor Entry
              </h2>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleAddVisitor} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Resident Visited *</label>
                <select
                  required
                  value={addForm.residentId}
                  onChange={(e) => setAddForm({ ...addForm, residentId: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                >
                  <option value="">-- Choose Resident --</option>
                  {residents.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.studentId})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Visitor Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Sharma"
                    value={addForm.visitorName}
                    onChange={(e) => setAddForm({ ...addForm, visitorName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    placeholder="+91 ..."
                    value={addForm.phone}
                    onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Relationship</label>
                  <input
                    type="text"
                    placeholder="e.g. Father / Guardian / Sibling"
                    value={addForm.relationship}
                    onChange={(e) => setAddForm({ ...addForm, relationship: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">ID Proof (Optional)</label>
                  <input
                    type="text"
                    placeholder="ID Type & last 4 digits"
                    value={addForm.idProofNumber}
                    onChange={(e) => setAddForm({ ...addForm, idProofNumber: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Purpose of Visit *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Delivering study materials and seasonal clothing"
                  value={addForm.purpose}
                  onChange={(e) => setAddForm({ ...addForm, purpose: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                ></textarea>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold shadow-sm disabled:opacity-50"
                >
                  {submitting ? 'Recording...' : 'Record Visitor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
