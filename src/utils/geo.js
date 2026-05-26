// Haversine distance in meters
export function haversineMeters(lat1, lon1, lat2, lon2) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const R = 6371000;
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// Speed in km/h between two CDR points
export function speedKmh(lat1, lon1, t1, lat2, lon2, t2) {
  const meters = haversineMeters(lat1, lon1, lat2, lon2);
  if (meters == null) return null;
  const dtMs = Math.abs(new Date(t2).getTime() - new Date(t1).getTime());
  if (!dtMs) return null;
  const hours = dtMs / 3.6e6;
  return meters / 1000 / hours;
}

export function isWithinRadius(centerLat, centerLon, lat, lon, radiusMeters) {
  if (lat == null || lon == null) return false;
  const d = haversineMeters(centerLat, centerLon, lat, lon);
  return d != null && d <= radiusMeters;
}

// Parse common CGI / Cell ID strings: "MCC-MNC-LAC-CID" or "404-67-1234-56789"
export function parseCGI(cgi) {
  if (!cgi) return null;
  const s = String(cgi).trim();
  const parts = s.split(/[-_:/\s]/).filter(Boolean);
  if (parts.length >= 4) {
    return { mcc: parts[0], mnc: parts[1], lac: parts[2], cellId: parts[3] };
  }
  if (parts.length === 1) return { cellId: parts[0] };
  return null;
}
