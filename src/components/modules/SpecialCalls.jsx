import React, { useMemo, useState } from 'react';
import { Phone, Plane, Users, Banknote, Globe2 } from 'lucide-react';
import PageHeader from '../common/PageHeader.jsx';
import DataGrid from '../common/DataGrid.jsx';
import { useCDRStore } from '../../store/cdrStore.js';
import { applyFilters, specialCalls, dayFirstLast } from '../../services/analytics.js';
import { CDR_COLUMNS } from '../common/cdrColumns.js';
import EmptyState from '../common/EmptyState.jsx';
import ExportBar from '../common/ExportBar.jsx';
import FilterBar from '../common/FilterBar.jsx';

const TABS = [
  { key: 'isd', label: 'ISD / International', icon: Globe2 },
  { key: 'conference', label: 'Conference / Hold', icon: Users },
  { key: 'roaming', label: 'Roaming', icon: Plane },
  { key: 'bankAlerts', label: 'Bank/Service alerts', icon: Banknote },
  { key: 'singleDay', label: 'Single Call Days', icon: Phone },
];

export default function SpecialCalls() {
  const { rows, filters } = useCDRStore();
  const [tab, setTab] = useState('isd');

  const filtered = useMemo(() => applyFilters(rows, filters), [rows, filters]);
  const buckets = useMemo(() => specialCalls(filtered), [filtered]);
  const singleDayRows = useMemo(() => {
    const days = dayFirstLast(filtered).filter((d) => d.single).map((d) => d.day);
    const set = new Set(days);
    return filtered.filter((r) => r.startTime && set.has(r.startTime.toISOString().slice(0, 10)));
  }, [filtered]);

  if (rows.length === 0) {
    return (
      <div>
        <PageHeader icon={Phone} title="Special Calls Filter" />
        <EmptyState />
      </div>
    );
  }

  const data = tab === 'singleDay' ? singleDayRows : buckets[tab];

  return (
    <div>
      <PageHeader
        icon={Phone}
        title="Special Calls Filter"
        description="Cross-section of high-interest call categories: ISD, conference, roaming, transactional alerts, single-call days."
        actions={<ExportBar filename={`special-${tab}`} rows={data} columns={CDR_COLUMNS} title={`Special · ${tab}`} />}
      />

      <FilterBar compact />

      <div className="mt-4 flex flex-wrap gap-2">
        {TABS.map((t) => {
          const count =
            t.key === 'singleDay' ? singleDayRows.length : (buckets[t.key]?.length || 0);
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`btn ${tab === t.key ? 'bg-brand-600 text-white' : 'btn-secondary'}`}
            >
              <Icon size={14} />
              {t.label}
              <span className={`badge ${tab === t.key ? 'bg-white/20 text-white border-white/30' : 'badge-gray'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        <DataGrid rows={data} columns={CDR_COLUMNS} />
      </div>
    </div>
  );
}
