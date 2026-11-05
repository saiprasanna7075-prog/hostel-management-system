'use client';

import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  UserCheck,
  LogOut,
  AlertCircle,
  CheckCircle2,
  Search,
  Building2,
  User,
  ShieldAlert,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';

export default function AllocationsPage() {
  const [allocations, setAllocations] = useState<any[]>([]);
  const [residents, setResidents] = useState<any[]>([]);
  const [availableBeds, setAvailableBeds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'CLOSED'>('ACTIVE');

  // Step-by-Step Allocation Modal State
  const [showAllocateModal, setShowAllocateModal] = useState(false);
  const [step, setStep] = useState(1);
  const [selectedResidentId, setSelectedResidentId] = useState('');
  const [selectedResident, setSelectedResident] = useState<any>(null);
  const [selectedBedId, setSelectedBedId] = useState('');
  const [selectedBed, setSelectedBed] = useState<any>(null);
  const [allocationNotes, setAllocationNotes] = useState('');
  const [allocating, setAllocating] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // General Notification / Message
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [allocRes, resRes, bedsRes] = await Promise.all([
        fetch('/api/allocations'),
        fetch('/api/residents'),
        fetch('/api/availability?status=AVAILABLE'),
      ]);

      const [allocData, resData, bedsData] = await Promise.all([
        allocRes.json(),
        resRes.json(),
        bedsRes.json(),
      ]);

      if (allocData.success) setAllocations(allocData.allocations || []);
      if (resData.success) setResidents(resData.residents || []);
      if (bedsData.success) setAvailableBeds(bedsData.beds || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAllocateModal = () => {
    setStep(1);
    setSelectedResidentId('');
    setSelectedResident(null);
    setSelectedBedId('');
    setSelectedBed(null);
    setAllocationNotes('');
    setModalError(null);
    setShowAllocateModal(true);
  };

  // Step 1 -> 2: Select Resident and verify eligibility
  const handleResidentSelect = (rId: string) => {
    setSelectedResidentId(rId);
    const r = residents.find((res) => res.id === rId);
    setSelectedResident(r);
    setModalError(null);

    if (r) {
      if (r.eligibilityStatus !== 'ELIGIBLE') {
        setModalError(`Resident ${r.name} is marked as INELIGIBLE for hostel allocation.`);
      } else if (r.allocations && r.allocations.length > 0) {
        setModalError(`Resident ${r.name} already has an active allocation.`);
      }
    }
  };

  // Step 3 -> 4: Choose Bed
  const handleBedSelect = (bId: string) => {
    setSelectedBedId(bId);
    const b = availableBeds.find((bed) => bed.id === bId);
    setSelectedBed(b);
  };

  // Confirm Allocation Submit (Step 6 -> Step 10)
  const handleConfirmAllocation = async () => {
    if (!selectedResidentId || !selectedBedId) {
      setModalError('Both resident and bed selections are mandatory');
      return;
    }

    setAllocating(true);
    setModalError(null);

    try {
      const res = await fetch('/api/allocations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          residentId: selectedResidentId,
          bedId: selectedBedId,
          notes: allocationNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setModalError(data.message || 'Allocation failed');
      } else {
        setMessage({
          type: 'success',
          text: `Success: Bed ${selectedBed?.bedNumber} allocated to ${selectedResident?.name}!`,
        });
        setShowAllocateModal(false);
        loadData();
      }
    } catch {
      setModalError('Network communication error during allocation');
    } finally {
      setAllocating(false);
    }
  };

  // Check-In Action (FR-08)
  const handleCheckIn = async (allocationId: string, residentName: string) => {
    if (!confirm(`Confirm resident check-in for ${residentName}?`)) return;

    setActionLoadingId(allocationId);
    try {
      const res = await fetch(`/api/allocations/${allocationId}/check-in`, { method: 'POST' });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.message || 'Check-in failed' });
      } else {
        setMessage({ type: 'success', text: `Check-in recorded for ${residentName}!` });
        loadData();
      }
    } catch {
      setMessage({ type: 'error', text: 'Failed to record check-in' });
    } finally {
      setActionLoadingId(null);
    }
  };

  // Check-Out Action (FR-09)
  const handleCheckOut = async (allocationId: string, residentName: string, bedNumber: string) => {
    if (
      !confirm(
        `Confirm resident check-out for ${residentName}? This will close the allocation and make Bed ${bedNumber} AVAILABLE again.`
      )
    )
      return;

    setActionLoadingId(allocationId);
    try {
      const res = await fetch(`/api/allocations/${allocationId}/check-out`, { method: 'POST' });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.message || 'Check-out failed' });
      } else {
        setMessage({
          type: 'success',
          text: `Check-out finalized for ${residentName}. Bed ${bedNumber} is now AVAILABLE for new allocation!`,
        });
        loadData();
      }
    } catch {
      setMessage({ type: 'error', text: 'Failed to process check-out' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const filteredAllocations = allocations.filter((a) => {
    if (statusFilter === 'ALL') return true;
    return a.status === statusFilter;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Bed Allocation & Stay Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Strict allocation engine ensuring zero double-allocations, verified check-in, and instant vacancy on check-out.
          </p>
        </div>
        <button
          onClick={openAllocateModal}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm transition"
        >
          <CheckSquare className="w-4 h-4" />
          <span>New Bed Allocation</span>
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

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setStatusFilter('ACTIVE')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
            statusFilter === 'ACTIVE' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Active Allocations ({allocations.filter((a) => a.status === 'ACTIVE').length})
        </button>
        <button
          onClick={() => setStatusFilter('CLOSED')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
            statusFilter === 'CLOSED' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Closed / Historical ({allocations.filter((a) => a.status === 'CLOSED').length})
        </button>
        <button
          onClick={() => setStatusFilter('ALL')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
            statusFilter === 'ALL' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          All Records ({allocations.length})
        </button>
      </div>

      {/* Allocations Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-xs text-slate-500">
            <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            Loading allocations...
          </div>
        ) : filteredAllocations.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-500">
            No allocation records found in this view.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Resident</th>
                  <th className="py-3 px-4">Bed & Room</th>
                  <th className="py-3 px-4">Allocation Date</th>
                  <th className="py-3 px-4">Check-In Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAllocations.map((a) => {
                  const isCheckedIn = a.checkInDate !== null;
                  const isClosed = a.status === 'CLOSED';

                  return (
                    <tr key={a.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-900 block">{a.resident?.name}</span>
                        <span className="font-mono text-[11px] text-slate-500">{a.resident?.studentId}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 font-mono block">Bed {a.bed?.bedNumber}</span>
                        <span className="text-[11px] text-slate-500">
                          Room {a.bed?.room?.roomNumber} &bull; {a.bed?.room?.floor?.block?.name}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        <span>{formatDate(a.allocationDate)}</span>
                        <span className="block text-[10px] text-slate-400">by {a.allocatedBy}</span>
                      </td>
                      <td className="py-3 px-4">
                        {isCheckedIn ? (
                          <span className="text-emerald-700 font-medium flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            {formatDate(a.checkInDate)}
                          </span>
                        ) : isClosed ? (
                          <span className="text-slate-400 italic">Not checked in</span>
                        ) : (
                          <span className="text-amber-700 font-medium flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-amber-600" />
                            Pending Check-In
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {isClosed ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-700">
                            CLOSED (Checked Out)
                          </span>
                        ) : isCheckedIn ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                            CHECKED IN
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                            ALLOCATED
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        {!isClosed && !isCheckedIn && (
                          <button
                            onClick={() => handleCheckIn(a.id, a.resident?.name)}
                            disabled={actionLoadingId === a.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold rounded shadow-xs transition"
                          >
                            <UserCheck className="w-3 h-3" />
                            <span>Check-In</span>
                          </button>
                        )}

                        {!isClosed && (
                          <button
                            onClick={() => handleCheckOut(a.id, a.resident?.name, a.bed?.bedNumber)}
                            disabled={actionLoadingId === a.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-300 text-[11px] font-semibold rounded transition"
                          >
                            <LogOut className="w-3 h-3" />
                            <span>Check-Out</span>
                          </button>
                        )}

                        {isClosed && (
                          <span className="text-[10px] text-slate-400 italic">
                            Checked out on {formatDate(a.checkOutDate)}
                          </span>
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

      {/* 10-Step Guided Allocation Modal */}
      {showAllocateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  New Bed Allocation Workflow
                </h2>
                <p className="text-[11px] text-slate-500">Steps 1 to 6: Resident selection &rarr; Bed assignment</p>
              </div>
              <button
                onClick={() => setShowAllocateModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {modalError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                  <span>{modalError}</span>
                </div>
              )}

              {/* Step 1: Select Resident */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Step 1: Select Resident *
                </label>
                <select
                  value={selectedResidentId}
                  onChange={(e) => handleResidentSelect(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  <option value="">-- Choose student/resident --</option>
                  {residents.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.studentId}) - {r.department} [{r.eligibilityStatus}]
                    </option>
                  ))}
                </select>
              </div>

              {/* Step 2: System Displays Resident Details & Eligibility */}
              {selectedResident && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Step 2: Resident Verification
                  </span>
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-900 text-sm">{selectedResident.name}</span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                        selectedResident.eligibilityStatus === 'ELIGIBLE'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {selectedResident.eligibilityStatus}
                    </span>
                  </div>
                  <p className="text-slate-600">
                    ID: {selectedResident.studentId} &bull; {selectedResident.department} ({selectedResident.course})
                  </p>
                </div>
              )}

              {/* Step 3 & 4: System displays available beds */}
              {selectedResident && selectedResident.eligibilityStatus === 'ELIGIBLE' && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Step 3 & 4: Choose from Available Beds (without active allocation) *
                  </label>
                  {availableBeds.length === 0 ? (
                    <p className="p-3 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg">
                      No beds are currently available in the hostel structure.
                    </p>
                  ) : (
                    <select
                      value={selectedBedId}
                      onChange={(e) => handleBedSelect(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                    >
                      <option value="">-- Choose an available bed --</option>
                      {availableBeds.map((b) => (
                        <option key={b.id} value={b.id}>
                          Bed {b.bedNumber} &bull; Room {b.roomNumber} ({b.blockName})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {/* Step 5: Selected Bed Review */}
              {selectedBed && (
                <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-800 block">
                    Step 5: Selected Bed
                  </span>
                  <p className="font-bold text-teal-900 text-sm mt-0.5">
                    Bed {selectedBed.bedNumber} &bull; Room {selectedBed.roomNumber}
                  </p>
                  <p className="text-[11px] text-teal-700">
                    {selectedBed.blockName} &bull; Floor {selectedBed.floorNumber}
                  </p>
                </div>
              )}

              {/* Step 6: Notes & Confirmation */}
              {selectedBed && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Allocation Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={allocationNotes}
                    onChange={(e) => setAllocationNotes(e.target.value)}
                    placeholder="e.g. Approved standard semester allotment"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                  />
                </div>
              )}

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAllocateModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAllocation}
                  disabled={
                    allocating ||
                    !selectedResidentId ||
                    !selectedBedId ||
                    selectedResident?.eligibilityStatus !== 'ELIGIBLE'
                  }
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold shadow-sm disabled:opacity-50 flex items-center gap-1.5"
                >
                  {allocating ? 'Validating & Allocating...' : 'Confirm Allocation'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
