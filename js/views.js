/* ═══════════════════════════════════════════════════════════════════
   HydroVision — View Renderers (views.js)
   renderDashboard, renderMonitoring, renderAnalytics,
   renderStations, renderAlerts, renderReports, renderWFDStatus,
   renderDrawerContent — with real-time value updates
═══════════════════════════════════════════════════════════════════ */

'use strict';

let stationsFiltered = [...STATIONS];
let stationSortField = 'name';
let stationSortDir   = 'asc';
let stationSearchQuery = '';

// ══════════════════════════════════════════════════════════════════
//  DASHBOARD
// ══════════════════════════════════════════════════════════════════
function renderDashboard() {
  renderKPIRow();
  renderParamsGrid();
  renderAlertsFeed();
  renderHealthRings();
  renderActivityTable();
  setTimeout(() => {
    renderGauge('gauge-canvas', calcAvgWQI());
    renderDOChart('do-chart', '7d');
    renderRadarChart('radar-chart');
    renderEcoChart('eco-chart');
    renderMetalsChart('metals-chart');
    updateGaugeCenter(calcAvgWQI());
  }, 80);
}

function calcAvgWQI() {
  return +(STATIONS.reduce((a, s) => a + s.wqi, 0) / STATIONS.length).toFixed(1);
}

function updateGaugeCenter(wqi) {
  const gv = document.getElementById('gauge-val');
  if (gv) gv.textContent = wqi;
  const badge = document.querySelector('#wqi-card .card-badge');
  if (badge) {
    const cls = wqi>=75?'good':wqi>=50?'moderate':wqi>=25?'poor':'bad';
    badge.className = `card-badge ${cls}`;
    badge.textContent = wqi>=75?'Good':wqi>=50?'Moderate':wqi>=25?'Poor':'Bad';
  }
}

function renderKPIRow() {
  const row = document.getElementById('kpi-row');
  if (!row) return;
  const spark = (base, v) => Array.from({length:10}, (_, i) =>
    +(base + Math.sin(i * 0.9) * v + (Math.random()-0.5)*v*0.6).toFixed(1)
  );
  const online = STATIONS.filter(s => s.status==='online').length;
  const wqi    = calcAvgWQI();
  const kpis = [
    { icon:'fas fa-broadcast-tower', label:'Active Stations', value: online.toLocaleString(), sub:`of ${STATIONS.length} total`, trend:'+2.4%', dir:'up',     color:'blue',    sparkBase: online, sparkV: 40  },
    { icon:'fas fa-tachometer-alt',  label:'Avg. WQI Score',  value: wqi,                     sub:'Network average',            trend:'+1.2',  dir:'up',     color:'emerald', sparkBase: wqi,    sparkV: 2.5 },
    { icon:'fas fa-bell',            label:'Active Alerts',   value: ALERTS.filter(a=>!a.acknowledged).length, sub:`${ALERTS.filter(a=>a.severity==='critical'&&!a.acknowledged).length} critical`, trend:`+${ALERTS.filter(a=>a.severity==='critical').length}`, dir:'down', color:'rose', sparkBase: 5, sparkV: 2 },
    { icon:'fas fa-water',           label:'Water Bodies',    value: '412',                   sub:'WFD monitored',              trend:'0',     dir:'neutral', color:'cyan',    sparkBase: 412,    sparkV: 5   },
    { icon:'fas fa-flask',           label:'Samples Today',   value: '18,943',                sub:'Real-time feeds',            trend:'+8.1%', dir:'up',     color:'amber',   sparkBase: 18000,  sparkV: 600 },
  ];

  row.innerHTML = kpis.map((k, i) => `
    <div class="kpi-card kpi-${k.color}" data-tooltip="${k.label}: ${k.value}">
      <div class="kpi-top">
        <div class="kpi-icon"><i class="${k.icon}"></i></div>
        <div class="kpi-trend ${k.dir}">
          ${k.dir==='up'?'↑':k.dir==='down'?'↓':'—'} ${k.trend}
        </div>
      </div>
      <div class="kpi-value">${k.value}</div>
      <div class="kpi-label">${k.label}</div>
      <div class="kpi-sub" style="font-size:10px;color:var(--text-4);margin-top:2px">${k.sub}</div>
      <div class="kpi-sparkline"><canvas id="spark-${i}"></canvas></div>
    </div>`).join('');

  const sparkColors = { blue:'#0B84F3', cyan:'#00C2FF', emerald:'#14B86E', amber:'#F5C842', rose:'#F43F5E' };
  setTimeout(() => {
    kpis.forEach((k, i) => renderSparkline(`spark-${i}`, spark(k.sparkBase, k.sparkV), sparkColors[k.color]));
  }, 120);
}

function renderParamsGrid() {
  const grid = document.getElementById('params-grid');
  if (!grid) return;
  const s = STATIONS[0]; // Vrutok
  grid.innerHTML = PARAM_DEFS.map(p => {
    const val    = s.params[p.key] != null ? s.params[p.key] : 'N/A';
    const status = typeof val === 'number' ? getParamStatus(p.key, val) : 'good';
    const pct    = typeof val === 'number' ? Math.min(100, (val / p.barMax) * 100) : 0;
    const barCol = { good:'#14B86E', moderate:'#F5C842', bad:'#EF4444' }[status] || '#14B86E';
    const delta  = (Math.random() - 0.5 > 0 ? '+' : '') + (Math.random()*0.1).toFixed(2);
    return `<div class="param-card">
      <div class="pc-name">${p.label}</div>
      <div class="pc-val" data-param="${p.key}">${val}<span class="pc-unit">${p.unit}</span></div>
      <div class="pc-bar"><div class="pc-fill" style="width:${pct}%;background:${barCol}"></div></div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:2px">
        <div class="pc-status ${status}">${status.charAt(0).toUpperCase()+status.slice(1)}</div>
        <span style="font-family:var(--font-mono);font-size:0.58rem;color:${delta.startsWith('+')?'#14B86E':'#F43F5E'}">${delta}</span>
      </div>
    </div>`;
  }).join('');
}

function renderAlertsFeed() {
  const feed = document.getElementById('alerts-feed');
  if (!feed) return;
  const active = ALERTS.filter(a => !a.acknowledged).slice(0, 5);
  if (!active.length) {
    feed.innerHTML = `<div class="empty-state" style="padding:20px"><i class="fas fa-check-circle" style="color:var(--emerald);font-size:1.5rem"></i><p style="font-size:0.78rem;margin-top:6px">No active alerts</p></div>`;
    return;
  }
  feed.innerHTML = active.map(a => {
    const c = ALERT_COLORS[a.severity];
    const t = new Date(a.time).toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit' });
    return `<div class="af-item" onclick="showView('alerts')">
      <div class="af-dot ${a.severity}"></div>
      <div class="af-text">
        <div class="af-title">${a.title}</div>
        <div class="af-station">${a.station} · <span style="font-family:var(--font-mono);color:${c.text}">${a.measured}</span></div>
      </div>
      <div class="af-time">${t}</div>
    </div>`;
  }).join('');
}

function renderHealthRings() {
  const wrap = document.getElementById('health-rings');
  if (!wrap) return;
  const r = 17, circ = 2 * Math.PI * r;
  wrap.innerHTML = HEALTH_DATA.map(h => {
    const offset = circ * (1 - h.pct / 100);
    return `<div class="hr-item">
      <div class="hr-ring-wrap">
        <svg width="44" height="44" viewBox="0 0 44 44">
          <circle class="hr-bg" cx="22" cy="22" r="${r}"/>
          <circle class="hr-fill" cx="22" cy="22" r="${r}"
            stroke="${h.color}" stroke-dasharray="${circ.toFixed(2)}"
            stroke-dashoffset="${circ.toFixed(2)}"
            style="transition:stroke-dashoffset 1.4s cubic-bezier(0.4,0,0.2,1)"
            data-offset="${offset.toFixed(2)}"/>
        </svg>
        <div class="hr-pct">${h.pct}%</div>
      </div>
      <div class="hr-info">
        <div class="hr-name">${h.name}</div>
        <div class="hr-sub">${h.stations} stations</div>
      </div>
    </div>`;
  }).join('');

  // Animate rings after paint
  setTimeout(() => {
    wrap.querySelectorAll('.hr-fill').forEach(el => {
      el.style.strokeDashoffset = el.dataset.offset;
    });
  }, 150);
}

function renderActivityTable() {
  const wrap = document.getElementById('activity-table');
  if (!wrap) return;
  const statusBadge = (s) => {
    const c = WFD_COLORS[s] || WFD_COLORS['Good'];
    return `<span style="background:${c.bg};color:${c.text};border:1px solid ${c.border};font-size:0.6rem;font-weight:700;padding:2px 7px;border-radius:6px;text-transform:uppercase;letter-spacing:0.04em">${s}</span>`;
  };
  wrap.innerHTML = `<table class="at-table">
    <thead><tr>
      <th>Time</th><th>Station</th><th>Parameter</th>
      <th>Value</th><th>WFD</th>
    </tr></thead>
    <tbody>${ACTIVITY_LOG.map(a => `
      <tr>
        <td class="at-mono" style="color:var(--text-4)">${a.time}</td>
        <td style="color:var(--text);font-weight:500">${a.station}</td>
        <td style="color:var(--text-2)">${a.param}</td>
        <td class="at-mono" style="font-weight:600">${a.val}</td>
        <td>${statusBadge(a.status)}</td>
      </tr>`).join('')}
    </tbody>
  </table>`;
}

// ══════════════════════════════════════════════════════════════════
//  MONITORING VIEW
// ══════════════════════════════════════════════════════════════════
function renderMonitoring() {
  const cont = document.getElementById('monitoring-content');
  if (!cont) return;
  const online = STATIONS.filter(s => s.status==='online').length;
  const offline = STATIONS.filter(s => s.status==='offline').length;
  const maint  = STATIONS.filter(s => s.status==='maintenance').length;

  cont.innerHTML = `
    <!-- Network status banner -->
    <div style="display:flex;gap:12px;margin-bottom:24px;flex-wrap:wrap">
      <div class="als-card" style="flex:1;min-width:160px">
        <div class="als-icon" style="background:rgba(20,184,110,0.15);color:#14B86E"><i class="fas fa-wifi"></i></div>
        <div><div class="als-num" style="color:#14B86E">${online}</div><div class="als-label">Online</div></div>
      </div>
      <div class="als-card" style="flex:1;min-width:160px">
        <div class="als-icon" style="background:rgba(239,68,68,0.15);color:#EF4444"><i class="fas fa-wifi-slash"></i></div>
        <div><div class="als-num" style="color:#EF4444">${offline}</div><div class="als-label">Offline</div></div>
      </div>
      <div class="als-card" style="flex:1;min-width:160px">
        <div class="als-icon" style="background:rgba(245,200,66,0.15);color:#F5C842"><i class="fas fa-tools"></i></div>
        <div><div class="als-num" style="color:#F5C842">${maint}</div><div class="als-label">Maintenance</div></div>
      </div>
      <div class="als-card" style="flex:1;min-width:160px">
        <div class="als-icon" style="background:rgba(11,132,243,0.15);color:#0B84F3"><i class="fas fa-database"></i></div>
        <div><div class="als-num" style="color:#0B84F3">${STATIONS.length}</div><div class="als-label">Total</div></div>
      </div>
    </div>

    <!-- Station cards -->
    <div style="margin-bottom:16px;display:flex;align-items:center;justify-content:space-between">
      <h3 style="font-family:var(--font-display);font-size:0.95rem;font-weight:700;color:var(--text)">
        <i class="fas fa-satellite-dish" style="color:var(--blue);margin-right:8px"></i>Station Network Feed
        <span class="live-badge" style="margin-left:10px"><span class="pulse-dot small" style="background:var(--emerald)"></span>LIVE</span>
      </h3>
      <div style="display:flex;gap:8px">
        <button class="tab-btn active" onclick="filterMonitoringType(this,'all')">All</button>
        <button class="tab-btn" onclick="filterMonitoringType(this,'SW')">Surface Water</button>
        <button class="tab-btn" onclick="filterMonitoringType(this,'GW')">Groundwater</button>
      </div>
    </div>
    <div class="monitoring-grid" id="monitoring-grid">
      ${STATIONS.map(s => renderMonitorCard(s)).join('')}
    </div>

    <!-- Full table -->
    <div style="margin-top:32px">
      <h3 style="font-family:var(--font-display);font-size:0.95rem;font-weight:700;color:var(--text);margin-bottom:16px">
        <i class="fas fa-table" style="color:var(--blue);margin-right:8px"></i>Complete Sensor Readings
      </h3>
      <div class="sensor-feed-wrap">
        <table class="sensor-table">
          <thead><tr>
            <th>ID</th><th>Name</th><th>Basin</th><th>Type</th>
            <th>pH</th><th>DO</th><th>Turb.</th><th>Temp</th><th>Cond.</th>
            <th>NH₄</th><th>NO₃</th><th>WFD</th>
          </tr></thead>
          <tbody>
            ${STATIONS.map(s => {
              const c = WFD_COLORS[s.wfd];
              const onCol = s.status==='online' ? '#14B86E' : s.status==='maintenance' ? '#F5C842' : '#EF4444';
              return `<tr onclick="openStationDrawer('${s.id}')" style="cursor:pointer">
                <td style="font-family:var(--font-mono);font-size:0.68rem;color:var(--text-4)">${s.id}</td>
                <td style="font-weight:600;color:var(--text)">
                  <span style="width:6px;height:6px;border-radius:50%;background:${onCol};display:inline-block;margin-right:6px"></span>${s.name}
                </td>
                <td>${s.basin}</td>
                <td style="font-size:0.7rem"><span style="padding:2px 7px;border-radius:5px;background:${s.type==='SW'?'rgba(11,132,243,0.12)':'rgba(0,194,255,0.12)'};color:${s.type==='SW'?'#0B84F3':'#00C2FF'}">${s.type}</span></td>
                <td class="at-mono">${s.params.ph}</td>
                <td class="at-mono" style="color:${s.params.do<4?'#EF4444':s.params.do<6?'#F97316':s.params.do<8?'#F5C842':'#14B86E'}">${s.params.do}</td>
                <td class="at-mono" style="color:${s.params.turb>10?'#EF4444':s.params.turb>5?'#F5C842':'#14B86E'}">${s.params.turb}</td>
                <td class="at-mono">${s.params.temp}°</td>
                <td class="at-mono">${s.params.cond}</td>
                <td class="at-mono" style="color:${s.params.nh4>1?'#EF4444':s.params.nh4>0.5?'#F97316':'inherit'}">${s.params.nh4}</td>
                <td class="at-mono" style="color:${s.params.no3>25?'#EF4444':s.params.no3>10?'#F97316':s.params.no3>5?'#F5C842':'inherit'}">${s.params.no3}</td>
                <td><span style="background:${c.bg};color:${c.text};border:1px solid ${c.border};font-size:0.6rem;font-weight:700;padding:2px 7px;border-radius:5px;text-transform:uppercase;letter-spacing:0.04em">${s.wfd}</span></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
}

