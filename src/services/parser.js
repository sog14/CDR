import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { parseCGI } from '../utils/geo.js';

/**
 * Header alias dictionary — case-insensitive substring matches.
 * Add more aliases here as you encounter operator-specific schemas.
 */
const ALIASES = {
  aParty:    ['a party', 'a-party', 'aparty', 'caller', 'calling party', 'msisdn', 'target', 'subscriber'],
  bParty:    ['b party', 'b-party', 'bparty', 'called party', 'called number', 'other party', 'opposite'],
  callType:  ['call type', 'type', 'service type', 'event type', 'usage type'],
  direction: ['direction', 'in/out', 'call direction', 'i/c o/g', 'inout'],
  startTime: ['start', 'date/time', 'date time', 'call date', 'event time', 'start time', 'datetime', 'origination'],
  endTime:   ['end time', 'end', 'release time'],
  duration:  ['duration', 'call duration', 'dur(sec)', 'dur', 'seconds', 'call dur'],
  imei:      ['imei'],
  imsi:      ['imsi'],
  cellId:    ['cell id', 'cellid', 'first cell', 'first cell id', 'last cell id', 'cgi', 'cell global id', 'cell'],
  lac:       ['lac', 'tac'],
  lat:       ['latitude', 'lat'],
  lon:       ['longitude', 'long', 'lon', 'lng'],
  towerAddress: ['site address', 'tower address', 'cell address', 'site location'],
  roaming:   ['roaming', 'roam'],
  smsText:   ['sms', 'text', 'message', 'sms text'],
  ipSrc:     ['source ip', 'src ip', 'private ip'],
  ipDst:     ['destination ip', 'dest ip', 'public ip', 'remote ip'],
  portSrc:   ['source port', 'src port', 'private port'],
  portDst:   ['destination port', 'dest port', 'public port', 'remote port'],
  sessionVolume: ['data volume', 'volume', 'bytes', 'session volume', 'total bytes'],
};

function lc(s) { return String(s ?? '').toLowerCase().trim(); }

export function buildHeaderMap(headers) {
  const map = {};
  for (const [field, aliases] of Object.entries(ALIASES)) {
    const idx = headers.findIndex((h) => {
      const hl = lc(h);
      return aliases.some((a) => hl === a || hl.includes(a));
    });
    if (idx >= 0) map[field] = headers[idx];
  }
  return map;
}

const isFiniteNum = (n) => typeof n === 'number' && Number.isFinite(n);

function parseDateLike(v) {
  if (v == null || v === '') return null;
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v;
  // Excel serial number
  if (typeof v === 'number' && v > 20000 && v < 60000) {
    const epoch = new Date(Date.UTC(1899, 11, 30));
    const ms = v * 86400000;
    return new Date(epoch.getTime() + ms);
  }
  const s = String(v).trim();
  if (!s) return null;

  // Try a few common formats
  const formats = [
    /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/, // YYYY-MM-DD HH:MM[:SS]
    /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/, // DD-MM-YYYY HH:MM[:SS]
  ];
  let m = formats[0].exec(s);
  if (m) {
    const [, y, mo, d, h, mi, se] = m;
    return new Date(+y, +mo - 1, +d, +h, +mi, +(se || 0));
  }
  m = formats[1].exec(s);
  if (m) {
    const [, d, mo, y, h, mi, se] = m;
    return new Date(+y, +mo - 1, +d, +h, +mi, +(se || 0));
  }
  const parsed = new Date(s);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function parseDuration(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return Math.round(v);
  const s = String(v).trim();
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  // HH:MM:SS or MM:SS
  const m = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(s);
  if (m) {
    const a = +m[1], b = +m[2], c = +(m[3] || 0);
    return m[3] != null ? a * 3600 + b * 60 + c : a * 60 + b;
  }
  const num = parseFloat(s);
  return Number.isNaN(num) ? null : Math.round(num);
}

function num(v) {
  if (v == null || v === '') return null;
  const n = typeof v === 'number' ? v : parseFloat(String(v).replace(/[, ]/g, ''));
  return Number.isFinite(n) ? n : null;
}

let __rid = 0;
const nextId = () => `r_${(++__rid).toString(36)}`;

export function normalizeRow(raw, hmap, fileMeta) {
  const get = (k) => (hmap[k] ? raw[hmap[k]] : undefined);
  const cellId = get('cellId');
  const cgi = parseCGI(cellId);
  const start = parseDateLike(get('startTime'));
  const end = parseDateLike(get('endTime'));
  const dur = parseDuration(get('duration'));
  const lat = num(get('lat'));
  const lon = num(get('lon'));

  return {
    id: nextId(),
    fileId: fileMeta.id,
    fileName: fileMeta.name,
    aParty: cleanPhone(get('aParty')),
    bParty: cleanPhone(get('bParty')),
    callType: get('callType') ? String(get('callType')).trim() : '',
    direction: get('direction') ? String(get('direction')).trim() : '',
    startTime: start,
    endTime: end,
    duration: dur != null ? dur : (start && end ? Math.max(0, Math.round((end - start) / 1000)) : null),
    imei: get('imei') ? String(get('imei')).trim() : '',
    imsi: get('imsi') ? String(get('imsi')).trim() : '',
    cellId: cellId ? String(cellId).trim() : '',
    lac: get('lac') ? String(get('lac')).trim() : (cgi?.lac || ''),
    lat: isFiniteNum(lat) ? lat : null,
    lon: isFiniteNum(lon) ? lon : null,
    towerAddress: get('towerAddress') ? String(get('towerAddress')).trim() : '',
    roaming: get('roaming') ? String(get('roaming')).trim() : '',
    smsText: get('smsText') ? String(get('smsText')).trim() : '',
    ipSrc: get('ipSrc') ? String(get('ipSrc')).trim() : '',
    ipDst: get('ipDst') ? String(get('ipDst')).trim() : '',
    portSrc: get('portSrc') ? String(get('portSrc')).trim() : '',
    portDst: get('portDst') ? String(get('portDst')).trim() : '',
    sessionVolume: num(get('sessionVolume')),
    raw,
  };
}

export function cleanPhone(v) {
  if (v == null) return '';
  const s = String(v).trim();
  if (!s) return '';
  // Keep alpha sender-ids intact
  if (/[A-Za-z]/.test(s) && /^[A-Za-z0-9-]+$/.test(s)) return s;
  // Strip non-digit/+
  const cleaned = s.replace(/[^\d+]/g, '');
  return cleaned;
}

async function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

async function readFileAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

function detectKindByName(name) {
  const lower = name.toLowerCase();
  if (lower.endsWith('.xls') || lower.endsWith('.xlsx')) return 'xlsx';
  if (lower.endsWith('.csv')) return 'csv';
  if (lower.endsWith('.txt')) return 'txt';
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'html';
  if (lower.endsWith('.zip') || lower.endsWith('.rar')) return 'archive';
  return 'unknown';
}

async function parseCsvText(text) {
  return new Promise((resolve, reject) => {
    Papa.parse(text, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
      complete: (res) => resolve({ headers: res.meta.fields || [], rows: res.data }),
      error: reject,
    });
  });
}

