import React from 'react';
import { Search, RotateCcw } from 'lucide-react';
import { useCDRStore } from '../../store/cdrStore.js';

export default function FilterBar({ compact = false }) {
  const { filters, setFilter, resetFilters } = useCDRStore();
  return (
    <div className="card">
      <div className="card-body grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <label className="label">Search</label>
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              className="input pl-8"
              placeholder="Number / IMEI / IMSI / Cell ID / SMS text..."
              value={filters.search}
              onChange={(e) => setFilter('search', e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="label">From</label>
          <input type="date" className="input" value={filters.fromDate} onChange={(e) => setFilter('fromDate', e.target.value)} />
        </div>
        <div>
          <label className="label">To</label>
          <input type="date" className="input" value={filters.toDate} onChange={(e) => setFilter('toDate', e.target.value)} />
        </div>
        {!compact && (
          <>
            <div>
              <label className="label">A-Party</label>
              <input className="input" value={filters.aParty} onChange={(e) => setFilter('aParty', e.target.value)} />
            </div>
            <div>
              <label className="label">B-Party</label>
              <input className="input" value={filters.bParty} onChange={(e) => setFilter('bParty', e.target.value)} />
            </div>
            <div>
              <label className="label">Call Type</label>
              <input className="input" value={filters.callType} onChange={(e) => setFilter('callType', e.target.value)} placeholder="Voice/SMS/Conf..." />
            </div>
            <div>
              <label className="label">Cell ID</label>
              <input className="input" value={filters.cellId} onChange={(e) => setFilter('cellId', e.target.value)} />
            </div>
          </>
        )}
        <div className="flex items-end">
          <button onClick={resetFilters} className="btn-ghost"><RotateCcw size={14}/> Reset</button>
        </div>
      </div>
    </div>
  );
}