function filterMonitoringType(btn, type) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  const grid = document.getElementById('monitoring-grid');
  if (!grid) return;
  const filtered = type === 'all' ? STATIONS : STATIONS.filter(s => s.type === type);
  grid.innerHTML = filtered.map(s => renderMonitorCard(s)).join('');
}

function renderMonitorCard(s) {
  const c       = WFD_COLORS[s.wfd];
  const onColor = s.status==='online' ? '#14B86E' : s.status==='maintenance' ? '#F5C842' : '#EF4444';
  const hasAlert = ALERTS.some(a => a.stationId===s.id && !a.acknowledged);
  return `<div class="monitor-card status-${s.wfd.toLowerCase()}" onclick="openStationDrawer('${s.id}')" style="cursor:pointer">
    ${hasAlert ? `<div style="position:absolute;top:12px;right:12px;width:10px;height:10px;border-radius:50%;background:#EF4444;animation:pulse-anim 1.5s infinite;box-shadow:0 0 8px rgba(239,68,68,0.6)"></div>` : ''}
    <div class="mc-top">
      <div>
        <div class="mc-name">${s.name}</div>
        <div class="mc-basin">${s.basin} · ${s.type==='GW'?'💧 Groundwater':'🌊 Surface Water'}</div>
      </div>
      <span class="mc-status-pill" style="background:${c.bg};color:${c.text};border:1px solid ${c.border}">${s.wfd}</span>
    </div>
    <div class="mc-params">
      <div class="mcp-item"><div class="mcp-val" style="color:${s.params.ph>8.3||s.params.ph<6.5?'#F97316':'inherit'}">${s.params.ph}</div><div class="mcp-unit"></div><div class="mcp-name">pH</div></div>
      <div class="mcp-item"><div class="mcp-val" style="color:${s.params.do<4?'#EF4444':s.params.do<6?'#F97316':'inherit'}">${s.params.do}</div><div class="mcp-unit">mg/L</div><div class="mcp-name">DO</div></div>
      <div class="mcp-item"><div class="mcp-val" style="color:${s.params.turb>10?'#EF4444':s.params.turb>5?'#F5C842':'inherit'}">${s.params.turb}</div><div class="mcp-unit">NTU</div><div class="mcp-name">Turbidity</div></div>
      <div class="mcp-item"><div class="mcp-val">${s.params.temp}</div><div class="mcp-unit">°C</div><div class="mcp-name">Temp</div></div>
      <div class="mcp-item"><div class="mcp-val" style="color:${s.wqi>=75?'#14B86E':s.wqi>=50?'#F5C842':s.wqi>=25?'#F97316':'#EF4444'}">${s.wqi.toFixed(0)}</div><div class="mcp-unit">/100</div><div class="mcp-name">WQI</div></div>
      <div class="mcp-item"><div class="mcp-val" style="font-size:0.65rem;color:${onColor}">${s.status}</div><div class="mcp-unit"></div><div class="mcp-name">Status</div></div>
    </div>
    <div class="mc-footer">
      <span class="mc-time">${new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})} UTC</span>
      <span class="mc-live"><span class="pulse-dot small ${s.status==='online'?'green':'red'}"></span>${s.status==='online'?'LIVE':'OFFLINE'}</span>
    </div>
  </div>`;
}

// ══════════════════════════════════════════════════════════════════
//  ANALYTICS VIEW
// ══════════════════════════════════════════════════════════════════
function renderAnalytics() {
  const cont = document.getElementById('analytics-content');
  if (!cont) return;
  cont.innerHTML = `
    <div class="analytics-view-grid">
      <!-- Main time-series (full width) -->
      <div class="av-card span-3">
        <div class="av-header">
          <span class="av-title"><i class="fas fa-chart-area"></i>Time-Series Analysis — Vardar Basin</span>
          <div style="display:flex;gap:6px;align-items:center">
            <span style="font-size:10px;color:var(--text-4);margin-right:4px">PARAMETER:</span>
            <button class="cc-btn active" onclick="switchAnalyticsParam(this,'do')">DO</button>
            <button class="cc-btn" onclick="switchAnalyticsParam(this,'ph')">pH</button>
            <button class="cc-btn" onclick="switchAnalyticsParam(this,'turb')">Turbidity</button>
            <button class="cc-btn" onclick="switchAnalyticsParam(this,'temp')">Temp</button>
            <button class="cc-btn" onclick="switchAnalyticsParam(this,'cond')">Cond.</button>
          </div>
        </div>
        <div class="chart-wrap" style="height:260px"><canvas id="av-main"></canvas></div>
      </div>

      <!-- Anomaly detection -->
      <div class="av-card span-2">
        <div class="av-header">
          <span class="av-title"><i class="fas fa-exclamation-triangle"></i>ML Anomaly Detection</span>
          <span style="font-size:0.68rem;color:var(--rose);font-weight:700;font-family:var(--font-mono)">${ANOMALIES.filter(a=>a.type==='critical').length} CRITICAL</span>
        </div>
        <div class="anomaly-list">
          ${ANOMALIES.map(a => `
            <div class="anomaly-item">
              <div class="anom-icon ${a.type==='critical'?'critical':a.type==='warning'?'warning':'info'}">
                <i class="${a.icon}"></i>
              </div>
              <div style="flex:1">
                <div class="anom-title">${a.title}</div>
                <div class="anom-desc">${a.desc}</div>
                <div class="anom-time">${a.time}</div>
              </div>
            </div>`).join('')}
        </div>
      </div>

      <!-- AI Forecasts -->
      <div class="av-card">
        <div class="av-header">
          <span class="av-title"><i class="fas fa-robot"></i>AI Parameter Forecasts</span>
          <span style="font-size:0.65rem;color:var(--text-4);font-family:var(--font-mono)">Confidence: 78%</span>
        </div>
        <div class="forecast-grid">
          ${FORECASTS.map(f => `
            <div class="fg-item">
              <div class="fg-label">${f.label}</div>
              <div class="fg-val">${f.val}<span style="font-size:0.62rem;color:var(--text-4);margin-left:2px">${f.unit}</span></div>
              <div class="fg-badge ${f.badge}">${f.direction}</div>
            </div>`).join('')}
        </div>
      </div>

      <!-- pH chart -->
      <div class="av-card span-2">
        <div class="av-header">
          <span class="av-title"><i class="fas fa-wave-square" style="color:#8B5CF6"></i>pH Trend — 6 months</span>
          <span style="font-family:var(--font-mono);font-size:0.7rem;color:var(--text-3)">Good range: 6.5–8.5</span>
        </div>
        <div class="chart-wrap" style="height:170px"><canvas id="av-ph"></canvas></div>
      </div>

      <!-- Turbidity chart -->
      <div class="av-card span-2">
        <div class="av-header">
          <span class="av-title"><i class="fas fa-eye-slash" style="color:#F5C842"></i>Turbidity — 6 months</span>
          <span style="font-family:var(--font-mono);font-size:0.7rem;color:var(--text-3)">Good: &lt;5 NTU</span>
        </div>
        <div class="chart-wrap" style="height:170px"><canvas id="av-turb"></canvas></div>
      </div>

      <!-- Multi-station comparison -->
      <div class="av-card span-3">
        <div class="av-header">
          <span class="av-title"><i class="fas fa-chart-bar"></i>Cross-Station WQI Comparison</span>
        </div>
        <div class="chart-wrap" style="height:220px"><canvas id="av-wqi-compare"></canvas></div>
      </div>

      <!-- Seasonal table -->
      <div class="av-card span-3">
        <div class="av-header">
          <span class="av-title"><i class="fas fa-calendar-alt"></i>Seasonal Parameter Comparison — Vrutok (Vardar)</span>
        </div>
        ${renderSeasonalTable()}
      </div>
    </div>`;

  setTimeout(() => {
    renderAnalyticsChart('av-main', 'do_vardar', 'Dissolved O₂ (mg/L)', '#00C2FF');
    renderPhChart('av-ph');
    renderTurbChart('av-turb');
    renderWQIComparisonChart('av-wqi-compare');
  }, 80);
}

function switchAnalyticsParam(btn, param) {
  document.querySelectorAll('.cc-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  const paramMap = {
    do:   { key:'do_vardar',   label:'Dissolved O₂ (mg/L)', color:'#00C2FF' },
    ph:   { key:'ph_vardar',   label:'pH',                   color:'#8B5CF6' },
    turb: { key:'turb_vardar', label:'Turbidity (NTU)',       color:'#F5C842' },
    temp: { key:'temp_vardar', label:'Temperature (°C)',      color:'#F97316' },
    cond: { key:'cond_vardar', label:'Conductivity (µS/cm)',  color:'#0B84F3' },
  };
  const p = paramMap[param] || paramMap.do;
  renderAnalyticsChart('av-main', p.key, p.label, p.color);
}

function renderWQIComparisonChart(canvasId) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const sorted   = [...STATIONS].sort((a,b) => b.wqi - a.wqi);
  const labels   = sorted.map(s => s.name.length > 14 ? s.name.substring(0,14)+'…' : s.name);
  const values   = sorted.map(s => s.wqi);
  const colors   = sorted.map(s => s.wqi>=75?'#14B86E':s.wqi>=50?'#F5C842':s.wqi>=25?'#F97316':'#EF4444');

  HV_CHARTS[canvasId] = new Chart(canvas, {
    type: 'bar',
    data: { labels, datasets: [{ data: values, backgroundColor: colors, borderRadius: 5, borderSkipped: false }] },
    options: {
      responsive: true, maintainAspectRatio: false, indexAxis: 'x',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(7,20,38,0.96)', borderColor: 'rgba(11,132,243,0.3)', borderWidth:1,
          titleColor:'#E8F2FF', bodyColor:'#A0B8D8', cornerRadius:8,
          callbacks: { label: ctx => ` WQI: ${ctx.parsed.y.toFixed(1)} / 100` }
        }
      },
      scales: {
        x: { grid:{display:false}, ticks:{color:'#6A8AAA',font:{size:9}}, border:{display:false} },
        y: { grid:{color:'rgba(255,255,255,0.04)',drawBorder:false}, min:0, max:100, ticks:{color:'#6A8AAA',font:{size:10}}, border:{display:false} }
      }
    }
  });
}

function renderSeasonalTable() {
  const seasons = [
    { name:'Winter 2024', ph:'7.65', do:'10.8', turb:'2.1', temp:'6.2°C',  wqi:'84', wfd:'High' },
    { name:'Spring 2024', ph:'7.78', do:'9.4',  turb:'5.8', temp:'13.4°C', wqi:'76', wfd:'Good' },
    { name:'Summer 2024', ph:'7.91', do:'7.2',  turb:'8.4', temp:'19.8°C', wqi:'68', wfd:'Moderate' },
    { name:'Autumn 2024', ph:'7.82', do:'8.8',  turb:'6.2', temp:'12.6°C', wqi:'74', wfd:'Good' },
    { name:'Winter 2025', ph:'7.71', do:'11.2', turb:'1.8', temp:'5.8°C',  wqi:'87', wfd:'High' },
    { name:'Spring 2025', ph:'7.78', do:'8.4',  turb:'4.2', temp:'14.2°C', wqi:'79', wfd:'Good' },
  ];
  return `<div class="sensor-feed-wrap"><table class="sensor-table">
    <thead><tr><th>Season</th><th>pH</th><th>DO (mg/L)</th><th>Turbidity (NTU)</th><th>Temp</th><th>WQI</th><th>WFD Status</th></tr></thead>
    <tbody>${seasons.map(s => {
      const c = WFD_COLORS[s.wfd];
      return `<tr>
        <td style="font-weight:600;color:var(--text)">${s.name}</td>
        <td class="at-mono">${s.ph}</td>
        <td class="at-mono">${s.do}</td>
        <td class="at-mono">${s.turb}</td>
        <td class="at-mono">${s.temp}</td>
        <td class="at-mono" style="font-weight:700;color:${+s.wqi>=75?'#14B86E':+s.wqi>=50?'#F5C842':'#F97316'}">${s.wqi}</td>
        <td><span style="background:${c.bg};color:${c.text};border:1px solid ${c.border};font-size:0.6rem;font-weight:700;padding:2px 7px;border-radius:5px;text-transform:uppercase;letter-spacing:0.04em">${s.wfd}</span></td>
      </tr>`;
    }).join('')}
    </tbody>
  </table></div>`;
}

