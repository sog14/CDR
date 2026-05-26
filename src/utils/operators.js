// Indian operator prefix mapping (illustrative; expand in production).
// Maps first 4 digits of a 10-digit mobile number to operator/circle.
export const INDIAN_PREFIXES = [
  { prefix: '7000', operator: 'Reliance Jio', circle: 'Madhya Pradesh' },
  { prefix: '7001', operator: 'Bharti Airtel', circle: 'Delhi' },
  { prefix: '7011', operator: 'Bharti Airtel', circle: 'Delhi' },
  { prefix: '7042', operator: 'Vi (Vodafone Idea)', circle: 'Delhi' },
  { prefix: '7676', operator: 'Reliance Jio', circle: 'Karnataka' },
  { prefix: '8800', operator: 'Bharti Airtel', circle: 'Delhi' },
  { prefix: '9000', operator: 'BSNL', circle: 'Andhra Pradesh' },
  { prefix: '9111', operator: 'Reliance Jio', circle: 'Madhya Pradesh' },
  { prefix: '9810', operator: 'Bharti Airtel', circle: 'Delhi' },
  { prefix: '9820', operator: 'Vi (Vodafone Idea)', circle: 'Mumbai' },
  { prefix: '9830', operator: 'Vi (Vodafone Idea)', circle: 'Kolkata' },
  { prefix: '9871', operator: 'Bharti Airtel', circle: 'Delhi' },
  { prefix: '9876', operator: 'Bharti Airtel', circle: 'Punjab' },
  { prefix: '9900', operator: 'Reliance Jio', circle: 'Karnataka' },
  { prefix: '9999', operator: 'Bharti Airtel', circle: 'Delhi' },
];

// MCC-MNC small lookup
export const MCC_MNC = [
  { mcc: '404', mnc: '02', operator: 'Bharti Airtel', country: 'India' },
  { mcc: '404', mnc: '10', operator: 'Bharti Airtel', country: 'India' },
  { mcc: '404', mnc: '20', operator: 'Vi', country: 'India' },
  { mcc: '404', mnc: '45', operator: 'BSNL', country: 'India' },
  { mcc: '404', mnc: '49', operator: 'Bharti Airtel', country: 'India' },
  { mcc: '405', mnc: '840', operator: 'Reliance Jio', country: 'India' },
  { mcc: '405', mnc: '857', operator: 'Reliance Jio', country: 'India' },
  { mcc: '310', mnc: '260', operator: 'T-Mobile', country: 'USA' },
  { mcc: '234', mnc: '15', operator: 'Vodafone UK', country: 'UK' },
];

// ISD prefix list (subset)
export const ISD_PREFIXES = [
  { code: '+1', country: 'USA / Canada' },
  { code: '+44', country: 'United Kingdom' },
  { code: '+61', country: 'Australia' },
  { code: '+65', country: 'Singapore' },
  { code: '+81', country: 'Japan' },
  { code: '+86', country: 'China' },
  { code: '+91', country: 'India' },
  { code: '+92', country: 'Pakistan' },
  { code: '+971', country: 'UAE' },
  { code: '+966', country: 'Saudi Arabia' },
  { code: '+49', country: 'Germany' },
  { code: '+33', country: 'France' },
  { code: '+7', country: 'Russia' },
];

export function operatorForNumber(num) {
  if (!num) return null;
  const digits = String(num).replace(/\D/g, '');
  if (digits.length < 10) return null;
  const ten = digits.slice(-10);
  const four = ten.slice(0, 4);
  return INDIAN_PREFIXES.find((p) => p.prefix === four) || null;
}

export function isISD(num) {
  if (!num) return false;
  const s = String(num).trim();
  if (s.startsWith('+') && !s.startsWith('+91')) return true;
  if (s.startsWith('00') && !s.startsWith('0091')) return true;
  return false;
}

export function isShortCode(num) {
  if (!num) return false;
  const digits = String(num).replace(/\D/g, '');
  if (digits.length > 0 && digits.length <= 6) return true;
  // Alpha sender-id like AX-BARODA, VK-HDFCBK, JD-AMZN
  return /^[A-Z]{2}-[A-Z0-9]{2,}$/i.test(String(num).trim());
}

// "Fancy" / repeated / sequential patterns
export function fancyScore(num) {
  if (!num) return 0;
  const d = String(num).replace(/\D/g, '').slice(-10);
  if (d.length < 6) return 0;
  let score = 0;
  if (/(\d)\1{3,}/.test(d)) score += 3;       // 4+ same digits in a row
  if (/0123|1234|2345|3456|4567|5678|6789/.test(d)) score += 2;
  if (/9876|8765|7654|6543|5432|4321|3210/.test(d)) score += 2;
  if (/(\d)(\d)\1\2\1\2/.test(d)) score += 2; // ABABAB
  return score;
}
