import React, { useMemo, useState } from 'react';
import { Activity, AlertTriangle } from 'lucide-react';
import { MapContainer, TileLayer, Polyline, CircleMarker, Tooltip } from 'react-leaflet';
import PageHeader from '../common/PageHeader.jsx';
import { useCDRStore } from '../../store/cdrStore.js';
import { applyFilters, movementAnomalies } from '../../services/analytics.js';
import EmptyState from '../common/EmptyState.jsx';
import ExportBar from '../common/ExportBar.jsx';
import { formatDateTime } from '../../utils/format.js';
import FilterBar from '../common/FilterBar.jsx';

export default function Moments() {
  const { rows, filters } = useCDRStore();
  const [maxKmh, setMaxKmh] = useState(250);

  const filtered = useMemo(() => applyFilters(rows, filters), [rows, filters]);
  const anomalies = useMemo(() => movementAnomalies(filtered, maxKmh), [filtered, maxKmh]);

  const trail = useMemo(
    () => filtered
      .filter((r) => r.startTime && r.lat != null && r.lon != null)
      .sort((a, b) => a.startTime - b.startTime),
    [filtered],
  );

  if (rows.length === 0) {
    return (
      <div>
        <PageHeader icon={Activity} title="Moments — Spatial-Temporal Analysis" />
        <EmptyState />
      </div>
    );
  }

  const cols = [
    { key: 'when', label: 'From → To', accessor: (a) => `${formatDateTime(a.from.startTime)} → ${formatDateTime(a.to.startTime)}`, width: 320 },
    { key: 'fromCell', label: 'From cell', accessor: (a) => a.from.cellId },
    { key: 'toCell', label: 'To cell', accessor: (a) => a.to.cellId },
    { key: 'meters', label: 'Meters', accessor: (a) => a.meters, width: 100 },
    { key: 'kmh', label: 'Implied km/h', accessor: (a) => a.kmh, width: 130 },
    { key: 'b', label: 'Other party', accessor: (a) => a.to.bParty || a.from.bParty, kind: 'phone' },
  ];

  const center = trail.length ? [trail[0].lat, trail[0].lon] : [20.5937, 78.9629];

  return (
    <div>
      <PageHeader
        icon={Activity}
        title="Moments — Spatial-Temporal Analysis"
        description="Track movement across cell towers over time and flag impossibly fast transitions."
        actions={<ExportBar filename="moments-anomalies" rows={anomalies} columns={cols} title="Moments Anomalies" />}
      />

      <FilterBar compact />

      <div className="card mt-4">
        <div className="card-header">
          <div className="font-medium">Anomaly threshold</div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-ink-500">Max plausible</span>
            <input type="number" min="40" max="1200" value={maxKmh} onChange={(e) => setMaxKmh(+e.target.value)}
                   className="input !w-24 !py-1 !px-2 !text-xs"/>
            <span>km/h</span>
            <span className="badge-amber"><AlertTriangle size={12}/> {anomalies.length} anomalies</span>
          </div>
        </div>
        <div className="h-80">
          <MapContainer center={center} zoom={trail.length ? 7 : 5} className="h-full w-full">
            <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {trail.length > 1 && (
              <Polyline positions={trail.map((r) => [r.lat, r.lon])} pathOptions={{ color: '#1c5ef1', weight: 2 }} />
            )}
            {trail.map((r, i) => (
              <CircleMarker key={r.id} center={[r.lat, r.lon]} radius={3}
                             pathOptions={{ color: '#1c5ef1', fillOpacity: 0.6 }}>
                <Tooltip>{`#${i + 1} ${formatDateTime(r.startTime)} · ${r.cellId}`}</Tooltip>
              </CircleMarker>
            ))}
            {anomalies.map((a, i) => (
              <Polyline
                key={i}
                positions={[[a.from.lat, a.from.lon], [a.to.lat, a.to.lon]]}
                pathOptions={{ color: '#dc2626', weight: 3, dashArray: '6 4' }}
              >
                <Tooltip>{a.kmh} km/h · {a.meters} m</Tooltip>
              </Polyline>
            ))}
          </MapContainer>
        </div>
      </div>

      <div className="mt-4">
        <PageHeader title="Detected anomalies" />
        <SimpleTable rows={anomalies} columns={cols} emptyText="No anomalies above threshold." />
      </div>
    </div>
  );
}

function SimpleTable({ rows, columns, emptyText }) {
  if (rows.length === 0) return <div className="card !p-8 text-center text-ink-500">{emptyText}</div>;
  return (
    <div className="card overflow-auto">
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
