import React from 'react';
import { Sun, Moon, Database, Trash2, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useUIStore } from '../../store/uiStore.js';
import { useCDRStore } from '../../store/cdrStore.js';
import { useSuspectStore } from '../../store/suspectStore.js';
import { formatNumber } from '../../utils/format.js';

export default function Topbar() {
  const { theme, toggleTheme } = useUIStore();
  const { rows, files, clearAll } = useCDRStore();
  const groups = useSuspectStore((s) => s.groups);
  const totalSuspects = groups.reduce((n, g) => n + g.items.length, 0);

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4
                       border-b border-ink-200/70 bg-white/80 px-4 backdrop-blur
                       dark:border-ink-800/70 dark:bg-ink-900/70">
      <div className="flex items-center gap-3">
        <div className="text-sm font-semibold text-ink-700 dark:text-ink-200">
          Investigation Workspace
        </div>
        <div className="hidden md:flex items-center gap-2 text-xs text-ink-500 dark:text-ink-400">
          <Database size={14} />
          <span>{formatNumber(rows.length)} records</span>
          <span className="text-ink-300">·</span>
          <span>{files.length} files</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Link to="/suspects" className="btn-secondary !py-1.5">
          <ShieldAlert size={14} />
          <span className="hidden sm:inline">Suspects</span>
          <span className="badge-amber !text-[10px]">{totalSuspects}</span>
        </Link>
        <button
          onClick={clearAll}
          className="btn-ghost !py-1.5"
          title="Clear all imported data"
        >
          <Trash2 size={14} />
          <span className="hidden sm:inline">Clear</span>
        </button>
        <button
          onClick={toggleTheme}
          className="btn-secondary !py-1.5"
          title="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
      </div>
    </header>
  );
}
