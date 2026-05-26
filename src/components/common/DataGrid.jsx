import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useContextMenuStore } from '../../store/contextMenuStore.js';
import { formatDateTime, formatDuration } from '../../utils/format.js';

/**
 * Simple, fast, virtual-ish data grid for CDR rows.
 *  - columns: [{ key, label, accessor, width?, kind?:'phone'|'imei'|'imsi'|'cellid' }]
 *  - rightClick: enables context menu on cells with kind set
 */
export default function DataGrid({
  rows,
  columns,
  pageSize = 100,
  rightClick = true,
  onSelectionChange,
  emptyText = 'No matching records.',
  rowKey = 'id',
}) {
  const [page, setPage] = useState(0);
  const [selection, setSelection] = useState(new Set());
  const showCtx = useContextMenuStore((s) => s.show);
  const containerRef = useRef(null);

  useEffect(() => { setPage(0); }, [rows.length]);
  useEffect(() => { onSelectionChange?.(Array.from(selection)); }, [selection, onSelectionChange]);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const slice = useMemo(
    () => rows.slice(page * pageSize, page * pageSize + pageSize),
    [rows, page, pageSize],
  );

  const toggle = (id, e) => {
    setSelection((s) => {
      const n = new Set(s);
      if (e.shiftKey) {
        // Range select on visible page
        const start = slice.findIndex((r) => n.has(r[rowKey]));
        const cur = slice.findIndex((r) => r[rowKey] === id);
        if (start >= 0 && cur >= 0) {
          const [a, b] = start < cur ? [start, cur] : [cur, start];
          for (let i = a; i <= b; i++) n.add(slice[i][rowKey]);
          return n;
        }
      }
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  };

  const allSelected = slice.length > 0 && slice.every((r) => selection.has(r[rowKey]));
  const toggleAll = () => {
    setSelection((s) => {
      const n = new Set(s);
      if (allSelected) slice.forEach((r) => n.delete(r[rowKey]));
      else slice.forEach((r) => n.add(r[rowKey]));
      return n;
    });
  };

  return (
    <div className="card overflow-hidden">
      <div ref={containerRef} className="max-h-[60vh] overflow-auto">
        <table className="cdr-table">
          <thead>
            <tr>
              <th style={{ width: 36 }}>
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  aria-label="Select all on page"
                />
              </th>
              {columns.map((c) => (
                <th key={c.key} style={{ width: c.width }}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slice.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="py-10 text-center text-ink-500">
                  {emptyText}
                </td>
              </tr>
            )}
            {slice.map((r) => {
              const id = r[rowKey];
              return (
                <tr
                  key={id}
                  className={selection.has(id) ? 'selected' : ''}
                >
                  <td>
                    <input
                      type="checkbox"
                      checked={selection.has(id)}
                      onChange={(e) => toggle(id, e)}
                    />
                  </td>
                  {columns.map((c) => {
                    const raw = typeof c.accessor === 'function' ? c.accessor(r) : r[c.accessor];
                    const display =
                      raw instanceof Date ? formatDateTime(raw)
                      : c.kind === 'duration' ? formatDuration(raw)
                      : raw == null ? '' : raw;
                    const ctxValue = c.kind ? raw : null;
                    return (
                      <td
                        key={c.key}
                        className={c.kind ? 'font-mono text-[12.5px]' : ''}
                        onContextMenu={
                          rightClick && ctxValue
                            ? (e) => {
                                e.preventDefault();
                                showCtx({
                                  x: e.clientX, y: e.clientY,
                                  payload: { kind: c.kind, value: String(ctxValue), row: r, source: 'grid' },
                                });
                              }
                            : undefined
                        }
                      >
                        {display === '' || display == null ? <span className="text-ink-400">—</span> : display}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-ink-200/70 px-3 py-2 text-xs dark:border-ink-700/60">
        <div className="text-ink-500">
          {rows.length === 0
            ? 'No rows'
            : <>Showing <b>{page * pageSize + 1}</b>–<b>{Math.min(rows.length, (page + 1) * pageSize)}</b> of <b>{rows.length}</b> · Selected <b>{selection.size}</b></>}
        </div>
        <div className="flex items-center gap-1">
          <button className="btn-ghost !py-1 !px-2" onClick={() => setPage(0)} disabled={page === 0}>«</button>
          <button className="btn-ghost !py-1 !px-2" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>‹</button>
          <span className="px-2 font-mono">{page + 1}/{totalPages}</span>
          <button className="btn-ghost !py-1 !px-2" onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}>›</button>
          <button className="btn-ghost !py-1 !px-2" onClick={() => setPage(totalPages - 1)} disabled={page >= totalPages - 1}>»</button>
        </div>
      </div>
    </div>
  );
}
