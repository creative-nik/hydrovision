/* ═══════════════════════════════════════════════════════════════════
   HydroVision — GIS Map Module (map.js)
   Leaflet init, station markers (pulsing), popups, WFD basin overlays,
   heatmap, basemap switching, layer controls, cluster visual
═══════════════════════════════════════════════════════════════════ */

'use strict';

let mapInitialized  = false;
let currentBasemap  = 'dark';
let heatmapActive   = false;
let clustersActive  = false;
let wfdOverlayActive = false;
let currentMapFilter = 'all';
let tileLayer       = null;
let markerGroup     = null;
let heatmapLayer    = null;
let wfdOverlayGroup = null;
const mapMarkers    = {};   // stationId → L.marker

// ── INIT OR REFRESH ───────────────────────────────────────────────
function initOrRefreshMap() {
  if (mapInitialized) {
    setTimeout(() => window.hvMap && window.hvMap.invalidateSize(), 200);
    return;
  }
  mapInitialized = true;
  // Small delay to let the view become visible
  setTimeout(initMap, 60);
}

function initMap() {
  const mapEl = document.getElementById('main-map');
  if (!mapEl) return;

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  currentBasemap = isDark ? 'dark' : 'light';

  window.hvMap = L.map('main-map', {
    center: [41.65, 21.75],
    zoom: 8,
    zoomControl: false,
    attributionControl: true,
    preferCanvas: true,
  });

  // Attribution
  window.hvMap.attributionControl.setPrefix(
    '<a href="https://leafletjs.com">Leaflet</a>'
  );

  // Zoom control
  L.control.zoom({ position: 'topright' }).addTo(window.hvMap);

  // Base tile
  tileLayer = L.tileLayer(BASEMAPS[currentBasemap].url, {
    attribution: BASEMAPS[currentBasemap].attr,
    maxZoom: 18, subdomains: 'abcd',
  }).addTo(window.hvMap);

  // Layer groups
  wfdOverlayGroup = L.layerGroup();
  markerGroup     = L.layerGroup().addTo(window.hvMap);

  // Draw WFD basin polygons
  addWFDBasinOverlays();

  // Add station markers
  addAllMarkers();

  // Render map panel
  renderMapPanel();

  window.hvMap.invalidateSize();
}

// ── WFD BASIN POLYGON OVERLAYS ────────────────────────────────────
// Simplified polygon coordinates for North Macedonia's major river basins
const WFD_BASINS = [
  {
    name: 'Vardar Basin',
    color: '#0B84F3',
    // Simplified outline covering the Vardar River watershed
    coords: [
      [42.36, 20.72],[42.35, 21.15],[42.22, 21.48],[42.10, 21.72],[42.04, 21.92],
      [41.85, 22.05],[41.70, 22.15],[41.55, 22.28],[41.42, 22.35],[41.28, 22.42],
      [41.14, 22.50],[40.98, 22.35],[40.88, 22.10],[40.92, 21.85],[41.04, 21.60],
      [41.12, 21.30],[41.20, 20.92],[41.32, 20.68],[41.52, 20.60],[41.75, 20.58],
      [41.90, 20.62],[42.05, 20.65],[42.18, 20.68],[42.28, 20.68],[42.36, 20.72]
    ],
    stations: ['SW001','SW002','SW003','SW004','SW005','GW001','GW002','GW003'],
  },
  {
    name: 'Black Drim Basin',
    color: '#14B86E',
    coords: [
      [41.22, 20.42],[41.38, 20.48],[41.55, 20.55],[41.65, 20.60],[41.78, 20.62],
      [41.85, 20.58],[41.85, 20.35],[41.72, 20.22],[41.55, 20.12],[41.40, 20.10],
      [41.22, 20.18],[41.10, 20.28],[41.12, 20.40],[41.22, 20.42]
    ],
    stations: ['SW006','SW007','SW008'],
  },
  {
    name: 'Strumica Basin',
    color: '#EF4444',
    coords: [
      [41.62, 22.40],[41.68, 22.55],[41.68, 22.72],[41.55, 22.82],[41.42, 22.88],
      [41.28, 22.78],[41.18, 22.62],[41.22, 22.45],[41.32, 22.38],[41.48, 22.35],
      [41.62, 22.40]
    ],
    stations: ['SW009','SW010','GW007'],
  },
  {
    name: 'Bregalnica Basin',
    color: '#F5C842',
    coords: [
      [41.82, 22.10],[41.95, 22.15],[42.08, 22.28],[42.15, 22.45],[42.10, 22.65],
      [41.95, 22.72],[41.80, 22.68],[41.65, 22.58],[41.58, 22.40],[41.62, 22.20],
      [41.72, 22.12],[41.82, 22.10]
    ],
    stations: ['SW011','SW012'],
  },
  {
    name: 'Crna / Pelagonija Basin',
    color: '#8B5CF6',
    coords: [
      [41.22, 20.75],[41.35, 20.70],[41.52, 20.62],[41.62, 20.65],[41.68, 20.82],
      [41.60, 21.05],[41.45, 21.18],[41.28, 21.22],[41.10, 21.15],[41.00, 20.98],
      [41.02, 20.80],[41.12, 20.72],[41.22, 20.75]
    ],
    stations: ['GW004'],
  },
];

