'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Grid3X3,
  CheckCircle2,
  Clock,
  UserCheck,
  AlertOctagon,
  Search,
  CheckSquare,
  BedDouble,
  Building2,
  X,
  ArrowUpRight,
  User,
} from 'lucide-react';
import type { BedAvailabilityItem } from '@/services/availabilityService';
import { formatDate } from '@/lib/utils';

export default function AvailabilityPage() {
  const [beds, setBeds] = useState<BedAvailabilityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [blockFilter, setBlockFilter] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [selectedBed, setSelectedBed] = useState<BedAvailabilityItem | null>(null);

  const loadBeds = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.append('status', statusFilter);
    if (blockFilter) params.append('blockId', blockFilter);

    fetch(`/api/availability?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setBeds(data.beds || []);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBeds();
  }, [statusFilter, blockFilter]);

  const filteredBeds = beds.filter((b) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      b.bedNumber.toLowerCase().includes(q) ||
      b.roomNumber.toLowerCase().includes(q) ||
      b.blockName.toLowerCase().includes(q) ||
      (b.currentAllocation && b.currentAllocation.residentName.toLowerCase().includes(q))
    );
  });

  const blocks = Array.from(new Set(beds.map((b) => JSON.stringify({ id: b.blockId, name: b.blockName })))).map(
    (str) => JSON.parse(str)
  );

  // Status Counts
  const availableCount = beds.filter((b) => b.status === 'AVAILABLE').length;
  const allocatedCount = beds.filter((b) => b.status === 'ALLOCATED').length;
  const checkedInCount = beds.filter((b) => b.status === 'CHECKED_IN').length;
  const unavailableCount = beds.filter((b) => b.status === 'UNAVAILABLE').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Grid3X3 className="w-5 h-5 text-cyan-500" />
            <span>Interactive Bed Availability Matrix</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any bed tile to inspect live occupancy, resident details, or launch allocation.
          </p>
        </div>
        <Link
          href="/dashboard/allocations"
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl shadow-sm transition"
        >
          <CheckSquare className="w-4 h-4" />
          <span>Allocate a Free Bed</span>
        </Link>
      </div>

      {/* Vibrant Glowing Status Filter Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* GREEN = AVAILABLE */}
        <button
          onClick={() => setStatusFilter(statusFilter === 'AVAILABLE' ? '' : 'AVAILABLE')}
          className={`p-4 rounded-2xl border text-left transition flex items-center justify-between gap-2 min-w-0 ${
            statusFilter === 'AVAILABLE'
              ? 'bg-emerald-500/20 border-emerald-400 ring-2 ring-emerald-400/50 shadow-[0_0_24px_-6px_rgba(16,185,129,0.5)]'
              : 'bg-white border-slate-200 border-l-4 border-l-emerald-500 hover:border-emerald-400'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981] flex-shrink-0" />
              <span className="text-xs font-bold text-slate-900 truncate">AVAILABLE</span>
            </div>
            <p className="text-2xl font-extrabold text-emerald-500 tabular-nums">{availableCount}</p>
            <span className="text-[10px] text-slate-500">Ready for allocation</span>
          </div>
          <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
        </button>

        {/* AMBER = ALLOCATED */}
        <button
          onClick={() => setStatusFilter(statusFilter === 'ALLOCATED' ? '' : 'ALLOCATED')}
          className={`p-4 rounded-2xl border text-left transition flex items-center justify-between gap-2 min-w-0 ${
            statusFilter === 'ALLOCATED'
              ? 'bg-amber-500/20 border-amber-400 ring-2 ring-amber-400/50 shadow-[0_0_24px_-6px_rgba(245,158,11,0.5)]'
              : 'bg-white border-slate-200 border-l-4 border-l-amber-500 hover:border-amber-400'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b] flex-shrink-0" />
              <span className="text-xs font-bold text-slate-900 truncate">ALLOCATED</span>
            </div>
            <p className="text-2xl font-extrabold text-amber-500 tabular-nums">{allocatedCount}</p>
            <span className="text-[10px] text-slate-500">Awaiting check-in</span>
          </div>
          <Clock className="w-5 h-5 text-amber-400 flex-shrink-0" />
        </button>

        {/* BLUE = CHECKED IN */}
        <button
          onClick={() => setStatusFilter(statusFilter === 'CHECKED_IN' ? '' : 'CHECKED_IN')}
          className={`p-4 rounded-2xl border text-left transition flex items-center justify-between gap-2 min-w-0 ${
            statusFilter === 'CHECKED_IN'
              ? 'bg-blue-500/20 border-blue-400 ring-2 ring-blue-400/50 shadow-[0_0_24px_-6px_rgba(59,130,246,0.5)]'
              : 'bg-white border-slate-200 border-l-4 border-l-blue-500 hover:border-blue-400'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-400 shadow-[0_0_8px_#3b82f6] flex-shrink-0" />
              <span className="text-xs font-bold text-slate-900 truncate">CHECKED IN</span>
            </div>
            <p className="text-2xl font-extrabold text-blue-500 tabular-nums">{checkedInCount}</p>
            <span className="text-[10px] text-slate-500">Resident occupied</span>
          </div>
          <UserCheck className="w-5 h-5 text-blue-400 flex-shrink-0" />
        </button>

        {/* RED = UNAVAILABLE */}
        <button
          onClick={() => setStatusFilter(statusFilter === 'UNAVAILABLE' ? '' : 'UNAVAILABLE')}
          className={`p-4 rounded-2xl border text-left transition flex items-center justify-between gap-2 min-w-0 ${
            statusFilter === 'UNAVAILABLE'
              ? 'bg-rose-500/20 border-rose-400 ring-2 ring-rose-400/50 shadow-[0_0_24px_-6px_rgba(244,63,94,0.5)]'
              : 'bg-white border-slate-200 border-l-4 border-l-rose-500 hover:border-rose-400'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400 shadow-[0_0_8px_#f43f5e] flex-shrink-0" />
              <span className="text-xs font-bold text-slate-900 truncate">UNAVAILABLE</span>
            </div>
            <p className="text-2xl font-extrabold text-rose-500 tabular-nums">{unavailableCount}</p>
            <span className="text-[10px] text-slate-500">Maintenance / Offline</span>
          </div>
          <AlertOctagon className="w-5 h-5 text-rose-400 flex-shrink-0" />
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-cyan-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search bed number, room, block or resident name..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={blockFilter}
            onChange={(e) => setBlockFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700"
          >
            <option value="">All Blocks</option>
            {blocks.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value="AVAILABLE">Available (Green)</option>
            <option value="ALLOCATED">Allocated (Amber)</option>
            <option value="CHECKED_IN">Checked In (Blue)</option>
            <option value="UNAVAILABLE">Unavailable (Red)</option>
          </select>

          {(statusFilter || blockFilter || search) && (
            <button
              onClick={() => {
                setStatusFilter('');
                setBlockFilter('');
                setSearch('');
              }}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* The Visual Beds Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        {loading ? (
          <div className="py-20 text-center text-xs text-slate-500">
            <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            Loading live bed matrix...
          </div>
        ) : filteredBeds.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-500">
            No beds found matching the selected filter criteria.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {filteredBeds.map((bed) => {
              let dotClass = 'bg-emerald-400 shadow-[0_0_8px_#10b981]';
              let cardClass =
                'border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 hover:border-emerald-400';
              let textColor = 'text-emerald-600 dark:text-emerald-300';

              if (bed.status === 'ALLOCATED') {
                dotClass = 'bg-amber-400 shadow-[0_0_8px_#f59e0b]';
                cardClass = 'border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 hover:border-amber-400';
                textColor = 'text-amber-600 dark:text-amber-300';
              } else if (bed.status === 'CHECKED_IN') {
                dotClass = 'bg-blue-400 shadow-[0_0_8px_#3b82f6]';
                cardClass = 'border-blue-500/40 bg-blue-500/10 hover:bg-blue-500/20 hover:border-blue-400';
                textColor = 'text-blue-600 dark:text-blue-300';
              } else if (bed.status === 'UNAVAILABLE') {
                dotClass = 'bg-rose-400 shadow-[0_0_8px_#f43f5e]';
                cardClass = 'border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 hover:border-rose-400';
                textColor = 'text-rose-600 dark:text-rose-300';
              }

              return (
                <button
                  key={bed.id}
                  type="button"
                  onClick={() => setSelectedBed(bed)}
                  className={`p-3.5 rounded-2xl border text-left ${cardClass} transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg flex flex-col justify-between`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-sm font-extrabold text-slate-900">{bed.bedNumber}</span>
                      <span className={`w-2.5 h-2.5 rounded-full ${dotClass}`} title={bed.status} />
                    </div>

                    <div className="text-[11px] space-y-0.5">
                      <p className="font-bold text-slate-800">Room {bed.roomNumber}</p>
                      <p className="text-[10px] text-slate-500 truncate">
                        {bed.blockName} &bull; Floor {bed.floorNumber}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-300/30 dark:border-slate-700/60">
                    <span className={`text-[10px] font-extrabold block ${textColor}`}>
                      {bed.status.replace('_', ' ')}
                    </span>
                    {bed.currentAllocation ? (
                      <p className="text-[10px] text-slate-600 truncate mt-0.5 font-medium">
                        {bed.currentAllocation.residentName}
                      </p>
                    ) : (
                      <p className="text-[10px] text-slate-400 italic mt-0.5">Click to inspect</p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Interactive Bed Quick-Inspect Modal */}
      {selectedBed && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 !mt-0 z-[100] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedBed(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-500">
                  <BedDouble className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 font-mono">
                    Bed {selectedBed.bedNumber}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {selectedBed.hostelName} &bull; {selectedBed.blockName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedBed(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Room & Floor</span>
                  <span className="text-sm font-bold text-slate-900 mt-0.5 block">
                    Room {selectedBed.roomNumber} (Fl {selectedBed.floorNumber})
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Live Status</span>
                  <span className="text-sm font-extrabold text-cyan-600 dark:text-cyan-400 mt-0.5 block">
                    {selectedBed.status.replace('_', ' ')}
                  </span>
                </div>
              </div>

              {selectedBed.currentAllocation ? (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-blue-800">
                    <User className="w-4 h-4" />
                    <span>Assigned Resident Details</span>
                  </div>
                  <div className="space-y-1 text-slate-700">
                    <p>
                      Name: <strong className="text-slate-900">{selectedBed.currentAllocation.residentName}</strong>
                    </p>
                    <p>
                      Student ID:{' '}
                      <strong className="font-mono text-slate-900">{selectedBed.currentAllocation.studentId}</strong>
                    </p>
                    <p>Allocated On: {formatDate(selectedBed.currentAllocation.allocationDate)}</p>
                    {selectedBed.currentAllocation.checkInDate && (
                      <p>Checked In On: {formatDate(selectedBed.currentAllocation.checkInDate)}</p>
                    )}
                  </div>
                  <Link
                    href={`/dashboard/residents/${selectedBed.currentAllocation.residentId}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-cyan-600 hover:underline pt-1"
                  >
                    <span>Open Full Resident Dossier</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : selectedBed.status === 'AVAILABLE' ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <p className="font-bold text-emerald-800">Bed Available for Immediate Allocation</p>
                  <p className="text-slate-600">
                    This bed has passed availability verification and is ready for an eligible resident.
                  </p>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
                  <p className="font-bold text-rose-800">Bed Currently Unavailable</p>
                  <p className="text-slate-600 mt-1">Marked offline for inspection or maintenance repairs.</p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedBed(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
                {selectedBed.status === 'AVAILABLE' && (
                  <Link
                    href="/dashboard/allocations"
                    className="px-4 py-2 bg-slate-900 text-white rounded-xl font-semibold inline-flex items-center gap-1.5"
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>Proceed to Allocate</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
