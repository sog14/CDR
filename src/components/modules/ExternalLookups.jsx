import React, { useMemo, useState } from 'react';
import { Search, Globe2, MapPin, Car, Train, Phone } from 'lucide-react';
import PageHeader from '../common/PageHeader.jsx';
import { MCC_MNC, ISD_PREFIXES, operatorForNumber } from '../../utils/operators.js';
import { PINCODE_DIRECTORY, decodeVehicleNumber, TRAIN_TIMINGS, VEHICLE_RTO } from '../../utils/lookups.js';

const TABS = [
  { key: 'mccmnc', label: 'MCC-MNC', icon: Globe2 },
  { key: 'isd', label: 'ISD Prefix', icon: Phone },
  { key: 'pincode', label: 'Pincode', icon: MapPin },
  { key: 'vehicle', label: 'Vehicle / RTO', icon: Car },
  { key: 'train', label: 'Train Timings', icon: Train },
  { key: 'msisdn', label: 'MSISDN ↔ Operator', icon: Phone },
];

export default function ExternalLookups() {
  const [tab, setTab] = useState('mccmnc');
  const [q, setQ] = useState('');

  return (
    <div>
      <PageHeader
        icon={Search}
        title="External Search Lookups"
        description="Self-contained reference tables for MCC-MNC, ISD prefixes, pincodes, vehicle RTO and train timings."
      />

      <div className="card">
        <div className="card-body">
          <div className="flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button key={t.key} onClick={() => { setTab(t.key); setQ(''); }}
                className={`btn ${tab === t.key ? 'bg-brand-600 text-white' : 'btn-secondary'}`}>
                <t.icon size={14}/> {t.label}
              </button>
            ))}
          </div>
          <div className="mt-3">
            <input className="input" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="mt-4">
        {tab === 'mccmnc' && <SimpleSearchTable
          rows={MCC_MNC} q={q}
          cols={[{ k: 'mcc', l: 'MCC' }, { k: 'mnc', l: 'MNC' }, { k: 'operator', l: 'Operator' }, { k: 'country', l: 'Country' }]}
        />}
        {tab === 'isd' && <SimpleSearchTable
          rows={ISD_PREFIXES} q={q}
          cols={[{ k: 'code', l: 'Prefix' }, { k: 'country', l: 'Country' }]}
        />}
        {tab === 'pincode' && <SimpleSearchTable
          rows={PINCODE_DIRECTORY} q={q}
          cols={[{ k: 'pincode', l: 'Pincode' }, { k: 'area', l: 'Area' }, { k: 'district', l: 'District' }, { k: 'state', l: 'State' }]}
        />}
        {tab === 'vehicle' && <VehicleLookup q={q} />}
        {tab === 'train' && <SimpleSearchTable
          rows={TRAIN_TIMINGS} q={q}
          cols={[{ k: 'number', l: 'Number' }, { k: 'name', l: 'Train' }, { k: 'from', l: 'From' }, { k: 'to', l: 'To' }, { k: 'dep', l: 'Dep' }, { k: 'arr', l: 'Arr' }]}
        />}
        {tab === 'msisdn' && <MsisdnLookup q={q} />}
      </div>
    </div>
  );
}

function SimpleSearchTable({ rows, q, cols }) {
  const filtered = useMemo(() => {
    if (!q) return rows;
    const ql = q.toLowerCase();
    return rows.filter((r) => cols.some((c) => String(r[c.k] ?? '').toLowerCase().includes(ql)));
  }, [rows, cols, q]);
  return (
    <div className="card max-h-[60vh] overflow-auto">
      <table className="cdr-table">
        <thead><tr>{cols.map((c) => <th key={c.k}>{c.l}</th>)}</tr></thead>
        <tbody>
          {filtered.map((r, i) => (
            <tr key={i}>{cols.map((c) => <td key={c.k}>{r[c.k]}</td>)}</tr>
          ))}
          {filtered.length === 0 && <tr><td colSpan={cols.length} className="py-6 text-center text-ink-400">No matches.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function VehicleLookup({ q }) {
  const decoded = q ? decodeVehicleNumber(q) : null;
  const rtoFiltered = useMemo(() => {
    if (!q) return VEHICLE_RTO;
    const ql = q.toLowerCase();
    return VEHICLE_RTO.filter((r) => r.code.toLowerCase().includes(ql) || r.state.toLowerCase().includes(ql));
  }, [q]);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="card">
        <div className="card-header"><div className="font-medium">Decode plate</div></div>
        <div className="card-body">
          {!q && <div className="text-sm text-ink-500">Type a registration number above (e.g. <code>DL01AA1234</code>).</div>}
          {q && !decoded && <div className="text-sm text-red-500">Could not parse "{q}".</div>}
          {decoded && (
            <dl className="grid grid-cols-3 gap-y-2 text-sm">
              <dt className="text-ink-500">State</dt><dd className="col-span-2">{decoded.state} ({decoded.stateCode})</dd>
              <dt className="text-ink-500">RTO</dt><dd className="col-span-2">{decoded.rto}</dd>
              <dt className="text-ink-500">Series</dt><dd className="col-span-2">{decoded.series || '—'}</dd>
              <dt className="text-ink-500">Number</dt><dd className="col-span-2 font-mono">{decoded.number}</dd>
            </dl>
          )}
        </div>
      </div>
      <div className="card">
        <div className="card-header"><div className="font-medium">RTO state codes</div></div>
        <div className="card-body max-h-[55vh] overflow-auto">
          <table className="cdr-table">
            <thead><tr><th>Code</th><th>State</th></tr></thead>
            <tbody>
              {rtoFiltered.map((r) => <tr key={r.code}><td className="font-mono">{r.code}</td><td>{r.state}</td></tr>)}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function MsisdnLookup({ q }) {
  const op = q ? operatorForNumber(q) : null;
  return (
    <div className="card">
      <div className="card-body">
        {!q && <div className="text-sm text-ink-500">Type an Indian mobile number to map first 4 digits to operator/circle.</div>}
        {q && !op && <div className="text-sm text-amber-600">No prefix match in built-in dictionary for "{q}".</div>}
        {op && (
          <dl className="grid grid-cols-3 gap-y-2 text-sm">
            <dt className="text-ink-500">Number</dt><dd className="col-span-2 font-mono">{q}</dd>
            <dt className="text-ink-500">Operator</dt><dd className="col-span-2">{op.operator}</dd>
            <dt className="text-ink-500">Circle</dt><dd className="col-span-2">{op.circle}</dd>
          </dl>
        )}
      </div>
    </div>
  );
}
