import React from 'react';
import { Download, FileText, FileSpreadsheet, Printer, FileType2 } from 'lucide-react';
import { exportCSV, exportXLSX, exportXLS, exportTXT, exportPDF, printRows } from '../../services/exporter.js';

export default function ExportBar({ filename = 'cdr-report', rows, columns, title = 'CDR Report' }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button className="btn-secondary" onClick={() => exportCSV(filename, rows, columns)}>
        <FileText size={14} /> CSV
      </button>
      <button className="btn-secondary" onClick={() => exportXLSX(filename, rows, columns, title)}>
        <FileSpreadsheet size={14} /> XLSX
      </button>
      <button className="btn-secondary" onClick={() => exportXLS(filename, rows, columns, title)}>
        <FileSpreadsheet size={14} /> XLS
      </button>
      <button className="btn-secondary" onClick={() => exportTXT(filename, rows, columns)}>
        <FileType2 size={14} /> TXT
      </button>
      <button className="btn-secondary" onClick={() => exportPDF(filename, rows, columns, title)}>
        <Download size={14} /> PDF
      </button>
      <button className="btn-secondary" onClick={() => printRows(rows, columns, title)}>
        <Printer size={14} /> Print
      </button>
    </div>
  );
}
