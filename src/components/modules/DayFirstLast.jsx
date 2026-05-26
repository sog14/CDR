import React, { useMemo, useState } from 'react';
import { Sun } from 'lucide-react';
import PageHeader from '../common/PageHeader.jsx';
import { useCDRStore } from '../../store/cdrStore.js';
import { applyFilters, dayFirstLast, offUnusedPeriods } from '../../services/analytics.js';
import { formatDateTime, formatTime } from '../../utils/format.js';
import EmptyState from '../common/EmptyState.jsx';
import ExportBar from '../common/ExportBar.jsx';
import FilterBar from '../common/FilterBar.jsx';

export default function DayFirstLast() {
  const { rows, filters } = useCDRStore();
  const [silentHours, setSilentHours] = useState(8);

  const filtered = useMemo(() => applyFilters(rows, filters), [rows, filters]);
  const days = useMemo(() => dayFirstLast(filtered), [filtered]);
  const gaps = useMemo(() => offUnusedPeriods(filtered, silentHours), [filtered, silentHours]);

  if (rows.length === 0) {
    return (
      <div>
        <PageHeader icon={Sun} title="Day First/Last & Silent periods" />
        <EmptyState />
      </div>
    );
  }

  const dayCols = [
    { key: 'day', label: 'Day', accessor: (d) => d.day, width: 110 },
    { key: 'count', label: 'Calls', accessor: (d) => d.count, width: 80 },
    { key: 'firstAt', label: 'First call', accessor: (d) => formatTime(d.firstAt), width: 100 },
    { key: 'firstWith', label: 'First with', accessor: (d) => d.firstWith, kind: 'phone' },
    { key: 'firstCell', label: 'Cell', accessor: (d) => d.firstCell, kind: 'cellid' },
    { key: 'lastAt', label: 'Last call', accessor: (d) => formatTime(d.lastAt), width: 100 },
    { key: 'lastWith', label: 'Last with', accessor: (d) => d.lastWith, kind: 'phone' },
    { key: 'lastCell', label: 'Cell', accessor: (d) => d.lastCell, kind: 'cellid' },
    { key: 'single', label: 'Single?', accessor: (d) => (d.single ? 'Yes' : ''), width: 70 },
  ];

  const gapCols = [
    { key: 'from', label: 'Last activity', accessor: (g) => formatDateTime(g.from), width: 170 },
    { key: 'to', label: 'Next activity', accessor: (g) => formatDateTime(g.to), width: 170 },
    { key: 'hours', label: 'Silent hrs', accessor: (g) => g.hours, width: 110 },
    { key: 'before', label: 'Before with', accessor: (g) => g.beforeWith, kind: 'phone' },
    { key: 'after', label: 'After with', accessor: (g) => g.afterWith, kind: 'phone' },
  ];

  return (
    <div>
      <PageHeader
        icon={Sun}
        title="Day First/Last & Silent periods"
        description="Operational hours, sleep/working patterns and dead-air windows."
        actions={
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-ink-500">Silent if gap ≥</span>
              <input type="number" min="1" max="48" value={silentHours} onChange={(e) => setSilentHours(+e.target.value || 1)}
                     className="input !w-20 !py-1 !px-2 !text-xs"/>
              <span>h</span>
            </div>
            <ExportBar filename="day-first-last" rows={days} columns={dayCols} title="Day First/Last" />
          </div>
        }
      />

      <FilterBar compact />

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Section title="Day-wise first/last call">
          <SimpleTable rows={days} columns={dayCols} emptyText="No date-typed data." />
        </Section>
        <Section title={`Silent / off-used periods (≥ ${silentHours}h)`}>
          <SimpleTable rows={gaps} columns={gapCols} emptyText="No silent periods detected." />
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div>
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-ink-500">{title}</h2>
      {children}
    </div>
  );
}

function SimpleTable({ rows, columns, emptyText }) {
  if (rows.length === 0) return <div className="card !p-8 text-center text-ink-500">{emptyText}</div>;
  return (
    <div className="card max-h-[55vh] overflow-auto">
      <table className="cdr-table">
        <thead>
          <tr>{columns.map((c) => <th key={c.key} style={{ width: c.width }}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {columns.map((c) => {
                const v = typeof c.accessor === 'function' ? c.accessor(r) : r[c.accessor];
                return <td key={c.key}>{v ?? '—'}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
