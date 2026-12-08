'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, Users, Search, BedDouble, ShieldCheck, DoorOpen } from 'lucide-react';

export default function BlockMatesPage() {
  const [loading, setLoading] = useState(true);
  const [assigned, setAssigned] = useState(false);
  const [myBuilding, setMyBuilding] = useState<any>(null);
  const [myBlock, setMyBlock] = useState<any>(null);
  const [blockMates, setBlockMates] = useState<any[]>([]);
  const [buildingStudents, setBuildingStudents] = useState<any[]>([]);
  const [scopeTab, setScopeTab] = useState<'BLOCK' | 'BUILDING'>('BLOCK');
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetch('/api/student/block-mates')
      .then((r) => r.json())
      .then((data) => {
        if (!data.success) {
          setError(data.message || 'Unable to load block directory');
          return;
        }
        setAssigned(Boolean(data.assigned));
        setMyBuilding(data.myBuilding || null);
        setMyBlock(data.myBlock || null);
        setBlockMates(data.blockMates || []);
        setBuildingStudents(data.buildingStudents || []);
      })
      .catch(() => setError('Failed to connect to server'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-20 text-center text-xs text-slate-500">
        <div className="w-7 h-7 border-2 border-rose-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        Loading fellow students in your block &amp; building...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
        {error}
      </div>
    );
  }

  if (!assigned) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
        <Building2 className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-base font-bold text-slate-900">No Block or Building Assigned Yet</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Once you select a hostel block and bed (or Admin allocates your room), you will be able to view all students belonging to your block and building here.
        </p>
        <Link
          href="/dashboard/choose-block"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition"
        >
          <DoorOpen className="w-4 h-4" />
          <span>Choose Your Block &amp; Bed</span>
        </Link>
      </div>
    );
  }

  const activeList = scopeTab === 'BLOCK' ? blockMates : buildingStudents;
  const q = search.trim().toLowerCase();
  const filtered = activeList.filter(
    (s) =>
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.studentId.toLowerCase().includes(q) ||
      s.department.toLowerCase().includes(q) ||
      String(s.roomNumber).toLowerCase().includes(q) ||
      s.blockName.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-rose-500" />
            <span>My Block &amp; Building Directory</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Fellow students residing in <strong className="text-slate-700">{myBuilding?.name}</strong> &bull;{' '}
            <strong className="text-slate-700">{myBlock?.name}</strong>.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700">
          <ShieldCheck className="w-3.5 h-3.5 text-rose-500" />
          <span>
            {myBuilding?.code} / {myBlock?.code}
          </span>
        </span>
      </div>

      {/* Scope Toggle + Search */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setScopeTab('BLOCK')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition ${
              scopeTab === 'BLOCK'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Students in My Block ({blockMates.length})
          </button>
          <button
            type="button"
            onClick={() => setScopeTab('BUILDING')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition ${
              scopeTab === 'BUILDING'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Students in My Building ({buildingStudents.length})
          </button>
        </div>

        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search roll no, name, room or dept..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
          />
        </div>
      </div>

      {/* Student Cards / Table */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 py-14 text-center text-xs text-slate-500">
          No fellow students match your search in this scope.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((mate) => (
            <div
              key={`${mate.residentId}-${mate.bedNumber}`}
              className={`bg-white rounded-xl border p-4 transition ${
                mate.isSelf ? 'border-rose-500/60 ring-1 ring-rose-500/20' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] font-bold text-rose-500 block">
                    {mate.studentId}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">
                    {mate.name}{' '}
                    {mate.isSelf && (
                      <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 font-bold">
                        YOU
                      </span>
                    )}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {mate.department} &bull; {mate.course}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-700">
                  {mate.blockName}
                </span>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
                <span className="flex items-center gap-1 font-medium">
                  <BedDouble className="w-3.5 h-3.5 text-slate-400" />
                  Room {mate.roomNumber} &bull; Bed {mate.bedNumber}
                </span>
                <span className="text-slate-400">{mate.floorName}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
