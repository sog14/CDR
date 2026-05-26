import React, { useEffect } from 'react';
import { ShieldPlus, GitCompareArrows, Search, X, Phone, Cpu, MapPin } from 'lucide-react';
import { useContextMenuStore } from '../../store/contextMenuStore.js';
import { useSuspectStore } from '../../store/suspectStore.js';
import { Link } from 'react-router-dom';

const KIND_ICON = {
  phone: Phone,
  imei: Cpu,
  imsi: Cpu,
  cellid: MapPin,
};

export default function ContextMenu() {
  const { open, x, y, payload, hide } = useContextMenuStore();
  const { groups, activeGroupId, addItem, compareWith } = useSuspectStore();

  useEffect(() => {
    if (!open) return;
    const onClick = () => hide();
    const onKey = (e) => { if (e.key === 'Escape') hide(); };
    setTimeout(() => document.addEventListener('click', onClick), 0);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, hide]);

  if (!open || !payload) return null;
  const Icon = KIND_ICON[payload.kind] || Phone;

  const compareResult = compareWith(activeGroupId, [{ kind: payload.kind, value: payload.value }]);
  const isInGroup = compareResult.length > 0;

  // Adjust to keep the menu inside the viewport
  const left = Math.min(x, window.innerWidth - 280);
  const top = Math.min(y, window.innerHeight - 240);

  return (
    <div
      role="menu"
      className="fixed z-50 w-72 overflow-hidden rounded-xl border border-ink-200
                 bg-white shadow-2xl dark:border-ink-700 dark:bg-ink-800"
      style={{ left, top }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-2 border-b border-ink-200 px-3 py-2 dark:border-ink-700">
        <Icon size={14} className="text-brand-600" />
        <div className="text-xs font-semibold uppercase tracking-wide text-ink-500">
          {payload.kind}
        </div>
        <div className="ml-auto truncate font-mono text-xs text-ink-700 dark:text-ink-200">
          {payload.value}
        </div>
        <button onClick={hide} className="text-ink-400 hover:text-ink-600">
          <X size={14} />
        </button>
      </div>

      <div className="p-1">
        <div className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
          Add to suspect group
        </div>
        {groups.map((g) => (
          <button
            key={g.id}
            className="flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-sm
                       hover:bg-ink-100 dark:hover:bg-ink-700/60"
            onClick={() => {
              addItem(g.id, {
                kind: payload.kind,
                value: payload.value,
                source: payload.source || 'context-menu',
                label: payload.label || '',
              });
              hide();
            }}
          >
            <span className="flex items-center gap-2">
              <ShieldPlus size={14} />
              <span className="truncate">{g.name}</span>
            </span>
            <span className="badge-gray">{g.items.length}</span>
          </button>
        ))}

        <div className="mt-1 border-t border-ink-100 pt-1 dark:border-ink-700/60" />
        <div className="px-3 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
          Compare
        </div>
        <div className="px-3 py-1.5 text-xs">
          {isInGroup
            ? <span className="badge-green">Already in active suspect group</span>
            : <span className="badge-gray">Not in active suspect group</span>}
        </div>

        <div className="mt-1 border-t border-ink-100 pt-1 dark:border-ink-700/60" />
        <Link
          to={`/bparty?number=${encodeURIComponent(payload.value)}`}
          onClick={hide}
          className="flex items-center gap-2 rounded-md px-3 py-2 text-sm
                     hover:bg-ink-100 dark:hover:bg-ink-700/60"
        >
          <Search size={14} />
          Lookup B-Party / SDR details
        </Link>
        <Link
          to={`/link-analysis?focus=${encodeURIComponent(payload.value)}`}
          onClick={hide}
          className="flex items-center gap-2 rounded-md px-3 py-2 text-sm
                     hover:bg-ink-100 dark:hover:bg-ink-700/60"
        >
          <GitCompareArrows size={14} />
          Focus in Link Analysis
        </Link>
      </div>
    </div>
  );
}
