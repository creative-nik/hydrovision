# HydroVision — Environmental Intelligence Platform

> **Enterprise-grade water quality monitoring, GIS analytics, and environmental intelligence platform**
> Pure static HTML/CSS/JS SPA — no build tools, no frameworks.

---

## ✅ All Features — Complete

### Core Platform
- [x] Loading Splash — 6-step animated progress bar
- [x] Landing Page — Cinematic hero with 4-wave + 90-particle canvas, feature cards, analytics preview, monitoring stats (countUp), footer
- [x] Dark/Light Theme Toggle — Full CSS custom property system
- [x] Collapsible Sidebar — Desktop 240px ↔ 64px with tooltips
- [x] Mobile Responsive Sidebar — Hamburger + slide-in overlay at ≤768px
- [x] Top Navigation Bar — Breadcrumb, global search (Ctrl+K), UTC clock, alerts bell, AI toggle
- [x] Global Search — Station + alert search with highlight + grouped results
- [x] Toast Notifications — Auto-dismissing, severity-colored, stackable
- [x] Scroll-to-Top Button — Appears after 300px
- [x] **API Sync Indicator** — Dot in topbar shows live database sync status (idle/synced/error)

### Dashboard View
- [x] 5 dynamic KPI cards (Online count, Live WQI, Alerts, Parameters, Data Points/Day)
- [x] WQI Gauge — Chart.js semi-arc doughnut, dynamic WFD badge
- [x] Key Parameters Grid — 8 parameters with delta trend indicators
- [x] DO Trend Chart — 7D/30D/90D/1Y range options
- [x] Live Alerts Feed — Top 3 active alerts
- [x] BQE Radar Chart — 4 quality elements vs reference
- [x] Ecological Status Doughnut
- [x] Heavy Metals vs EQS Bar Chart — 8 metals vs EU limits
- [x] Health Rings — SVG stroke-dashoffset animation
- [x] Activity Table — Color-coded recent measurements

### GIS Map View
- [x] Leaflet.js v1.9.4 — custom pulsing markers, alert badges
- [x] WFD Basin Overlays — 5 polygon layers (Vardar, Black Drim, Strumica, Bregalnica, Crna)
- [x] Toolbar — Type filters, search + auto-zoom, basemap switcher, fullscreen
- [x] Heatmap approximation via L.circle
- [x] 5 Basemaps — Dark/Light (CartoDB), Satellite (Esri), OSM, Topo
- [x] Map Panel — Basemap switcher, WFD filter, network health bars
- [x] Enhanced popups — Alert indicators, color-coded parameters

### Live Monitoring View
- [x] Network status banner, SW/GW tab filter, sensor cards, sensor table

### Analytics View
- [x] Main time-series chart — 5 switchable parameters
- [x] Anomaly Detection — 4 anomalies with Z-scores
- [x] AI Forecasting — 6 items with directional indicators
- [x] WQI Comparison Chart — All 21 stations sorted by WQI
- [x] Seasonal Comparison Table — 6-month comparison

### Station Management View
- [x] Stats row, alert banner, sortable table (ID/name/basin/WFD/WQI)
- [x] Inline WQI progress bars, parameter badges
- [x] Search + basin filter (combined)
- [x] Station Drawer — Full details, BQE, maintenance log, "Ask HydroAI"
- [x] **Station Comparison** — Header **Compare** button opens modal with auto-selected 4 online stations

### Station Comparison Modal *(NEW — Enhancement 2)*
- [x] Side-by-side comparison of 2–4 stations
- [x] **Parameters Tab** — Full 8-param table with best-value trophy badge, color-coded status, progress bars
- [x] **Radar Chart Tab** — Normalized quality scores per parameter per station
- [x] **Bar Comparison Tab** — 6-parameter grouped bar chart
- [x] **WQI Timeline Tab** — Simulated 12-month WQI trajectory per station
- [x] **Compare button** in Stations view header (auto-selects 4 online stations if none chosen)
- [x] Keyboard: Escape to close

### Alert Center View
- [x] Summary cards, critical banner, severity tab filter
- [x] Alert rows with threshold display, acknowledge system
- [x] Batch acknowledge all + individual

