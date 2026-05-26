import { operatorForNumber } from '../utils/operators.js';

/**
 * SDR (Subscriber Data Record) lookup service.
 *
 * Tries an external API (POST { number } -> { name, fatherName, ... }) when
 * VITE_SDR_API_URL is configured.  Falls back to local heuristics built from
 * already-uploaded CDR rows + Indian operator prefix mapping.
 *
 * Exposed shape (returned object):
 *   {
 *     source: 'api' | 'local-fallback',
 *     number,
 *     subscriberName,
 *     guardianName,
 *     localAddress,
 *     permanentAddress,
 *     simActivationDate,
 *     operator,
 *     circle,
 *     kycType, kycRef, kycStatus,
 *     warnings: string[],
 *   }
 */

const memo = new Map();

export async function lookupSDR(number, { rows = [], force = false } = {}) {
  if (!number) return null;
  const key = String(number);
  if (!force && memo.has(key)) return memo.get(key);

  const apiUrl = import.meta.env.VITE_SDR_API_URL;
  const apiKey = import.meta.env.VITE_SDR_API_KEY;

  let result = null;
  let warnings = [];

  if (apiUrl) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 8000);
      const resp = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
        },
        body: JSON.stringify({ number: key }),
        signal: ctrl.signal,
      });
      clearTimeout(t);
      if (resp.ok) {
        const data = await resp.json();
        result = normalizeApiResponse(key, data);
      } else {
        warnings.push(`API responded ${resp.status} ${resp.statusText}`);
      }
    } catch (err) {
      warnings.push(`API error: ${err.message || err}`);
    }
  } else {
    warnings.push('No SDR API configured (set VITE_SDR_API_URL).');
  }

  if (!result) {
    result = buildLocalFallback(key, rows);
    result.source = 'local-fallback';
  } else {
    result.source = 'api';
  }
  result.warnings = warnings;
  memo.set(key, result);
  return result;
}

function normalizeApiResponse(number, raw) {
  // Tolerant mapping for varied upstream schemas.
  const pick = (...keys) => {
    for (const k of keys) {
      if (raw && raw[k] != null && raw[k] !== '') return raw[k];
    }
    return '';
  };
  return {
    number,
    subscriberName: pick('subscriberName', 'name', 'customer_name', 'fullName'),
    guardianName: pick('fatherName', 'guardianName', 'father_husband_name', 'father_name'),
    localAddress: pick('localAddress', 'local_address', 'address'),
    permanentAddress: pick('permanentAddress', 'permanent_address', 'pAddress'),
    simActivationDate: pick('simActivationDate', 'activation_date', 'activatedOn'),
    operator: pick('operator', 'telecom_operator'),
    circle: pick('circle', 'serviceCircle', 'lsa'),
    kycType: pick('kycType', 'idType', 'kyc_doc'),
    kycRef: pick('kycRef', 'idNumber', 'kyc_number'),
    kycStatus: pick('kycStatus', 'status', 'verification_status'),
  };
}

/**
 * Fallback derives the best-effort SDR from local CDR data:
 *  - operator/circle from MSISDN prefix
 *  - first/last seen and most-used cell as "address" hint
 *  - flags KYC unknown
 */
function buildLocalFallback(number, rows) {
  const matches = rows.filter((r) => r.aParty === number || r.bParty === number);
  const op = operatorForNumber(number);
  const cells = new Map();
  let firstSeen = null, lastSeen = null;
  for (const r of matches) {
    if (r.cellId) cells.set(r.cellId, (cells.get(r.cellId) || 0) + 1);
    if (r.startTime) {
      if (!firstSeen || r.startTime < firstSeen) firstSeen = r.startTime;
      if (!lastSeen || r.startTime > lastSeen) lastSeen = r.startTime;
    }
  }
  const topCell = Array.from(cells.entries()).sort((a, b) => b[1] - a[1])[0];

  // Look for header-derived hints in raw rows (some operator schemas include name/address).
  const sampleRaw = matches.find((r) => r.raw && hasSubscriberHeaders(r.raw));
  let headerHint = null;
  if (sampleRaw) headerHint = extractFromRawHeaders(sampleRaw.raw);

  return {
    number,
    subscriberName: headerHint?.name || '',
    guardianName: headerHint?.father || '',
    localAddress: headerHint?.address || (topCell ? `Most-used Cell ID ${topCell[0]} (${topCell[1]} hits)` : ''),
    permanentAddress: headerHint?.permanent || '',
    simActivationDate: headerHint?.activation || (firstSeen ? firstSeen.toISOString().slice(0, 10) : ''),
    operator: headerHint?.operator || op?.operator || '',
    circle: headerHint?.circle || op?.circle || '',
    kycType: headerHint?.kycType || '',
    kycRef: headerHint?.kycRef || '',
    kycStatus: headerHint?.kycRef ? 'Header-derived' : 'Unknown (no KYC available locally)',
    firstSeen: firstSeen ? firstSeen.toISOString() : '',
    lastSeen: lastSeen ? lastSeen.toISOString() : '',
    callCount: matches.length,
  };
}

function hasSubscriberHeaders(raw) {
  return Object.keys(raw).some((k) => /name|address|alternate|kyc|aadhaar|voter|passport/i.test(k));
}

function extractFromRawHeaders(raw) {
  const get = (re) => {
    const k = Object.keys(raw).find((h) => re.test(h));
    return k ? String(raw[k] || '').trim() : '';
  };
  return {
    name: get(/customer\s*name|subscriber\s*name|^name$/i),
    father: get(/father|husband|guardian/i),
    address: get(/local.*address|installation.*address|address(?!.*perm)/i),
    permanent: get(/permanent.*address|p\.?\s*address/i),
    activation: get(/activation|activated|connection date/i),
    operator: get(/operator|telecom/i),
    circle: get(/circle|lsa/i),
    kycType: get(/id\s*type|kyc\s*type|document\s*type/i),
    kycRef: get(/id\s*number|kyc\s*number|aadhaar|voter|passport/i),
  };
}
