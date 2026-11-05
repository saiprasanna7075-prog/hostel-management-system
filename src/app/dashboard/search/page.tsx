'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  Users,
  DoorOpen,
  CheckSquare,
  AlertCircle,
  Eye,
  Building2,
  Calendar,
  Grid3X3,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';

export default function SearchPage() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQ);
  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const executeSearch = (searchTerm: string) => {
    if (!searchTerm.trim()) {
      setError('Search keyword cannot be empty. Please enter a search query.');
      setResults(null);
      return;
    }

    setLoading(true);
    setError(null);

    fetch(`/api/search?q=${encodeURIComponent(searchTerm.trim())}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) {
          setError(data.message || 'Search failed');
          setResults(null);
        } else {
          setResults(data);
        }
      })
      .catch(() => setError('Network communication failure'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (initialQ) {
      setQuery(initialQ);
      executeSearch(initialQ);
    }
  }, [initialQ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(query);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">Cross-Entity Search Engine</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Role-scoped global query indexing residents, rooms, beds, and allocation records.
        </p>
      </div>

      {/* Main Search Input Form */}
      <form onSubmit={handleSubmit} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type resident name, student ID (e.g. R101), room number (e.g. 101), or bed (e.g. B-12)..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 transition"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-lg shadow-sm transition disabled:opacity-50"
        >
          {loading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {error && (
        <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-lg flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results Rendering */}
      {results && (
        <div className="space-y-6">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            {results.message}
          </p>

          {/* Matching Residents */}
          {results.residents?.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 mb-3">
                <Users className="w-4 h-4 text-teal-600" />
                <span>Matching Residents ({results.residents.length})</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {results.residents.map((r: any) => (
                  <div key={r.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-900 block">{r.name}</span>
                      <span className="font-mono text-slate-500 text-[11px]">ID: {r.studentId} &bull; {r.department}</span>
                    </div>
                    <Link
                      href={`/dashboard/residents/${r.id}`}
                      className="px-2.5 py-1 bg-white border border-slate-200 rounded text-slate-700 font-medium hover:bg-slate-100 transition"
                    >
                      View Dossier
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Matching Rooms */}
          {results.rooms?.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 mb-3">
                <DoorOpen className="w-4 h-4 text-indigo-600" />
                <span>Matching Rooms ({results.rooms.length})</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                {results.rooms.map((rm: any) => (
                  <div key={rm.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="font-bold text-slate-900 text-sm block">Room {rm.roomNumber}</span>
                    <span className="text-[11px] text-slate-500">
                      {rm.floor?.block?.name} &bull; Capacity: {rm.capacity} ({rm.roomType})
                    </span>
                    <span className="text-[10px] text-teal-700 block mt-1 font-semibold">
                      {rm.beds?.length || 0} Beds Configured
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Matching Beds */}
          {results.beds?.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 mb-3">
                <Grid3X3 className="w-4 h-4 text-emerald-600" />
                <span>Matching Beds ({results.beds.length})</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 gap-3 text-xs">
                {results.beds.map((b: any) => {
                  const isAllocated = b.allocations && b.allocations.length > 0;
                  return (
                    <div key={b.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-slate-900 text-sm">{b.bedNumber}</span>
                        <span
                          className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                            isAllocated ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {isAllocated ? 'OCCUPIED' : 'AVAILABLE'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Room {b.room?.roomNumber} &bull; {b.room?.floor?.block?.name}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Matching Allocations */}
          {results.allocations?.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 mb-3">
                <CheckSquare className="w-4 h-4 text-blue-600" />
                <span>Matching Allocations ({results.allocations.length})</span>
              </h2>
              <div className="space-y-2 text-xs">
                {results.allocations.map((a: any) => (
                  <div key={a.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-slate-900">{a.resident?.name}</span>
                      <span className="text-slate-500 ml-2">
                        Bed {a.bed?.bedNumber} (Room {a.bed?.room?.roomNumber})
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        a.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {a.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