// ══════════════════════════════════════════════════════════════════
//  STATIONS VIEW
// ══════════════════════════════════════════════════════════════════
function renderStations() {
  const cont = document.getElementById('stations-content');
  if (!cont) return;
  const total  = STATIONS.length;
  const online = STATIONS.filter(s=>s.status==='online').length;
  const sw     = STATIONS.filter(s=>s.type==='SW').length;
  const gw     = STATIONS.filter(s=>s.type==='GW').length;
  const alerts = new Set(ALERTS.filter(a=>!a.acknowledged).map(a=>a.stationId)).size;

  cont.innerHTML = `
    <div class="stations-stats-row">
      <div class="ss-card"><div class="ss-num">${total}</div><div class="ss-label">Total Stations</div></div>
      <div class="ss-card"><div class="ss-num" style="color:#14B86E">${online}</div><div class="ss-label">Online (${Math.round(online/total*100)}%)</div></div>
      <div class="ss-card"><div class="ss-num" style="color:#0B84F3">${sw}</div><div class="ss-label">Surface Water</div></div>
      <div class="ss-card"><div class="ss-num" style="color:#00C2FF">${gw}</div><div class="ss-label">Groundwater</div></div>
    </div>
    ${alerts ? `<div style="background:rgba(244,63,94,0.08);border:1px solid rgba(244,63,94,0.2);border-radius:12px;padding:12px 18px;margin-bottom:20px;display:flex;align-items:center;gap:12px;font-size:13px">
      <i class="fas fa-exclamation-circle" style="color:#EF4444"></i>
      <span style="color:var(--text)"><strong>${alerts} stations</strong> have unacknowledged alerts requiring attention.</span>
      <button onclick="showView('alerts')" style="margin-left:auto;padding:5px 14px;border-radius:8px;border:1px solid rgba(244,63,94,0.3);background:rgba(244,63,94,0.1);color:#EF4444;font-size:12px;font-weight:600;cursor:pointer;font-family:var(--font-main)">View Alerts →</button>
    </div>` : ''}
    <div class="stations-table-wrap" style="background:var(--glass-bg);border:1px solid var(--border);border-radius:16px;overflow:hidden">
      <table class="stations-table">
        <thead>
          <tr>
            <th onclick="sortStations('id')" style="cursor:pointer">ID ↕</th>
            <th onclick="sortStations('name')" style="cursor:pointer">Station ↕</th>
            <th onclick="sortStations('basin')" style="cursor:pointer">Basin ↕</th>
            <th>Type</th>
            <th onclick="sortStations('wqi')" style="cursor:pointer">WQI ↕</th>
            <th onclick="sortStations('wfd')" style="cursor:pointer">WFD ↕</th>
            <th>Params</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="stations-tbody">${renderStationsRows(stationsFiltered)}</tbody>
      </table>
    </div>`;
}

function renderStationsRows(list) {
  return list.map(s => {
    const c      = WFD_COLORS[s.wfd];
    const onCol  = s.status==='online'?'#14B86E':s.status==='maintenance'?'#F5C842':'#EF4444';
    const dotCls = s.status==='online'?'online':s.status==='maintenance'?'maintenance':'offline';
    const hasAlert = ALERTS.some(a=>a.stationId===s.id&&!a.acknowledged);
    return `<tr onclick="openStationDrawer('${s.id}')" style="cursor:pointer">
      <td style="font-family:var(--font-mono);font-size:0.68rem;color:var(--text-4)">${s.id}</td>
      <td>
        <div style="display:flex;align-items:center;gap:6px">
          ${hasAlert ? `<span style="width:8px;height:8px;border-radius:50%;background:#EF4444;flex-shrink:0;animation:pulse-anim 1.5s infinite"></span>` : ''}
          <div>
            <div class="st-name">${s.name}</div>
            <div class="st-code">${s.river}</div>
          </div>
        </div>
      </td>
      <td style="color:var(--text-2)">${s.basin}</td>
      <td><span style="font-size:0.68rem;padding:2px 8px;border-radius:5px;background:${s.type==='SW'?'rgba(11,132,243,0.12)':'rgba(0,194,255,0.12)'};color:${s.type==='SW'?'#0B84F3':'#00C2FF'}">${s.type==='SW'?'SW':'GW'}</span></td>
      <td>
        <div style="display:flex;align-items:center;gap:8px">
          <div style="width:40px;height:4px;background:rgba(255,255,255,0.06);border-radius:2px;overflow:hidden">
            <div style="width:${s.wqi}%;height:100%;background:${s.wqi>=75?'#14B86E':s.wqi>=50?'#F5C842':'#F97316'};border-radius:2px"></div>
          </div>
          <span style="font-family:var(--font-mono);font-weight:700;color:${s.wqi>=75?'#14B86E':s.wqi>=50?'#F5C842':s.wqi>=25?'#F97316':'#EF4444'};font-size:0.82rem">${s.wqi.toFixed(0)}</span>
        </div>
      </td>
      <td><span style="background:${c.bg};color:${c.text};border:1px solid ${c.border};font-size:0.6rem;font-weight:700;padding:2px 8px;border-radius:5px;text-transform:uppercase;letter-spacing:0.04em">${s.wfd}</span></td>
      <td>
        <div style="display:flex;gap:4px;flex-wrap:wrap">
          ${[{k:'ph',v:s.params.ph},{k:'do',v:s.params.do},{k:'turb',v:s.params.turb}].map(p=>{
            const st = getParamStatus(p.k,p.v);
            const col = {good:'#14B86E',moderate:'#F5C842',bad:'#EF4444'}[st];
            return `<span style="font-family:var(--font-mono);font-size:0.6rem;padding:1px 5px;border-radius:4px;background:${col}22;color:${col}">${p.k.toUpperCase()}</span>`;
          }).join('')}
        </div>
      </td>
      <td>
        <div style="display:flex;align-items:center;gap:5px">
          <div class="st-dot ${dotCls}"></div>
          <span style="font-size:0.73rem;color:${onCol}">${s.status}</span>
        </div>
      </td>
      <td onclick="event.stopPropagation()">
        <div class="st-actions">
          <button class="st-btn" onclick="openStationDrawer('${s.id}')" data-tooltip="View details"><i class="fas fa-eye"></i></button>
          <button class="st-btn" onclick="showView('map');setTimeout(()=>window.hvMap&&window.hvMap.setView([${s.lat},${s.lng}],13,{animate:true}),500)" data-tooltip="Show on map"><i class="fas fa-map-marker-alt"></i></button>
          <button class="st-btn" onclick="showToast('Export for ${s.name} initiated','info')" data-tooltip="Export data"><i class="fas fa-download"></i></button>

        </div>
      </td>
    </tr>`;
  }).join('');
}

// ── STATION COMPARE ───────────────────────────────────────────────
window._compareSet = new Set();

function toggleCompareStation(id, btn) {
  if (!window._compareSet) window._compareSet = new Set();
  if (window._compareSet.has(id)) {
    window._compareSet.delete(id);
    if (btn) btn.classList.remove('active');
    showToast('Station removed from comparison', 'info', 2000);
  } else {
    if (window._compareSet.size >= 4) {
      showToast('Maximum 4 stations can be compared at once', 'warning');
      return;
    }
    window._compareSet.add(id);
    if (btn) btn.classList.add('active');
    showToast('Station added to comparison', 'success', 2000);
  }
  updateCompareToolbar();
}

function updateCompareToolbar() {
  // Compare toolbar removed from persistent UI — no-op
}

function clearCompare() {
  window._compareSet = new Set();
  updateCompareToolbar();
  document.querySelectorAll('.compare-toggle-btn.active').forEach(b => b.classList.remove('active'));
  showToast('Comparison cleared', 'info', 2000);
}

function openCompareModal() {
  const ids = [...(window._compareSet || [])];
  if (ids.length < 2) {
    // Auto-select first 4 stations as a default comparison
    const defaultIds = STATIONS.filter(s => s.status === 'online').slice(0, 4).map(s => s.id);
    window._compareSet = new Set(defaultIds);
  }
  const modal = document.getElementById('compare-modal');
  if (!modal) return;
  modal.classList.add('open');
  renderCompareModal([...window._compareSet]);
}

function closeCompareModal() {
  const modal = document.getElementById('compare-modal');
  if (modal) modal.classList.remove('open');
  if (window._compareRadar) { window._compareRadar.destroy(); window._compareRadar = null; }
  if (window._compareBar)   { window._compareBar.destroy();   window._compareBar   = null; }
  if (window._compareWQI)   { window._compareWQI.destroy();   window._compareWQI   = null; }
}

function renderCompareModal(ids) {
  const stations = ids.map(id => STATIONS.find(s => s.id === id)).filter(Boolean);
  const params = PARAM_DEFS;
  const colors = ['#0B84F3','#14B86E','#F5C842','#8B5CF6'];
  const cont = document.getElementById('compare-modal-body');
  if (!cont) return;

  cont.innerHTML = `
    <!-- Station header cards -->
    <div class="cmp-station-headers" style="grid-template-columns:repeat(${stations.length},1fr)">
      ${stations.map((s,i) => {
        const c = WFD_COLORS[s.wfd];
        const sc = colors[i];
        const onColor = s.status==='online'?'#14B86E':s.status==='maintenance'?'#F5C842':'#EF4444';
        return `<div class="cmp-station-card" style="border-top: 3px solid ${sc}">
          <div class="cmp-sc-color" style="background:${sc}22;border:1px solid ${sc}44;width:10px;height:10px;border-radius:50%;flex-shrink:0"></div>
          <div style="flex:1">
            <div class="cmp-sc-name">${s.name}</div>
            <div class="cmp-sc-sub">${s.basin} · ${s.type==='SW'?'Surface Water':'Groundwater'} · ${s.river}</div>
            <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
              <span style="background:${c.bg};color:${c.text};border:1px solid ${c.border};font-size:0.65rem;font-weight:700;padding:2px 8px;border-radius:5px">${s.wfd}</span>
              <span style="font-size:0.65rem;padding:2px 8px;border-radius:5px;background:${onColor}22;color:${onColor};font-weight:600">${s.status}</span>
            </div>
          </div>
          <div style="text-align:right">
            <div style="font-family:var(--font-display);font-size:1.4rem;font-weight:700;color:${s.wqi>=75?'#14B86E':s.wqi>=50?'#F5C842':s.wqi>=25?'#F97316':'#EF4444'}">${s.wqi}</div>
            <div style="font-size:0.65rem;color:var(--text-3)">WQI Score</div>
          </div>
        </div>`;
      }).join('')}
    </div>

    <!-- Tabs -->
    <div class="cmp-tabs">
      <button class="cmp-tab active" onclick="switchCmpTab(this,'params')"><i class="fas fa-table"></i> Parameters</button>
      <button class="cmp-tab" onclick="switchCmpTab(this,'radar')"><i class="fas fa-spider"></i> Radar Chart</button>
      <button class="cmp-tab" onclick="switchCmpTab(this,'bar')"><i class="fas fa-chart-bar"></i> Bar Comparison</button>
      <button class="cmp-tab" onclick="switchCmpTab(this,'wqi')"><i class="fas fa-tachometer-alt"></i> WQI Timeline</button>
    </div>

    <!-- PARAMS TAB -->
    <div class="cmp-tab-content active" id="cmp-params">
      <div class="cmp-params-table-wrap">
        <table class="cmp-params-table">
          <thead>
            <tr>
              <th>Parameter</th>
              ${stations.map((s,i) => `<th style="color:${colors[i]}">${s.name}</th>`).join('')}
              <th>Best</th>
            </tr>
          </thead>
          <tbody>
            ${params.map(p => {
              const vals = stations.map(s => s.params[p.key] != null ? s.params[p.key] : null);
              // Determine "best" (lowest for contaminants, highest for DO)
              const higherIsBetter = ['do','ph'].includes(p.key);
              const validVals = vals.filter(v => v !== null);
              const bestVal = validVals.length ? (higherIsBetter ? Math.max(...validVals) : Math.min(...validVals)) : null;
              return `<tr>
                <td>
                  <div style="font-weight:600;color:var(--text);font-size:0.82rem">${p.label}</div>
                  <div style="font-size:0.68rem;color:var(--text-4)">${p.unit}</div>
                </td>
                ${vals.map((v,i) => {
                  if (v === null) return `<td style="color:var(--text-4)">N/A</td>`;
                  const st = getParamStatus(p.key, v);
                  const col = {good:'#14B86E',moderate:'#F5C842',bad:'#EF4444'}[st];
                  const isBest = v === bestVal;
                  return `<td>
                    <div style="display:flex;align-items:center;gap:6px">
                      ${isBest ? '<i class="fas fa-trophy" style="color:#F5C842;font-size:0.65rem"></i>' : ''}
                      <span style="font-family:var(--font-mono);font-weight:700;color:${col};font-size:0.85rem">${v}</span>
                      <span style="font-size:0.62rem;padding:1px 5px;border-radius:4px;background:${col}22;color:${col};font-weight:700;text-transform:uppercase">${st}</span>
                    </div>
                    <div style="width:100%;height:3px;background:var(--border);border-radius:2px;margin-top:4px;overflow:hidden">
                      <div style="width:${Math.min(100,(v/p.barMax)*100)}%;height:100%;background:${col};border-radius:2px"></div>
                    </div>
                  </td>`;
                }).join('')}
                <td>${bestVal !== null ? `<span style="font-family:var(--font-mono);font-size:0.78rem;font-weight:700;color:#F5C842">${bestVal} ${p.unit}</span>` : '—'}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- RADAR TAB -->
    <div class="cmp-tab-content" id="cmp-radar">
      <div style="height:340px;max-width:520px;margin:0 auto">
        <canvas id="cmp-radar-canvas"></canvas>
      </div>
    </div>

    <!-- BAR TAB -->
    <div class="cmp-tab-content" id="cmp-bar">
      <div style="height:340px">
        <canvas id="cmp-bar-canvas"></canvas>
      </div>
    </div>

    <!-- WQI TIMELINE TAB -->
    <div class="cmp-tab-content" id="cmp-wqi">
      <div style="height:320px">
        <canvas id="cmp-wqi-canvas"></canvas>
      </div>
      <div style="text-align:center;margin-top:10px;font-size:0.75rem;color:var(--text-3)">
        Simulated WQI trajectory based on current parameter trends and seasonal adjustment
      </div>
    </div>
  `;

  // Auto-render first chart after DOM settle
  setTimeout(() => renderCmpParamCharts(stations, colors), 80);
}

function switchCmpTab(btn, tab) {
  document.querySelectorAll('.cmp-tab').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.cmp-tab-content').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  const el = document.getElementById('cmp-' + tab);
  if (el) el.classList.add('active');

  const ids = [...(window._compareSet||[])];
  const stations = ids.map(id => STATIONS.find(s=>s.id===id)).filter(Boolean);
  const colors = ['#0B84F3','#14B86E','#F5C842','#8B5CF6'];

  if (tab === 'radar') renderCmpRadar(stations, colors);
  if (tab === 'bar')   renderCmpBar(stations, colors);
  if (tab === 'wqi')   renderCmpWQITimeline(stations, colors);
}

function renderCmpParamCharts(stations, colors) {
  // Already rendered as HTML table; nothing extra needed
}

function renderCmpRadar(stations, colors) {
  if (window._compareRadar) { window._compareRadar.destroy(); window._compareRadar = null; }
  const canvas = document.getElementById('cmp-radar-canvas');
  if (!canvas) return;

  // Normalize parameters 0-100 for radar
  const paramKeys = ['ph','do','turb','cond','temp','nh4','no3','toc'];
  const paramLabels = ['pH','DO','Turbidity','Conductivity','Temp','NH₄','NO₃','TOC'];
  const normalize = (key, val) => {
    const p = PARAM_DEFS.find(d=>d.key===key);
    if (!p || val == null) return 50;
    // Normalize to quality score: 100 = best
    const pct = Math.min(100, Math.max(0, (val / p.barMax) * 100));
    // For contaminants (lower=better), invert
    return ['ph','do'].includes(key) ? pct : 100 - pct;
  };

  window._compareRadar = new Chart(canvas, {
    type: 'radar',
    data: {
      labels: paramLabels,
      datasets: stations.map((s, i) => ({
        label: s.name,
        data: paramKeys.map(k => normalize(k, s.params[k])),
        borderColor: colors[i],
        backgroundColor: colors[i] + '22',
        borderWidth: 2,
        pointRadius: 3,
        pointBackgroundColor: colors[i],
      }))
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: {
        r: {
          min: 0, max: 100,
          grid: { color: 'rgba(255,255,255,0.06)' },
          angleLines: { color: 'rgba(255,255,255,0.06)' },
          ticks: { display: false, stepSize: 25 },
          pointLabels: { color: '#A0B8D8', font: { size: 11 } },
        }
      },
      plugins: {
        legend: { display: true, position: 'bottom', labels: { color: '#A0B8D8', boxWidth: 12, padding: 12 } }
      },
      animation: { duration: 700, easing: 'easeOutQuart' }
    }
  });
}

function renderCmpBar(stations, colors) {
  if (window._compareBar) { window._compareBar.destroy(); window._compareBar = null; }
  const canvas = document.getElementById('cmp-bar-canvas');
  if (!canvas) return;

  const paramKeys = ['ph','do','turb','cond','nh4','no3'];
  const paramLabels = ['pH','DO (mg/L)','Turbidity (NTU)','Conductivity (µS/cm)','NH₄ (mg/L)','NO₃ (mg/L)'];

  window._compareBar = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: paramLabels,
      datasets: stations.map((s, i) => ({
        label: s.name,
        data: paramKeys.map(k => s.params[k] != null ? s.params[k] : 0),
        backgroundColor: colors[i] + 'BB',
        borderColor: colors[i],
        borderWidth: 1.5,
        borderRadius: 4,
      }))
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: true, position: 'top', labels: { color: '#A0B8D8', boxWidth: 12, padding: 12 } },
        tooltip: {
          callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.raw}` }
        }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#6A8AAA', font: { size: 10 } }, border: { display: false } },
        y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6A8AAA' }, border: { display: false } }
      },
      animation: { duration: 700 }
    }
  });
}

