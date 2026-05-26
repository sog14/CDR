import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, Trash2 } from 'lucide-react';
import PageHeader from '../common/PageHeader.jsx';
import FileUpload, { FileBadgeList } from '../common/FileUpload.jsx';
import FilterBar from '../common/FilterBar.jsx';
import DataGrid from '../common/DataGrid.jsx';
import ExportBar from '../common/ExportBar.jsx';
import { CDR_COLUMNS } from '../common/cdrColumns.js';
import { useCDRStore } from '../../store/cdrStore.js';
import { applyFilters } from '../../services/analytics.js';

export default function GeneralReports() {
  const { rows, filters, removeUnwanted } = useCDRStore();
  const [purgePattern, setPurgePattern] = useState('');

  const filtered = useMemo(() => applyFilters(rows, filters), [rows, filters]);

  const handlePurge = () => {
    if (!purgePattern.trim()) return;
    let re;
    try { re = new RegExp(purgePattern, 'i'); }
    catch { alert('Invalid regular expression'); return; }
    if (!confirm(`Remove every row whose B-Party, A-Party, or SMS text matches /${re.source}/i ?`)) return;
    removeUnwanted((r) =>
      re.test(r.bParty || '') || re.test(r.aParty || '') || re.test(r.smsText || ''),
    );
  };

  return (
    <div>
      <PageHeader
        icon={FileSpreadsheet}
        title="General Reports"
        description="Import CDR files (XLS/XLSX/CSV/TXT/HTML), filter, right-click to add to suspect groups, and export."
        actions={<ExportBar filename="cdr-export" rows={filtered} columns={CDR_COLUMNS} title="CDR Filtered Export" />}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <FileUpload kind="cdr" />
          <FileBadgeList />
        </div>

        <div className="lg:col-span-2 grid gap-4">
          <FilterBar />
          <div className="card">
            <div className="card-header">
              <div className="font-medium">Remove unwanted data</div>
              <div className="text-xs text-ink-500">
                Regex against B-Party / A-Party / SMS text. Useful for stripping operator promo SMS.
              </div>
            </div>
            <div className="card-body flex flex-wrap items-end gap-2">
              <div className="flex-1 min-w-[260px]">
                <label className="label">Pattern (regex)</label>
                <input
                  className="input"
                  placeholder="e.g.  ^(VK|VM|AX|JD|TX)-|^5\d{4,5}$|promo|otp"
                  value={purgePattern}
                  onChange={(e) => setPurgePattern(e.target.value)}
                />
              </div>
              <button onClick={handlePurge} className="btn-danger">
                <Trash2 size={14}/> Purge matching rows
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <DataGrid rows={filtered} columns={CDR_COLUMNS} />
      </div>
    </div>
  );
}
