import { haversineMeters, speedKmh, isWithinRadius } from '../utils/geo.js';
import { isISD, isShortCode, fancyScore, operatorForNumber } from '../utils/operators.js';
import { formatDate } from '../utils/format.js';

export function applyFilters(rows, filters) {
  let r = rows;
  const q = (filters.search || '').trim().toLowerCase();
  if (q) {
    r = r.filter((x) =>
      [x.aParty, x.bParty, x.imei, x.imsi, x.cellId, x.callType, x.smsText, x.fileName]
        .some((v) => String(v ?? '').toLowerCase().includes(q)),
    );
  }
  if (filters.fromDate) {
    const t = new Date(filters.fromDate).getTime();
    r = r.filter((x) => x.startTime && x.startTime.getTime() >= t);
  }
  if (filters.toDate) {
    const t = new Date(filters.toDate).getTime() + 86399999;
    r = r.filter((x) => x.startTime && x.startTime.getTime() <= t);
  }
  if (filters.aParty) r = r.filter((x) => (x.aParty || '').includes(filters.aParty));
  if (filters.bParty) r = r.filter((x) => (x.bParty || '').includes(filters.bParty));
  if (filters.callType) r = r.filter((x) => (x.callType || '').toLowerCase().includes(filters.callType.toLowerCase()));
  if (filters.cellId) r = r.filter((x) => (x.cellId || '').includes(filters.cellId));
  return r;
}

export function summary(rows) {
  const callRows = rows.filter((r) => !isSmsType(r.callType));
  const smsRows = rows.filter((r) => isSmsType(r.callType));
  const incoming = rows.filter((r) => /in/i.test(r.direction || '')).length;
  const outgoing = rows.filter((r) => /out/i.test(r.direction || '')).length;

  const uniqueB = new Set(rows.map((r) => r.bParty).filter(Boolean));
  const uniqueIMEI = new Set(rows.map((r) => r.imei).filter(Boolean));
  const uniqueIMSI = new Set(rows.map((r) => r.imsi).filter(Boolean));
  const uniqueCells = new Set(rows.map((r) => r.cellId).filter(Boolean));
  const totalDur = callRows.reduce((s, r) => s + (r.duration || 0), 0);

  const dates = rows.map((r) => r.startTime).filter(Boolean).sort((a, b) => a - b);
  return {
    total: rows.length,
    calls: callRows.length,
    sms: smsRows.length,
    incoming,
    outgoing,
    totalDurationSec: totalDur,
    uniqueBParties: uniqueB.size,
    uniqueIMEI: uniqueIMEI.size,
    uniqueIMSI: uniqueIMSI.size,
    uniqueCellIds: uniqueCells.size,
    firstSeen: dates[0] || null,
    lastSeen: dates[dates.length - 1] || null,
  };
}

export function isSmsType(t) {
  return /sms|message|text/i.test(t || '');
}
export function isVoiceType(t) {
  return /call|voice|moc|mtc|cs/i.test(t || '');
}
export function isConference(t) {
  return /conf|hold/i.test(t || '');
}

// Group records by ISO date (yyyy-mm-dd)
export function groupByDay(rows) {
  const map = new Map();
  for (const r of rows) {
    if (!r.startTime) continue;
    const k = formatDate(r.startTime);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(r);
  }
  return map;
}

// First/last call per day, plus silent intervals.
export function dayFirstLast(rows) {
  const days = groupByDay(rows);
  const entries = [];
  for (const [day, recs] of days) {
    const sorted = [...recs].sort((a, b) => a.startTime - b.startTime);
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    entries.push({
      day,
      count: sorted.length,
      firstAt: first.startTime,
      firstWith: first.bParty || first.aParty,
      firstCell: first.cellId,
      lastAt: last.startTime,
      lastWith: last.bParty || last.aParty,
      lastCell: last.cellId,
      single: sorted.length === 1,
    });
  }
  return entries.sort((a, b) => (a.day < b.day ? -1 : 1));
}

export function offUnusedPeriods(rows, minHours = 6) {
  const sorted = rows
    .filter((r) => r.startTime)
    .sort((a, b) => a.startTime - b.startTime);
  const gaps = [];
  for (let i = 1; i < sorted.length; i++) {
    const dt = (sorted[i].startTime - sorted[i - 1].startTime) / 3600000;
    if (dt >= minHours) {
      gaps.push({
        from: sorted[i - 1].startTime,
        to: sorted[i].startTime,
        hours: +dt.toFixed(2),
        beforeWith: sorted[i - 1].bParty || sorted[i - 1].aParty,
        afterWith: sorted[i].bParty || sorted[i].aParty,
      });
    }
  }
  return gaps;
}

