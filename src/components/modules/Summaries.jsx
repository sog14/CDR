import React, { useMemo } from 'react';
import { BarChart3, Phone, Cpu, MapPin, Moon, Sun } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import PageHeader from '../common/PageHeader.jsx';
import StatCard from '../common/StatCard.jsx';
import { useCDRStore } from '../../store/cdrStore.js';
import { applyFilters, summary, dayNightStay, imeiSimMatrix } from '../../services/analytics.js';
import EmptyState from '../common/EmptyState.jsx';
import FilterBar from '../common/FilterBar.jsx';
import { formatDuration, formatNumber } from '../../utils/format.js';

const COLORS = ['#1c5ef1', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#06b6d4', '#84cc16'];

export default function Summaries() {
  const { rows, filters } = useCDRStore();
  const filtered = useMemo(() => applyFilters(rows, filters), [rows, filters]);
  const stats = useMemo(() => summary(filtered), [filtered]);
  const stay = useMemo(() => dayNightStay(filtered).slice(0, 8), [filtered]);
  const { imeiArr } = useMemo(() => imeiSimMatrix(filtered), [filtered]);

  const otherStateCounts = useMemo(() => {
    // Heuristic: bucket by tower address state (last comma-separated token).
    const m = new Map();
    for (const r of filtered) {
      if (!r.towerAddress) continue;
      const parts = r.towerAddress.split(',').map((s) => s.trim()).filter(Boolean);
      const state = parts[parts.length - 1] || 'Unknown';
      m.set(state, (m.get(state) || 0) + 1);
    }
    return Array.from(m.entries()).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [filtered]);

  if (rows.length === 0) {
    return (
      <div>
        <PageHeader icon={BarChart3} title="Summaries" />
        <EmptyState />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        icon={BarChart3}
        title="Summaries"
        description="Aggregated CDR / IMEI / state / day-night views."
      />

      <FilterBar compact />

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Phone} label="Total records" value={formatNumber(stats.total)} />
        <StatCard icon={Phone} label="Voice / SMS" value={`${formatNumber(stats.calls)} / ${formatNumber(stats.sms)}`} accent="green" />
        <StatCard icon={Cpu} label="Unique IMEI / IMSI" value={`${stats.uniqueIMEI} / ${stats.uniqueIMSI}`} accent="amber" />
        <StatCard icon={MapPin} label="Cell IDs" value={formatNumber(stats.uniqueCellIds)} hint={formatDuration(stats.totalDurationSec)} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Top IMEI by SIM count">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={imeiArr.slice(0, 10).map((x) => ({ imei: x.imei, count: x.simCount }))}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
              <XAxis dataKey="imei" tick={{ fontSize: 9 }} angle={-25} textAnchor="end" height={70} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#1c5ef1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Other-state breakdown (heuristic)">
          {otherStateCounts.length === 0 ? (
            <Empty>No tower address strings to bucket by state.</Empty>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={otherStateCounts.slice(0, 7)} dataKey="value" nameKey="name" outerRadius={100} label>
                  {otherStateCounts.slice(0, 7).map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Day vs Night stay by location" colSpan="lg:col-span-2">
          {stay.length === 0 ? (
            <Empty>Need lat/lon data to bucket day/night stay.</Empty>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={stay.map((s, i) => ({ name: `Loc#${i + 1} (${s.lat.toFixed(2)},${s.lon.toFixed(2)})`, day: s.day, night: s.night }))}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" height={80} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="day" stackId="a" fill="#f59e0b" name="Day (06:00-22:00)">
                  <Sun size={10} />
                </Bar>
                <Bar dataKey="night" stackId="a" fill="#1c5ef1" name="Night (22:00-06:00)">
                  <Moon size={10} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </div>
  );
}

function ChartCard({ title, children, colSpan }) {
  return (
    <div className={`card ${colSpan || ''}`}>
      <div className="card-header"><div className="font-medium">{title}</div></div>
      <div className="card-body">{children}</div>
    </div>
  );
}
function Empty({ children }) {
  return <div className="grid h-64 place-items-center text-sm text-ink-500">{children}</div>;
}