### Reports & Export View
- [x] 6 report templates, recent reports list
- [x] Custom Report Builder — type, basin, date range, parameters, format
- [x] Animated 6-step progress bar simulation
- [x] **Print button** — triggers `window.print()` with clean A4 layout

### WFD Status View *(NEW — previous session)*
- [x] 21 water bodies — 14 surface + 7 groundwater
- [x] Compliance overview banner with animated progress bar
- [x] Status distribution cards (High/Good/Moderate/Poor/Bad/At Risk)
- [x] WFD compliance donut chart (Chart.js)
- [x] **WFD Compliance Trend Chart** *(NEW — Enhancement 1)*:
  - 3 view modes: **Compliance %** (trajectory + AI forecast), **Status Distribution** (stacked bar), **WQI Trend** (per-basin line chart)
  - Forecast to 2027 WFD target
  - AI insight panel with projected compliance %
- [x] BQE legend bar (4 biological quality elements)
- [x] 14-column water body table — ID, name, basin, type, eco/chem status, WQI, BQE scores, 2022/2023/2024 compliance, trend, next review, threats, actions
- [x] Basin + status filter dropdowns
- [x] **INSPIRE GeoJSON Export** button *(NEW — Enhancement 3)*
- [x] Print button → `window.print()`
- [x] INSPIRE metadata footer

### AI Environmental Assistant
- [x] Floating glassmorphism panel, typing indicator
- [x] Keyword knowledge base (10 topics), station/alert/basin queries
- [x] Suggestion chips, bold formatting, "Ask HydroAI" from drawer

### Real-Time Simulation
- [x] 6-second interval random walk on all 21 station parameters
- [x] `value-updated` CSS flash animation (cyan glow)
- [x] Dynamic WQI recalculation every tick

---

## 🆕 Optional Enhancements — All Implemented

### Enhancement 1: WFD Compliance Trend Chart ✅
**Location:** WFD Status view, between status cards and BQE legend
- 3-mode chart switcher (Compliance % / Status Distribution / WQI Trend)
- Historical data 2010–2024 + AI forecast to 2027
- AI forecast panel with rate-of-improvement calculation
- Functions: `renderWFDTrendChart()`, `switchWFDTrendView()`

### Enhancement 2: Station Comparison Modal ✅
**Location:** Stations view → **Compare** button in the view header
- Auto-selects 4 online stations when none manually chosen; max 4 stations
- Modal with 4 tabs: Parameters table / Radar / Bar / WQI Timeline
- All tabs use Chart.js with station-specific colors
- No persistent toolbar — comparison is triggered on demand via header button
- Functions: `openCompareModal()`, `closeCompareModal()`, `renderCompareModal()`, `renderCmpRadar()`, `renderCmpBar()`, `renderCmpWQITimeline()`

### Enhancement 3: INSPIRE GeoJSON Export ✅
**Location:** WFD Status view → INSPIRE footer → "GeoJSON" button
- Exports 42 features: 21 monitoring station Points + 21 water body Polygons
- Full INSPIRE-compliant properties: `urn:x-inspire:object:id:MK.HydroVision.*` identifiers
- ISO 19115 metadata block in FeatureCollection root
- WFD BQE scores, compliance history, threat tags in properties
- Downloads as `.geojson` file via Blob + anchor trick
- Function: `exportGeoJSON()`

### Enhancement 4: @media print CSS ✅
**Location:** `css/design.css` — bottom of file
- Hides sidebar, topbar, buttons, AI panel, modals, canvas (except `.print-canvas`)
- Resets layout: removes sidebar margin, flat white backgrounds
- Print-friendly tables with collapsed borders and zebra rows
- A4 landscape orientation via `@page { size: A4 landscape; }`
- Page numbering via CSS counters
- Ctrl+P / Cmd+P keyboard shortcut triggers `printCurrentView()`
- Print button in Reports view and WFD Status view
- Function: `printCurrentView()` in `app.js`

### Enhancement 5: Table API Persistence ✅
**Location:** `js/api.js` (loaded last in index.html)
- **3 database tables** created and seeded:
  - `hv_stations` — 21 station records with full parameter data + operator notes
  - `hv_alerts` — 7 alert records with severity, threshold, acknowledged state
  - `hv_readings` — time-series readings log (grows on each sync cycle)
