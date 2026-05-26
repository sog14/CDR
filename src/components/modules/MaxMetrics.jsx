import React, { useMemo, useState } from 'react';
import { Trophy } from 'lucide-react';
import PageHeader from '../common/PageHeader.jsx';
import { useCDRStore } from '../../store/cdrStore.js';
import { applyFilters, maxCallContacts } from '../../services/analytics.js';
import { formatDuration } from '../../utils/format.js';
import { useContextMenuStore } from '../../store/contextMenuStore.js';
import EmptyState from '../common/EmptyState.jsx';
import ExportBar from '../common/ExportBar.jsx';
import FilterBar from '../common/FilterBar.jsx';

export default function MaxMetrics() {
  const { rows, filters } = useCDRStore();
  const [n, setN] = useState(25);
  const filtered = useMemo(() => applyFilters(rows, filters), [rows, filters]);
  const { byCount, byDuration } = useMemo(() => maxCallContacts(filtered, n), [filtered, n]);
  const showCtx = useContextMenuStore((s) => s.show);

  if (rows.length === 0) {
    return (
      <div>
        <PageHeader icon={Trophy} title="Max Calls / Duration" />
        <EmptyState />
      </div>
    );
  }

  const cols = [
    { key: 'contact', label: 'Contact', accessor: 'contact', kind: 'phone', width: 150 },
    { key: 'count', label: 'Calls', accessor: 'count', width: 80 },
    { key: 'in', label: 'In', accessor: 'in', width: 60 },
    { key: 'out', label: 'Out', accessor: 'out', width: 60 },
    { key: 'duration', label: 'Total airtime', accessor: (r) => formatDuration(r.durationSec), width: 140 },
    { key: 'last', label: 'Last seen', accessor: 'last', width: 160 },
  ];

  return (
    <div>
      <PageHeader
        icon={Trophy}
        title="Max Calls / Duration"
        description="Top contacts by call count and total airtime."
        actions={
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-500">Top</span>
            <input type="number" min="5" max="200" value={n} onChange={(e) => setN(+e.target.value || 10)}
                   className="input !w-20 !py-1 !px-2 !text-xs"/>
            <ExportBar filename="max-metrics" rows={byCount} columns={cols} title="Max Metrics" />
          </div>
        }
      />

      <FilterBar compact />

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Section title="Maximum calls" data={byCount} cols={cols} showCtx={showCtx} />
        <Section title="Maximum duration" data={byDuration} cols={cols} showCtx={showCtx} />
      </div>
    </div>
  );
}

function Section({ title, data, cols, showCtx }) {
  return (
    <div>
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-ink-500">{title}</h2>
      <div className="card max-h-[60vh] overflow-auto">
        <table className="cdr-table">
          <thead>
            <tr>{cols.map((c) => <th key={c.key} style={{ width: c.width }}>{c.label}</th>)}</tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.contact}>
                {cols.map((c) => {
                  const v = typeof c.accessor === 'function' ? c.accessor(r) : r[c.accessor];
                  return (
                    <td
                      key={c.key}
                      className={c.kind ? 'font-mono text-[12.5px]' : ''}
                      onContextMenu={c.kind === 'phone'
                        ? (e) => { e.preventDefault(); showCtx({ x: e.clientX, y: e.clientY, payload: { kind: 'phone', value: r.contact, source: 'max-metrics' } }); }
                        : undefined}
                    >
                      {v ?? '—'}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