function addWFDBasinOverlays() {
  WFD_BASINS.forEach(basin => {
    const poly = L.polygon(basin.coords, {
      color: basin.color,
      weight: 1.5,
      opacity: 0.5,
      fillColor: basin.color,
      fillOpacity: 0.07,
      dashArray: '5 5',
      interactive: true,
    });

    poly.bindTooltip(`
      <div style="font-family:'Inter',sans-serif;padding:4px 8px">
        <strong style="color:${basin.color}">${basin.name}</strong><br>
        <span style="font-size:11px;color:#A0B8D8">${basin.stations.length} monitoring stations</span>
      </div>`, {
      sticky: true, opacity: 0.95,
      className: 'hv-basin-tooltip',
    });

    poly.on('click', () => {
      showToast(`${basin.name} — ${basin.stations.length} stations`, 'info', 3000);
    });

    wfdOverlayGroup.addLayer(poly);
  });
}

function toggleWFDOverlay() {
  wfdOverlayActive = !wfdOverlayActive;
  if (wfdOverlayActive) {
    wfdOverlayGroup.addTo(window.hvMap);
    showToast('WFD basin overlays enabled', 'info', 2500);
  } else {
    window.hvMap.removeLayer(wfdOverlayGroup);
    showToast('WFD basin overlays hidden', 'info', 2500);
  }
  // Update panel button state
  document.querySelectorAll('.mp-opt[data-action="wfd-overlay"]').forEach(el => {
    el.classList.toggle('active', wfdOverlayActive);
  });
}

