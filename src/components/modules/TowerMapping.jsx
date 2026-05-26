import React, { useMemo, useState } from 'react';
import { MapPin, Upload } from 'lucide-react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, Popup } from 'react-leaflet';
import PageHeader from '../common/PageHeader.jsx';
import { useCDRStore } from '../../store/cdrStore.js';
import { parseTowerDirectoryFile } from '../../services/parser.js';
import DataGrid from '../common/DataGrid.jsx';
import ExportBar from '../common/ExportBar.jsx';
import EmptyState from '../common/EmptyState.jsx';

export default function TowerMapping() {
  const { rows, towerDirectory, setTowerDirectory } = useCDRStore();
  const [busy, setBusy] = useState(false);

  // Build per-cell aggregation, joining on towerDirectory if available
  const cellAgg = useMemo(() => {
    const agg = new Map();
    for (const r of rows) {
      if (!r.cellId) continue;
      if (!agg.has(r.cellId)) {
        agg.set(r.cellId, {
          cellId: r.cellId,
          hits: 0,
          lat: r.lat,
          lon: r.lon,
          address: r.towerAddress || '',
          lac: r.lac || '',
          firstSeen: r.startTime,
          lastSeen: r.startTime,
        });
      }
      const e = agg.get(r.cellId);
      e.hits += 1;
      if (r.lat != null && e.lat == null) e.lat = r.lat;
      if (r.lon != null && e.lon == null) e.lon = r.lon;
      if (!e.address && r.towerAddress) e.address = r.towerAddress;
      if (r.startTime) {
        if (!e.firstSeen || r.startTime < e.firstSeen) e.firstSeen = r.startTime;
        if (!e.lastSeen || r.startTime > e.lastSeen) e.lastSeen = r.startTime;
      }
    }
    // Cross-reference with directory
    const dir = new Map(towerDirectory.map((t) => [String(t.cellId), t]));
    for (const e of agg.values()) {
      const ref = dir.get(String(e.cellId));
      if (ref) {
        if (!e.address && ref.address) e.address = ref.address;
        if (e.lat == null && ref.lat != null) e.lat = ref.lat;
        if (e.lon == null && ref.lon != null) e.lon = ref.lon;
        if (!e.lac && ref.lac) e.lac = ref.lac;
        e.operator = ref.operator;
      }
    }
    return Array.from(agg.values()).sort((a, b) => b.hits - a.hits);
  }, [rows, towerDirectory]);

  const located = cellAgg.filter((c) => c.lat != null && c.lon != null);
  const center = located.length
    ? [located[0].lat, located[0].lon]
    : [20.5937, 78.9629]; // India centroid fallback

  const handleDirectoryUpload = async (file) => {
    setBusy(true);
    try {
      const dir = await parseTowerDirectoryFile(file);
      setTowerDirectory(dir);
    } catch (err) {
      alert(`Tower directory import failed: ${err.message || err}`);
    } finally {
      setBusy(false);
    }
  };

  const cols = [
    { key: 'cellId', label: 'Cell ID', accessor: 'cellId', kind: 'cellid', width: 130 },
    { key: 'hits', label: 'Hits', accessor: 'hits', width: 80 },
    { key: 'address', label: 'Address', accessor: 'address' },
    { key: 'lat', label: 'Lat', accessor: (r) => r.lat?.toFixed?.(5) ?? '', width: 100 },
    { key: 'lon', label: 'Lon', accessor: (r) => r.lon?.toFixed?.(5) ?? '', width: 100 },
    { key: 'lac', label: 'LAC', accessor: 'lac', width: 80 },
    { key: 'operator', label: 'Operator', accessor: 'operator', width: 120 },
    { key: 'firstSeen', label: 'First seen', accessor: 'firstSeen' },
    { key: 'lastSeen', label: 'Last seen', accessor: 'lastSeen' },
  ];

  if (rows.length === 0) {
    return (
      <div>
        <PageHeader icon={MapPin} title="Tower Address Mapping" description="Resolve Cell IDs to physical tower locations." />
        <EmptyState />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        icon={MapPin}
        title="Tower Address Mapping"
        description="Cell IDs are joined with the uploaded tower directory and plotted on the map."
        actions={<ExportBar filename="tower-mapping" rows={cellAgg} columns={cols} title="Tower Mapping" />}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-1">
          <div className="card-header">
            <div className="font-medium">Tower directory</div>
            <span className="badge-gray">{towerDirectory.length} entries</span>
          </div>
          <div className="card-body">
            <p className="text-xs text-ink-500 mb-2">
              Optional CSV/XLSX with columns: <code>cellId, address, lat, lon, operator, lac</code>.
              Uploaded data joins on Cell ID to resolve human-readable addresses.
            </p>
            <label className="btn-secondary w-full cursor-pointer">
              <Upload size={14} /> {busy ? 'Importing…' : 'Import directory'}
              <input
                type="file"
                accept=".csv,.xlsx,.xls,.txt"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleDirectoryUpload(f); }}
              />
            </label>
          </div>
        </div>

        <div className="card lg:col-span-2 overflow-hidden">
          <div className="card-header">
            <div className="font-medium">Geographic plot</div>
            <span className="badge-blue">{located.length} mapped towers</span>
          </div>
          <div className="h-80">
            <MapContainer center={center} zoom={located.length ? 6 : 5} className="h-full w-full">
              <TileLayer
                attribution='&copy; OpenStreetMap'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {located.map((c) => (
                <CircleMarker
                  key={c.cellId}
                  center={[c.lat, c.lon]}
                  radius={Math.min(14, 4 + Math.log2(c.hits + 1))}
                  pathOptions={{ color: '#1c5ef1', weight: 1, fillColor: '#1c5ef1', fillOpacity: 0.5 }}
                >
                  <Tooltip>{c.cellId} · {c.hits} hits</Tooltip>
                  <Popup>
                    <div className="text-xs">
                      <div className="font-mono font-semibold">{c.cellId}</div>
                      <div>{c.address || '—'}</div>
                      <div>Hits: {c.hits}</div>
                      {c.operator && <div>Op: {c.operator}</div>}
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <DataGrid rows={cellAgg} columns={cols} pageSize={50} rowKey="cellId" />
      </div>
    </div>
  );
}
