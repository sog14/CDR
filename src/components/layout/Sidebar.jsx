import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, FileSpreadsheet, MapPin, Activity, Sun as SunIcon, Phone,
  BarChart3, Trophy, Cpu, Filter, GitCompareArrows, Network, Compass,
  Globe, Search, Share2, IdCard, ShieldAlert, ChevronLeft, ChevronRight,
} from 'lucide-react';
import { useUIStore } from '../../store/uiStore.js';

const SECTIONS = [
  {
    title: 'Overview',
    items: [
      { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    ],
  },
  {
    title: 'General Reports',
    items: [
      { to: '/reports', icon: FileSpreadsheet, label: 'Import / Reports' },
      { to: '/suspects', icon: ShieldAlert, label: 'Suspect Groups' },
    ],
  },
  {
    title: 'Core Analysis',
    items: [
      { to: '/tower-mapping', icon: MapPin, label: 'Tower Address Mapping' },
      { to: '/moments', icon: Activity, label: 'Moments (Spatial-Temporal)' },
      { to: '/day-first-last', icon: SunIcon, label: 'Day First/Last & Silent' },
      { to: '/special-calls', icon: Phone, label: 'Special Calls Filter' },
    ],
  },
  {
    title: 'Advanced Analytics',
    items: [
      { to: '/summaries', icon: BarChart3, label: 'Summaries' },
      { to: '/max-metrics', icon: Trophy, label: 'Max Calls / Duration' },
      { to: '/device-intel', icon: Cpu, label: 'Device & Identity' },
      { to: '/behavioral', icon: Filter, label: 'Behavioral Filters' },
    ],
  },
  {
    title: 'Cross-Match & Utilities',
    items: [
      { to: '/common-numbers', icon: GitCompareArrows, label: 'Common Numbers' },
      { to: '/tower-dump', icon: Network, label: 'Tower Dump Intersect' },
      { to: '/geo-fence', icon: Compass, label: 'Geo-Fencing' },
      { to: '/ipdr', icon: Globe, label: 'IPDR / ILD' },
      { to: '/lookups', icon: Search, label: 'External Lookups' },
      { to: '/link-analysis', icon: Share2, label: 'Link Analysis' },
      { to: '/bparty', icon: IdCard, label: 'B-Party / SDR Lookup' },
    ],
  },
];

export default function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useUIStore();

  return (
    <aside
      className={`fixed left-0 top-0 z-30 flex h-screen flex-col border-r
                  border-ink-200 bg-white/80 backdrop-blur
                  dark:border-ink-800 dark:bg-ink-900/80 transition-[width] duration-200`}
      style={{ width: sidebarCollapsed ? 64 : 248 }}
    >
      <div className="flex items-center gap-2 px-4 h-14 border-b border-ink-200 dark:border-ink-800">
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white font-bold">
          C
        </div>
        {!sidebarCollapsed && (
          <div className="leading-tight">
            <div className="text-sm font-semibold">CDR Analyzer</div>
            <div className="text-[11px] text-ink-500">Investigative telecom</div>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-2">
        {SECTIONS.map((sec) => (
          <div key={sec.title} className="mb-2">
            {!sidebarCollapsed && (
              <div className="px-4 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                {sec.title}
              </div>
            )}
            {sec.items.map((it) => (
              <NavLink
                key={it.to}
                to={it.to}
                end={it.to === '/'}
                className={({ isActive }) =>
                  [
                    'group mx-2 my-0.5 flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                    isActive
                      ? 'bg-brand-600 text-white'
                      : 'text-ink-700 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800',
                  ].join(' ')
                }
              >
                <it.icon size={16} className="shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{it.label}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <button
        onClick={toggleSidebar}
        className="m-2 flex items-center justify-center gap-2 rounded-lg
                   border border-ink-200 px-2 py-2 text-xs text-ink-500
                   hover:bg-ink-100 dark:border-ink-700 dark:hover:bg-ink-800"
      >
        {sidebarCollapsed ? <ChevronRight size={14} /> : <><ChevronLeft size={14}/> Collapse</>}
      </button>
    </aside>
  );
}