// Spatial-temporal anomalies: speed > threshold km/h between consecutive towers
export function movementAnomalies(rows, maxKmh = 250) {
  const seq = rows
    .filter((r) => r.startTime && r.lat != null && r.lon != null)
    .sort((a, b) => a.startTime - b.startTime);
  const out = [];
  for (let i = 1; i < seq.length; i++) {
    const a = seq[i - 1];
    const b = seq[i];
    const sp = speedKmh(a.lat, a.lon, a.startTime, b.lat, b.lon, b.startTime);
    if (sp != null && sp > maxKmh) {
      out.push({
        from: a, to: b,
        meters: Math.round(haversineMeters(a.lat, a.lon, b.lat, b.lon) || 0),
        kmh: Math.round(sp),
      });
    }
  }
  return out;
}

export function maxCallContacts(rows, n = 25) {
  const map = new Map();
  for (const r of rows) {
    const k = r.bParty || '';
    if (!k) continue;
    if (!map.has(k)) map.set(k, { contact: k, count: 0, durationSec: 0, in: 0, out: 0, last: null });
    const e = map.get(k);
    e.count += 1;
    e.durationSec += r.duration || 0;
    if (/in/i.test(r.direction)) e.in++; else if (/out/i.test(r.direction)) e.out++;
    if (!e.last || (r.startTime && r.startTime > e.last)) e.last = r.startTime;
  }
  const arr = Array.from(map.values());
  return {
    byCount: [...arr].sort((a, b) => b.count - a.count).slice(0, n),
    byDuration: [...arr].sort((a, b) => b.durationSec - a.durationSec).slice(0, n),
  };
}

export function imeiSimMatrix(rows) {
  const imeiToSims = new Map();
  const simToImeis = new Map();
  for (const r of rows) {
    if (r.imei) {
      if (!imeiToSims.has(r.imei)) imeiToSims.set(r.imei, new Set());
      if (r.imsi) imeiToSims.get(r.imei).add(`IMSI:${r.imsi}`);
      if (r.aParty) imeiToSims.get(r.imei).add(`MSISDN:${r.aParty}`);
    }
    if (r.aParty) {
      if (!simToImeis.has(r.aParty)) simToImeis.set(r.aParty, new Set());
      if (r.imei) simToImeis.get(r.aParty).add(r.imei);
    }
  }
  const imeiArr = Array.from(imeiToSims.entries()).map(([imei, set]) => ({
    imei, sims: Array.from(set), simCount: set.size,
  })).sort((a, b) => b.simCount - a.simCount);
  const simArr = Array.from(simToImeis.entries()).map(([sim, set]) => ({
    sim, imeis: Array.from(set), imeiCount: set.size,
  })).sort((a, b) => b.imeiCount - a.imeiCount);
  return { imeiArr, simArr };
}

// Day/Night stay breakdown by location bins (rounded to 3 decimals)
export function dayNightStay(rows) {
  const bins = new Map();
  for (const r of rows) {
    if (r.lat == null || r.lon == null || !r.startTime) continue;
    const key = `${r.lat.toFixed(3)},${r.lon.toFixed(3)}`;
    if (!bins.has(key)) bins.set(key, { lat: r.lat, lon: r.lon, day: 0, night: 0 });
    const h = r.startTime.getHours();
    if (h >= 6 && h < 22) bins.get(key).day += 1; else bins.get(key).night += 1;
  }
  return Array.from(bins.values()).sort((a, b) => (b.day + b.night) - (a.day + a.night));
}

export function specialCalls(rows) {
  return {
    isd: rows.filter((r) => isISD(r.bParty) || isISD(r.aParty)),
    conference: rows.filter((r) => isConference(r.callType)),
    roaming: rows.filter((r) => /yes|y|roam|true|1/i.test(r.roaming || '')),
    bankAlerts: rows.filter((r) => isShortCode(r.bParty) || isShortCode(r.aParty)),
  };
}

