import React, { useCallback, useRef, useState } from 'react';
import { UploadCloud, FileSpreadsheet, X, Loader2 } from 'lucide-react';
import { parseFile } from '../../services/parser.js';
import { useCDRStore } from '../../store/cdrStore.js';
import { bytesHuman } from '../../utils/format.js';

const ACCEPTED = '.xls,.xlsx,.csv,.txt,.html,.htm,.zip,.rar';

export default function FileUpload({ kind = 'cdr' }) {
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(null);   // {file, percent, stage}
  const [errors, setErrors] = useState([]);

  const { addFile, appendRows, appendIpdrRows, appendTowerDump } = useCDRStore();

  const handleFiles = useCallback(async (files) => {
    setErrors([]);
    for (const f of files) {
      try {
        setBusy({ file: f.name, percent: 0, stage: 'starting' });
        const { fileMeta, rows } = await parseFile(f, {
          onProgress: (p) => setBusy((b) => ({ ...b, ...p })),
        });
        addFile(fileMeta);
        if (kind === 'ipdr') appendIpdrRows(rows);
        else if (kind === 'tower-dump') appendTowerDump(rows);
        else appendRows(rows);
      } catch (err) {
        setErrors((e) => [...e, `${f.name}: ${err.message || err}`]);
      } finally {
        setBusy(null);
      }
    }
  }, [addFile, appendIpdrRows, appendRows, appendTowerDump, kind]);

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const files = Array.from(e.dataTransfer.files || []);
          if (files.length) handleFiles(files);
        }}
        className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed
                    p-8 text-center transition-colors
                    ${drag
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
                      : 'border-ink-300 dark:border-ink-700 hover:border-brand-400'}`}
      >
        <UploadCloud size={28} className="text-brand-500" />
        <div className="text-sm font-medium">Drop files here or click to browse</div>
        <div className="text-xs text-ink-500">
          Supports {ACCEPTED.replaceAll(',', ' ').replaceAll('.', '·').toUpperCase()}
        </div>
        <button
          onClick={() => inputRef.current?.click()}
          className="btn-primary mt-2"
        >
          <FileSpreadsheet size={14} /> Browse files
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED}
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            if (files.length) handleFiles(files);
            e.target.value = '';
          }}
        />
        <div className="mt-1 text-[11px] text-ink-400">
          {kind === 'ipdr' && 'IPDR mode: parse internet detail records.'}
          {kind === 'tower-dump' && 'Tower-dump mode: parse independent tower dumps.'}
          {kind === 'cdr' && 'CDR mode: standard call detail records.'}
        </div>
      </div>

      {busy && (
        <div className="mt-3 flex items-center gap-3 rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-900">
          <Loader2 size={14} className="animate-spin text-brand-500" />
          <span className="truncate">{busy.file}</span>
          <span className="ml-auto text-xs text-ink-500">
            {busy.stage} · {busy.percent || 0}%
          </span>
        </div>
      )}

      {errors.length > 0 && (
        <div className="mt-3 rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-200">
          <div className="mb-1 flex items-center justify-between font-semibold">
            <span>Import warnings</span>
            <button onClick={() => setErrors([])}><X size={14} /></button>
          </div>
          <ul className="list-disc pl-4">
            {errors.map((e, i) => <li key={i}>{e}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

export function FileBadgeList({ kindFilter = null }) {
  const { files, removeFile } = useCDRStore();
  const list = kindFilter ? files.filter((f) => f.kind === kindFilter) : files;
  if (!list.length) return null;
  return (
    <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((f) => (
        <div key={f.id} className="card !p-3 flex items-center gap-2">
          <FileSpreadsheet size={16} className="text-brand-500" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium" title={f.name}>{f.name}</div>
            <div className="text-[11px] text-ink-500">
              {bytesHuman(f.size)} · {f.rowCount} rows · {f.kind}
            </div>
          </div>
          <button className="btn-ghost !p-1" onClick={() => removeFile(f.id)} title="Remove file">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
