import React, { useMemo } from 'react';
import { Globe } from 'lucide-react';
import PageHeader from '../common/PageHeader.jsx';
import FileUpload, { FileBadgeList } from '../common/FileUpload.jsx';
import { useCDRStore } from '../../store/cdrStore.js';
import { applyFilters } from '../../services/analytics.js';
import DataGrid from '../common/DataGrid.jsx';
import { IPDR_COLUMNS } from '../common/cdrColumns.js';
import ExportBar from '../common/ExportBar.jsx';
import FilterBar from '../common/FilterBar.jsx';
import EmptyState from '../common/EmptyState.jsx';

export default function IPDRParser() {
  const { ipdrRows, filters } = useCDRStore();
  const filtered = useMemo(() => applyFilters(ipdrRows, filters), [ipdrRows, filters]);

  return (
    <div>
      <PageHeader
        icon={Globe}
        title="IPDR / ILD Parser"
        description="Parse Internet Protocol Detail Records: data sessions, IPs and ports alongside voice records."
        actions={<ExportBar filename="ipdr" rows={filtered} columns={IPDR_COLUMNS} title="IPDR" />}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <FileUpload kind="ipdr" />
          <FileBadgeList />
        </div>
        <div className="lg:col-span-2">
          <FilterBar compact />
        </div>
      </div>

      <div className="mt-4">
        {ipdrRows.length === 0
          ? <EmptyState title="No IPDR files yet" message="Upload IPDR files (CSV/XLSX/TXT) above." cta={false} />
          : <DataGrid rows={filtered} columns={IPDR_COLUMNS} />}
      </div>
    </div>
  );
}
