'use client';

import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Plus,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Clock,
  History,
  X,
  User,
  Receipt,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';

export default function FeesPage() {
  const [feeRecords, setFeeRecords] = useState<any[]>([]);
  const [residents, setResidents] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  // Modals
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedFee, setSelectedFee] = useState<any>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('BANK_TRANSFER');
  const [refNumber, setRefNumber] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);

  const [showCreateFeeModal, setShowCreateFeeModal] = useState(false);
  const [createFeeForm, setCreateFeeForm] = useState({
    residentId: '',
    feeType: 'Hostel Maintenance & Room Rent',
    academicTerm: '2026-Fall',
    totalAmount: '',
    dueDate: '',
  });

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [userRes, feesRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch(`/api/fees${statusFilter ? `?status=${statusFilter}` : ''}`),
      ]);

      const [userData, feesData] = await Promise.all([userRes.json(), feesRes.json()]);

      if (userData.success) {
        setCurrentUser(userData.user);
        if (userData.user.role !== 'RESIDENT') {
          const rRes = await fetch('/api/residents');
          const rData = await rRes.json();
          if (rData.success) setResidents(rData.residents || []);
        }
      }

      if (feesData.success) {
        setFeeRecords(feesData.feeRecords || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const openPaymentModal = (fee: any) => {
    setSelectedFee(fee);
    setPaymentAmount(fee.balance.toString());
    setRefNumber('');
    setPaymentNotes('');
    setMessage(null);
    setShowPaymentModal(true);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(paymentAmount);

    if (isNaN(amountNum) || amountNum <= 0) {
      setMessage({ type: 'error', text: 'Payment amount must be greater than zero' });
      return;
    }

    setPaymentSubmitting(true);
    try {
      const res = await fetch('/api/fees/payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          feeRecordId: selectedFee.id,
          amount: amountNum,
          paymentMethod,
          referenceNumber: refNumber,
          notes: paymentNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.message || 'Failed to record payment' });
      } else {
        setMessage({ type: 'success', text: `Payment of ${formatCurrency(amountNum)} recorded successfully!` });
        setShowPaymentModal(false);
        loadData();
      }
    } catch {
      setMessage({ type: 'error', text: 'Network communication error' });
    } finally {
      setPaymentSubmitting(false);
    }
  };

  const handleCreateFee = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(createFeeForm.totalAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setMessage({ type: 'error', text: 'Total fee amount must be positive' });
      return;
    }
    if (!createFeeForm.dueDate) {
      setMessage({ type: 'error', text: 'Due date is mandatory' });
      return;
    }

    try {
      const res = await fetch('/api/fees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...createFeeForm,
          totalAmount: amountNum,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.message || 'Failed to create fee' });
      } else {
        setMessage({ type: 'success', text: 'Fee record created successfully!' });
        setShowCreateFeeModal(false);
        loadData();
      }
    } catch {
      setMessage({ type: 'error', text: 'Network communication error' });
    }
  };

  const isStaff = currentUser?.role === 'ADMIN' || currentUser?.role === 'WARDEN';

  // Overall calculations
  const totalAmountDue = feeRecords.reduce((acc, f) => acc + f.totalAmount, 0);
  const totalAmountPaid = feeRecords.reduce((acc, f) => acc + f.amountPaid, 0);
  const totalOutstanding = feeRecords.reduce((acc, f) => acc + f.balance, 0);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Hostel Fee Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Transparent tracking of dues, partial payments, outstanding balances, and historical receipts.
          </p>
        </div>

        {isStaff && (
          <button
            onClick={() => setShowCreateFeeModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>Assign Fee Record</span>
          </button>
        )}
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

      {/* Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 block mb-1">
            Total Dues Assigned
          </span>
          <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalAmountDue)}</p>
          <span className="text-[11px] text-slate-400">Total billed charges</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 block mb-1">
            Total Collections Paid
          </span>
          <p className="text-2xl font-bold text-emerald-600">{formatCurrency(totalAmountPaid)}</p>
          <span className="text-[11px] text-slate-400">Received & cleared</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 block mb-1">
            Outstanding Balance
          </span>
          <p className="text-2xl font-bold text-rose-600">{formatCurrency(totalOutstanding)}</p>
          <span className="text-[11px] text-slate-400">Pending collections</span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 text-xs">
        <button
          onClick={() => setStatusFilter('')}
          className={`px-3 py-1.5 font-semibold rounded-lg transition ${
            statusFilter === '' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          All Records
        </button>
        <button
          onClick={() => setStatusFilter('PENDING')}
          className={`px-3 py-1.5 font-semibold rounded-lg transition ${
            statusFilter === 'PENDING' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Pending
        </button>
        <button
          onClick={() => setStatusFilter('PARTIALLY_PAID')}
          className={`px-3 py-1.5 font-semibold rounded-lg transition ${
            statusFilter === 'PARTIALLY_PAID' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Partially Paid
        </button>
        <button
          onClick={() => setStatusFilter('PAID')}
          className={`px-3 py-1.5 font-semibold rounded-lg transition ${
            statusFilter === 'PAID' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Fully Paid
        </button>
      </div>

      {/* Fee Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-xs text-slate-500">
            <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            Loading fee records...
          </div>
        ) : feeRecords.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-500">
            No fee records found in this view.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Resident</th>
                  <th className="py-3 px-4">Fee Description</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Total Due</th>
                  <th className="py-3 px-4 text-right">Paid</th>
                  <th className="py-3 px-4 text-right">Balance</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  {isStaff && <th className="py-3 px-4 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {feeRecords.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900 block">{f.resident?.name}</span>
                      <span className="font-mono text-[11px] text-slate-500">{f.resident?.studentId}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-medium text-slate-800 block">{f.feeType}</span>
                      <span className="text-[11px] text-slate-400">{f.academicTerm}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{formatDate(f.dueDate)}</td>
                    <td className="py-3 px-4 text-right font-medium text-slate-900">
                      {formatCurrency(f.totalAmount)}
                    </td>
                    <td className="py-3 px-4 text-right text-emerald-700 font-medium">
                      {formatCurrency(f.amountPaid)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-rose-600">
                      {formatCurrency(f.balance)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                          f.status === 'PAID'
                            ? 'bg-emerald-100 text-emerald-800'
                            : f.status === 'PARTIALLY_PAID'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {f.status.replace('_', ' ')}
                      </span>
                    </td>
                    {isStaff && (
                      <td className="py-3 px-4 text-right">
                        {f.status !== 'PAID' ? (
                          <button
                            onClick={() => openPaymentModal(f)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-600 hover:bg-teal-500 text-white rounded font-semibold text-[11px] shadow-xs transition"
                          >
                            <DollarSign className="w-3 h-3" />
                            <span>Record Payment</span>
                          </button>
                        ) : (
                          <span className="text-[10px] text-emerald-600 font-semibold flex items-center justify-end gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Cleared</span>
                          </span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Payment Modal */}
      {showPaymentModal && selectedFee && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Record Resident Payment
                </h2>
                <p className="text-[11px] text-slate-500">
                  {selectedFee.resident?.name} &bull; Outstanding: {formatCurrency(selectedFee.balance)}
                </p>
              </div>
              <button onClick={() => setShowPaymentModal(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Payment Amount (₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="Enter amount paid"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                  >
                    <option value="BANK_TRANSFER">Bank Transfer (NEFT/IMPS)</option>
                    <option value="UPI">UPI</option>
                    <option value="CASH">Cash</option>
                    <option value="CHEQUE">Cheque</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Reference No.</label>
                  <input
                    type="text"
                    value={refNumber}
                    onChange={(e) => setRefNumber(e.target.value)}
                    placeholder="Transaction ID / UTR"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Receipt Notes</label>
                <input
                  type="text"
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  placeholder="Optional receipt notes"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={paymentSubmitting}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg font-semibold shadow-sm disabled:opacity-50"
                >
                  {paymentSubmitting ? 'Recording...' : 'Confirm Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Fee Modal */}
      {showCreateFeeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Assign New Fee Record
              </h2>
              <button onClick={() => setShowCreateFeeModal(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateFee} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Resident *</label>
                <select
                  required
                  value={createFeeForm.residentId}
                  onChange={(e) => setCreateFeeForm({ ...createFeeForm, residentId: e.target.value })}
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

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Fee Description *</label>
                <input
                  type="text"
                  required
                  value={createFeeForm.feeType}
                  onChange={(e) => setCreateFeeForm({ ...createFeeForm, feeType: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Total Due (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={createFeeForm.totalAmount}
                    onChange={(e) => setCreateFeeForm({ ...createFeeForm, totalAmount: e.target.value })}
                    placeholder="e.g. 35000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Due Date *</label>
                  <input
                    type="date"
                    required
                    value={createFeeForm.dueDate}
                    onChange={(e) => setCreateFeeForm({ ...createFeeForm, dueDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowCreateFeeModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold shadow-sm"
                >
                  Save Fee Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