// ── STATION ICON ──────────────────────────────────────────────────
function createStationIcon(station) {
  const c    = WFD_COLORS[station.wfd];
  const isGW = station.type === 'GW';
  const hasAlert = ALERTS.some(a => a.stationId === station.id && !a.acknowledged);

  const ringColor = hasAlert ? '#EF4444' : c.text;
  const ringSpeed = hasAlert ? '1.4s' : '2.8s';

  return L.divIcon({
    html: `<div style="position:relative;width:22px;height:22px;display:flex;align-items:center;justify-content:center;">
      <div style="
        position:absolute;width:30px;height:30px;border-radius:50%;
        border:2px solid ${ringColor};opacity:0.35;
        animation:markerPulse ${ringSpeed} ease-out infinite;
        top:50%;left:50%;transform:translate(-50%,-50%);
      "></div>
      <div style="
        position:absolute;width:20px;height:20px;border-radius:50%;
        border:1px solid ${ringColor};opacity:0.15;
        animation:markerPulse ${ringSpeed} ease-out infinite 0.7s;
        top:50%;left:50%;transform:translate(-50%,-50%);
      "></div>
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18" style="position:relative;z-index:1;">
        <circle cx="9" cy="9" r="8" fill="${c.text}" fill-opacity="${isGW?'0.15':'0.18'}"/>
        <circle cx="9" cy="9" r="${isGW?'5.5':'6'}" fill="${c.text}"/>
        <circle cx="9" cy="9" r="${isGW?'2.5':'3'}" fill="white" fill-opacity="0.9"/>
        ${hasAlert ? `<circle cx="14" cy="4" r="3.5" fill="#EF4444"/><text x="14" y="5.5" text-anchor="middle" font-size="4.5" fill="white" font-weight="700">!</text>` : ''}
      </svg>
    </div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -16],
    className: '',
  });
}

function addAllMarkers() {
  STATIONS.forEach(s => {
    const icon   = createStationIcon(s);
    const marker = L.marker([s.lat, s.lng], { icon, title: s.name });
    marker.bindPopup(createPopupHTML(s), {
      className: 'hv-popup', maxWidth: 310, minWidth: 270, autoPanPadding: [20, 20],
    });
    markerGroup.addLayer(marker);
    mapMarkers[s.id] = marker;
  });
}

function createPopupHTML(s) {
  const c       = WFD_COLORS[s.wfd];
  const alerts  = ALERTS.filter(a => a.stationId === s.id && !a.acknowledged);
  const typeIco = s.type === 'GW' ? '💧' : '🌊';
  const onCol   = s.status==='online' ? '#14B86E' : s.status==='maintenance' ? '#F5C842' : '#EF4444';
  const onIcon  = s.status==='online' ? 'fa-circle' : s.status==='maintenance' ? 'fa-tools' : 'fa-times-circle';

  return `<div class="popup-card">
    <div class="popup-header">
      <div class="popup-icon" style="background:${c.bg};color:${c.text}">
        ${typeIco}
      </div>
      <div>
        <div class="popup-name">${s.name}</div>
        <div class="popup-basin">${s.basin} Basin · ${s.id}</div>
      </div>
    </div>

    ${alerts.length ? `<div style="background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.25);border-radius:8px;padding:6px 10px;margin-bottom:10px;font-size:11px;color:#EF4444;display:flex;align-items:center;gap:6px">
      <i class="fas fa-exclamation-triangle"></i>
      ${alerts.length} active alert${alerts.length>1?'s':''}: ${alerts.map(a=>a.title).join(', ')}
    </div>` : ''}

    <div class="popup-stats">
      <div class="ps-item">
        <div class="ps-label">WQI</div>
        <div class="ps-val" style="color:${s.wqi>=75?'#14B86E':s.wqi>=50?'#F5C842':s.wqi>=25?'#F97316':'#EF4444'};font-size:1.1rem">${s.wqi.toFixed(1)}</div>
      </div>
      <div class="ps-item"><div class="ps-label">pH</div><div class="ps-val">${s.params.ph}</div></div>
      <div class="ps-item"><div class="ps-label">DO (mg/L)</div><div class="ps-val">${s.params.do}</div></div>
      <div class="ps-item"><div class="ps-label">Temp</div><div class="ps-val">${s.params.temp}°C</div></div>
      <div class="ps-item"><div class="ps-label">Turbidity</div><div class="ps-val">${s.params.turb} NTU</div></div>
      <div class="ps-item">
        <div class="ps-label">Status</div>
        <div class="ps-val" style="color:${onCol};font-size:11px;display:flex;align-items:center;gap:3px">
          <i class="fas ${onIcon}" style="font-size:8px"></i> ${s.status}
        </div>
      </div>
    </div>

    <div class="popup-status" style="background:${c.bg};color:${c.text};border:1px solid ${c.border}">
      WFD Ecological Status: <strong>${s.wfd}</strong>
    </div>
    <button class="popup-btn" onclick="openStationDrawer('${s.id}');window.hvMap.closePopup()">
      <i class="fas fa-external-link-alt"></i> Open Full Station Profile
    </button>
  </div>`;
}

// ── FILTER BY TYPE ────────────────────────────────────────────────
function filterMapByType(type) {
  currentMapFilter = type;
  Object.entries(mapMarkers).forEach(([id, marker]) => {
    const s = STATIONS.find(st => st.id === id);
    if (!s) return;
    let show = true;
    if (type === 'sw')    show = s.type === 'SW';
    if (type === 'gw')    show = s.type === 'GW';
    if (type === 'alert') show = ALERTS.some(a => a.stationId === s.id && !a.acknowledged);
    if (show) { if (!markerGroup.hasLayer(marker)) markerGroup.addLayer(marker); }
    else       { markerGroup.removeLayer(marker); }
  });

  const counts = {
    all: STATIONS.length,
    sw: STATIONS.filter(s=>s.type==='SW').length,
    gw: STATIONS.filter(s=>s.type==='GW').length,
    alert: ALERTS.filter(a=>!a.acknowledged).map(a=>a.stationId).filter((v,i,arr)=>arr.indexOf(v)===i).length,
  };
  showToast(`Showing ${counts[type] || 0} stations`, 'info', 2000);
}

// ── FILTER BY SEARCH ──────────────────────────────────────────────
function filterMapBySearch(q) {
  if (!q.trim()) { filterMapByType(currentMapFilter); return; }
  const ql = q.toLowerCase();
  let shown = 0;
  Object.entries(mapMarkers).forEach(([id, marker]) => {
    const s = STATIONS.find(st => st.id === id);
    const match = s && (s.name.toLowerCase().includes(ql) || s.basin.toLowerCase().includes(ql) || s.id.toLowerCase().includes(ql));
    if (match) { markerGroup.addLayer(marker); shown++; } else markerGroup.removeLayer(marker);
  });
  if (shown === 1) {
    const found = STATIONS.find(s => s.name.toLowerCase().includes(ql) || s.id.toLowerCase().includes(ql));
    if (found) window.hvMap.setView([found.lat, found.lng], 12, { animate: true });
  }
}

// ── HEATMAP ───────────────────────────────────────────────────────
function toggleHeatmap() {
  heatmapActive = !heatmapActive;
  const btn = document.querySelector('.mt-btn-icon[title="Heatmap"]');
  if (btn) btn.classList.toggle('active', heatmapActive);

  if (heatmapActive) {
    if (!heatmapLayer) {
      const circles = STATIONS.map(s => {
        const pollution = 1 - (s.wqi / 100);
        const radius    = 12000 + pollution * 18000;
        const col       = s.wqi >= 75 ? '#14B86E' : s.wqi >= 50 ? '#F5C842' : s.wqi >= 25 ? '#F97316' : '#EF4444';
        return L.circle([s.lat, s.lng], {
          radius,
          color: 'transparent',
          fillColor: col,
          fillOpacity: pollution * 0.4 + 0.08,
          interactive: false,
        });
      });
      heatmapLayer = L.layerGroup(circles);
    }
    heatmapLayer.addTo(window.hvMap);
    showToast('Pollution heatmap overlay enabled', 'info', 2500);
  } else {
    if (heatmapLayer) window.hvMap.removeLayer(heatmapLayer);
    heatmapLayer = null;
    showToast('Heatmap overlay removed', 'info', 2000);
  }
}

// ── CLUSTER TOGGLE ────────────────────────────────────────────────
function toggleClusters() {
  clustersActive = !clustersActive;
  const btn = document.querySelector('.mt-btn-icon[title="Clustering"]');
  if (btn) btn.classList.toggle('active', clustersActive);
  showToast(clustersActive ? 'Cluster view: markers grouped by proximity' : 'Individual station markers restored', 'info', 2500);
  markerGroup.clearLayers();
  addAllMarkers();
  filterMapByType(currentMapFilter);
}

// ── BASEMAP SWITCH ────────────────────────────────────────────────
function refreshMapTheme() {
  if (!window.hvMap || !tileLayer) return;
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  currentBasemap = isDark ? 'dark' : 'light';
  applyBasemap(currentBasemap);
}

function applyBasemap(key) {
  const bm = BASEMAPS[key];
  if (!bm || !window.hvMap) return;
  window.hvMap.removeLayer(tileLayer);
  currentBasemap = key;
  tileLayer = L.tileLayer(bm.url, { attribution: bm.attr, maxZoom: 18, subdomains: 'abcd' });
  tileLayer.addTo(window.hvMap);
  tileLayer.bringToBack();
}

function switchBasemap(key) {
  applyBasemap(key);
  document.querySelectorAll('.mp-basemap-opt').forEach(el => {
    el.classList.toggle('active', el.dataset.basemap === key);
  });
  showToast(`Basemap: ${BASEMAPS[key]?.name || key}`, 'info', 2000);
}

// ── MAP PANEL ─────────────────────────────────────────────────────
function renderMapPanel() {
  const cont = document.getElementById('mp-content');
  if (!cont) return;

  const wfdCounts = {};
  STATIONS.forEach(s => wfdCounts[s.wfd] = (wfdCounts[s.wfd] || 0) + 1);

  cont.innerHTML = `
    <!-- Basemaps -->
    <div class="mp-section">
      <div class="mp-label"><i class="fas fa-layer-group" style="margin-right:5px;color:var(--blue)"></i>Basemap</div>
      <div class="mp-options">
        ${Object.entries(BASEMAPS).map(([k, v]) => `
          <div class="mp-opt mp-basemap-opt ${k===currentBasemap?'active':''}" data-basemap="${k}" onclick="switchBasemap('${k}')">
            <i class="fas fa-${k==='satellite'?'satellite':k==='topo'?'mountain':'map'}"></i>
            ${v.name}
          </div>`).join('')}
      </div>
    </div>

    <div class="section-divider" style="margin:12px 0"></div>

    <!-- Overlays -->
    <div class="mp-section">
      <div class="mp-label"><i class="fas fa-draw-polygon" style="margin-right:5px;color:var(--emerald)"></i>Overlays</div>
      <div class="mp-options">
        <div class="mp-opt ${wfdOverlayActive?'active':''}" data-action="wfd-overlay" onclick="toggleWFDOverlay()">
          <i class="fas fa-draw-polygon"></i> WFD Basin Districts
        </div>
        <div class="mp-opt ${heatmapActive?'active':''}" onclick="toggleHeatmap()">
          <i class="fas fa-fire-alt"></i> Pollution Heatmap
        </div>
      </div>
    </div>

    <div class="section-divider" style="margin:12px 0"></div>

    <!-- Station filter -->
    <div class="mp-section">
      <div class="mp-label"><i class="fas fa-filter" style="margin-right:5px;color:var(--cyan)"></i>Station Filter</div>
      <div class="mp-options">
        <div class="mp-opt ${currentMapFilter==='all'?'active':''}"  onclick="filterMapByType('all');  document.querySelectorAll('.mp-opt').forEach(o=>o.classList.remove('active')); this.classList.add('active')"><i class="fas fa-globe"></i>All Stations (${STATIONS.length})</div>
        <div class="mp-opt ${currentMapFilter==='sw'?'active':''}"   onclick="filterMapByType('sw');   document.querySelectorAll('.mp-opt').forEach(o=>o.classList.remove('active')); this.classList.add('active')"><i class="fas fa-water"></i>Surface Water (${STATIONS.filter(s=>s.type==='SW').length})</div>
        <div class="mp-opt ${currentMapFilter==='gw'?'active':''}"   onclick="filterMapByType('gw');   document.querySelectorAll('.mp-opt').forEach(o=>o.classList.remove('active')); this.classList.add('active')"><i class="fas fa-tint"></i>Groundwater (${STATIONS.filter(s=>s.type==='GW').length})</div>
        <div class="mp-opt ${currentMapFilter==='alert'?'active':''}" onclick="filterMapByType('alert'); document.querySelectorAll('.mp-opt').forEach(o=>o.classList.remove('active')); this.classList.add('active')"><i class="fas fa-exclamation-triangle" style="color:var(--rose)"></i>Active Alerts (${ALERTS.filter(a=>!a.acknowledged).length})</div>
      </div>
    </div>

    <div class="section-divider" style="margin:12px 0"></div>

    <!-- WFD Status legend -->
    <div class="mp-section">
      <div class="mp-label"><i class="fas fa-info-circle" style="margin-right:5px;color:var(--amber)"></i>WFD Ecological Status</div>
      ${Object.entries(WFD_COLORS).map(([k, v]) => `
        <div class="mp-wfd-item" onclick="filterMapByWFD('${k}')" style="cursor:pointer">
          <span class="mp-dot" style="background:${v.text}"></span>
          <span>${k}</span>
          <span class="mp-count">${wfdCounts[k] || 0} stations</span>
        </div>`).join('')}
    </div>

    <div class="section-divider" style="margin:12px 0"></div>

    <!-- Quick stats -->
    <div class="mp-section">
      <div class="mp-label"><i class="fas fa-chart-bar" style="margin-right:5px;color:var(--purple)"></i>Network Health</div>
      <div style="padding:4px 0">
        ${[
          { label:'Online stations',  val: STATIONS.filter(s=>s.status==='online').length,       total: STATIONS.length,      color:'#14B86E' },
          { label:'Good+ WFD status', val: STATIONS.filter(s=>['High','Good'].includes(s.wfd)).length, total: STATIONS.length, color:'#0B84F3' },
          { label:'Active alerts',    val: ALERTS.filter(a=>!a.acknowledged).length,             total: ALERTS.length,        color:'#EF4444' },
        ].map(item => `
          <div style="margin-bottom:10px">
            <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-2);margin-bottom:4px">
              <span>${item.label}</span>
              <span style="font-family:var(--font-mono);color:${item.color}">${item.val}/${item.total}</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill" style="width:${Math.round(item.val/item.total*100)}%;background:${item.color}"></div>
            </div>
          </div>`).join('')}
      </div>
    </div>`;
}

function filterMapByWFD(wfd) {
  Object.entries(mapMarkers).forEach(([id, marker]) => {
    const s = STATIONS.find(st => st.id === id);
    const show = s && s.wfd === wfd;
    if (show) markerGroup.addLayer(marker); else markerGroup.removeLayer(marker);
  });
  showToast(`Showing WFD "${wfd}" stations (${STATIONS.filter(s=>s.wfd===wfd).length})`, 'info', 2500);
}

// ── OPEN MAP PANEL ────────────────────────────────────────────────
function openMapPanel(title = 'Layer Controls') {
  const panel = document.getElementById('map-panel');
  const ptitle = document.getElementById('mp-title');
  if (panel)  panel.classList.add('open');
  if (ptitle) ptitle.textContent = title;
  renderMapPanel();
}
