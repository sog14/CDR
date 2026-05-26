import { create } from 'zustand';

/**
 * Normalized CDR row schema:
 * {
 *   id, fileId, fileName,
 *   aParty, bParty, callType, direction,
 *   startTime (Date|null), endTime (Date|null), duration (sec),
 *   imei, imsi, cellId, lac, cgi,
 *   lat, lon, towerAddress,
 *   firstCellId, lastCellId, lat1, lon1, lat2, lon2,
 *   roaming, smsText, ipSrc, ipDst, portSrc, portDst, sessionVolume,
 *   raw,  // original row keyed by header
 * }
 */

export const useCDRStore = create((set) => ({
  files: [],          // [{ id, name, size, uploadedAt, headers, rowCount, kind }]
  rows: [],           // normalized rows across all files
  ipdrRows: [],       // IPDR rows (separate index)
  towerDumpRows: [],  // Tower-dump rows (separate index)
  towerDirectory: [], // [{ cellId, address, lat, lon, operator, lac }]
  selectedRowIds: [], // currently-selected rows in active grid
  filters: {
    search: '',
    fromDate: '',
    toDate: '',
    aParty: '',
    bParty: '',
    callType: '',
    cellId: '',
  },

  addFile: (file) => set((s) => ({ files: [...s.files, file] })),
  removeFile: (fileId) =>
    set((s) => ({
      files: s.files.filter((f) => f.id !== fileId),
      rows: s.rows.filter((r) => r.fileId !== fileId),
      ipdrRows: s.ipdrRows.filter((r) => r.fileId !== fileId),
      towerDumpRows: s.towerDumpRows.filter((r) => r.fileId !== fileId),
    })),

  appendRows: (rows) => set((s) => ({ rows: [...s.rows, ...rows] })),
  appendIpdrRows: (rows) => set((s) => ({ ipdrRows: [...s.ipdrRows, ...rows] })),
  appendTowerDump: (rows) => set((s) => ({ towerDumpRows: [...s.towerDumpRows, ...rows] })),
  setTowerDirectory: (rows) => set({ towerDirectory: rows }),
  appendTowerDirectory: (rows) => set((s) => ({ towerDirectory: [...s.towerDirectory, ...rows] })),

  removeUnwanted: (predicate) =>
    set((s) => ({ rows: s.rows.filter((r) => !predicate(r)) })),

  clearAll: () =>
    set({ files: [], rows: [], ipdrRows: [], towerDumpRows: [], selectedRowIds: [] }),

  setFilter: (key, value) =>
    set((s) => ({ filters: { ...s.filters, [key]: value } })),
  resetFilters: () =>
    set({
      filters: { search: '', fromDate: '', toDate: '', aParty: '', bParty: '', callType: '', cellId: '' },
    }),

  setSelectedRowIds: (ids) => set({ selectedRowIds: ids }),
}));
