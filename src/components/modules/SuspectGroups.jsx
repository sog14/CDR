import React, { useMemo, useState } from 'react';
import { Plus, Trash2, ShieldAlert, GitCompareArrows, X } from 'lucide-react';
import PageHeader from '../common/PageHeader.jsx';
import EmptyState from '../common/EmptyState.jsx';
import { useSuspectStore } from '../../store/suspectStore.js';
import { useCDRStore } from '../../store/cdrStore.js';
import ExportBar from '../common/ExportBar.jsx';
import DataGrid from '../common/DataGrid.jsx';

export default function SuspectGroups() {
  const { groups, activeGroupId, setActiveGroup, createGroup, deleteGroup, renameGroup, removeItem, addItem } = useSuspectStore();
  const rows = useCDRStore((s) => s.rows);
  const [newName, setNewName] = useState('');
  const [bulkInput, setBulkInput] = useState('');
  const [bulkKind, setBulkKind] = useState('phone');
  const [renameVal, setRenameVal] = useState('');

  const active = groups.find((g) => g.id === activeGroupId) || groups[0];

  const matchesInData = useMemo(() => {
    if (!active) return [];
    const phoneSet = new Set(active.items.filter((i) => i.kind === 'phone').map((i) => i.value));
    const imeiSet = new Set(active.items.filter((i) => i.kind === 'imei').map((i) => i.value));
    const cellSet = new Set(active.items.filter((i) => i.kind === 'cellid').map((i) => i.value));
    return rows.filter(
      (r) =>
        phoneSet.has(r.aParty) || phoneSet.has(r.bParty) ||
        imeiSet.has(r.imei) || cellSet.has(r.cellId),
    );
  }, [active, rows]);

  const itemColumns = [
    { key: 'kind', label: 'Type', accessor: 'kind', width: 80 },
    { key: 'value', label: 'Value', accessor: 'value', width: 200, kind: undefined },
    { key: 'label', label: 'Note', accessor: 'label' },
    { key: 'addedAt', label: 'Added', accessor: 'addedAt' },
    {
      key: 'remove', label: '', width: 60,
      accessor: () => '',
    },
  ];

  const handleBulkAdd = () => {
    const tokens = bulkInput.split(/[\s,;\n]+/).map((s) => s.trim()).filter(Boolean);
    for (const t of tokens) addItem(active.id, { kind: bulkKind, value: t, source: 'bulk' });
    setBulkInput('');
  };

  return (
    <div>
      <PageHeader
        icon={ShieldAlert}
        title="Suspect Groups"
        description="Curated watchlists of phone numbers, IMEIs, IMSIs and cell IDs. Right-click any value in the grids to add it here."
        actions={
          active && active.items.length > 0 && (
            <ExportBar
              filename={`suspects-${active.name.replace(/\s+/g, '_').toLowerCase()}`}
              rows={active.items}
              columns={itemColumns.slice(0, 4)}
              title={`Suspect Group · ${active.name}`}
            />
          )
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-1">
          <div className="card-header">
            <div className="font-medium">Groups</div>
          </div>
          <div className="card-body">
            <div className="flex gap-2">
              <input className="input" placeholder="New group name" value={newName} onChange={(e) => setNewName(e.target.value)} />
              <button className="btn-primary" onClick={() => { if (!newName.trim()) return; createGroup(newName.trim()); setNewName(''); }}>
                <Plus size={14} /> Add
              </button>
            </div>
            <ul className="mt-3 space-y-1">
              {groups.map((g) => (
                <li key={g.id}>
                  <button
                    className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-sm
                                ${g.id === active?.id
                                  ? 'bg-brand-600 text-white'
                                  : 'hover:bg-ink-100 dark:hover:bg-ink-700/60'}`}
                    onClick={() => setActiveGroup(g.id)}
                  >
                    <span className="truncate">{g.name}</span>
                    <span className={`badge ${g.id === active?.id ? 'bg-white/20 text-white border-white/30' : 'badge-gray'}`}>
                      {g.items.length}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="card lg:col-span-2">
          <div className="card-header">
            <div className="font-medium">{active ? active.name : 'No group'}</div>
            {active && (
              <div className="flex items-center gap-2">
                <input
                  className="input !py-1 !px-2 !text-xs"
                  placeholder="Rename..."
                  value={renameVal}
                  onChange={(e) => setRenameVal(e.target.value)}
                />
                <button className="btn-ghost !py-1.5" onClick={() => { if (renameVal.trim()) { renameGroup(active.id, renameVal.trim()); setRenameVal(''); } }}>Rename</button>
                <button className="btn-danger !py-1.5" onClick={() => { if (confirm(`Delete group "${active.name}"?`)) deleteGroup(active.id); }}>
                  <Trash2 size={14}/> Delete
                </button>
              </div>
            )}
          </div>
          <div className="card-body">
            {!active ? <EmptyState title="No groups" cta={false} /> : (
              <>
                <div className="grid gap-2 sm:grid-cols-[120px_1fr_auto] mb-3">
                  <select className="select" value={bulkKind} onChange={(e) => setBulkKind(e.target.value)}>
                    <option value="phone">Phone</option>
                    <option value="imei">IMEI</option>
                    <option value="imsi">IMSI</option>
                    <option value="cellid">Cell ID</option>
                  </select>
                  <input className="input" placeholder="Paste comma/space separated values..." value={bulkInput} onChange={(e) => setBulkInput(e.target.value)} />
                  <button className="btn-primary" onClick={handleBulkAdd}><Plus size={14}/> Add</button>
                </div>

                {active.items.length === 0
                  ? <div className="rounded border border-dashed border-ink-300 p-6 text-center text-sm text-ink-500 dark:border-ink-700">
                      Empty group. Right-click any value in a CDR grid → Add to suspect group.
                    </div>
                  : (
                    <div className="overflow-x-auto">
                      <table className="cdr-table">
                        <thead>
                          <tr>
                            <th>Type</th>
                            <th>Value</th>
                            <th>Note</th>
                            <th>Added</th>
                            <th></th>
                          </tr>
                        </thead>
                        <tbody>
                          {active.items.map((it) => (
                            <tr key={`${it.kind}:${it.value}`}>
                              <td><span className="badge-blue">{it.kind}</span></td>
                              <td className="font-mono">{it.value}</td>
                              <td>{it.label || '—'}</td>
                              <td>{new Date(it.addedAt).toLocaleString()}</td>
                              <td>
                                <button className="btn-ghost !p-1" onClick={() => removeItem(active.id, it.kind, it.value)} title="Remove"><X size={14}/></button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
              </>
            )}
          </div>
        </div>
      </div>

      {active && active.items.length > 0 && rows.length > 0 && (
        <div className="mt-6">
          <PageHeader
            icon={GitCompareArrows}
            title="Records that hit this group"
            description={`Found ${matchesInData.length} CDR rows referencing items in "${active.name}".`}
          />
          <DataGrid rows={matchesInData} columns={[
            { key: 'aParty', label: 'A', accessor: 'aParty', kind: 'phone' },
            { key: 'bParty', label: 'B', accessor: 'bParty', kind: 'phone' },
            { key: 'callType', label: 'Type', accessor: 'callType' },
            { key: 'startTime', label: 'Start', accessor: 'startTime' },
            { key: 'duration', label: 'Duration', accessor: 'duration', kind: 'duration' },
            { key: 'imei', label: 'IMEI', accessor: 'imei', kind: 'imei' },
            { key: 'cellId', label: 'Cell ID', accessor: 'cellId', kind: 'cellid' },
            { key: 'fileName', label: 'Source', accessor: 'fileName' },
          ]} />
        </div>
      )}
    </div>
  );
}
