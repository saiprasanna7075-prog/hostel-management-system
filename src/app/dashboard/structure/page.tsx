'use client';

import React, { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  Layers,
  DoorOpen,
  BedDouble,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';

export default function HostelStructurePage() {
  const [structure, setStructure] = useState<any[]>([]);
  const [currentUserRole, setCurrentUserRole] = useState<string>('ADMIN');
  const [wardenScope, setWardenScope] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [modalData, setModalData] = useState<any>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [expandedBlocks, setExpandedBlocks] = useState<Record<string, boolean>>({});

  const loadStructure = () => {
    setLoading(true);
    Promise.all([fetch('/api/auth/me').then((r) => r.json()), fetch('/api/structure').then((r) => r.json())])
      .then(([meData, data]) => {
        if (meData.success && meData.user) {
          setCurrentUserRole(meData.user.role);
        }
        if (data.success) {
          setStructure(data.structure || []);
          setWardenScope(data.wardenScope || null);
          // Expand all blocks by default
          const exp: Record<string, boolean> = {};
          data.structure.forEach((h: any) =>
            h.blocks?.forEach((b: any) => {
              exp[b.id] = true;
            })
          );
          setExpandedBlocks(exp);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStructure();
  }, []);

  const toggleBlock = (blockId: string) => {
    setExpandedBlocks((prev) => ({ ...prev, [blockId]: !prev[blockId] }));
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      const res = await fetch('/api/structure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: activeModal,
          data: modalData,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || 'Operation failed');
      } else {
        setSuccess(`${activeModal} added successfully!`);
        setActiveModal(null);
        setModalData({});
        loadStructure();
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch {
      setError('Network communication failure');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Hostel Structure Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure hierarchy: Hostel Complexes &rarr; Blocks &rarr; Floors &rarr; Rooms &rarr; Beds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentUserRole === 'ADMIN' && (
            <>
              <button
                onClick={() => {
                  setActiveModal('HOSTEL');
                  setModalData({});
                  setError(null);
                }}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Building</span>
              </button>
              <button
                onClick={() => {
                  setActiveModal('BLOCK');
                  setModalData({ hostelId: structure[0]?.id || '', gender: 'MALE' });
                  setError(null);
                }}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Block</span>
              </button>
            </>
          )}
          <button
            onClick={() => {
              setActiveModal('FLOOR');
              setModalData({ floorNumber: 1, name: 'First Floor' });
              setError(null);
            }}
            className="px-3 py-1.5 bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Floor</span>
          </button>
          <button
            onClick={() => {
              setActiveModal('ROOM');
              setModalData({ capacity: 2, roomType: 'DOUBLE' });
              setError(null);
            }}
            className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Room</span>
          </button>
          <button
            onClick={() => {
              setActiveModal('BED');
              setModalData({});
              setError(null);
            }}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg border border-slate-300 flex items-center gap-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Bed</span>
          </button>
        </div>
      </div>

      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Structure View Tree */}
      <div className="space-y-6">
        {loading ? (
          <div className="py-20 text-center text-xs text-slate-500">
            <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            Loading hostel structure...
          </div>
        ) : structure.length === 0 ? (
          <div className="bg-white p-10 rounded-xl border border-slate-200 text-center space-y-3">
            <Building2 className="w-8 h-8 text-cyan-500 mx-auto" />
            <p className="text-sm font-bold text-slate-900">No Hostel Buildings Configured Yet</p>
            <p className="text-xs text-slate-500">
              Start by adding your Hostel Building, then add Male/Female Blocks, Floors, Rooms, and Beds.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveModal('HOSTEL');
                setModalData({});
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add First Hostel Building</span>
            </button>
          </div>
        ) : (
          structure.map((hostel) => (
            <div key={hostel.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              {/* Hostel Header */}
              <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-teal-600 flex items-center justify-center">
                    <Building2 className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold tracking-tight">{hostel.name}</h2>
                    <p className="text-xs text-slate-300">
                      Code: <span className="font-mono text-teal-400">{hostel.code}</span> &bull; {hostel.address || 'Campus Residence'}
                    </p>
                  </div>
                </div>
                <span className="text-xs bg-slate-800 text-slate-300 px-3 py-1 rounded-full border border-slate-700">
                  {hostel.blocks?.length || 0} Residential Blocks
                </span>
              </div>

              {/* Blocks */}
              <div className="p-5 space-y-4">
                {hostel.blocks?.map((block: any) => {
                  const isExpanded = expandedBlocks[block.id] !== false;
                  const totalRooms = block.floors?.reduce((acc: number, f: any) => acc + (f.rooms?.length || 0), 0) || 0;
                  const totalBeds = block.floors?.reduce(
                    (acc: number, f: any) =>
                      acc + f.rooms?.reduce((rAcc: number, r: any) => rAcc + (r.beds?.length || 0), 0),
                    0
                  ) || 0;

                  return (
                    <div key={block.id} className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50/50">
                      {/* Block Header */}
                      <div
                        onClick={() => toggleBlock(block.id)}
                        className="px-4 py-3 bg-white flex items-center justify-between cursor-pointer hover:bg-slate-50 transition border-b border-slate-200"
                      >
                        <div className="flex items-center gap-2.5">
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-slate-400" />
                          )}
                          <span className="font-bold text-xs text-slate-900">{block.name}</span>
                          <span className="font-mono text-[11px] text-slate-500">({block.code})</span>
                          <span className="px-2 py-0.2 text-[10px] rounded font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                            {block.gender}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-slate-500">
                          <span>{block.floors?.length || 0} Floors</span>
                          <span>{totalRooms} Rooms</span>
                          <span className="font-semibold text-slate-800">{totalBeds} Beds</span>
                        </div>
                      </div>

                      {/* Floors and Rooms */}
                      {isExpanded && (
                        <div className="p-4 space-y-3">
                          {block.floors?.map((floor: any) => (
                            <div key={floor.id} className="bg-white p-3.5 rounded-lg border border-slate-200/80">
                              <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-100">
                                <span className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                                  <Layers className="w-3.5 h-3.5 text-teal-600" />
                                  {floor.name} (Floor {floor.floorNumber})
                                </span>
                                <span className="text-[11px] text-slate-400">{floor.rooms?.length || 0} Rooms</span>
                              </div>

                              {/* Rooms Grid */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                                {floor.rooms?.map((room: any) => (
                                  <div
                                    key={room.id}
                                    className="p-2.5 bg-slate-50 rounded border border-slate-200 text-xs flex flex-col justify-between"
                                  >
                                    <div className="flex items-center justify-between mb-1.5">
                                      <span className="font-bold text-slate-900 flex items-center gap-1">
                                        <DoorOpen className="w-3.5 h-3.5 text-slate-500" />
                                        Room {room.roomNumber}
                                      </span>
                                      <span className="text-[10px] font-semibold text-slate-500 px-1.5 py-0.2 bg-white rounded border border-slate-200">
                                        {room.roomType}
                                      </span>
                                    </div>

                                    {/* Beds in Room */}
                                    <div className="space-y-1">
                                      {room.beds?.map((bed: any) => {
                                        const activeAlloc = bed.allocations?.[0];
                                        return (
                                          <div
                                            key={bed.id}
                                            className="px-2 py-1 bg-white rounded border border-slate-200/70 flex items-center justify-between text-[11px]"
                                          >
                                            <span className="font-mono font-medium text-slate-800">{bed.bedNumber}</span>
                                            {activeAlloc ? (
                                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800">
                                                {activeAlloc.checkInDate ? 'CHECKED IN' : 'ALLOCATED'}
                                              </span>
                                            ) : (
                                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">
                                                AVAILABLE
                                              </span>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Creation Modal */}
      {activeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Add New {activeModal}
              </h2>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="p-6 space-y-4 text-xs">
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {activeModal === 'HOSTEL' && (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Hostel / Building Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Main University Hostel"
                      value={modalData.name || ''}
                      onChange={(e) => setModalData({ ...modalData, name: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Building Code *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. BLDG-01"
                      value={modalData.code || ''}
                      onChange={(e) => setModalData({ ...modalData, code: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Campus Address (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. North Campus"
                      value={modalData.address || ''}
                      onChange={(e) => setModalData({ ...modalData, address: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                    />
                  </div>
                </>
              )}

              {activeModal === 'FLOOR' && (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Select Block *</label>
                    <select
                      required
                      value={modalData.blockId || ''}
                      onChange={(e) => setModalData({ ...modalData, blockId: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                    >
                      <option value="">-- Choose Block --</option>
                      {structure.flatMap((h) =>
                        h.blocks.map((b: any) => (
                          <option key={b.id} value={b.id}>
                            {h.name} &rarr; {b.name} ({b.gender})
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Floor Number *</label>
                      <input
                        type="number"
                        min="0"
                        max="50"
                        required
                        value={modalData.floorNumber ?? 1}
                        onChange={(e) => setModalData({ ...modalData, floorNumber: parseInt(e.target.value, 10) })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Floor Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. First Floor"
                        value={modalData.name || ''}
                        onChange={(e) => setModalData({ ...modalData, name: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                </>
              )}

              {activeModal === 'BLOCK' && (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Hostel</label>
                    <select
                      value={modalData.hostelId}
                      onChange={(e) => setModalData({ ...modalData, hostelId: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                    >
                      {structure.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Block Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ganga Block"
                      value={modalData.name || ''}
                      onChange={(e) => setModalData({ ...modalData, name: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Block Code *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. BLK-C"
                        value={modalData.code || ''}
                        onChange={(e) => setModalData({ ...modalData, code: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                      <select
                        value={modalData.gender || 'MALE'}
                        onChange={(e) => setModalData({ ...modalData, gender: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                      >
                        <option value="MALE">Male</option>
                        <option value="FEMALE">Female</option>
                        <option value="COED">Coed</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {activeModal === 'ROOM' && (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Select Floor *</label>
                    <select
                      required
                      value={modalData.floorId || ''}
                      onChange={(e) => setModalData({ ...modalData, floorId: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                    >
                      <option value="">-- Choose Floor --</option>
                      {structure.flatMap((h) =>
                        h.blocks.flatMap((b: any) =>
                          b.floors.map((f: any) => (
                            <option key={f.id} value={f.id}>
                              {b.name} &rarr; {f.name} (Floor {f.floorNumber})
                            </option>
                          ))
                        )
                      )}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Room Number *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 105"
                        value={modalData.roomNumber || ''}
                        onChange={(e) => setModalData({ ...modalData, roomNumber: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Capacity</label>
                      <input
                        type="number"
                        min="1"
                        max="6"
                        value={modalData.capacity || 2}
                        onChange={(e) => setModalData({ ...modalData, capacity: parseInt(e.target.value, 10) })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Room Type</label>
                    <select
                      value={modalData.roomType || 'DOUBLE'}
                      onChange={(e) => setModalData({ ...modalData, roomType: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                    >
                      <option value="SINGLE">Single</option>
                      <option value="DOUBLE">Double</option>
                      <option value="TRIPLE">Triple</option>
                    </select>
                  </div>
                </>
              )}

              {activeModal === 'BED' && (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Select Room *</label>
                    <select
                      required
                      value={modalData.roomId || ''}
                      onChange={(e) => setModalData({ ...modalData, roomId: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                    >
                      <option value="">-- Choose Room --</option>
                      {structure.flatMap((h) =>
                        h.blocks.flatMap((b: any) =>
                          b.floors.flatMap((f: any) =>
                            f.rooms.map((r: any) => (
                              <option key={r.id} value={r.id}>
                                {b.name} &rarr; Room {r.roomNumber} ({r.beds?.length || 0} existing beds)
                              </option>
                            ))
                          )
                        )
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Bed Number *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. B-12"
                      value={modalData.bedNumber || ''}
                      onChange={(e) => setModalData({ ...modalData, bedNumber: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                </>
              )}

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg font-semibold hover:bg-slate-800"
                >
                  Save {activeModal}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
