import React, { useMemo, useState } from 'react';
import { Compass } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Circle, CircleMarker, Tooltip } from 'react-leaflet';
import PageHeader from '../common/PageHeader.jsx';
import { useCDRStore } from '../../store/cdrStore.js';
import { applyFilters, geoFenceFilter } from '../../services/analytics.js';
import { CDR_COLUMNS } from '../common/cdrColumns.js';
import DataGrid from '../common/DataGrid.jsx';
import EmptyState from '../common/EmptyState.jsx';
import ExportBar from '../common/ExportBar.jsx';
import FilterBar from '../common/FilterBar.jsx';
import L from 'leaflet';

// Fix Leaflet default icon path in Vite bundle
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

export default function GeoFencing() {
  const { rows, filters } = useCDRStore();
  const [lat, setLat] = useState(28.6139);
  const [lon, setLon] = useState(77.2090);
  const [radius, setRadius] = useState(500);

  const filtered = useMemo(() => applyFilters(rows, filters), [rows, filters]);
  const inside = useMemo(() => geoFenceFilter(filtered, lat, lon, radius), [filtered, lat, lon, radius]);

  if (rows.length === 0) {
    return (
      <div>
        <PageHeader icon={Compass} title="Geo-Fencing" />
        <EmptyState />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        icon={Compass}
        title="Geo-Fencing"
        description="Filter calls placed within a circular boundary around a location."
        actions={<ExportBar filename={`geofence-${lat.toFixed(3)}_${lon.toFixed(3)}_${radius}m`} rows={inside} columns={CDR_COLUMNS} title="Geo-fence Hits" />}
      />

      <FilterBar compact />

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-1">
          <div className="card-header"><div className="font-medium">Fence parameters</div></div>
          <div className="card-body grid gap-3">
            <div>
              <label className="label">Latitude</label>
              <input type="number" step="0.000001" className="input" value={lat} onChange={(e) => setLat(+e.target.value)} />
            </div>
            <div>
              <label className="label">Longitude</label>
              <input type="number" step="0.000001" className="input" value={lon} onChange={(e) => setLon(+e.target.value)} />
            </div>
            <div>
              <label className="label">Radius (meters)</label>
              <input type="number" min="50" step="50" className="input" value={radius} onChange={(e) => setRadius(+e.target.value)} />
            </div>
            <div className="text-xs text-ink-500">
              <span className="badge-blue">{inside.length} matching records</span>
            </div>
          </div>
        </div>
        <div className="card lg:col-span-2 overflow-hidden">
          <div className="h-80">
            <MapContainer center={[lat, lon]} zoom={13} className="h-full w-full" key={`${lat}-${lon}-${radius}`}>
              <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <Marker position={[lat, lon]} />
              <Circle center={[lat, lon]} radius={radius} pathOptions={{ color: '#1c5ef1', fillColor: '#1c5ef1', fillOpacity: 0.1 }} />
              {inside.map((r) =>
                r.lat != null && r.lon != null && (
                  <CircleMarker key={r.id} center={[r.lat, r.lon]} radius={4}
                                pathOptions={{ color: '#dc2626', fillOpacity: 0.7 }}>
                    <Tooltip>{r.bParty || r.aParty} · {r.cellId}</Tooltip>
                  </CircleMarker>
                ),
              )}
            </MapContainer>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <DataGrid rows={inside} columns={CDR_COLUMNS} />
      </div>
    </div>
  );
}