- **Auto-sync every 30 seconds:** pushes live readings for 3 random online stations
- **Alert acknowledge:** patched to also call `PATCH tables/hv_alerts/{id}` when acknowledged
- **API sync indicator dot** injected into topbar (idle grey → synced green → error red)
- Click the dot to see current sync status toast
- Graceful fallback: all API errors are caught, app continues with in-memory data
- Module: `HV_API` object with `loadStations()`, `loadAlerts()`, `saveStation()`, `acknowledgeAlert()`, `createAlert()`, `logReading()`, `getStationReadings()`, `startSync()`, `stopSync()`

---

## 📁 File Structure

```
index.html              Main SPA (8 views + compare modal + AI panel + drawer)
css/
  design.css            Core tokens, layout, sidebar, utilities, @media print
  landing.css           Hero canvas, feature cards, analytics preview, footer
  dashboard.css         KPI row, dash-grid, gauge, params-grid, health rings
  components.css        Map, monitoring, analytics, stations, alerts, reports,
                        WFD table, WFD trend chart, station compare modal
js/
  data.js               20 STATIONS, time-series, 7 ALERTS, AI KB, config arrays
  app.js                Splash, SPA router, realtime sim, sidebar, hero canvas,
                        search, countUp, Ctrl+K, Ctrl+P, printCurrentView()
  charts.js             WQI gauge, DO trend, BQE radar, eco doughnut,
                        metals bar, analytics time-series, sparklines
  map.js                Leaflet map, WFD basin polygons, pulsing markers, heatmap
  views.js              All 8 view renderers + WFD_WATER_BODIES (21 water bodies),
                        WFD trend chart, station comparison modal & charts,
                        GeoJSON export, drawer
  ai.js                 HydroAI chat, typing animation, keyword KB
  api.js                Table API persistence: HV_API module, sync, readings log
README.md               This file
```

---

## 🗃️ Database Tables (RESTful Table API)

| Table | Records | Purpose |
|-------|---------|---------|
| `hv_stations` | 21 | Station master data, WFD status, live parameters, operator notes |
| `hv_alerts` | 7 | Alert records with severity, thresholds, acknowledged state |
| `hv_readings` | Growing | Time-series readings log (pushed every 30s by api.js) |

---

## 🗺️ Navigation Paths

| View | Trigger | Key Function |
|------|---------|-------------|
| Landing | `showView('landing')` | `showLanding()` |
| Dashboard | `showView('dashboard')` | `renderDashboard()` |
| GIS Map | `showView('map')` | `initOrRefreshMap()` |
| Monitoring | `showView('monitoring')` | `renderMonitoring()` |
| Analytics | `showView('analytics')` | `renderAnalytics()` |
| Stations | `showView('stations')` | `renderStations()` |
| Alerts | `showView('alerts')` | `renderAlerts()` |
| Reports | `showView('reports')` | `renderReports()` |
| WFD Status | `showView('wfd')` | `renderWFDStatus()` |

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+K` / `Cmd+K` | Focus global search |
| `Ctrl+P` / `Cmd+P` | Print current view (clean A4 layout) |
| `Escape` | Close search dropdown / AI panel / Compare modal |

---

## 🔬 Scientific Standards

| Standard | Implementation |
|----------|---------------|
| WFD 2000/60/EC | 5-class status, BQE, compliance history, basin polygons, 2027 target tracking |
| INSPIRE 2007/2/EC | GeoJSON export with URN identifiers, ISO 19115 metadata, ETRS89-LAEA |
| EQS Directive 2013/39/EU | Metals bar chart vs limits (Fe, Mn, Zn, Cu, Pb, Cd, Cr, Ni) |
| Drinking Water Directive | NO₃ limit 25 mg/L threshold alerts |

---

## 🚀 Deployment

Static site — no build step. Hosted on GitHub Pages: https://creative-nik.github.io/hydrovision/

**Demo mode:** on static hosting there is no Table API backend, so `js/api.js` detects this on load
and runs with simulated in-browser data (the database sync is skipped). All stations, readings,
forecasts and alerts are demo data.

---

*HydroVision v3.0 · WFD 2000/60/EC · INSPIRE Directive · All optional enhancements complete*