async function parseTxtText(text) {
  // Try tab first, fallback to multi-space, then csv
  const firstLine = text.split(/\r?\n/, 1)[0] || '';
  const sep = firstLine.includes('\t') ? '\t'
    : (firstLine.split('|').length > 3 ? '|' : ',');
  return new Promise((resolve, reject) => {
    Papa.parse(text, {
      header: true,
      skipEmptyLines: true,
      delimiter: sep,
      transformHeader: (h) => h.trim(),
      complete: (res) => resolve({ headers: res.meta.fields || [], rows: res.data }),
      error: reject,
    });
  });
}

function parseXlsxBuffer(buf) {
  const wb = XLSX.read(buf, { type: 'array', cellDates: true });
  const sheetName = wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: true });
  const headers = rows.length ? Object.keys(rows[0]) : [];
  return { headers, rows };
}

function parseHtmlText(text) {
  // Simple: find first <table>, parse rows
  const doc = new DOMParser().parseFromString(text, 'text/html');
  const tbl = doc.querySelector('table');
  if (!tbl) return { headers: [], rows: [] };
  const ths = Array.from(tbl.querySelectorAll('thead th, tr:first-child th, tr:first-child td'))
    .map((c) => c.textContent.trim()).filter(Boolean);
  const trs = Array.from(tbl.querySelectorAll('tbody tr'));
  const rowsTr = trs.length ? trs : Array.from(tbl.querySelectorAll('tr')).slice(1);
  const rows = rowsTr.map((tr) => {
    const cells = Array.from(tr.querySelectorAll('td,th')).map((c) => c.textContent.trim());
    const obj = {};
    ths.forEach((h, i) => { obj[h] = cells[i] ?? ''; });
    return obj;
  });
  return { headers: ths, rows };
}

export async function parseFile(file, { onProgress } = {}) {
  const kind = detectKindByName(file.name);
  onProgress?.({ stage: 'reading', percent: 5 });
  let parsed;
  if (kind === 'csv') {
    const text = await readFileAsText(file);
    parsed = await parseCsvText(text);
  } else if (kind === 'txt') {
    const text = await readFileAsText(file);
    parsed = await parseTxtText(text);
  } else if (kind === 'html') {
    const text = await readFileAsText(file);
    parsed = parseHtmlText(text);
  } else if (kind === 'xlsx') {
    const buf = await readFileAsArrayBuffer(file);
    parsed = parseXlsxBuffer(buf);
  } else if (kind === 'archive') {
    throw new Error(
      'Compressed archives (.zip / .rar) are not unpacked in-browser. ' +
      'Please extract and upload the contained CSV/XLSX/TXT files.',
    );
  } else {
    // Best-effort: try as text
    const text = await readFileAsText(file);
    parsed = await parseTxtText(text);
  }

  onProgress?.({ stage: 'normalizing', percent: 60 });

  const fileId = `f_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const fileMeta = {
    id: fileId,
    name: file.name,
    size: file.size,
    uploadedAt: new Date().toISOString(),
    headers: parsed.headers,
    rowCount: parsed.rows.length,
    kind,
  };
  const hmap = buildHeaderMap(parsed.headers);
  const rows = parsed.rows.map((r) => normalizeRow(r, hmap, fileMeta));
  onProgress?.({ stage: 'done', percent: 100 });
  return { fileMeta, rows, headerMap: hmap };
}

// IPDR parsing — uses the same pipeline; downstream modules pull IPDR-specific fields.
export async function parseIPDRFile(file, opts) {
  return parseFile(file, opts);
}

// Tower directory: a CSV/XLSX with cellId,address,lat,lon,operator,lac
export async function parseTowerDirectoryFile(file) {
  const { rows, fileMeta } = await parseFile(file);
  return rows.map((r) => ({
    fileId: fileMeta.id,
    cellId: r.cellId || (r.raw?.cellid || r.raw?.['Cell ID'] || ''),
    address: r.towerAddress || r.raw?.address || r.raw?.Address || '',
    lat: r.lat,
    lon: r.lon,
    operator: r.raw?.operator || r.raw?.Operator || '',
    lac: r.lac,
  })).filter((r) => r.cellId);
}
