import React, { useMemo } from 'react';
import {
  LayoutDashboard, Phone, MessagesSquare, Cpu, Clock, MapPin, Database,
  ShieldAlert, ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import PageHeader from '../common/PageHeader.jsx';
import StatCard from '../common/StatCard.jsx';
import { useCDRStore } from '../../store/cdrStore.js';
import { useSuspectStore } from '../../store/suspectStore.js';
import { summary } from '../../services/analytics.js';
import { formatDate, formatDuration, formatNumber } from '../../utils/format.js';
import {
  AreaChart, Area, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid,
} from 'recharts';

export default function Dashboard() {
  const rows = useCDRStore((s) => s.rows);
  const files = useCDRStore((s) => s.files);
  const groups = useSuspectStore((s) => s.groups);

  const stats = useMemo(() => summary(rows), [rows]);

  const trend = useMemo(() => {
    const m = new Map();
    for (const r of rows) {
      if (!r.startTime) continue;
      const k = formatDate(r.startTime);
      m.set(k, (m.get(k) || 0) + 1);
    }
    return Array.from(m.entries())
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .map(([day, count]) => ({ day, count }));
  }, [rows]);

  return (
    <div>
      <PageHeader
        icon={LayoutDashboard}
        title="Dashboard"
        description="High-level summary of imported CDR data and shortcuts to analytical modules."
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Database} label="Records" value={formatNumber(stats.total)} hint={`${files.length} files imported`} />
        <StatCard icon={Phone} label="Voice calls" value={formatNumber(stats.calls)} hint={`In ${stats.incoming} · Out ${stats.outgoing}`} accent="green" />
        <StatCard icon={MessagesSquare} label="SMS" value={formatNumber(stats.sms)} hint={`${stats.uniqueBParties} unique B-parties`} accent="amber" />
        <StatCard icon={Clock} label="Total airtime" value={formatDuration(stats.totalDurationSec)} hint={stats.firstSeen ? `${formatDate(stats.firstSeen)} → ${formatDate(stats.lastSeen)}` : '—'} accent="brand" />
        <StatCard icon={Cpu} label="Unique IMEI" value={formatNumber(stats.uniqueIMEI)} accent="gray" />
        <StatCard icon={Cpu} label="Unique IMSI" value={formatNumber(stats.uniqueIMSI)} accent="gray" />
        <StatCard icon={MapPin} label="Cell IDs" value={formatNumber(stats.uniqueCellIds)} accent="gray" />
        <StatCard icon={ShieldAlert} label="Suspect items" value={groups.reduce((n, g) => n + g.items.length, 0)} hint={`${groups.length} groups`} accent="red" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="card-header">
            <div className="font-medium">Activity timeline</div>
            <div className="text-xs text-ink-500">Records per day</div>
          </div>
          <div className="card-body h-72">
            {trend.length === 0 ? (
              <div className="grid h-full place-items-center text-ink-400 text-sm">
                No timeline data — import CDRs to populate.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend} margin={{ top: 10, right: 10, bottom: 0, left: -20 }}>
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1c5ef1" stopOpacity={0.6} />
                      <stop offset="100%" stopColor="#1c5ef1" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" stroke="#1c5ef1" fill="url(#g1)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="font-medium">Quick actions</div>
          </div>
          <div className="card-body grid gap-2">
            <QuickLink to="/reports" label="Import / browse CDRs" />
            <QuickLink to="/tower-mapping" label="Map tower positions" />
            <QuickLink to="/moments" label="Detect speed anomalies" />
            <QuickLink to="/common-numbers" label="Find common numbers" />
            <QuickLink to="/geo-fence" label="Run geo-fence query" />
            <QuickLink to="/link-analysis" label="Open link analysis" />
            <QuickLink to="/bparty" label="B-Party / SDR lookup" />
          </div>
        </div>
      </div>
    </div>
  );
}

function QuickLink({ to, label }) {
  return (
    <Link to={to} className="flex items-center justify-between rounded-lg border border-ink-200/70
                              px-3 py-2 text-sm hover:border-brand-400 hover:bg-brand-50/40
                              dark:border-ink-700/60 dark:hover:bg-brand-900/20">
      <span>{label}</span>
      <ArrowRight size={14} className="text-ink-400" />
    </Link>
  );
}
