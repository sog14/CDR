// Common reusable column definitions for CDR data grids.

export const CDR_COLUMNS = [
  { key: 'aParty',    label: 'A-Party',   accessor: 'aParty',    kind: 'phone',  width: 130 },
  { key: 'bParty',    label: 'B-Party',   accessor: 'bParty',    kind: 'phone',  width: 130 },
  { key: 'callType',  label: 'Type',      accessor: 'callType',  width: 90 },
  { key: 'direction', label: 'Dir',       accessor: 'direction', width: 70 },
  { key: 'startTime', label: 'Start',     accessor: 'startTime', width: 150 },
  { key: 'duration',  label: 'Duration',  accessor: 'duration',  kind: 'duration', width: 100 },
  { key: 'imei',      label: 'IMEI',      accessor: 'imei',      kind: 'imei', width: 145 },
  { key: 'imsi',      label: 'IMSI',      accessor: 'imsi',      kind: 'imsi', width: 145 },
  { key: 'cellId',    label: 'Cell ID',   accessor: 'cellId',    kind: 'cellid', width: 130 },
  { key: 'tower',     label: 'Tower',     accessor: 'towerAddress', width: 220 },
  { key: 'fileName',  label: 'Source',    accessor: 'fileName',  width: 140 },
];

export const IPDR_COLUMNS = [
  { key: 'aParty',    label: 'MSISDN',    accessor: 'aParty', kind: 'phone', width: 130 },
  { key: 'startTime', label: 'Session start', accessor: 'startTime', width: 150 },
  { key: 'endTime',   label: 'Session end',   accessor: 'endTime', width: 150 },
  { key: 'duration',  label: 'Duration',  accessor: 'duration', kind: 'duration', width: 100 },
  { key: 'ipSrc',     label: 'Src IP',    accessor: 'ipSrc',  width: 130 },
  { key: 'portSrc',   label: 'Src Port',  accessor: 'portSrc', width: 80 },
  { key: 'ipDst',     label: 'Dst IP',    accessor: 'ipDst',  width: 130 },
  { key: 'portDst',   label: 'Dst Port',  accessor: 'portDst', width: 80 },
  { key: 'sessionVolume', label: 'Bytes', accessor: 'sessionVolume', width: 110 },
  { key: 'cellId',    label: 'Cell ID',   accessor: 'cellId', kind: 'cellid', width: 130 },
];
