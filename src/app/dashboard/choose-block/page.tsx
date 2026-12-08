'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Building2,
  BedDouble,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  DoorOpen,
  Layers,
  Sparkles,
  Users,
} from 'lucide-react';

export default function ChooseBlockPage() {
  const [loading, setLoading] = useState(true);
  const [resident, setResident] = useState<any>(null);
  const [allowedGender, setAllowedGender] = useState<string>('MALE');
  const [activeAllocation, setActiveAllocation] = useState<any>(null);
  const [blocks, setBlocks] = useState<any[]>([]);
  const [selectedBedId, setSelectedBedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = () => {
    setLoading(true);
    fetch('/api/student/choose-block')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setResident(data.resident);
          setAllowedGender(data.allowedBlockGender || 'MALE');
          setActiveAllocation(data.activeAllocation || null);
          setBlocks(data.blocks || []);
        } else {
          setMessage({ type: 'error', text: data.message || 'Unable to load blocks' });
        }
      })
      .catch(() => setMessage({ type: 'error', text: 'Failed to connect to server' }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleConfirmSelection = async () => {
    if (!selectedBedId) return;
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch('/api/student/choose-block', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bedId: selectedBedId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.message || 'Could not select this bed' });
      } else {
        setMessage({ type: 'success', text: data.message });
        setSelectedBedId(null);
        loadData();
      }
    } catch {
      setMessage({ type: 'error', text: 'Network error confirming selection' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-xs text-slate-500">
        <div className="w-7 h-7 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        Loading your eligible hostel blocks...
      </div>
    );
  }

  const genderLabel =
    allowedGender === 'FEMALE' ? 'Female Blocks Only' : allowedGender === 'MALE' ? 'Male Blocks Only' : 'Co-ed Blocks Only';

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Building2 className="w-5 h-5 text-cyan-500" />
            <span>Choose Your Hostel Block &amp; Bed</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Select an available room and bed within your verified hostel block category.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border ${
            allowedGender === 'FEMALE'
              ? 'bg-purple-100 text-purple-800 border-purple-200'
              : 'bg-blue-100 text-blue-800 border-blue-200'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Access Locked: {genderLabel}</span>
        </span>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center gap-2 border ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Already Allocated State */}
      {activeAllocation ? (
        <div className="bg-white rounded-2xl border border-emerald-300 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-emerald-100 text-emerald-700">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                  Your Assigned Hostel Accommodation
                </span>
                <h2 className="text-lg font-extrabold text-slate-900">
                  {activeAllocation.bed?.room?.floor?.block?.hostel?.name} &bull;{' '}
                  {activeAllocation.bed?.room?.floor?.block?.name}
                </h2>
              </div>
            </div>
            <Link
              href="/dashboard/block-mates"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
            >
              <Users className="w-3.5 h-3.5 text-rose-400" />
              <span>View Block &amp; Building Students</span>
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Block Type</span>
              <span className="font-bold text-slate-900 mt-0.5 block">
                {activeAllocation.bed?.room?.floor?.block?.gender}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Floor</span>
              <span className="font-bold text-slate-900 mt-0.5 block">
                {activeAllocation.bed?.room?.floor?.name}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Room</span>
              <span className="font-bold text-slate-900 mt-0.5 block">
                Room {activeAllocation.bed?.room?.roomNumber}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Bed Number</span>
              <span className="font-mono font-extrabold text-cyan-600 dark:text-cyan-400 mt-0.5 block">
                {activeAllocation.bed?.bedNumber}
              </span>
            </div>
          </div>
        </div>
      ) : blocks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <Building2 className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-900">No {allowedGender.toLowerCase()} hostel blocks available yet</p>
          <p className="text-xs text-slate-500">
            The Administrator has not added any {allowedGender.toLowerCase()} blocks/rooms yet. Please check back soon.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {blocks.map((block) => (
            <div key={block.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">{block.name}</h2>
                  <p className="text-xs text-slate-500">
                    {block.hostelName} &bull; Code: <span className="font-mono">{block.code}</span>
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border border-cyan-500/30">
                  {block.gender} BLOCK
                </span>
              </div>

              <div className="p-6 space-y-5">
                {block.floors.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">No floors configured in this block yet.</p>
                ) : (
                  block.floors.map((floor: any) => (
                    <div key={floor.id} className="space-y-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                        <Layers className="w-3.5 h-3.5 text-teal-500" />
                        <span>
                          {floor.name} (Floor {floor.floorNumber})
                        </span>
                      </div>

                      {floor.rooms.length === 0 ? (
                        <p className="text-xs text-slate-400 italic pl-5">No rooms configured on this floor.</p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {floor.rooms.map((room: any) => (
                            <div
                              key={room.id}
                              className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                                  <DoorOpen className="w-3.5 h-3.5 text-indigo-500" />
                                  Room {room.roomNumber}
                                </span>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                                  {room.roomType}
                                </span>
                              </div>

                              {room.beds.length === 0 ? (
                                <p className="text-[11px] text-slate-400 italic">No beds added yet.</p>
                              ) : (
                                <div className="grid grid-cols-2 gap-2">
                                  {room.beds.map((bed: any) => {
                                    const isAvailable = bed.status === 'AVAILABLE';
                                    const isSelected = selectedBedId === bed.id;

                                    return (
                                      <button
                                        key={bed.id}
                                        type="button"
                                        disabled={!isAvailable}
                                        onClick={() => setSelectedBedId(isSelected ? null : bed.id)}
                                        className={`p-2.5 rounded-xl border text-left transition flex items-center justify-between ${
                                          isSelected
                                            ? 'bg-cyan-500/20 border-cyan-400 ring-2 ring-cyan-400/50'
                                            : isAvailable
                                            ? 'bg-emerald-500/10 border-emerald-500/40 hover:border-emerald-400'
                                            : 'bg-slate-200/40 border-slate-300 opacity-50 cursor-not-allowed'
                                        }`}
                                      >
                                        <div>
                                          <span className="font-mono text-xs font-bold text-slate-900 block">
                                            {bed.bedNumber}
                                          </span>
                                          <span
                                            className={`text-[10px] font-bold ${
                                              isAvailable ? 'text-emerald-600 dark:text-emerald-300' : 'text-slate-500'
                                            }`}
                                          >
                                            {isAvailable ? (isSelected ? 'SELECTED' : 'FREE') : bed.status}
                                          </span>
                                        </div>
                                        <BedDouble
                                          className={`w-4 h-4 ${isAvailable ? 'text-emerald-500' : 'text-slate-400'}`}
                                        />
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Floating Confirm Action Bar when a Free Bed is Selected */}
      {selectedBedId && !activeAllocation && (
        <div className="sticky bottom-4 z-30 p-4 rounded-2xl bg-[#0d1528] border border-cyan-400/50 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-3 text-white">
          <div className="text-xs">
            <span className="font-bold text-cyan-300 block">Bed Ready to Confirm</span>
            <span className="text-slate-300">
              Click Confirm Selection to reserve this bed in your verified {allowedGender.toLowerCase()} block.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedBedId(null)}
              className="px-4 py-2 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmSelection}
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-white text-xs font-bold shadow-lg disabled:opacity-50"
            >
              {submitting ? 'Confirming...' : 'Confirm Block & Bed Selection'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
