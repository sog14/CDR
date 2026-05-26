import React, { useMemo } from 'react';
import { Filter } from 'lucide-react';
import PageHeader from '../common/PageHeader.jsx';
import { useCDRStore } from '../../store/cdrStore.js';
import { applyFilters, fancyNumbers, groupConversations, specialCalls } from '../../services/analytics.js';
import EmptyState from '../common/EmptyState.jsx';
import FilterBar from '../common/FilterBar.jsx';
import ExportBar from '../common/ExportBar.jsx';
import { useContextMenuStore } from '../../store/contextMenuStore.js';
import { formatDateTime } from '../../utils/format.js';

export default function BehavioralFilters() {
  const { rows, filters } = useCDRStore();
  const filtered = useMemo(() => applyFilters(rows, filters), [rows, filters]);
  const fancy = useMemo(() => fancyNumbers(filtered), [filtered]);
  const groups = useMemo(() => groupConversations(filtered), [filtered]);
  const banks = useMemo(() => specialCalls(filtered).bankAlerts, [filtered]);
  const showCtx = useContextMenuStore((s) => s.show);

  if (rows.length === 0) {
    return (
      <div>
        <PageHeader icon={Filter} title="Behavioral Filters" />
        <EmptyState />
      </div>
    );
  }

  const fancyCols = [
    { key: 'number', label: 'Number', accessor: 'number', kind: 'phone' },
    { key: 'count', label: 'Hits', accessor: 'count', width: 80 },
  ];
  const groupCols = [
    { key: 'start', label: 'Window start', accessor: (g) => formatDateTime(g.start), width: 170 },
    { key: 'records', label: 'Records', accessor: 'records', width: 80 },
    { key: 'participants', label: 'Participants', accessor: (g) => g.participants.join(', ') },
  ];
  const bankCols = [
    { key: 'bParty', label: 'Sender', accessor: 'bParty' },
    { key: 'aParty', label: 'Receiver', accessor: 'aParty', kind: 'phone' },
    { key: 'startTime', label: 'When', accessor: (r) => formatDateTime(r.startTime), width: 160 },
    { key: 'sms', label: 'Text', accessor: 'smsText' },
  ];

  return (
    <div>
      <PageHeader
        icon={Filter}
        title="Behavioral Filters"
        description="Bank alerts, group conversations, and fancy / patterned number relationships."
        actions={<ExportBar filename="behavioral-fancy" rows={fancy} columns={fancyCols} title="Fancy Numbers" />}
      />

      <FilterBar compact />

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Section title="Bank / Service Alerts (short codes & alpha sender IDs)" rows={banks} cols={bankCols} showCtx={showCtx} colSpan="lg:col-span-2" />
        <Section title="Fancy / Patterned numbers" rows={fancy} cols={fancyCols} showCtx={showCtx} />
        <Section title="Group conversations (≥3 participants in 60 min window)" rows={groups} cols={groupCols} showCtx={showCtx} />
      </div>
    </div>
  );
}

function Section({ title, rows, cols, showCtx, colSpan }) {
  return (
    <div className={colSpan}>
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-ink-500">{title}</h2>
      <div className="card max-h-[55vh] overflow-auto">
        <table className="cdr-table">
          <thead><tr>{cols.map((c) => <th key={c.key} style={{ width: c.width }}>{c.label}</th>)}</tr></thead>
          <tbody>
            {rows.length === 0
              ? <tr><td colSpan={cols.length} className="py-6 text-center text-ink-400">No matches</td></tr>
              : rows.map((r, i) => (
                <tr key={i}>
                  {cols.map((c) => {
                    const v = typeof c.accessor === 'function' ? c.accessor(r) : r[c.accessor];
                    return (
                      <td key={c.key}
                          className={c.kind ? 'font-mono text-[12.5px]' : ''}
                          onContextMenu={c.kind
                            ? (e) => { e.preventDefault(); showCtx({ x: e.clientX, y: e.clientY, payload: { kind: c.kind, value: String(v), source: 'behavioral' } }); }
                            : undefined}>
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
