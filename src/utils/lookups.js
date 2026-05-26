// Static lookup datasets for the External Search Lookups module.
// Production deployments should swap these for backend-served data sources.

export const PINCODE_DIRECTORY = [
  { pincode: '110001', area: 'Connaught Place', district: 'New Delhi', state: 'Delhi' },
  { pincode: '110011', area: 'Rashtrapati Bhavan', district: 'New Delhi', state: 'Delhi' },
  { pincode: '400001', area: 'Fort', district: 'Mumbai', state: 'Maharashtra' },
  { pincode: '400050', area: 'Bandra West', district: 'Mumbai Suburban', state: 'Maharashtra' },
  { pincode: '500001', area: 'GPO', district: 'Hyderabad', state: 'Telangana' },
  { pincode: '560001', area: 'Bangalore GPO', district: 'Bangalore', state: 'Karnataka' },
  { pincode: '600001', area: 'Parrys', district: 'Chennai', state: 'Tamil Nadu' },
  { pincode: '700001', area: 'Bara Bazar', district: 'Kolkata', state: 'West Bengal' },
  { pincode: '700016', area: 'Park Street', district: 'Kolkata', state: 'West Bengal' },
  { pincode: '380001', area: 'Khanpur', district: 'Ahmedabad', state: 'Gujarat' },
];

// Vehicle Registration State / RTO lookup (illustrative)
export const VEHICLE_RTO = [
  { code: 'DL', state: 'Delhi' },
  { code: 'MH', state: 'Maharashtra' },
  { code: 'KA', state: 'Karnataka' },
  { code: 'TN', state: 'Tamil Nadu' },
  { code: 'TS', state: 'Telangana' },
  { code: 'AP', state: 'Andhra Pradesh' },
  { code: 'WB', state: 'West Bengal' },
  { code: 'UP', state: 'Uttar Pradesh' },
  { code: 'HR', state: 'Haryana' },
  { code: 'PB', state: 'Punjab' },
  { code: 'GJ', state: 'Gujarat' },
  { code: 'RJ', state: 'Rajasthan' },
  { code: 'KL', state: 'Kerala' },
];

export function decodeVehicleNumber(plate) {
  if (!plate) return null;
  const m = String(plate).toUpperCase().replace(/\s+/g, '').match(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/);
  if (!m) return null;
  const [, stateCode, rto, series, num] = m;
  const stateRow = VEHICLE_RTO.find((v) => v.code === stateCode);
  return {
    raw: plate,
    stateCode,
    rto,
    series,
    number: num,
    state: stateRow ? stateRow.state : 'Unknown',
  };
}

// Train timings (very small illustrative subset)
export const TRAIN_TIMINGS = [
  { number: '12951', name: 'Mumbai Rajdhani', from: 'BCT', to: 'NDLS', dep: '17:00', arr: '08:32+1' },
  { number: '12301', name: 'Howrah Rajdhani', from: 'HWH', to: 'NDLS', dep: '16:50', arr: '10:00+1' },
  { number: '12009', name: 'Shatabdi Express', from: 'NDLS', to: 'LKO', dep: '06:10', arr: '12:40' },
  { number: '12626', name: 'Kerala Express', from: 'NDLS', to: 'TVC', dep: '11:25', arr: '05:10+2' },
];