function renderCmpWQITimeline(stations, colors) {
  if (window._compareWQI) { window._compareWQI.destroy(); window._compareWQI = null; }
  const canvas = document.getElementById('cmp-wqi-canvas');
  if (!canvas) return;

  // Generate simulated 12-month WQI timeline per station
  const months = ['Jun','Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar','Apr','May'];
  function simWQI(baseWqi, seed) {
    const arr = []; let v = baseWqi * 0.92;
    for (let i = 0; i < 12; i++) {
      v += (Math.sin(i * 0.7 + seed) * 4) + (Math.random() - 0.5) * 3;
      v = Math.max(10, Math.min(99, v));
      arr.push(+v.toFixed(1));
    }
    return arr;
  }

  window._compareWQI = new Chart(canvas, {
    type: 'line',
    data: {
      labels: months,
      datasets: stations.map((s, i) => ({
        label: s.name,
        data: simWQI(s.wqi, i * 1.2),
        borderColor: colors[i],
        backgroundColor: colors[i] + '14',
        borderWidth: 2,
        pointRadius: 3,
        pointBackgroundColor: colors[i],
        fill: true,
        tension: 0.4,
      }))
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: true, position: 'top', labels: { color: '#A0B8D8', boxWidth: 12, padding: 12 } },
        tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.raw} WQI` } }
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#6A8AAA' }, border: { display: false } },
        y: { min: 0, max: 100, grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6A8AAA' }, border: { display: false } }
      },
      animation: { duration: 700, easing: 'easeOutQuart' }
    }
  });
}

function filterStations(q) {
  stationSearchQuery = q.toLowerCase();
  applyStationFilters();
}

function applyStationFilters() {
  const basinEl = document.getElementById('station-basin-filter');
  const basinVal = basinEl ? basinEl.value : 'All Basins';
  stationsFiltered = STATIONS.filter(s => {
    const matchQ = !stationSearchQuery || s.name.toLowerCase().includes(stationSearchQuery) ||
      s.id.toLowerCase().includes(stationSearchQuery) || s.basin.toLowerCase().includes(stationSearchQuery);
    const matchB = !basinVal || basinVal === 'All Basins' || s.basin === basinVal;
    return matchQ && matchB;
  });
  const tbody = document.getElementById('stations-tbody');
  if (tbody) tbody.innerHTML = renderStationsRows(stationsFiltered);
}

function sortStations(field) {
  if (stationSortField === field) stationSortDir = stationSortDir === 'asc' ? 'desc' : 'asc';
  else { stationSortField = field; stationSortDir = 'asc'; }
  stationsFiltered.sort((a, b) => {
    let av = a[field], bv = b[field];
    if (typeof av === 'string') { av = av.toLowerCase(); bv = bv.toLowerCase(); }
    return stationSortDir === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
  });
  const tbody = document.getElementById('stations-tbody');
  if (tbody) tbody.innerHTML = renderStationsRows(stationsFiltered);
}

// ══════════════════════════════════════════════════════════════════
//  ALERTS VIEW
// ══════════════════════════════════════════════════════════════════
function renderAlerts() {
  const cont = document.getElementById('alerts-content');
  if (!cont) return;
  const counts = {
    critical: ALERTS.filter(a=>a.severity==='critical').length,
    high:     ALERTS.filter(a=>a.severity==='high').length,
    medium:   ALERTS.filter(a=>a.severity==='medium').length,
    low:      ALERTS.filter(a=>a.severity==='low').length,
  };
  const icons = { critical:'fas fa-skull-crossbones', high:'fas fa-exclamation-triangle', medium:'fas fa-exclamation-circle', low:'fas fa-info-circle' };

  cont.innerHTML = `
    <div class="alerts-summary">
      <div class="als-card"><div class="als-icon critical"><i class="${icons.critical}"></i></div><div><div class="als-num">${counts.critical}</div><div class="als-label">Critical</div></div></div>
      <div class="als-card"><div class="als-icon high"><i class="${icons.high}"></i></div><div><div class="als-num">${counts.high}</div><div class="als-label">High</div></div></div>
      <div class="als-card"><div class="als-icon medium"><i class="${icons.medium}"></i></div><div><div class="als-num">${counts.medium}</div><div class="als-label">Medium</div></div></div>
      <div class="als-card"><div class="als-icon info"><i class="${icons.low}"></i></div><div><div class="als-num">${counts.low}</div><div class="als-label">Low</div></div></div>
    </div>

    ${counts.critical > 0 ? `
    <div class="alerts-banner">
      <div class="ab-icon"><i class="fas fa-radiation"></i></div>
      <div class="ab-text">
        <div class="ab-title">${counts.critical} Critical Alert${counts.critical>1?'s':''} — Immediate Action Required</div>
        <div class="ab-sub">Iron exceedance 14.2× EQS at Strumica River · DO collapse at Strumica GW aquifer · SEPA notification dispatched</div>
      </div>
      <button class="ab-action" onclick="showToast('Regulatory notification sent to SEPA and Ministry of Environment','success',5000)">Notify SEPA</button>
    </div>` : ''}

    <!-- Filter bar -->
    <div style="display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap;align-items:center">
      <button class="tab-btn active" onclick="filterAlertsBySeverity(this,'all')">All (${ALERTS.length})</button>
      <button class="tab-btn" onclick="filterAlertsBySeverity(this,'critical')">Critical (${counts.critical})</button>
      <button class="tab-btn" onclick="filterAlertsBySeverity(this,'high')">High (${counts.high})</button>
      <button class="tab-btn" onclick="filterAlertsBySeverity(this,'medium')">Medium (${counts.medium})</button>
      <button class="btn-danger-sm" style="margin-left:auto" onclick="acknowledgeAllAlerts()"><i class="fas fa-check-double"></i> Acknowledge All</button>
    </div>

    <div class="alerts-list" id="alerts-list">
      ${renderAlertRows(ALERTS)}
    </div>`;
}

function renderAlertRows(list) {
  const icons = { critical:'fas fa-skull-crossbones', high:'fas fa-exclamation-triangle', medium:'fas fa-exclamation-circle', low:'fas fa-info-circle' };
  return list.map(a => {
    const c  = ALERT_COLORS[a.severity];
    const ts = new Date(a.time).toLocaleString('en-GB', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' });
    return `<div class="alert-row severity-${a.severity} ${a.acknowledged?'opacity-60':''}" id="alert-${a.id}">
      <div class="ar-sev-icon" style="background:${c.bg};color:${c.text}"><i class="${icons[a.severity]}"></i></div>
      <div class="ar-body">
        <div class="ar-title">
          ${a.title}
          ${a.acknowledged ? `<span style="font-size:0.62rem;color:var(--text-4);font-weight:400;margin-left:8px;font-family:var(--font-mono)">✓ ACK</span>` : ''}
        </div>
        <div class="ar-station">
          <i class="fas fa-map-marker-alt" style="font-size:0.65rem;margin-right:4px;color:var(--text-4)"></i>
          ${a.station} &nbsp;·&nbsp;
          <span style="font-family:var(--font-mono);color:var(--text-3)">${a.parameter}: </span>
          <span class="ar-param" style="color:${c.text};font-family:var(--font-mono);font-weight:700">${a.measured}</span>
          <span style="font-size:0.65rem;color:var(--text-4);margin-left:4px">(limit: ${a.threshold})</span>
        </div>
        <div style="font-size:0.72rem;color:var(--text-3);margin-top:4px;line-height:1.5">${a.description}</div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;flex-shrink:0">
        <div class="ar-value" style="background:${c.bg};color:${c.text};border:1px solid ${c.border}">${a.severity.toUpperCase()}</div>
        <div class="ar-time">${ts}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;flex-shrink:0">
        <button class="ar-dismiss" onclick="acknowledgeAlert('${a.id}')" data-tooltip="${a.acknowledged?'Acknowledged':'Acknowledge'}">
          <i class="fas ${a.acknowledged?'fa-check':'fa-check'}"></i>
        </button>
        <button class="ar-dismiss" onclick="openStationDrawer('${a.stationId}')" data-tooltip="View station">
          <i class="fas fa-external-link-alt"></i>
        </button>
      </div>
    </div>`;
  }).join('');
}

function filterAlertsBySeverity(btn, severity) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  const list = severity === 'all' ? ALERTS : ALERTS.filter(a => a.severity === severity);
  const container = document.getElementById('alerts-list');
  if (container) container.innerHTML = renderAlertRows(list);
}

function acknowledgeAlert(id) {
  const a = ALERTS.find(al => al.id === id);
  if (a) {
    a.acknowledged = true;
    const row = document.getElementById(`alert-${id}`);
    if (row) {
      row.style.opacity = '0.55';
      row.querySelector('.ar-title strong, .ar-title') && (row.querySelector('.ar-title').innerHTML += ' <span style="font-size:0.62rem;color:var(--text-4);font-weight:400;font-family:var(--font-mono)">✓ ACK</span>');
    }
    showToast(`Alert "${a.title}" acknowledged`, 'success');
    // Update badge
    const unack = ALERTS.filter(al => !al.acknowledged).length;
    document.querySelectorAll('.notif-count').forEach(el => el.textContent = unack);
    document.querySelectorAll('.sn-badge.red').forEach(el => el.textContent = unack);
  }
}

function acknowledgeAllAlerts() {
  ALERTS.forEach(a => a.acknowledged = true);
  renderAlerts();
  document.querySelectorAll('.notif-count').forEach(el => el.textContent = '0');
  document.querySelectorAll('.sn-badge.red').forEach(el => el.textContent = '0');
  showToast('All alerts acknowledged', 'success');
}

// ══════════════════════════════════════════════════════════════════
//  REPORTS VIEW
// ══════════════════════════════════════════════════════════════════
function renderReports() {
  const cont = document.getElementById('reports-content');
  if (!cont) return;
  cont.innerHTML = `
    <div class="reports-grid">
      <div>
        <h3 style="font-family:var(--font-display);font-size:0.95rem;font-weight:700;color:var(--text);margin-bottom:16px">
          <i class="fas fa-file-alt" style="color:var(--blue);margin-right:8px"></i>Report Templates
        </h3>
        <div class="report-templates">
          ${[
            { icon:'blue',   fa:'fas fa-file-alt',    title:'WFD Article 15 — Annual Status Report',     desc:'Complete EU WFD reporting with ecological/chemical status for all water bodies. Includes BQE assessment and trend analysis.' },
            { icon:'emerald',fa:'fas fa-globe-europe', title:'INSPIRE Metadata Record',                   desc:'ISO 19115/19119 compliant spatial metadata for all monitoring datasets, suitable for EU INSPIRE geoportal submission.' },
            { icon:'amber',  fa:'fas fa-chart-bar',   title:'Quarterly Monitoring Summary',              desc:'3-month analysis of all surface water and groundwater stations with parameter trend charts and anomaly summary.' },
            { icon:'purple', fa:'fas fa-flask',       title:'Contamination Incident Report',              desc:'Rapid response documentation for regulatory and legal compliance, including source identification and impact assessment.' },
            { icon:'cyan',   fa:'fas fa-brain',       title:'AI-Generated Analytical Summary',           desc:'Machine-learning powered insights with anomaly detection results, Z-scores, and forecasting for next 90 days.' },
            { icon:'rose',   fa:'fas fa-exclamation-triangle', title:'EQS Compliance Certificate',        desc:'Priority substances check against Environmental Quality Standards (Directive 2013/39/EU) for all monitoring points.' },
          ].map(t => `
            <div class="rt-card" onclick="simulateReportGeneration('${t.title}')">
              <div class="rt-icon ${t.icon}"><i class="${t.fa}"></i></div>
              <div class="rt-body">
                <div class="rt-title">${t.title}</div>
                <div class="rt-desc">${t.desc}</div>
              </div>
              <div class="rt-arrow"><i class="fas fa-chevron-right"></i></div>
            </div>`).join('')}
        </div>

        <h3 style="font-family:var(--font-display);font-size:0.95rem;font-weight:700;color:var(--text);margin:28px 0 14px">
          <i class="fas fa-clock" style="color:var(--amber);margin-right:8px"></i>Recent Reports
        </h3>
        <div class="recent-reports">
          ${REPORTS.map(r => `
            <div class="rr-item">
              <div class="rr-icon">${r.icon}</div>
              <div style="flex:1">
                <div class="rr-name">${r.name}</div>
                <div class="rr-meta">${r.type} · ${r.date}</div>
              </div>
              <div class="rr-size">${r.size}</div>
              <button class="rr-dl" onclick="event.stopPropagation();showToast('Downloading: ${r.name}','success')" data-tooltip="Download">
                <i class="fas fa-download"></i>
              </button>
            </div>`).join('')}
        </div>
      </div>

      <div class="report-builder">
        <div class="rb-title"><i class="fas fa-cogs" style="color:var(--blue);margin-right:8px"></i>Custom Report Builder</div>
        <div class="rb-field">
          <div class="rb-label">Report Type</div>
          <select class="rb-select" id="rb-type">
            <option>WFD Ecological Status Report</option>
            <option>Chemical Quality Assessment</option>
            <option>Groundwater Status Report</option>
            <option>Contamination Incident Report</option>
            <option>Sensor Network Health Report</option>
            <option>AI-Generated Summary</option>
          </select>
        </div>
        <div class="rb-field">
          <div class="rb-label">River Basin</div>
          <select class="rb-select" id="rb-basin">
            <option>All Basins (Network-wide)</option>
            <option>Vardar (Primary Basin)</option>
            <option>Black Drim (Ohrid Area)</option>
            <option>Strumica (⚠️ Contamination Alert)</option>
            <option>Bregalnica</option>
            <option>Pčinja</option>
          </select>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <div class="rb-field">
            <div class="rb-label">Start Date</div>
            <input class="rb-input" type="date" id="rb-start" value="${new Date(Date.now()-30*864e5).toISOString().split('T')[0]}"/>
          </div>
          <div class="rb-field">
            <div class="rb-label">End Date</div>
            <input class="rb-input" type="date" id="rb-end" value="${new Date().toISOString().split('T')[0]}"/>
          </div>
        </div>
        <div class="rb-field">
          <div class="rb-label">Parameters to Include</div>
          <div class="rb-checkboxes">
            ${['pH','DO','Turbidity','Conductivity','Temperature','NH₄','NO₃','Heavy Metals','BQE','Morphology'].map((p,i) => `
              <label class="rb-chk"><input type="checkbox" ${i<7?'checked':''}> ${p}</label>`).join('')}
          </div>
        </div>
        <div class="rb-field">
          <div class="rb-label">Export Format</div>
          <select class="rb-select" id="rb-format">
            <option>PDF — Scientific Report</option>
            <option>Excel — Data Tables (XLSX)</option>
            <option>GeoJSON — Spatial Data</option>
            <option>XML — INSPIRE Metadata</option>
            <option>CSV — Raw Data Export</option>
          </select>
        </div>

        <!-- Report generation progress -->
        <div id="rb-progress-wrap" style="display:none;margin-top:16px">
          <div style="font-size:12px;color:var(--text-3);margin-bottom:6px" id="rb-progress-label">Generating…</div>
          <div class="progress-bar">
            <div class="progress-fill" id="rb-progress-fill" style="width:0%;background:linear-gradient(90deg,var(--blue),var(--cyan))"></div>
          </div>
        </div>

        <div class="rb-actions">
          <button class="rb-btn primary" onclick="generateReport()">
            <i class="fas fa-file-export"></i> Generate Report
          </button>
          <button class="rb-btn secondary" onclick="showToast('Preview mode: opening report preview…','info')">
            <i class="fas fa-eye"></i> Preview
          </button>
          <button class="rb-btn secondary" onclick="printCurrentView()" style="gap:6px">
            <i class="fas fa-print"></i> Print
          </button>
        </div>
      </div>
    </div>`;
}

function simulateReportGeneration(name) {
  showToast(`Generating: ${name}`, 'info', 3000);
}

function generateReport() {
  const type    = document.getElementById('rb-type')?.value || 'Report';
  const basin   = document.getElementById('rb-basin')?.value || 'All Basins';
  const format  = document.getElementById('rb-format')?.value || 'PDF';
  const wrap    = document.getElementById('rb-progress-wrap');
  const fill    = document.getElementById('rb-progress-fill');
  const label   = document.getElementById('rb-progress-label');

  if (!wrap || !fill) { showToast('Report generation initiated', 'info'); return; }
  wrap.style.display = 'block';

  const steps = ['Querying sensor database…','Processing parameter data…','Running WFD classification…','Generating charts…','Compiling report…','Finalizing export…'];
  let step = 0;
  const interval = setInterval(() => {
    if (step >= steps.length) {
      clearInterval(interval);
      fill.style.width = '100%';
      if (label) label.textContent = `✓ ${type} complete!`;
      setTimeout(() => { wrap.style.display = 'none'; fill.style.width = '0'; }, 3000);
      showToast(`✅ ${type.split('—')[0].trim()} ready for download (${basin})`, 'success', 5000);
      return;
    }
    if (label) label.textContent = steps[step];
    fill.style.width = Math.round(((step+1)/steps.length)*95) + '%';
    step++;
  }, 480);
}

// ══════════════════════════════════════════════════════════════════
//  STATION DRAWER
// ══════════════════════════════════════════════════════════════════
function renderDrawerContent(s) {
  const title = document.getElementById('drawer-title');
  const cont  = document.getElementById('drawer-content');
  if (!title || !cont) return;
  title.textContent = s.name;

  const c    = WFD_COLORS[s.wfd];
  const logs = MAINTENANCE_LOGS[s.id] || [
    { time: new Date().toISOString().split('T')[0], text: 'Station operational. All sensors within ±2% calibration range.' },
    { time: '2025-04-20', text: 'Scheduled maintenance completed. Probes cleaned, zero-point calibration verified.' },
    { time: '2025-03-05', text: 'Firmware updated to v3.2.1. Telemetry interval set to 15 minutes.' },
  ];
  const stationAlerts = ALERTS.filter(a => a.stationId === s.id);
  const onCol  = s.status==='online'?'#14B86E':s.status==='maintenance'?'#F5C842':'#EF4444';

  cont.innerHTML = `
    <!-- Hero banner -->
    <div class="drawer-station-hero">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px">
        <div>
          <div class="dsh-name">${s.name}</div>
          <div style="font-size:0.78rem;color:var(--text-3);margin-top:4px">${s.type==='GW'?'💧 Groundwater':'🌊 Surface Water'} · ${s.river}</div>
        </div>
        <div style="text-align:right;flex-shrink:0">
          <div style="font-family:var(--font-display);font-size:2rem;font-weight:800;color:${s.wqi>=75?'#14B86E':s.wqi>=50?'#F5C842':'#F97316'};line-height:1">${s.wqi.toFixed(0)}</div>
          <div style="font-size:0.62rem;color:var(--text-4);text-transform:uppercase;letter-spacing:0.06em">WQI Score</div>
        </div>
      </div>
      <div class="dsh-meta" style="margin-top:12px">
        <span class="dsh-badge" style="color:${c.text};border-color:${c.border};background:${c.bg}">WFD: ${s.wfd}</span>
        <span class="dsh-badge" style="color:var(--text-3);border-color:var(--border);">${s.id}</span>
        <span class="dsh-badge" style="color:${onCol};border-color:${onCol}44;background:${onCol}14">
          ${s.status==='online'?'● Online':'○ '+s.status}
        </span>
        ${stationAlerts.filter(a=>!a.acknowledged).length > 0 ? `<span class="dsh-badge" style="color:#EF4444;border-color:rgba(239,68,68,0.3);background:rgba(239,68,68,0.1)">⚠ ${stationAlerts.filter(a=>!a.acknowledged).length} Alert${stationAlerts.filter(a=>!a.acknowledged).length>1?'s':''}</span>` : ''}
      </div>
    </div>

    <!-- Active alerts for this station -->
    ${stationAlerts.length ? `
    <div class="drawer-section">
      <div class="drawer-section-title">Active Alerts</div>
      ${stationAlerts.map(a => {
        const ac = ALERT_COLORS[a.severity];
        return `<div style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:${ac.bg};border:1px solid ${ac.border};border-radius:10px;margin-bottom:6px">
          <div style="width:8px;height:8px;border-radius:50%;background:${ac.text};flex-shrink:0"></div>
          <div style="flex:1;font-size:0.78rem;color:var(--text)"><strong>${a.title}</strong> — ${a.parameter}: ${a.measured}</div>
          <span style="font-size:0.6rem;font-weight:700;color:${ac.text};text-transform:uppercase">${a.severity}</span>
        </div>`;
      }).join('')}
    </div>` : ''}

    <!-- Location -->
    <div class="drawer-section">
      <div class="drawer-section-title">Location & Network</div>
      <div class="drawer-param-grid">
        <div class="dpar-item"><div class="dpar-name">Basin</div><div class="dpar-val">${s.basin}</div></div>
        <div class="dpar-item"><div class="dpar-name">River / Aquifer</div><div class="dpar-val">${s.river}</div></div>
        <div class="dpar-item"><div class="dpar-name">Latitude</div><div class="dpar-val" style="font-family:var(--font-mono)">${s.lat.toFixed(4)}° N</div></div>
        <div class="dpar-item"><div class="dpar-name">Longitude</div><div class="dpar-val" style="font-family:var(--font-mono)">${s.lng.toFixed(4)}° E</div></div>
      </div>
    </div>

    <!-- Latest measurements -->
    <div class="drawer-section">
      <div class="drawer-section-title">Latest Measurements <span style="font-family:var(--font-mono);font-size:0.65rem;color:var(--text-4);margin-left:8px">${new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})} UTC</span></div>
      <div class="drawer-param-grid">
        ${PARAM_DEFS.map(p => {
          const val    = s.params[p.key] != null ? s.params[p.key] : 'N/A';
          const status = typeof val==='number' ? getParamStatus(p.key, val) : 'good';
          const col    = {good:'#14B86E',moderate:'#F5C842',bad:'#EF4444'}[status] || 'var(--text)';
          return `<div class="dpar-item">
            <div class="dpar-name">${p.label}</div>
            <div class="dpar-val" style="color:${col}">${val}<span class="dpar-unit">${p.unit}</span></div>
            <div style="font-size:0.58rem;font-weight:700;color:${col};text-transform:uppercase;margin-top:1px">${status}</div>
          </div>`;
        }).join('')}
      </div>
    </div>

    <!-- Maintenance log -->
    <div class="drawer-section">
      <div class="drawer-section-title">Maintenance Log</div>
      <div class="drawer-log">
        ${logs.map((l, i) => `
          <div class="dl-item">
            <div class="dl-dot-wrap">
              <div class="dl-dot" style="${i===0?'background:var(--cyan)':''}"></div>
              ${i<logs.length-1?'<div style="width:1px;flex:1;background:var(--border);margin:3px auto 0"></div>':''}
            </div>
            <div style="padding-bottom:${i<logs.length-1?'12px':'0'}">
              <div class="dl-time">${l.time}</div>
              <div class="dl-text">${l.text}</div>
            </div>
          </div>`).join('')}
      </div>
    </div>

    <!-- Actions -->
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:4px">
      <button style="padding:10px;border-radius:10px;background:rgba(11,132,243,0.15);border:1px solid rgba(11,132,243,0.3);color:#0B84F3;font-size:0.82rem;font-weight:600;cursor:pointer;font-family:var(--font-main);display:flex;align-items:center;justify-content:center;gap:6px"
        onclick="showView('map');closeDrawer();setTimeout(()=>window.hvMap&&window.hvMap.setView([${s.lat},${s.lng}],14,{animate:true}),600)">
        <i class="fas fa-map-marker-alt"></i> Show on Map
      </button>
      <button style="padding:10px;border-radius:10px;background:rgba(255,255,255,0.05);border:1px solid var(--border);color:var(--text-2);font-size:0.82rem;font-weight:600;cursor:pointer;font-family:var(--font-main);display:flex;align-items:center;justify-content:center;gap:6px"
        onclick="showToast('Exporting station report for ${s.name}…','info')">
        <i class="fas fa-file-download"></i> Export Data
      </button>
      <button style="grid-column:1/-1;padding:10px;border-radius:10px;background:rgba(139,92,246,0.12);border:1px solid rgba(139,92,246,0.25);color:#8B5CF6;font-size:0.82rem;font-weight:600;cursor:pointer;font-family:var(--font-main);display:flex;align-items:center;justify-content:center;gap:6px"
        onclick="closeDrawer();toggleAI();setTimeout(()=>{const inp=document.getElementById('ai-input');if(inp){inp.value='Tell me about station ${s.name}';sendAIMessage();}},600)">
        <i class="fas fa-brain"></i> Ask HydroAI about this station
      </button>
    </div>`;
}

// ══════════════════════════════════════════════════════════════════
//  WFD STATUS VIEW
// ══════════════════════════════════════════════════════════════════

// Extended WFD water body data with BQE scores and historical compliance
const WFD_WATER_BODIES = [
  {
    id:'WB-MK-001', name:'Vardar — Vrutok to Gostivar', basin:'Vardar', type:'River', category:'RW',
    ecoStatus:'High', chemStatus:'Good', overallStatus:'High', wqi:91,
    length_km:62, area_km2:null,
    bqe:{ phytobenthos:92, macrophytes:88, fish:90, macroinverts:94 },
    compliance:{ 2022:'High', 2023:'High', 2024:'High' },
    threats:[], nextReview:'2027',
    stationId:'SW001', lat:41.7822, lng:20.7651
  },
  {
    id:'WB-MK-002', name:'Vardar — Skopje Reach', basin:'Vardar', type:'River', category:'RW',
    ecoStatus:'Good', chemStatus:'Good', overallStatus:'Good', wqi:79,
    length_km:55, area_km2:null,
    bqe:{ phytobenthos:76, macrophytes:72, fish:80, macroinverts:78 },
    compliance:{ 2022:'Good', 2023:'Good', 2024:'Good' },
    threats:['Urban runoff','WWTP discharge'], nextReview:'2027',
    stationId:'SW002', lat:41.9981, lng:21.4254
  },
  {
    id:'WB-MK-003', name:'Vardar — Demir Kapija Gorge', basin:'Vardar', type:'River', category:'RW',
    ecoStatus:'Moderate', chemStatus:'Moderate', overallStatus:'Moderate', wqi:61,
    length_km:38, area_km2:null,
    bqe:{ phytobenthos:60, macrophytes:55, fish:64, macroinverts:62 },
    compliance:{ 2022:'Good', 2023:'Moderate', 2024:'Moderate' },
    threats:['Agricultural runoff','Sediment loading'], nextReview:'2027',
    stationId:'SW003', lat:41.4025, lng:22.2512
  },
  {
    id:'WB-MK-004', name:'Vardar — Negotino to Gevgelija', basin:'Vardar', type:'River', category:'RW',
    ecoStatus:'Moderate', chemStatus:'Moderate', overallStatus:'Moderate', wqi:58,
    length_km:72, area_km2:null,
    bqe:{ phytobenthos:55, macrophytes:52, fish:60, macroinverts:58 },
    compliance:{ 2022:'Moderate', 2023:'Moderate', 2024:'Moderate' },
    threats:['Intensive agriculture','Wastewater','Low flow'], nextReview:'2027',
    stationId:'SW004', lat:41.4841, lng:22.0916
  },
  {
    id:'WB-MK-005', name:'Vardar — Gevgelija Border', basin:'Vardar', type:'River', category:'RW',
    ecoStatus:'Good', chemStatus:'Good', overallStatus:'Good', wqi:74,
    length_km:28, area_km2:null,
    bqe:{ phytobenthos:72, macrophytes:70, fish:76, macroinverts:74 },
    compliance:{ 2022:'Good', 2023:'Good', 2024:'Good' },
    threats:['Cross-border pollution risk'], nextReview:'2027',
    stationId:'SW005', lat:41.1452, lng:22.4984
  },
  {
    id:'WB-MK-006', name:'Lake Ohrid', basin:'Black Drim', type:'Lake', category:'LW',
    ecoStatus:'High', chemStatus:'High', overallStatus:'High', wqi:95,
    length_km:null, area_km2:358,
    bqe:{ phytobenthos:96, macrophytes:95, fish:92, macroinverts:97 },
    compliance:{ 2022:'High', 2023:'High', 2024:'High' },
    threats:['Tourism pressure','Climate warming'], nextReview:'2027',
    stationId:'SW006', lat:41.1231, lng:20.8016
  },
  {
    id:'WB-MK-007', name:'Crni Drim — Struga Outflow', basin:'Black Drim', type:'River', category:'RW',
    ecoStatus:'Good', chemStatus:'Good', overallStatus:'Good', wqi:82,
    length_km:44, area_km2:null,
    bqe:{ phytobenthos:80, macrophytes:78, fish:84, macroinverts:82 },
    compliance:{ 2022:'Good', 2023:'Good', 2024:'Good' },
    threats:[], nextReview:'2027',
    stationId:'SW007', lat:41.1756, lng:20.6789
  },
  {
    id:'WB-MK-008', name:'Crni Drim — Debar Reach', basin:'Black Drim', type:'River', category:'RW',
    ecoStatus:'Moderate', chemStatus:'Good', overallStatus:'Moderate', wqi:63,
    length_km:52, area_km2:null,
    bqe:{ phytobenthos:62, macrophytes:58, fish:65, macroinverts:64 },
    compliance:{ 2022:'Good', 2023:'Good', 2024:'Moderate' },
    threats:['Hydropower modification','Flow regulation'], nextReview:'2027',
    stationId:'SW008', lat:41.5231, lng:20.5247
  },
  {
    id:'WB-MK-009', name:'Strumica River — Main Reach', basin:'Strumica', type:'River', category:'RW',
    ecoStatus:'Poor', chemStatus:'Bad', overallStatus:'Poor', wqi:42,
    length_km:84, area_km2:null,
    bqe:{ phytobenthos:38, macrophytes:34, fish:42, macroinverts:40 },
    compliance:{ 2022:'Moderate', 2023:'Poor', 2024:'Poor' },
    threats:['Industrial discharge (Fe)','Agricultural pollution','WWTP overload'], nextReview:'2025',
    stationId:'SW009', lat:41.4376, lng:22.6438
  },
  {
    id:'WB-MK-010', name:'Strumica — Valandovo Lower', basin:'Strumica', type:'River', category:'RW',
    ecoStatus:'Poor', chemStatus:'Bad', overallStatus:'Poor', wqi:39,
    length_km:36, area_km2:null,
    bqe:{ phytobenthos:34, macrophytes:30, fish:40, macroinverts:37 },
    compliance:{ 2022:'Poor', 2023:'Poor', 2024:'Poor' },
    threats:['Heavy metals accumulation','Sediment pollution','Cross-border flow'], nextReview:'2025',
    stationId:'SW010', lat:41.3214, lng:22.5561
  },
  {
    id:'WB-MK-011', name:'Bregalnica — Štip Reach', basin:'Bregalnica', type:'River', category:'RW',
    ecoStatus:'Moderate', chemStatus:'Moderate', overallStatus:'Moderate', wqi:55,
    length_km:66, area_km2:null,
    bqe:{ phytobenthos:52, macrophytes:50, fish:56, macroinverts:54 },
    compliance:{ 2022:'Moderate', 2023:'Moderate', 2024:'Moderate' },
    threats:['Mining heritage pollution','Agricultural runoff'], nextReview:'2027',
    stationId:'SW011', lat:41.7419, lng:22.2011
  },
  {
    id:'WB-MK-012', name:'Bregalnica — Kočani Valley', basin:'Bregalnica', type:'River', category:'RW',
    ecoStatus:'Moderate', chemStatus:'Good', overallStatus:'Moderate', wqi:64,
    length_km:48, area_km2:null,
    bqe:{ phytobenthos:62, macrophytes:60, fish:66, macroinverts:64 },
    compliance:{ 2022:'Good', 2023:'Moderate', 2024:'Moderate' },
    threats:['Rice paddies runoff','Thermal loading'], nextReview:'2027',
    stationId:'SW012', lat:41.9162, lng:22.4088
  },
  {
    id:'WB-MK-013', name:'Pčinja — Kumanovo Reach', basin:'Pčinja', type:'River', category:'RW',
    ecoStatus:'Poor', chemStatus:'Poor', overallStatus:'Poor', wqi:44,
    length_km:58, area_km2:null,
    bqe:{ phytobenthos:40, macrophytes:38, fish:46, macroinverts:42 },
    compliance:{ 2022:'Moderate', 2023:'Poor', 2024:'Poor' },
    threats:['Urban wastewater','Industrial zone discharge'], nextReview:'2025',
    stationId:'SW013', lat:42.1321, lng:21.7144
  },
  {
    id:'WB-MK-014', name:'Treska — Makedonski Brod', basin:'Vardar', type:'River', category:'RW',
    ecoStatus:'High', chemStatus:'High', overallStatus:'High', wqi:88,
    length_km:92, area_km2:null,
    bqe:{ phytobenthos:88, macrophytes:85, fish:90, macroinverts:91 },
    compliance:{ 2022:'High', 2023:'High', 2024:'High' },
    threats:[], nextReview:'2027',
    stationId:'SW014', lat:41.5128, lng:21.2156
  },
  {
    id:'WB-MK-GW01', name:'Skopje Aquifer — North', basin:'Vardar', type:'Groundwater', category:'GW',
    ecoStatus:'Good', chemStatus:'Good', overallStatus:'Good', wqi:81,
    length_km:null, area_km2:180,
    bqe:{ phytobenthos:null, macrophytes:null, fish:null, macroinverts:null },
    compliance:{ 2022:'Good', 2023:'Good', 2024:'Good' },
    threats:['Nitrate leaching','Urban sprawl'], nextReview:'2027',
    stationId:'GW001', lat:42.0841, lng:21.3952
  },
  {
    id:'WB-MK-GW02', name:'Skopje Aquifer — South', basin:'Vardar', type:'Groundwater', category:'GW',
    ecoStatus:'Moderate', chemStatus:'Moderate', overallStatus:'Moderate', wqi:59,
    length_km:null, area_km2:140,
    bqe:{ phytobenthos:null, macrophytes:null, fish:null, macroinverts:null },
    compliance:{ 2022:'Good', 2023:'Moderate', 2024:'Moderate' },
    threats:['High nitrate (18.4 mg/L)','Industrial leachate'], nextReview:'2027',
    stationId:'GW002', lat:41.9512, lng:21.4318
  },
  {
    id:'WB-MK-GW03', name:'Tikvesh Aquifer', basin:'Vardar', type:'Groundwater', category:'GW',
    ecoStatus:'Moderate', chemStatus:'Moderate', overallStatus:'Moderate', wqi:52,
    length_km:null, area_km2:210,
    bqe:{ phytobenthos:null, macrophytes:null, fish:null, macroinverts:null },
    compliance:{ 2022:'Moderate', 2023:'Moderate', 2024:'Moderate' },
    threats:['Nitrate (22.8 mg/L)','Pesticide residues'], nextReview:'2027',
    stationId:'GW003', lat:41.4321, lng:21.9844
  },
  {
    id:'WB-MK-GW04', name:'Pelagonija Aquifer', basin:'Crna', type:'Groundwater', category:'GW',
    ecoStatus:'Good', chemStatus:'Good', overallStatus:'Good', wqi:77,
    length_km:null, area_km2:320,
    bqe:{ phytobenthos:null, macrophytes:null, fish:null, macroinverts:null },
    compliance:{ 2022:'Good', 2023:'Good', 2024:'Good' },
    threats:['Agricultural irrigation'], nextReview:'2027',
    stationId:'GW004', lat:41.0321, lng:21.3388
  },
  {
    id:'WB-MK-GW05', name:'Polog Aquifer — Tetovo', basin:'Vardar', type:'Groundwater', category:'GW',
    ecoStatus:'Poor', chemStatus:'Poor', overallStatus:'Poor', wqi:41,
    length_km:null, area_km2:95,
    bqe:{ phytobenthos:null, macrophytes:null, fish:null, macroinverts:null },
    compliance:{ 2022:'Moderate', 2023:'Poor', 2024:'Poor' },
    threats:['High nitrate (38.6 mg/L)','Station offline','Pit latrines'], nextReview:'2025',
    stationId:'GW005', lat:42.0021, lng:20.9712
  },
  {
    id:'WB-MK-GW06', name:'Gevgelija Aquifer', basin:'Vardar', type:'Groundwater', category:'GW',
    ecoStatus:'Good', chemStatus:'Good', overallStatus:'Good', wqi:73,
    length_km:null, area_km2:88,
    bqe:{ phytobenthos:null, macrophytes:null, fish:null, macroinverts:null },
    compliance:{ 2022:'Good', 2023:'Good', 2024:'Good' },
    threats:['Cross-border aquifer management'], nextReview:'2027',
    stationId:'GW006', lat:41.1412, lng:22.5021
  },
  {
    id:'WB-MK-GW07', name:'Struma Valley Aquifer', basin:'Strumica', type:'Groundwater', category:'GW',
    ecoStatus:'Bad', chemStatus:'Bad', overallStatus:'Bad', wqi:28,
    length_km:null, area_km2:72,
    bqe:{ phytobenthos:null, macrophytes:null, fish:null, macroinverts:null },
    compliance:{ 2022:'Poor', 2023:'Bad', 2024:'Bad' },
    threats:['Heavy metal contamination','DO collapse (2.1 mg/L)','Mining tailings'], nextReview:'2025',
    stationId:'GW007', lat:41.4382, lng:22.6514
  },
];

// ── WFD STATUS RENDER ─────────────────────────────────────────────
function renderWFDStatus() {
  const el = document.getElementById('wfd-content');
  if (!el) return;

  // Status distribution counts
  const counts = { High:0, Good:0, Moderate:0, Poor:0, Bad:0 };
  WFD_WATER_BODIES.forEach(wb => counts[wb.overallStatus] = (counts[wb.overallStatus]||0) + 1);
  const total = WFD_WATER_BODIES.length;
  const compliant = (counts.High + counts.Good);
  const compliancePct = Math.round((compliant / total) * 100);

  // WFD 2027 target: all water bodies at Good/High
  const atRisk = total - compliant;

  el.innerHTML = `
    <!-- ─── STATUS OVERVIEW BANNER ─── -->
    <div class="wfd-overview-banner">
      <div class="wfd-ob-left">
        <div class="wfd-directive-badge">
          <i class="fas fa-balance-scale"></i>
          <span>WFD 2000/60/EC · Reporting Cycle 2022–2027 · North Macedonia</span>
        </div>
        <h2 class="wfd-ob-title">WFD Compliance Status</h2>
        <p class="wfd-ob-sub">${total} water bodies assessed · ${compliant} achieving Good or High ecological status · 2027 target: 100%</p>
        <div class="wfd-progress-row">
          <span class="wfd-pct-label">${compliancePct}% Compliant</span>
          <div class="wfd-pct-bar">
            <div class="wfd-pct-fill" style="width:${compliancePct}%;background:${compliancePct>=75?'#14B86E':compliancePct>=50?'#F5C842':'#F97316'}"></div>
          </div>
          <span class="wfd-pct-target">Target: 100% by 2027</span>
        </div>
      </div>
      <div class="wfd-ob-right">
        <canvas id="wfd-donut-chart" width="180" height="180"></canvas>
      </div>
    </div>

    <!-- ─── STATUS DISTRIBUTION CARDS ─── -->
    <div class="wfd-status-cards">
      ${Object.entries(counts).map(([status, cnt]) => {
        const c = WFD_COLORS[status];
        const icons = { High:'fas fa-arrow-up', Good:'fas fa-check-circle', Moderate:'fas fa-minus-circle', Poor:'fas fa-exclamation-circle', Bad:'fas fa-times-circle' };
        const pct = Math.round((cnt/total)*100);
        return `<div class="wfd-sc" style="border-color:${c.border};background:${c.bg}">
          <div class="wfd-sc-icon" style="color:${c.text}"><i class="${icons[status]}"></i></div>
          <div class="wfd-sc-num" style="color:${c.text}">${cnt}</div>
          <div class="wfd-sc-label">${status}</div>
          <div class="wfd-sc-pct" style="color:${c.text}">${pct}%</div>
          <div class="wfd-sc-bar"><div class="wfd-sc-fill" style="width:${pct*3}%;background:${c.text}"></div></div>
        </div>`;
      }).join('')}
      <div class="wfd-sc" style="border-color:rgba(239,68,68,0.3);background:rgba(239,68,68,0.1)">
        <div class="wfd-sc-icon" style="color:#EF4444"><i class="fas fa-flag"></i></div>
        <div class="wfd-sc-num" style="color:#EF4444">${atRisk}</div>
        <div class="wfd-sc-label">At Risk</div>
        <div class="wfd-sc-pct" style="color:#EF4444">${100-compliancePct}%</div>
        <div class="wfd-sc-bar"><div class="wfd-sc-fill" style="width:${(atRisk/total)*100*3}%;background:#EF4444"></div></div>
      </div>
    </div>

    <!-- ─── WFD COMPLIANCE TREND CHART ─── -->
    <div class="wfd-trend-section">
      <div class="wfd-trend-header">
        <div>
          <h3 class="wfd-trend-title"><i class="fas fa-chart-line"></i> WFD Compliance Trajectory</h3>
          <p class="wfd-trend-sub">Percentage of water bodies achieving Good or High ecological status per reporting cycle · 2027 WFD target: 100%</p>
        </div>
        <div class="wfd-trend-controls">
          <button class="wfd-tc-btn active" onclick="switchWFDTrendView(this,'compliance')">Compliance %</button>
          <button class="wfd-tc-btn" onclick="switchWFDTrendView(this,'distribution')">Status Distribution</button>
          <button class="wfd-tc-btn" onclick="switchWFDTrendView(this,'wqi')">WQI Trend</button>
        </div>
      </div>
      <div class="wfd-trend-body">
        <div class="wfd-trend-chart-wrap" style="height:280px;">
          <canvas id="wfd-trend-chart"></canvas>
        </div>
        <div class="wfd-trend-sidebar">
          <div class="wfd-ts-item">
            <div class="wfd-ts-cycle">2010–2015</div>
            <div class="wfd-ts-pct" style="color:#EF4444">28%</div>
            <div class="wfd-ts-label">Baseline</div>
          </div>
          <div class="wfd-ts-item">
            <div class="wfd-ts-cycle">2016–2021</div>
            <div class="wfd-ts-pct" style="color:#F97316">38%</div>
            <div class="wfd-ts-label">1st Cycle</div>
          </div>
          <div class="wfd-ts-item">
            <div class="wfd-ts-cycle">2022–2024</div>
            <div class="wfd-ts-pct" style="color:#F5C842">${compliancePct}%</div>
            <div class="wfd-ts-label">Current</div>
          </div>
          <div class="wfd-ts-item" style="border:1px solid rgba(20,184,110,0.3);border-radius:8px;background:rgba(20,184,110,0.06)">
            <div class="wfd-ts-cycle" style="color:#14B86E">2025–2027</div>
            <div class="wfd-ts-pct" style="color:#14B86E">100%</div>
            <div class="wfd-ts-label" style="color:#14B86E">Target</div>
          </div>
          <div style="margin-top:12px;padding:10px;border-radius:8px;background:rgba(11,132,243,0.08);border:1px solid rgba(11,132,243,0.15)">
            <div style="font-size:0.72rem;font-weight:700;color:var(--blue);margin-bottom:4px"><i class="fas fa-robot"></i> AI Forecast</div>
            <div style="font-size:0.75rem;color:var(--text-2);line-height:1.4">At current improvement rate of +${Math.round((compliancePct-38)/3)}%/yr, basin-wide compliance will reach <strong style="color:#14B86E">~${Math.min(100,compliancePct+12)}%</strong> by 2027.</div>
          </div>
        </div>
      </div>
    </div>

    <!-- ─── BQE LEGEND ─── -->
    <div class="wfd-bqe-legend">
      <span class="wfd-bql-title"><i class="fas fa-leaf"></i> Biological Quality Elements (BQE):</span>
      <span class="wfd-bql-item"><i class="fas fa-microscope"></i> Phytobenthos</span>
      <span class="wfd-bql-item"><i class="fas fa-seedling"></i> Macrophytes</span>
      <span class="wfd-bql-item"><i class="fas fa-fish"></i> Fish Fauna</span>
      <span class="wfd-bql-item"><i class="fas fa-bug"></i> Macroinvertebrates</span>
      <span style="margin-left:auto;font-size:0.75rem;color:var(--text-3)">Scores: 0–100 · ≥75 Good/High · 50–74 Moderate · &lt;50 Poor/Bad</span>
    </div>

    <!-- ─── WATER BODY TABLE ─── -->
    <div class="wfd-table-wrap" id="wfd-table-wrap">
      ${renderWFDTableRows(WFD_WATER_BODIES)}
    </div>

    <!-- ─── INSPIRE METADATA FOOTER ─── -->
    <div class="wfd-inspire-footer">
      <div class="wfd-if-left">
        <div class="wfd-if-badge"><i class="fas fa-globe-europe"></i> INSPIRE Directive 2007/2/EC</div>
        <div class="wfd-if-text">Spatial data compliant with ISO 19115 metadata standard. Dataset: <strong>HY.PhysicalWaters.WaterBodies</strong> · Coordinate system: ETRS89-LAEA (EPSG:3035)</div>
      </div>
      <div class="wfd-if-right">
        <div style="font-size:0.78rem;color:var(--text-3)">Data source: Ministry of Environment · SEPA North Macedonia</div>
        <div style="font-size:0.78rem;color:var(--text-3)">Reference period: 2022–2024 · Next assessment: 2027</div>
        <div style="margin-top:8px;display:flex;gap:8px">
          <button class="btn-action" onclick="showToast('Downloading INSPIRE metadata…','info')"><i class="fas fa-download"></i> ISO 19115</button>
          <button class="btn-action" onclick="exportGeoJSON()"><i class="fas fa-file-code"></i> GeoJSON</button>
          <button class="btn-action" onclick="showView('map')"><i class="fas fa-map"></i> GIS View</button>
        </div>
      </div>
    </div>
  `;

  // Render charts
  setTimeout(() => {
    renderWFDDonut('wfd-donut-chart', counts);
    renderWFDTrendChart('wfd-trend-chart', 'compliance', compliancePct);
  }, 80);
}

// ── WFD TREND CHART ───────────────────────────────────────────────
let _wfdTrendMode = 'compliance';

function renderWFDTrendChart(canvasId, mode, currentPct) {
  _wfdTrendMode = mode || _wfdTrendMode;
  if (window._wfdTrendChart) { window._wfdTrendChart.destroy(); }
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof Chart === 'undefined') return;

  // Store current compliance % for tab switching
  if (currentPct !== undefined) canvas._compliancePct = currentPct;
  const pct = canvas._compliancePct || 52;

  const CYCLES = ['2010','2012','2015','2016','2018','2019','2021','2022','2023','2024','2025*','2026*','2027*'];

  if (_wfdTrendMode === 'compliance') {
    // Compliance % trajectory with forecast
    const hist   = [22, 25, 28, 30, 34, 38, 42, 46, pct - 4, pct, null, null, null];
    const fore   = [null, null, null, null, null, null, null, null, null, pct, Math.min(100, pct+4), Math.min(100, pct+8), Math.min(100, pct+12)];
    const target = CYCLES.map(() => 100);

    window._wfdTrendChart = new Chart(canvas, {
      type: 'line',
      data: {
        labels: CYCLES,
        datasets: [
          {
            label: 'Achieved Compliance %',
            data: hist,
            borderColor: '#0B84F3',
            backgroundColor: 'rgba(11,132,243,0.12)',
            borderWidth: 2.5,
            pointRadius: 4,
            pointBackgroundColor: '#0B84F3',
            fill: true,
            tension: 0.4,
            spanGaps: false,
          },
          {
            label: 'AI Forecast',
            data: fore,
            borderColor: '#00C2FF',
            backgroundColor: 'rgba(0,194,255,0.06)',
            borderWidth: 2,
            borderDash: [6, 4],
            pointRadius: 4,
            pointBackgroundColor: '#00C2FF',
            pointStyle: 'triangle',
            fill: true,
            tension: 0.4,
            spanGaps: false,
          },
          {
            label: 'WFD 2027 Target (100%)',
            data: target,
            borderColor: 'rgba(20,184,110,0.5)',
            borderWidth: 1.5,
            borderDash: [4, 4],
            pointRadius: 0,
            fill: false,
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            display: true,
            position: 'top',
            labels: { color: '#A0B8D8', font: { size: 11 }, boxWidth: 14, padding: 16 }
          },
          tooltip: {
            callbacks: {
              label: ctx => ` ${ctx.dataset.label}: ${ctx.raw !== null ? ctx.raw + '%' : '—'}`
            }
          }
        },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6A8AAA', font: { size: 10 } }, border: { display: false } },
          y: {
            min: 0, max: 105,
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: { color: '#6A8AAA', font: { size: 10 }, callback: v => v + '%' },
            border: { display: false }
          }
        },
        animation: { duration: 900, easing: 'easeOutQuart' }
      }
    });

  } else if (_wfdTrendMode === 'distribution') {
    // Stacked bar: High/Good/Moderate/Poor/Bad per reporting year
    const years = ['2016','2019','2022','2024','2027 (target)'];
    window._wfdTrendChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: years,
        datasets: [
          { label:'High',     data:[1,2,3,3,6],  backgroundColor:'rgba(11,132,243,0.85)'  },
          { label:'Good',     data:[4,5,5,6,15], backgroundColor:'rgba(20,184,110,0.85)'  },
          { label:'Moderate', data:[7,7,7,6,0],  backgroundColor:'rgba(245,200,66,0.85)'  },
          { label:'Poor',     data:[5,4,4,4,0],  backgroundColor:'rgba(249,115,22,0.85)'  },
          { label:'Bad',      data:[4,3,2,2,0],  backgroundColor:'rgba(239,68,68,0.85)'   },
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: true, position: 'top', labels: { color: '#A0B8D8', font: { size: 11 }, boxWidth: 14, padding: 14 } },
          tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.raw} water bodies` } }
        },
        scales: {
          x: { stacked: true, grid: { display: false }, ticks: { color: '#6A8AAA' }, border: { display: false } },
          y: { stacked: true, grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6A8AAA', stepSize: 5 }, border: { display: false } }
        },
        animation: { duration: 900, easing: 'easeOutQuart' }
      }
    });

  } else {
    // WQI average per basin over time
    const years = ['2016','2018','2020','2022','2023','2024'];
    window._wfdTrendChart = new Chart(canvas, {
      type: 'line',
      data: {
        labels: years,
        datasets: [
          { label:'Vardar Basin',    data:[64,66,68,70,72,73], borderColor:'#0B84F3', backgroundColor:'rgba(11,132,243,0.08)', borderWidth:2, pointRadius:4, fill:true, tension:0.4 },
          { label:'Black Drim',      data:[78,80,81,82,83,84], borderColor:'#14B86E', backgroundColor:'rgba(20,184,110,0.08)', borderWidth:2, pointRadius:4, fill:true, tension:0.4 },
          { label:'Strumica Basin',  data:[48,45,44,43,41,40], borderColor:'#EF4444', backgroundColor:'rgba(239,68,68,0.06)', borderWidth:2, pointRadius:4, fill:true, tension:0.4 },
          { label:'Bregalnica',      data:[58,59,60,60,62,62], borderColor:'#F5C842', backgroundColor:'rgba(245,200,66,0.06)', borderWidth:2, pointRadius:4, fill:true, tension:0.4 },
          { label:'Pčinja Basin',    data:[52,50,48,46,45,44], borderColor:'#F97316', backgroundColor:'rgba(249,115,22,0.06)', borderWidth:2, pointRadius:4, fill:true, tension:0.4 },
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: true, position: 'top', labels: { color: '#A0B8D8', font: { size: 11 }, boxWidth: 14, padding: 14 } },
          tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.raw} WQI` } }
        },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6A8AAA' }, border: { display: false } },
          y: { min: 20, max: 100, grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6A8AAA' }, border: { display: false } }
        },
        animation: { duration: 900, easing: 'easeOutQuart' }
      }
    });
  }
}

function switchWFDTrendView(btn, mode) {
  document.querySelectorAll('.wfd-tc-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderWFDTrendChart('wfd-trend-chart', mode);
}

function renderWFDTableRows(data) {
  if (!data || data.length === 0) {
    return `<div class="empty-state"><i class="fas fa-filter"></i><div>No water bodies match the selected filters.</div></div>`;
  }

  const statusIcon = { High:'⬆', Good:'✓', Moderate:'◆', Poor:'⚠', Bad:'✕' };
  const trendIcon  = { High:'▲', Good:'▲', Moderate:'–', Poor:'▼', Bad:'▼' };
  const complianceYear = (hist, yr) => {
    const s = hist[yr] || 'N/A';
    const c = WFD_COLORS[s] || {};
    return `<span class="wfd-hist-chip" style="background:${c.bg||'transparent'};color:${c.text||'var(--text-3)'};border:1px solid ${c.border||'transparent'}">${s}</span>`;
  };

  return `
    <table class="wfd-table">
      <thead>
        <tr>
          <th>ID</th>
          <th>Water Body</th>
          <th>Basin</th>
          <th>Type</th>
          <th>Eco Status</th>
          <th>Chem Status</th>
          <th>WQI</th>
          <th>BQE Score</th>
          <th>2022</th>
          <th>2023</th>
          <th>2024</th>
          <th>Trend</th>
          <th>Next Review</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${data.map(wb => {
          const ec = WFD_COLORS[wb.ecoStatus]  || {};
          const cc = WFD_COLORS[wb.chemStatus] || {};
          // BQE avg (surface water only)
          const bqeVals = Object.values(wb.bqe).filter(v => v !== null);
          const bqeAvg  = bqeVals.length ? Math.round(bqeVals.reduce((a,b) => a+b, 0) / bqeVals.length) : null;
          const bqeCol  = bqeAvg !== null ? (bqeAvg>=75?'#14B86E':bqeAvg>=50?'#F5C842':'#EF4444') : 'var(--text-3)';
          // Trend from compliance history
          const hist = wb.compliance;
          const vals = ['High','Good','Moderate','Poor','Bad'];
          const y22 = vals.indexOf(hist['2022']); const y24 = vals.indexOf(hist['2024']);
          const trend = y24 < y22 ? 'improving' : y24 > y22 ? 'declining' : 'stable';
          const trendColor = { improving:'#14B86E', declining:'#EF4444', stable:'#F5C842' }[trend];
          const trendArrow = { improving:'▲', declining:'▼', stable:'–' }[trend];
          // Size label
          const sizeLabel = wb.length_km ? `${wb.length_km} km` : wb.area_km2 ? `${wb.area_km2} km²` : '—';
          // Threats display
          const threatBadges = wb.threats.length
            ? wb.threats.slice(0,2).map(t => `<span class="wfd-threat-tag">${t}</span>`).join('') + (wb.threats.length>2 ? `<span class="wfd-threat-tag">+${wb.threats.length-2}</span>` : '')
            : `<span style="font-size:0.7rem;color:var(--text-4)">None identified</span>`;

          return `<tr class="wfd-tr" onclick="openStationDrawer('${wb.stationId}')">
            <td><span class="wfd-id-tag">${wb.id}</span></td>
            <td>
              <div class="wfd-name-cell">
                <strong>${wb.name}</strong>
                <div class="wfd-size-label">${sizeLabel} · ${wb.category}</div>
                <div style="margin-top:3px">${threatBadges}</div>
              </div>
            </td>
            <td><span class="wfd-basin-tag">${wb.basin}</span></td>
            <td>
              <span class="wfd-type-icon">
                ${wb.type==='Lake'?'<i class="fas fa-water"></i>':wb.type==='Groundwater'?'<i class="fas fa-tint"></i>':'<i class="fas fa-stream"></i>'}
                ${wb.type}
              </span>
            </td>
            <td>
              <div class="wfd-status-chip" style="background:${ec.bg};color:${ec.text};border:1px solid ${ec.border}">
                ${statusIcon[wb.ecoStatus] || ''} ${wb.ecoStatus}
              </div>
            </td>
            <td>
              <div class="wfd-status-chip" style="background:${cc.bg};color:${cc.text};border:1px solid ${cc.border}">
                ${statusIcon[wb.chemStatus] || ''} ${wb.chemStatus}
              </div>
            </td>
            <td>
              <div style="display:flex;align-items:center;gap:6px">
                <div class="wfd-wqi-mini-bar"><div style="width:${wb.wqi}%;height:100%;background:${wb.wqi>=75?'#14B86E':wb.wqi>=50?'#F5C842':wb.wqi>=25?'#F97316':'#EF4444'};border-radius:3px;transition:width 1s ease"></div></div>
                <span style="font-family:var(--font-mono);font-size:0.8rem;font-weight:600;min-width:28px;color:${wb.wqi>=75?'#14B86E':wb.wqi>=50?'#F5C842':wb.wqi>=25?'#F97316':'#EF4444'}">${wb.wqi}</span>
              </div>
            </td>
            <td>
              ${bqeAvg !== null
                ? `<div style="display:flex;align-items:center;gap:5px">
                    <span style="font-family:var(--font-mono);font-size:0.82rem;font-weight:700;color:${bqeCol}">${bqeAvg}</span>
                    <div style="flex:1;height:4px;background:var(--border);border-radius:2px;overflow:hidden">
                      <div style="width:${bqeAvg}%;height:100%;background:${bqeCol};transition:width 1s ease"></div>
                    </div>
                  </div>`
                : `<span style="font-size:0.75rem;color:var(--text-4)">N/A (GW)</span>`
              }
              ${bqeAvg !== null ? `
              <div style="display:flex;gap:3px;margin-top:4px">
                ${['phytobenthos','macrophytes','fish','macroinverts'].map(k => {
                  const v = wb.bqe[k];
                  if (v === null) return '';
                  const bc = v>=75?'#14B86E':v>=50?'#F5C842':'#EF4444';
                  const bqeLabels = {phytobenthos:'Ph',macrophytes:'Mc',fish:'Fi',macroinverts:'Mi'};
                  return `<div title="${k}: ${v}" style="font-size:0.62rem;padding:1px 4px;border-radius:3px;background:${bc}22;color:${bc};border:1px solid ${bc}44;cursor:default">${bqeLabels[k]}: ${v}</div>`;
                }).join('')}
              </div>` : ''}
            </td>
            <td>${complianceYear(wb.compliance,'2022')}</td>
            <td>${complianceYear(wb.compliance,'2023')}</td>
            <td>${complianceYear(wb.compliance,'2024')}</td>
            <td>
              <span style="font-weight:700;font-size:0.85rem;color:${trendColor}">${trendArrow} ${trend.charAt(0).toUpperCase()+trend.slice(1)}</span>
            </td>
            <td>
              <span style="font-size:0.78rem;font-family:var(--font-mono);color:${wb.nextReview==='2025'?'#F97316':'var(--text-2)'}">${wb.nextReview}</span>
              ${wb.nextReview==='2025'?'<div style="font-size:0.65rem;color:#F97316;font-weight:700">URGENT</div>':''}
            </td>
            <td>
              <div style="display:flex;gap:4px;flex-direction:column">
                <button class="wfd-act-btn" onclick="event.stopPropagation();openStationDrawer('${wb.stationId}')">
                  <i class="fas fa-chart-bar"></i> Data
                </button>
                <button class="wfd-act-btn" onclick="event.stopPropagation();showView('map');setTimeout(()=>window.hvMap&&window.hvMap.setView([${wb.lat},${wb.lng}],12,{animate:true}),600)">
                  <i class="fas fa-map-pin"></i> Map
                </button>
              </div>
            </td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
  `;
}

function filterWFDTable() {
  const basinVal  = (document.getElementById('wfd-basin-filter')  || {}).value || 'all';
  const statusVal = (document.getElementById('wfd-status-filter') || {}).value || 'all';

  let filtered = WFD_WATER_BODIES;
  if (basinVal  !== 'all') filtered = filtered.filter(wb => wb.basin === basinVal || wb.basin.startsWith(basinVal));
  if (statusVal !== 'all') filtered = filtered.filter(wb => wb.overallStatus === statusVal);

  const wrap = document.getElementById('wfd-table-wrap');
  if (wrap) wrap.innerHTML = renderWFDTableRows(filtered);
}

function renderWFDDonut(canvasId, counts) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof Chart === 'undefined') return;
  if (window._wfdDonutChart) { window._wfdDonutChart.destroy(); }

  const colors = {
    High:     '#0B84F3',
    Good:     '#14B86E',
    Moderate: '#F5C842',
    Poor:     '#F97316',
    Bad:      '#EF4444',
  };

  window._wfdDonutChart = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: Object.keys(counts),
      datasets: [{
        data: Object.values(counts),
        backgroundColor: Object.keys(counts).map(k => colors[k] + 'CC'),
        borderColor:     Object.keys(counts).map(k => colors[k]),
        borderWidth: 2,
        hoverOffset: 8,
      }]
    },
    options: {
      cutout: '68%',
      responsive: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.label}: ${ctx.raw} water bodies`
          }
        }
      }
    }
  });
}

// ══════════════════════════════════════════════════════════════════
//  INSPIRE GeoJSON EXPORT
// ══════════════════════════════════════════════════════════════════
function exportGeoJSON() {
  // Build INSPIRE-compliant GeoJSON FeatureCollection
  // For rivers, we generate a simplified LineString using the station lat/lng
  // For lakes/aquifers we create a Point + buffered Polygon approximation

  const features = [];

  // Station monitoring points
  STATIONS.forEach(s => {
    const c = WFD_COLORS[s.wfd] || {};
    features.push({
      type: 'Feature',
      id: s.id,
      geometry: {
        type: 'Point',
        coordinates: [s.lng, s.lat]
      },
      properties: {
        'gml:id':              s.id,
        'inspire:identifier':  `urn:x-inspire:object:id:MK.HydroVision.${s.id}`,
        'inspire:beginLifespanVersion': '2010-01-01T00:00:00Z',
        'gn:name':             s.name,
        'hy:basinName':        s.basin,
        'hy:riverName':        s.river,
        'hy:category':         s.type === 'SW' ? 'SurfaceWater' : 'Groundwater',
        'wfd:ecologicalStatus': s.wfd,
        'wfd:wqi':             s.wqi,
        'wfd:status':          s.status,
        'wfd:ph':              s.params.ph,
        'wfd:dissolvedOxygen': s.params.do,
        'wfd:turbidity':       s.params.turb,
        'wfd:conductivity':    s.params.cond,
        'wfd:temperature':     s.params.temp,
        'wfd:ammonium':        s.params.nh4,
        'wfd:nitrate':         s.params.no3,
        'wfd:toc':             s.params.toc,
        'metadata:epsg':       'EPSG:4326',
        'metadata:generated':  new Date().toISOString(),
        'metadata:source':     'HydroVision Environmental Intelligence Platform',
        'metadata:inspire_theme': 'Hydrography (HY)',
      }
    });
  });

  // WFD Water Body polygons (approximate bounding box around station point)
  WFD_WATER_BODIES.forEach(wb => {
    const station = STATIONS.find(s => s.id === wb.stationId);
    if (!station) return;

    const delta = wb.type === 'Lake' ? 0.15 : wb.type === 'Groundwater' ? 0.08 : 0.05;
    const lng = station.lng, lat = station.lat;

    features.push({
      type: 'Feature',
      id: wb.id,
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [lng - delta,     lat - delta * 0.6],
          [lng + delta,     lat - delta * 0.6],
          [lng + delta,     lat + delta * 0.6],
          [lng - delta,     lat + delta * 0.6],
          [lng - delta,     lat - delta * 0.6],
        ]]
      },
      properties: {
        'gml:id':                    wb.id,
        'inspire:identifier':        `urn:x-inspire:object:id:MK.HydroVision.WB.${wb.id}`,
        'inspire:dataset':           'HY.PhysicalWaters.WaterBodies',
        'inspire:crs':               'http://www.opengis.net/def/crs/EPSG/0/4326',
        'inspire:beginLifespanVersion': '2010-01-01T00:00:00Z',
        'gn:name':                   wb.name,
        'hy:basinName':              wb.basin,
        'hy:waterBodyCategory':      wb.category,
        'hy:waterBodyType':          wb.type,
        'wfd:ecologicalStatus':      wb.ecoStatus,
        'wfd:chemicalStatus':        wb.chemStatus,
        'wfd:overallStatus':         wb.overallStatus,
        'wfd:wqi':                   wb.wqi,
        'wfd:length_km':             wb.length_km,
        'wfd:area_km2':              wb.area_km2,
        'wfd:nextReview':            wb.nextReview,
        'wfd:compliance_2022':       wb.compliance[2022],
        'wfd:compliance_2023':       wb.compliance[2023],
        'wfd:compliance_2024':       wb.compliance[2024],
        'wfd:threats':               wb.threats.join('; '),
        'bqe:phytobenthos':          wb.bqe.phytobenthos,
        'bqe:macrophytes':           wb.bqe.macrophytes,
        'bqe:fish':                  wb.bqe.fish,
        'bqe:macroinvertebrates':    wb.bqe.macroinverts,
        'metadata:epsg':             'EPSG:4326',
        'metadata:generated':        new Date().toISOString(),
        'metadata:standard':         'ISO 19115:2003 / INSPIRE Directive 2007/2/EC',
        'metadata:source':           'HydroVision Environmental Intelligence Platform',
        'metadata:citation':         'WFD 2000/60/EC — Republic of North Macedonia, SEPA',
      }
    });
  });

  const geojson = {
    type: 'FeatureCollection',
    name: 'HydroVision_INSPIRE_WaterBodies',
    crs: {
      type: 'name',
      properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' }
    },
    metadata: {
      title: 'HydroVision — Water Bodies & Monitoring Stations',
      abstract: 'INSPIRE-compliant dataset of water bodies and monitoring stations in North Macedonia. Includes WFD ecological status, BQE scores, and real-time sensor data.',
      keywords: ['WFD','INSPIRE','water quality','hydrology','North Macedonia','environmental monitoring'],
      lineage: 'Generated by HydroVision Environmental Intelligence Platform',
      dateStamp: new Date().toISOString().split('T')[0],
      language: 'eng',
      characterSet: 'utf8',
      spatialRepresentationType: 'vector',
      referenceSystemIdentifier: 'EPSG:4326',
      inspire_theme: 'Hydrography (HY)',
      conformance: 'INSPIRE Data Specification on Hydrography — Technical Guidelines v3.1',
      featureCount: features.length,
    },
    features
  };

  // Download as .geojson file using Blob + anchor trick
  const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: 'application/geo+json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `HydroVision_INSPIRE_${new Date().toISOString().split('T')[0]}.geojson`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast(`GeoJSON exported: ${features.length} features (${STATIONS.length} stations + ${WFD_WATER_BODIES.length} water bodies)`, 'success', 5000);
}
