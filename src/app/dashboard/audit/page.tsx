'use client';

import React, { useState, useEffect } from 'react';
import {
  History,
  Shield,
  Clock,
  User,
  Filter,
  CheckCircle2,
  Calendar,
  Layers,
  ChevronRight,
} from 'lucide-react';
import { formatDateTime } from '@/lib/utils';

export default function AuditPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<any>(null);

  useEffect(() => {
    fetch('/api/audit?limit=200')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setLogs(data.logs || []);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">System Audit & Governance Trail</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Immutable historical timeline recording critical administrative mutations, allocations, check-ins, and leave reviews.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Audit Log Table */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Audit Events ({logs.length})
            </span>
            <span className="text-[11px] text-slate-400">Append-only log</span>
          </div>

          {loading ? (
            <div className="py-20 text-center text-xs text-slate-500">
              <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              Loading immutable audit records...
            </div>
          ) : logs.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-500">No audit entries recorded yet.</div>
          ) : (
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto divide-y divide-slate-100">
              {logs.map((log) => {
                const isSelected = selectedLog?.id === log.id;
                return (
                  <div
                    key={log.id}
                    onClick={() => setSelectedLog(log)}
                    className={`p-3.5 text-xs cursor-pointer transition flex items-start justify-between ${
                      isSelected ? 'bg-teal-50/70 border-l-4 border-teal-600' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-slate-100 text-slate-700 mt-0.5">
                        <Clock className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{log.action}</span>
                          <span className="text-[10px] px-1.5 py-0.2 bg-slate-100 rounded text-slate-600 border border-slate-200">
                            {log.entityType}
                          </span>
                        </div>
                        <p className="text-slate-500 text-[11px] mt-0.5">
                          Initiated by <span className="font-semibold text-slate-700">{log.username}</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-[11px] text-slate-400 block whitespace-nowrap">
                        {formatDateTime(log.createdAt)}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 ml-auto mt-1" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Log Inspector */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3 pb-2 border-b border-slate-100">
            Audit Record Inspector
          </h2>

          {selectedLog ? (
            <div className="space-y-4 text-xs overflow-y-auto">
              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Action & Target</span>
                <p className="font-bold text-slate-900 text-sm">{selectedLog.action}</p>
                <p className="text-slate-600">
                  Target Entity: <span className="font-mono text-slate-800">{selectedLog.entityType}</span>
                </p>
                {selectedLog.entityId && (
                  <p className="text-slate-500 font-mono text-[10px]">ID: {selectedLog.entityId}</p>
                )}
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">User Attribution</span>
                <p className="text-slate-800 font-medium">{selectedLog.username}</p>
                <p className="text-slate-400 text-[11px]">{formatDateTime(selectedLog.createdAt)}</p>
              </div>

              {selectedLog.previousValue && (
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block mb-1">
                    Previous Value
                  </span>
                  <pre className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-[10px] font-mono text-slate-700 overflow-x-auto whitespace-pre-wrap">
                    {selectedLog.previousValue}
                  </pre>
                </div>
              )}

              {selectedLog.newValue && (
                <div>
                  <span className="text-[10px] text-teal-700 uppercase font-semibold block mb-1">
                    New / Committed Value
                  </span>
                  <pre className="p-2.5 bg-teal-50/50 border border-teal-200 rounded-lg text-[10px] font-mono text-teal-900 overflow-x-auto whitespace-pre-wrap">
                    {selectedLog.newValue}
                  </pre>
                </div>
              )}
            </div>
          ) : (
            <div className="py-24 text-center text-xs text-slate-400 flex-1 flex flex-col items-center justify-center">
              <History className="w-8 h-8 text-slate-300 mb-2" />
              <p>Click any audit event on the left to inspect previous and updated payloads.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
