'use client';

import React, { useState, useEffect } from 'react';
import {
  FileBarChart,
  Download,
  Users,
  Grid3X3,
  CreditCard,
  CalendarDays,
  MessageSquareWarning,
  Wrench,
  UserCheck,
  CheckCircle2,
  PieChart,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { OccupancyDonutChart, BlockCapacityBarChart } from '@/components/Charts';

export default function ReportsPage() {
  const [activeReport, setActiveReport] = useState<string>('occupancy');
  const [reportData, setReportData] = useState<any>(null);
  const [reportError, setReportError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reportOptions = [
    { id: 'occupancy', label: '1. Hostel Occupancy', icon: PieChart },
    { id: 'residents', label: '2. Resident Records', icon: Users },
    { id: 'available_beds', label: '3. Available Beds', icon: Grid3X3 },
    { id: 'occupied_beds', label: '4. Occupied Beds', icon: Grid3X3 },
    { id: 'fees', label: '5. Fee Status', icon: CreditCard },
    { id: 'pending_payments', label: '6. Pending Payments', icon: CreditCard },
    { id: 'leave_requests', label: '7. Leave & Passes', icon: CalendarDays },
    { id: 'complaints', label: '8. Complaints', icon: MessageSquareWarning },
    { id: 'maintenance', label: '9. Maintenance Works', icon: Wrench },
    { id: 'visitors', label: '10. Visitor Logs', icon: UserCheck },
  ];

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setReportData(null);
    setReportError(null);

    fetch(`/api/reports?type=${activeReport}`, { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setReportData(data.data);
        } else {
          setReportError(data.message || 'Failed to load report');
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setReportError('Failed to connect to reports server');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [activeReport]);

  const handleExportCSV = () => {
    window.open(`/api/reports?type=${activeReport}&format=csv`, '_blank');
  };

  const rows: any[] = Array.isArray(reportData) ? reportData : [];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Administrative Reports & Analytics</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Verified statistical reporting directly computed from live database entities.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm transition"
        >
          <Download className="w-4 h-4" />
          <span>Export Current Report (CSV)</span>
        </button>
      </div>

      {/* Report Selection Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {reportOptions.map((opt) => {
          const Icon = opt.icon;
          const isSelected = activeReport === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setActiveReport(opt.id)}
              className={`p-3 rounded-xl border text-left transition flex items-center gap-2.5 cursor-pointer ${
                isSelected
                  ? 'bg-rose-50 border-[#FF003C] text-rose-900 font-bold shadow-sm'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 font-medium'
              }`}
            >
              <Icon className={`w-4 h-4 flex-shrink-0 ${isSelected ? 'text-[#FF003C]' : 'text-slate-400'}`} />
              <span className="text-xs leading-snug">{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Report Content Display */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-6">
        {loading ? (
          <div className="py-20 text-center text-xs text-slate-500">
            <div className="w-6 h-6 border-2 border-[#FF003C] border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            Generating report metrics from database...
          </div>
        ) : reportError ? (
          <div className="py-16 text-center text-xs text-rose-600 font-semibold">{reportError}</div>
        ) : !reportData ? (
          <div className="py-16 text-center text-xs text-slate-500">No data generated for this report.</div>
        ) : (
          <div className="space-y-6">
            {/* REPORT 1: OCCUPANCY REPORT */}
            {activeReport === 'occupancy' && !Array.isArray(reportData) && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Total Hostel Beds
                    </span>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{reportData.totalBeds}</p>
                  </div>
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                      Occupied Beds
                    </span>
                    <p className="text-2xl font-bold text-blue-900 mt-1">{reportData.occupiedBeds}</p>
                  </div>
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                      Available Beds
                    </span>
                    <p className="text-2xl font-bold text-emerald-900 mt-1">{reportData.availableBeds}</p>
                  </div>
                  <div className="p-4 bg-teal-50 border border-teal-200 rounded-xl">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                      Occupancy Rate
                    </span>
                    <p className="text-2xl font-bold text-teal-900 mt-1">{reportData.occupancyPercentage}%</p>
                    <span className="text-[10px] text-teal-600 font-mono">(Occupied/Total &times; 100)</span>
                  </div>
                </div>

                {/* Visual Charts inside Occupancy Report */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
                  <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-4">
                      Bed Allocation Ratio
                    </h3>
                    <OccupancyDonutChart
                      available={reportData.availableBeds || 0}
                      occupied={reportData.occupiedBeds || 0}
                      total={reportData.totalBeds || 0}
                    />
                  </div>
                  <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-4">
                      Capacity Visualization by Wing
                    </h3>
                    <BlockCapacityBarChart blocks={reportData.breakdownByBlock || []} />
                  </div>
                </div>

                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Block-by-Block Breakdown
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-4">Block Name</th>
                        <th className="py-2.5 px-4 text-right">Total Beds</th>
                        <th className="py-2.5 px-4 text-right">Occupied Beds</th>
                        <th className="py-2.5 px-4 text-right">Available Beds</th>
                        <th className="py-2.5 px-4 text-right">Occupancy %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {reportData.breakdownByBlock?.map((b: any, idx: number) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-semibold text-slate-900">{b.blockName}</td>
                          <td className="py-2.5 px-4 text-right">{b.totalBeds}</td>
                          <td className="py-2.5 px-4 text-right text-blue-700 font-medium">{b.occupiedBeds}</td>
                          <td className="py-2.5 px-4 text-right text-emerald-700 font-medium">{b.availableBeds}</td>
                          <td className="py-2.5 px-4 text-right font-bold text-teal-700">{b.occupancyPercentage}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Empty Array Guard for List Reports 2..10 */}
            {activeReport !== 'occupancy' && rows.length === 0 && (
              <div className="py-14 text-center text-xs text-slate-500">
                No records found for this report right now.
              </div>
            )}

            {/* REPORT 2: RESIDENTS REPORT */}
            {activeReport === 'residents' && rows.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4">Student ID</th>
                      <th className="py-2.5 px-4">Name</th>
                      <th className="py-2.5 px-4">Department &amp; Course</th>
                      <th className="py-2.5 px-4">Building, Block &amp; Bed</th>
                      <th className="py-2.5 px-4">Contact</th>
                      <th className="py-2.5 px-4">Eligibility</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((r: any) => {
                      const alloc = r.allocations?.[0];
                      return (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">{r.studentId}</td>
                          <td className="py-2.5 px-4 font-semibold text-slate-900">{r.name}</td>
                          <td className="py-2.5 px-4">{r.department} ({r.course})</td>
                          <td className="py-2.5 px-4">
                            {alloc
                              ? `${alloc.bed?.room?.floor?.block?.hostel?.name || ''} • ${alloc.bed?.room?.floor?.block?.name || ''} • Room ${alloc.bed?.room?.roomNumber} (Bed ${alloc.bed?.bedNumber})`
                              : 'None'}
                          </td>
                          <td className="py-2.5 px-4 text-[11px] text-slate-500">{r.phone}</td>
                          <td className="py-2.5 px-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              r.eligibilityStatus === 'ELIGIBLE' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}>
                              {r.eligibilityStatus}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* REPORT 3 & 4: AVAILABLE & OCCUPIED BEDS */}
            {(activeReport === 'available_beds' || activeReport === 'occupied_beds') && rows.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4">Bed Number</th>
                      <th className="py-2.5 px-4">Room</th>
                      <th className="py-2.5 px-4">Floor &amp; Block</th>
                      <th className="py-2.5 px-4">Current Resident Occupant</th>
                      <th className="py-2.5 px-4">Allocated Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((b: any) => {
                      const alloc = b.allocations?.[0];
                      return (
                        <tr key={b.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-mono font-bold text-slate-900">{b.bedNumber}</td>
                          <td className="py-2.5 px-4 font-semibold">Room {b.room?.roomNumber}</td>
                          <td className="py-2.5 px-4">{b.room?.floor?.block?.name} (Floor {b.room?.floor?.floorNumber})</td>
                          <td className="py-2.5 px-4">
                            {alloc ? (
                              <span className="font-semibold text-slate-900">{alloc.resident?.name} ({alloc.resident?.studentId})</span>
                            ) : (
                              <span className="text-emerald-700 font-semibold">FREE (AVAILABLE)</span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-slate-500">
                            {alloc ? formatDate(alloc.allocationDate) : '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* REPORT 5 & 6: FEES & PENDING PAYMENTS */}
            {(activeReport === 'fees' || activeReport === 'pending_payments') && rows.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4">Resident</th>
                      <th className="py-2.5 px-4">Fee Head</th>
                      <th className="py-2.5 px-4 text-right">Total Due</th>
                      <th className="py-2.5 px-4 text-right">Amount Paid</th>
                      <th className="py-2.5 px-4 text-right">Balance Outstanding</th>
                      <th className="py-2.5 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((f: any) => (
                      <tr key={f.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-semibold text-slate-900">{f.resident?.name} ({f.resident?.studentId})</td>
                        <td className="py-2.5 px-4">{f.feeType}</td>
                        <td className="py-2.5 px-4 text-right font-medium">{formatCurrency(f.totalAmount)}</td>
                        <td className="py-2.5 px-4 text-right text-emerald-700 font-medium">{formatCurrency(f.amountPaid)}</td>
                        <td className="py-2.5 px-4 text-right font-bold text-rose-600">{formatCurrency(f.balance)}</td>
                        <td className="py-2.5 px-4 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            f.status === 'PAID' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {f.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* REPORT 7: LEAVE REQUESTS */}
            {activeReport === 'leave_requests' && rows.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4">Resident</th>
                      <th className="py-2.5 px-4">Pass Type</th>
                      <th className="py-2.5 px-4">Period</th>
                      <th className="py-2.5 px-4">Reason</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4">Reviewed By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((l: any) => (
                      <tr key={l.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-semibold text-slate-900">{l.resident?.name}</td>
                        <td className="py-2.5 px-4">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {l.passType === 'DAY_PASS' ? 'DAY PASS' : 'HOME PASS'}
                          </span>
                        </td>
                        <td className="py-2.5 px-4">{formatDate(l.fromDate)} &rarr; {formatDate(l.toDate)}</td>
                        <td className="py-2.5 px-4">{l.reason}</td>
                        <td className="py-2.5 px-4 font-bold">{l.status}</td>
                        <td className="py-2.5 px-4 text-slate-500">{l.reviewedBy || 'Pending'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* REPORT 8: COMPLAINTS */}
            {activeReport === 'complaints' && rows.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4">Resident</th>
                      <th className="py-2.5 px-4">Category</th>
                      <th className="py-2.5 px-4">Complaint Title</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4">Resolution Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((c: any) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-semibold text-slate-900">{c.resident?.name}</td>
                        <td className="py-2.5 px-4">{c.category}</td>
                        <td className="py-2.5 px-4 font-medium">{c.title}</td>
                        <td className="py-2.5 px-4 font-bold">{c.status}</td>
                        <td className="py-2.5 px-4 text-slate-500">{c.resolutionNotes || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* REPORT 9: MAINTENANCE */}
            {activeReport === 'maintenance' && rows.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4">Category</th>
                      <th className="py-2.5 px-4">Location</th>
                      <th className="py-2.5 px-4">Description</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4">Assigned To</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((m: any) => (
                      <tr key={m.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-bold">{m.category}</td>
                        <td className="py-2.5 px-4 font-semibold text-slate-900">{m.location}</td>
                        <td className="py-2.5 px-4">{m.description}</td>
                        <td className="py-2.5 px-4 font-bold">{m.status}</td>
                        <td className="py-2.5 px-4 text-slate-500">{m.assignedTo || 'Unassigned'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* REPORT 10: VISITORS */}
            {activeReport === 'visitors' && rows.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4">Visitor</th>
                      <th className="py-2.5 px-4">Resident Visited</th>
                      <th className="py-2.5 px-4">Visit Date &amp; In Time</th>
                      <th className="py-2.5 px-4">Out Time</th>
                      <th className="py-2.5 px-4">Purpose</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((v: any) => (
                      <tr key={v.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-semibold text-slate-900">{v.visitorName} ({v.relationship})</td>
                        <td className="py-2.5 px-4">{v.resident?.name}</td>
                        <td className="py-2.5 px-4">{formatDate(v.checkInTime)}</td>
                        <td className="py-2.5 px-4">{v.checkOutTime ? formatDate(v.checkOutTime) : 'Active'}</td>
                        <td className="py-2.5 px-4">{v.purpose}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
