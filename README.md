# CDR Analyzer

A production-grade, fully client-side **Call Detail Record (CDR) Analyzer** for investigative
telecom analytics. Built with React + Vite + Tailwind CSS. Handles bulk
telecom logs (XLS/XLSX/CSV/TXT/HTML), maps tower locations, performs link
analysis, and enriches B-Party / Subscriber Data Record (SDR) details via an
external API with seamless local fallback.

## Features

### General Reports
- Drag-and-drop import for `.xls`, `.xlsx`, `.csv`, `.txt`, `.html`, `.htm` (`.zip` / `.rar` must be extracted client-side).
- Export to **CSV / XLSX / XLS / TXT / PDF** plus print-ready report.
- Right-click any number / IMEI / IMSI / Cell ID to **add to a Suspect Group** or **compare** with the active group.
- Dynamic text + date filters, plus a regex-based "Remove unwanted data" purge utility.

### CDR Core Analysis
- **Tower Address Mapping** — joins Cell IDs against an uploaded tower directory (CSV/XLSX) and plots them on Leaflet.
- **Moments (Spatial-Temporal)** — flags impossibly fast tower transitions (configurable km/h threshold) and renders the trail.
- **Day First / Last & Silent periods** — operational hours, sleep patterns, and configurable dead-air windows.
- **Special Calls** — ISD / Conference / Roaming / Bank-alert / Single-call-day tabs.

### Advanced Analytics
- **Summaries** — record counts, IMEI/IMSI uniqueness, day vs night stay (06:00-22:00 vs 22:00-06:00), other-state heuristic.
- **Max Calls / Max Duration** — top-N contacts by count and airtime.
- **Device & Identity** — SIMs per IMEI, IMEIs per SIM, ported-number heuristic from operator-prefix series.
- **Behavioral Filters** — bank/service alerts (short codes, alpha sender IDs), group conversations, fancy/patterned numbers.

### Cross-Match & Utilities
- **Common Numbers** across multiple imported CDRs (B-Party / A-Party / IMEI / Cell ID).
- **CDR ↔ Tower Dump Intersect** with configurable time tolerance.
- **Geo-Fencing** — lat/lon + radius with live map preview.
- **IPDR / ILD** parser for data sessions, IPs, and ports.
- **External Search Lookups** — MCC-MNC, ISD prefix, pincode, vehicle registration, train timings, MSISDN-to-operator.
- **Link Analysis** (Cytoscape.js) with weighted A↔B graph and right-click context actions.
- **B-Party / SDR Lookup** — async fetch with local fallback to header-derived data.

### UX
- Dark / light theme toggle (persisted).
- Collapsible sidebar with grouped module hierarchy.
- Persisted Suspect Groups (localStorage).
- Recharts trend charts on dashboard and summary pages.

## Stack
- **React 18** functional components & hooks
- **Vite 5** build pipeline
- **Tailwind CSS** with custom design tokens (Inter / JetBrains Mono)
- **Zustand** stores (UI, CDR data, suspect groups, context-menu)
- **PapaParse** + **SheetJS (xlsx)** parsers
- **Leaflet** + **react-leaflet** mapping
- **Cytoscape.js** network graph
- **Recharts** trend & breakdown charts
- **Lucide-React** icons
- **jsPDF** + `jspdf-autotable` for PDF export

## Getting started

```bash
npm install
npm run dev      # starts http://localhost:5173
npm run build    # production build (output to dist/)
npm run preview  # serve the dist/ build
```

### SDR API integration

Set the following environment variables (e.g. in `.env.local`) before
`npm run build`:

```
VITE_SDR_API_URL=https://your-backend/sdr
VITE_SDR_API_KEY=optional-bearer-token
```

The endpoint must accept `POST { "number": "..." }` and return a JSON object
with any of the keys understood by `src/services/sdrApi.js` (`subscriberName`,
`fatherName`, `localAddress`, `permanentAddress`, `simActivationDate`,
`operator`, `circle`, `kycType`, `kycRef`, `kycStatus`, …).

If no API URL is configured (or the request fails), the app automatically
falls back to a local heuristic engine that reads subscriber fields directly
from CDR file headers (where present) and derives operator / circle from the
MSISDN prefix dictionary in `src/utils/operators.js`.

## Project structure

```
src/
  components/
    common/         Reusable UI: DataGrid, FileUpload, ContextMenu, ExportBar...
    layout/         Sidebar, Topbar, DashboardLayout
    modules/        One file per analytical module (routed)
  services/
    parser.js       File parsing engine (CSV/XLSX/TXT/HTML, header alias map)
    analytics.js    All analytical computations (pure functions)
    exporter.js     CSV/XLSX/XLS/TXT/PDF export + print
    sdrApi.js       External SDR lookup with local fallback
  store/
    cdrStore.js     Imported rows / files / filters
    suspectStore.js Persisted suspect groups
    contextMenuStore.js
    uiStore.js      Theme + sidebar state
  utils/
    geo.js          Haversine, speed, CGI parsing, geo-fence helpers
    operators.js    MSISDN-prefix → operator / circle, ISD, fancy-score
    lookups.js      Pincode / RTO / train timings static datasets
    format.js       Date / duration / number formatters
```

## Notes & limitations

- Browser-only ZIP/RAR extraction is intentionally not supported; please
  extract archives before upload.
- All static lookup tables (operator prefixes, MCC-MNC, pincodes, RTO codes,
  train timings) are illustrative subsets — production deployments should
  swap them for backend-served datasets.
- The header-alias parser handles common operator schemas. To support an
  unfamiliar operator dump, extend `ALIASES` in `src/services/parser.js`.
