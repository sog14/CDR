import React, { useMemo } from 'react';
import { Cpu } from 'lucide-react';
import PageHeader from '../common/PageHeader.jsx';
import { useCDRStore } from '../../store/cdrStore.js';
import { applyFilters, imeiSimMatrix, portedNumbers } from '../../services/analytics.js';
import { useContextMenuStore } from '../../store/contextMenuStore.js';
import EmptyState from '../common/EmptyState.jsx';
import ExportBar from '../common/ExportBar.jsx';
import FilterBar from '../common/FilterBar.jsx';

export default function DeviceIntelligence() {
  const { rows, filters } = useCDRStore();
  const filtered = useMemo(() => applyFilters(rows, filters), [rows, filters]);
  const { imeiArr, simArr } = useMemo(() => imeiSimMatrix(filtered), [filtered]);
  const ported = useMemo(() => portedNumbers(filtered), [filtered]);
  const showCtx = useContextMenuStore((s) => s.show);

  if (rows.length === 0) {
    return (
      <div>
        <PageHeader icon={Cpu} title="Device & Identity Intelligence" />
        <EmptyState />
      </div>
    );
  }

  const imeiCols = [
    { key: 'imei', label: 'IMEI', accessor: (r) => r.imei, kind: 'imei', width: 160 },
    { key: 'simCount', label: 'SIMs', accessor: 'simCount', width: 70 },
    { key: 'sims', label: 'IDs seen', accessor: (r) => r.sims.join(', ') },
  ];
  const simCols = [
    { key: 'sim', label: 'A-Party', accessor: 'sim', kind: 'phone', width: 140 },
    { key: 'imeiCount', label: 'IMEIs', accessor: 'imeiCount', width: 70 },
    { key: 'imeis', label: 'Devices used', accessor: (r) => r.imeis.join(', ') },
  ];
  const portedCols = [
    { key: 'number', label: 'Number', accessor: 'number', kind: 'phone', width: 140 },
    { key: 'prefixOperator', label: 'Prefix-implied operator', accessor: 'prefixOperator' },
    { key: 'circle', label: 'Circle', accessor: 'circle' },
    { key: 'count', label: 'Hits', accessor: 'count', width: 80 },
  ];

  return (
    <div>
      <PageHeader
        icon={Cpu}
        title="Device & Identity Intelligence"
        description="Track SIMs per IMEI and IMEIs per SIM. Identify ported numbers using operator prefix series."
        actions={<ExportBar filename="device-intel-imei" rows={imeiArr} columns={imeiCols} title="IMEI ↔ SIM" />}
      />

      <FilterBar compact />

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Section title="SIMs / IMSIs per IMEI" rows={imeiArr} cols={imeiCols} showCtx={showCtx} />
        <Section title="IMEIs per SIM" rows={simArr} cols={simCols} showCtx={showCtx} />
        <Section title="Operator-prefix mapping (helps detect ported numbers)" rows={ported} cols={portedCols} showCtx={showCtx} colSpan="lg:col-span-2" />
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
          <thead>
            <tr>{cols.map((c) => <th key={c.key} style={{ width: c.width }}>{c.label}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {cols.map((c) => {
                  const v = typeof c.accessor === 'function' ? c.accessor(r) : r[c.accessor];
                  return (
                    <td key={c.key}
                      className={c.kind ? 'font-mono text-[12.5px]' : ''}
                      onContextMenu={c.kind
                        ? (e) => { e.preventDefault(); showCtx({ x: e.clientX, y: e.clientY, payload: { kind: c.kind, value: String(v), source: 'device-intel' } }); }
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
