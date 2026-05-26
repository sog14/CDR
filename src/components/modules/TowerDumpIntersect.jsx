import React, { useMemo, useState } from 'react';
import { Network } from 'lucide-react';
import PageHeader from '../common/PageHeader.jsx';
import FileUpload, { FileBadgeList } from '../common/FileUpload.jsx';
import { useCDRStore } from '../../store/cdrStore.js';
import { intersectWithTowerDump } from '../../services/analytics.js';
import { formatDateTime } from '../../utils/format.js';
import EmptyState from '../common/EmptyState.jsx';
import ExportBar from '../common/ExportBar.jsx';

export default function TowerDumpIntersect() {
  const { rows, towerDumpRows } = useCDRStore();
  const [tolerance, setTolerance] = useState(5);
  const matches = useMemo(
    () => intersectWithTowerDump(rows, towerDumpRows, tolerance),
    [rows, towerDumpRows, tolerance],
  );

  const cols = [
    { key: 'cellId', label: 'Cell ID', accessor: (m) => m.cdr.cellId, width: 130 },
    { key: 'cdrA', label: 'CDR A-Party', accessor: (m) => m.cdr.aParty, width: 130 },
    { key: 'cdrTime', label: 'CDR time', accessor: (m) => formatDateTime(m.cdr.startTime), width: 170 },
    { key: 'dumpA', label: 'Dump number', accessor: (m) => m.dump.aParty || m.dump.bParty, width: 130 },
    { key: 'dumpTime', label: 'Dump time', accessor: (m) => formatDateTime(m.dump.startTime), width: 170 },
    { key: 'dt', label: 'Δ minutes', accessor: 'dtMin', width: 100 },
  ];

  return (
    <div>
      <PageHeader
        icon={Network}
        title="CDR ↔ Tower Dump Intersect"
        description="Find target CDR rows that overlap with an independent tower-dump file (same cell ID and close timestamp)."
        actions={
          matches.length > 0 && <ExportBar filename="tower-dump-intersect" rows={matches} columns={cols} title="Tower Dump Intersect" />
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <FileUpload kind="tower-dump" />
          <FileBadgeList kindFilter={undefined} />
        </div>
        <div className="lg:col-span-2 card">
          <div className="card-header">
            <div className="font-medium">Match parameters</div>
            <span className="badge-blue">{matches.length} matches</span>
          </div>
          <div className="card-body flex items-center gap-3 text-sm">
            <span className="text-ink-500">Tolerance</span>
            <input type="number" min="0" max="60" value={tolerance} onChange={(e) => setTolerance(+e.target.value || 0)}
                   className="input !w-24 !py-1 !px-2 !text-xs" />
            <span>minutes</span>
            <span className="text-ink-400">|</span>
            <span className="text-ink-500">CDR rows: {rows.length} · Dump rows: {towerDumpRows.length}</span>
          </div>
        </div>
      </div>

      {(rows.length === 0 || towerDumpRows.length === 0) ? (
        <div className="mt-6">
          <EmptyState
            title="Upload both datasets"
            message="Upload at least one CDR file (General Reports) and one Tower Dump file here."
            cta={false}
          />
        </div>
      ) : (
        <div className="mt-4 card max-h-[65vh] overflow-auto">
          <table className="cdr-table">
            <thead><tr>{cols.map((c) => <th key={c.key} style={{ width: c.width }}>{c.label}</th>)}</tr></thead>
            <tbody>
              {matches.length === 0
                ? <tr><td colSpan={cols.length} className="py-8 text-center text-ink-400">No overlapping records within tolerance.</td></tr>
                : matches.map((m, i) => (
                  <tr key={i}>{cols.map((c) => {
                    const v = typeof c.accessor === 'function' ? c.accessor(m) : m[c.accessor];
                    return <td key={c.key} className="font-mono text-[12.5px]">{v ?? '—'}</td>;
                  })}</tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
