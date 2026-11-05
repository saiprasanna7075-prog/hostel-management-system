'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Grid3X3,
  Filter,
  CheckCircle2,
  Clock,
  UserCheck,
  AlertOctagon,
  Search,
  CheckSquare,
} from 'lucide-react';
import type { ComputedBedStatus, BedAvailabilityItem } from '@/services/availabilityService';

export default function AvailabilityPage() {
  const [beds, setBeds] = useState<BedAvailabilityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [blockFilter, setBlockFilter] = useState<string>('');
  const [search, setSearch] = useState<string>('');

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
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Bed Availability Grid</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time visual map of all hostel beds based on live allocation and check-in records.
          </p>
        </div>
        <Link
          href="/dashboard/allocations"
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm transition"
        >
          <CheckSquare className="w-4 h-4" />
          <span>Allocate a Free Bed</span>
        </Link>
      </div>

      {/* Visual Color Status Legend & Quick Filter Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {/* GREEN = AVAILABLE */}
        <button
          onClick={() => setStatusFilter(statusFilter === 'AVAILABLE' ? '' : 'AVAILABLE')}
          className={`p-3.5 rounded-xl border text-left transition flex items-center justify-between ${
            statusFilter === 'AVAILABLE'
              ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-400'
              : 'bg-white border-slate-200 hover:border-emerald-300'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <span className="text-xs font-bold text-slate-800">AVAILABLE</span>
            </div>
            <p className="text-2xl font-bold text-emerald-600">{availableCount}</p>
            <span className="text-[10px] text-slate-400">Ready for allocation</span>
          </div>
          <CheckCircle2 className="w-6 h-6 text-emerald-500 opacity-80" />
        </button>

        {/* AMBER = ALLOCATED */}
        <button
          onClick={() => setStatusFilter(statusFilter === 'ALLOCATED' ? '' : 'ALLOCATED')}
          className={`p-3.5 rounded-xl border text-left transition flex items-center justify-between ${
            statusFilter === 'ALLOCATED'
              ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400'
              : 'bg-white border-slate-200 hover:border-amber-300'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
              <span className="text-xs font-bold text-slate-800">ALLOCATED</span>
            </div>
            <p className="text-2xl font-bold text-amber-600">{allocatedCount}</p>
            <span className="text-[10px] text-slate-400">Awaiting check-in</span>
          </div>
          <Clock className="w-6 h-6 text-amber-500 opacity-80" />
        </button>

        {/* BLUE = CHECKED IN */}
        <button
          onClick={() => setStatusFilter(statusFilter === 'CHECKED_IN' ? '' : 'CHECKED_IN')}
          className={`p-3.5 rounded-xl border text-left transition flex items-center justify-between ${
            statusFilter === 'CHECKED_IN'
              ? 'bg-blue-50 border-blue-500 ring-2 ring-blue-400'
              : 'bg-white border-slate-200 hover:border-blue-300'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
              <span className="text-xs font-bold text-slate-800">CHECKED IN</span>
            </div>
            <p className="text-2xl font-bold text-blue-600">{checkedInCount}</p>
            <span className="text-[10px] text-slate-400">Resident occupied</span>
          </div>
          <UserCheck className="w-6 h-6 text-blue-600 opacity-80" />
        </button>

        {/* RED = UNAVAILABLE */}
        <button
          onClick={() => setStatusFilter(statusFilter === 'UNAVAILABLE' ? '' : 'UNAVAILABLE')}
          className={`p-3.5 rounded-xl border text-left transition flex items-center justify-between ${
            statusFilter === 'UNAVAILABLE'
              ? 'bg-rose-50 border-rose-500 ring-2 ring-rose-400'
              : 'bg-white border-slate-200 hover:border-rose-300'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
              <span className="text-xs font-bold text-slate-800">UNAVAILABLE</span>
            </div>
            <p className="text-2xl font-bold text-rose-600">{unavailableCount}</p>
            <span className="text-[10px] text-slate-400">Maintenance / Offline</span>
          </div>
          <AlertOctagon className="w-6 h-6 text-rose-500 opacity-80" />
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search bed number, room, block or resident name..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={blockFilter}
            onChange={(e) => setBlockFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700"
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
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700"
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
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* The Visual Beds Grid */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        {loading ? (
          <div className="py-20 text-center text-xs text-slate-500">
            <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            Loading bed grid...
          </div>
        ) : filteredBeds.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-500">
            No beds found matching the selected filter criteria.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {filteredBeds.map((bed) => {
              // Exact 4 status indicators as specified:
              // GREEN = AVAILABLE, AMBER = ALLOCATED, BLUE = CHECKED_IN, RED = UNAVAILABLE
              let badgeColor = 'bg-emerald-500';
              let cardBorder = 'border-emerald-200 bg-emerald-50/20';
              let textColor = 'text-emerald-700';

              if (bed.status === 'ALLOCATED') {
                badgeColor = 'bg-amber-500';
                cardBorder = 'border-amber-200 bg-amber-50/20';
                textColor = 'text-amber-700';
              } else if (bed.status === 'CHECKED_IN') {
                badgeColor = 'bg-blue-600';
                cardBorder = 'border-blue-200 bg-blue-50/20';
                textColor = 'text-blue-700';
              } else if (bed.status === 'UNAVAILABLE') {
                badgeColor = 'bg-rose-500';
                cardBorder = 'border-rose-200 bg-rose-50/20';
                textColor = 'text-rose-700';
              }

              return (
                <div
                  key={bed.id}
                  className={`p-3 rounded-xl border ${cardBorder} shadow-xs hover:shadow-md transition flex flex-col justify-between`}
                >
                  <div>
                    {/* Status Pill Badge */}
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-sm font-bold text-slate-900">{bed.bedNumber}</span>
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${badgeColor} shadow-xs`}
                        title={bed.status}
                      ></span>
                    </div>

                    <div className="text-[11px] text-slate-600 space-y-0.5">
                      <p className="font-semibold text-slate-800">Room {bed.roomNumber}</p>
                      <p className="text-[10px] text-slate-500 truncate">{bed.blockName}</p>
                    </div>
                  </div>

                  {/* Resident Info or Available Action */}
                  <div className="mt-3 pt-2 border-t border-slate-200/60">
                    <span className={`text-[10px] font-bold block ${textColor}`}>{bed.status.replace('_', ' ')}</span>
                    {bed.currentAllocation ? (
                      <p className="text-[10px] text-slate-600 truncate mt-0.5 font-medium">
                        {bed.currentAllocation.residentName} ({bed.currentAllocation.studentId})
                      </p>
                    ) : (
                      <p className="text-[10px] text-slate-400 italic mt-0.5">Ready to assign</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
