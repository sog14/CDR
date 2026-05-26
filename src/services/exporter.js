import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDateTime } from '../utils/format.js';

function rowsToPlain(rows, columns) {
  return rows.map((r) => {
    const out = {};
    for (const c of columns) {
      const raw = typeof c.accessor === 'function' ? c.accessor(r) : r[c.accessor];
      out[c.label] = raw instanceof Date ? formatDateTime(raw) : (raw ?? '');
    }
    return out;
  });
}

export function exportCSV(filename, rows, columns) {
  const data = rowsToPlain(rows, columns);
  const ws = XLSX.utils.json_to_sheet(data);
  const csv = XLSX.utils.sheet_to_csv(ws);
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${filename}.csv`);
}

export function exportXLSX(filename, rows, columns, sheetName = 'Report') {
  const data = rowsToPlain(rows, columns);
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

export function exportXLS(filename, rows, columns, sheetName = 'Report') {
  const data = rowsToPlain(rows, columns);
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, `${filename}.xls`, { bookType: 'biff8' });
}

export function exportTXT(filename, rows, columns) {
  const data = rowsToPlain(rows, columns);
  const headers = columns.map((c) => c.label);
  const lines = [
    headers.join('\t'),
    ...data.map((r) => headers.map((h) => String(r[h] ?? '').replace(/\t/g, ' ')).join('\t')),
  ];
  triggerDownload(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' }), `${filename}.txt`);
}

export function exportPDF(filename, rows, columns, title = 'CDR Report') {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  doc.setFontSize(14);
  doc.text(title, 40, 36);
  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text(`Generated: ${new Date().toLocaleString()}  |  Rows: ${rows.length}`, 40, 52);

  const head = [columns.map((c) => c.label)];
  const body = rows.map((r) =>
    columns.map((c) => {
      const v = typeof c.accessor === 'function' ? c.accessor(r) : r[c.accessor];
      return v instanceof Date ? formatDateTime(v) : (v ?? '');
    }),
  );
  autoTable(doc, {
    head,
    body,
    startY: 70,
    styles: { fontSize: 7, cellPadding: 3, overflow: 'linebreak' },
    headStyles: { fillColor: [28, 94, 241], textColor: 255 },
    alternateRowStyles: { fillColor: [245, 247, 251] },
    margin: { left: 40, right: 40 },
  });
  doc.save(`${filename}.pdf`);
}

export function printRows(rows, columns, title = 'CDR Report') {
  const win = window.open('', '_blank');
  if (!win) return;
  const data = rowsToPlain(rows, columns);
  const headers = columns.map((c) => c.label);
  const html = `
<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
<style>
  body{font-family:Inter,system-ui,sans-serif;color:#10141d;padding:24px;}
  h1{font-size:18px;margin:0 0 6px;}
  small{color:#586172}
  table{border-collapse:collapse;width:100%;margin-top:14px;font-size:11px}
  th{background:#1c5ef1;color:white;text-align:left;padding:6px 8px}
  td{border-bottom:1px solid #e5e9f0;padding:5px 8px}
  @media print { body{padding:8px} }
</style></head><body>
  <h1>${title}</h1>
  <small>Generated ${new Date().toLocaleString()} · ${rows.length} rows</small>
  <table>
    <thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
    <tbody>${data.map((r) =>
      `<tr>${headers.map((h) => `<td>${escapeHtml(String(r[h] ?? ''))}</td>`).join('')}</tr>`,
    ).join('')}</tbody>
  </table>
  <script>window.onload=()=>{window.print();}</${'script'}>
</body></html>`;
  win.document.write(html);
  win.document.close();
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 200);
}
