import React, { useMemo, useState } from 'react';
import { GitCompareArrows } from 'lucide-react';
import PageHeader from '../common/PageHeader.jsx';
import { useCDRStore } from '../../store/cdrStore.js';
import { commonAcrossFiles } from '../../services/analytics.js';
import EmptyState from '../common/EmptyState.jsx';
import ExportBar from '../common/ExportBar.jsx';
import { useContextMenuStore } from '../../store/contextMenuStore.js';

export default function CommonNumbers() {
  const { rows, files } = useCDRStore();
  const [kind, setKind] = useState('bParty');
  const showCtx = useContextMenuStore((s) => s.show);

  const data = useMemo(() => commonAcrossFiles(rows, kind), [rows, kind]);
  const fileName = (id) => files.find((f) => f.id === id)?.name || id;

  if (rows.length === 0 || files.length < 2) {
    return (
      <div>
        <PageHeader icon={GitCompareArrows} title="Common Numbers Analytics" />
        <EmptyState
          title="Need at least two files"
          message="Import two or more CDR files to compute intersections."
        />
      </div>
    );
  }

  const cols = [
    { key: 'value', label: 'Value', accessor: 'value', kind: kind === 'cellId' ? 'cellid' : (kind === 'imei' ? 'imei' : 'phone'), width: 160 },
    { key: 'fileCount', label: 'Files', accessor: 'fileCount', width: 80 },
    { key: 'files', label: 'Sources', accessor: (r) => r.files.map(fileName).join(', ') },
  ];

  const KIND_OPTS = [
    { v: 'bParty', l: 'B-Party' },
    { v: 'aParty', l: 'A-Party' },
    { v: 'imei', l: 'IMEI' },
    { v: 'cellId', l: 'Cell ID' },
  ];

  return (
    <div>
      <PageHeader
        icon={GitCompareArrows}
        title="Common Numbers Analytics"
        description="Find values that appear across multiple imported CDR files."
        actions={<ExportBar filename={`common-${kind}`} rows={data} columns={cols} title={`Common ${kind}`} />}
      />

      <div className="card">
        <div className="card-body flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="label !mb-0">Match on</label>
            <select className="select !w-auto" value={kind} onChange={(e) => setKind(e.target.value)}>
              {KIND_OPTS.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
            </select>
          </div>
          <span className="badge-blue">{data.length} matches</span>
        </div>
      </div>

      <div className="mt-4 card max-h-[65vh] overflow-auto">
        <table className="cdr-table">
          <thead><tr>{cols.map((c) => <th key={c.key} style={{ width: c.width }}>{c.label}</th>)}</tr></thead>
          <tbody>
            {data.length === 0
              ? <tr><td colSpan={cols.length} className="py-8 text-center text-ink-400">No common values found.</td></tr>
              : data.map((r) => (
                <tr key={r.value}>
                  {cols.map((c) => {
                    const v = typeof c.accessor === 'function' ? c.accessor(r) : r[c.accessor];
                    return (
                      <td key={c.key}
                          className={c.kind ? 'font-mono text-[12.5px]' : ''}
                          onContextMenu={c.kind
                            ? (e) => { e.preventDefault(); showCtx({ x: e.clientX, y: e.clientY, payload: { kind: c.kind, value: String(v), source: 'common-numbers' } }); }
                            : undefined}>
                        {v}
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
