import React, { useEffect, useMemo, useState } from 'react';
import { IdCard, Loader2, Search, Phone, MapPin, ShieldCheck, AlertCircle } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import PageHeader from '../common/PageHeader.jsx';
import { useCDRStore } from '../../store/cdrStore.js';
import { lookupSDR } from '../../services/sdrApi.js';

export default function BPartyLookup() {
  const [params, setParams] = useSearchParams();
  const initial = params.get('number') || '';
  const [number, setNumber] = useState(initial);
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const rows = useCDRStore((s) => s.rows);

  // Recent contacts for quick access
  const recent = useMemo(() => {
    const m = new Map();
    for (const r of rows) {
      const v = r.bParty;
      if (v) m.set(v, (m.get(v) || 0) + 1);
    }
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([num, count]) => ({ num, count }));
  }, [rows]);

  const runLookup = async (n) => {
    if (!n) return;
    setBusy(true); setErr(''); setData(null);
    try {
      const res = await lookupSDR(n, { rows, force: true });
      setData(res);
    } catch (e) {
      setErr(e.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (initial) runLookup(initial);
     
  }, []); // run once on mount

  return (
    <div>
      <PageHeader
        icon={IdCard}
        title="B-Party / SDR Lookup"
        description="Resolve subscriber details for any phone number via the configured SDR API. Falls back to local CDR-derived heuristics when no API is set."
      />

      <div className="card">
        <div className="card-body grid gap-3 md:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              className="input pl-9 font-mono"
              placeholder="Enter phone number, e.g. 9810000001"
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { setParams({ number }); runLookup(number); } }}
            />
          </div>
          <button className="btn-primary" onClick={() => { setParams({ number }); runLookup(number); }} disabled={busy || !number.trim()}>
            {busy ? <><Loader2 size={14} className="animate-spin"/> Resolving…</> : <><Phone size={14}/> Lookup</>}
          </button>
        </div>

        {recent.length > 0 && (
          <div className="border-t border-ink-200/70 px-4 py-2 text-xs dark:border-ink-700/60">
            <span className="text-ink-500">Top from current data: </span>
            {recent.map((r) => (
              <button key={r.num}
                className="badge-gray !mr-1.5 hover:bg-brand-100 dark:hover:bg-brand-900/40"
                onClick={() => { setNumber(r.num); setParams({ number: r.num }); runLookup(r.num); }}>
                {r.num} · {r.count}
              </button>
            ))}
          </div>
        )}
      </div>

      {err && (
        <div className="mt-4 card !p-4 text-sm text-red-600 dark:text-red-300">
          <AlertCircle size={14} className="inline -mt-0.5 mr-1"/> {err}
        </div>
      )}

      {data && (
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="card lg:col-span-2">
            <div className="card-header">
              <div className="font-medium">Subscriber Data</div>
              <span className={data.source === 'api' ? 'badge-green' : 'badge-amber'}>
                {data.source === 'api' ? 'External API' : 'Local fallback'}
              </span>
            </div>
            <div className="card-body grid gap-y-3 sm:grid-cols-2">
              <Field label="Subscriber Name" value={data.subscriberName} />
              <Field label="Father / Husband" value={data.guardianName} />
              <Field label="Local Address" value={data.localAddress} icon={MapPin} className="sm:col-span-2"/>
              <Field label="Permanent Address" value={data.permanentAddress} icon={MapPin} className="sm:col-span-2"/>
              <Field label="SIM Activation Date" value={data.simActivationDate} />
              <Field label="Operator" value={data.operator} />
              <Field label="Circle" value={data.circle} />
              <Field label="KYC Type" value={data.kycType} icon={ShieldCheck}/>
              <Field label="KYC Reference" value={data.kycRef} mono icon={ShieldCheck}/>
              <Field label="KYC Status" value={data.kycStatus} className="sm:col-span-2"/>
            </div>
          </div>

          <div className="card">
            <div className="card-header"><div className="font-medium">From local CDR</div></div>
            <div className="card-body grid gap-y-3 text-sm">
              <Field label="Number" value={data.number} mono/>
              <Field label="First seen" value={data.firstSeen}/>
              <Field label="Last seen" value={data.lastSeen}/>
              <Field label="Records" value={data.callCount}/>
              {data.warnings && data.warnings.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-700 dark:border-amber-700/60 dark:bg-amber-900/20 dark:text-amber-200">
                  <div className="mb-1 font-semibold">Warnings</div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {data.warnings.map((w, i) => <li key={i}>{w}</li>)}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 text-xs text-ink-500">
        Configure <code>VITE_SDR_API_URL</code> (and optionally <code>VITE_SDR_API_KEY</code>) before <code>npm run build</code> to call your real SDR endpoint.
        The endpoint should accept <code>{`{ "number": "..." }`}</code> and return a JSON object with subscriber fields.
      </div>
    </div>
  );
}

function Field({ label, value, icon: Icon, mono, className }) {
  return (
    <div className={className}>
      <div className="label">{label}</div>
      <div className={`mt-0.5 text-sm flex items-start gap-1.5 ${mono ? 'font-mono' : ''}`}>
        {Icon && <Icon size={13} className="mt-0.5 text-ink-400 shrink-0" />}
        <span className="break-all">{value || <span className="text-ink-400">—</span>}</span>
      </div>
    </div>
  );
}