export function fancyNumbers(rows, threshold = 3) {
  const set = new Map();
  for (const r of rows) {
    for (const n of [r.aParty, r.bParty]) {
      if (!n) continue;
      const sc = fancyScore(n);
      if (sc >= threshold) set.set(n, (set.get(n) || 0) + 1);
    }
  }
  return Array.from(set.entries()).map(([number, count]) => ({ number, count })).sort((a, b) => b.count - a.count);
}

// Group conversations: same A & B in overlapping windows (sliding 60min)
export function groupConversations(rows, windowMin = 60, minParticipants = 3) {
  const sorted = rows.filter((r) => r.startTime).sort((a, b) => a.startTime - b.startTime);
  const groups = [];
  const winMs = windowMin * 60 * 1000;
  for (let i = 0; i < sorted.length; i++) {
    const start = sorted[i].startTime.getTime();
    const window = [];
    const set = new Set();
    for (let j = i; j < sorted.length; j++) {
      if (sorted[j].startTime.getTime() - start > winMs) break;
      window.push(sorted[j]);
      if (sorted[j].aParty) set.add(sorted[j].aParty);
      if (sorted[j].bParty) set.add(sorted[j].bParty);
    }
    if (set.size >= minParticipants && window.length >= minParticipants) {
      groups.push({ start: sorted[i].startTime, participants: Array.from(set), records: window.length });
      i += Math.max(0, window.length - 1); // advance
    }
  }
  return groups.slice(0, 200);
}

// Common numbers across multiple files
export function commonAcrossFiles(rows, kind = 'bParty') {
  const map = new Map(); // value -> Set(fileIds)
  for (const r of rows) {
    const v = r[kind];
    if (!v) continue;
    if (!map.has(v)) map.set(v, new Set());
    map.get(v).add(r.fileId);
  }
  const arr = [];
  for (const [value, set] of map) {
    if (set.size >= 2) arr.push({ value, fileCount: set.size, files: Array.from(set) });
  }
  return arr.sort((a, b) => b.fileCount - a.fileCount);
}

// Geo-fence filter
export function geoFenceFilter(rows, lat, lon, radiusMeters) {
  return rows.filter((r) => isWithinRadius(lat, lon, r.lat, r.lon, radiusMeters));
}

// Tower dump intersect
export function intersectWithTowerDump(cdrRows, dumpRows, toleranceMin = 5) {
  const dumpByCell = new Map();
  for (const d of dumpRows) {
    const key = d.cellId;
    if (!key) continue;
    if (!dumpByCell.has(key)) dumpByCell.set(key, []);
    dumpByCell.get(key).push(d);
  }
  const out = [];
  for (const r of cdrRows) {
    const list = dumpByCell.get(r.cellId);
    if (!list) continue;
    for (const d of list) {
      if (!r.startTime || !d.startTime) continue;
      const dt = Math.abs(r.startTime - d.startTime) / 60000;
      if (dt <= toleranceMin) out.push({ cdr: r, dump: d, dtMin: +dt.toFixed(1) });
    }
  }
  return out;
}

// Identify ported numbers if operator differs from prefix-derived operator (heuristic)
export function portedNumbers(rows) {
  const map = new Map();
  for (const r of rows) {
    const num = r.bParty;
    if (!num) continue;
    const op = operatorForNumber(num);
    if (!op) continue;
    if (!map.has(num)) map.set(num, { number: num, prefixOperator: op.operator, circle: op.circle, count: 0 });
    map.get(num).count += 1;
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

// Build link graph — nodes/edges between A and B parties weighted by call count.
export function buildLinkGraph(rows, opts = {}) {
  const minWeight = opts.minWeight ?? 1;
  const map = new Map();
  const nodeSet = new Map();
  for (const r of rows) {
    if (!r.aParty || !r.bParty) continue;
    const a = r.aParty, b = r.bParty;
    nodeSet.set(a, (nodeSet.get(a) || 0) + 1);
    nodeSet.set(b, (nodeSet.get(b) || 0) + 1);
    const k = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (!map.has(k)) map.set(k, { source: a, target: b, weight: 0, durationSec: 0 });
    const e = map.get(k);
    e.weight += 1;
    e.durationSec += r.duration || 0;
  }
  const edges = Array.from(map.values()).filter((e) => e.weight >= minWeight);
  const nodes = Array.from(nodeSet.entries()).map(([id, deg]) => ({ id, degree: deg }));
  return { nodes, edges };
}
