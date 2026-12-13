/* ═══════════════════════════════════════════════════════════════════
   HydroVision — App Core (app.js)
   Splash, view routing, sidebar, theme, search, countUp, hero canvas,
   toast system, clock, real-time simulation, mobile sidebar
═══════════════════════════════════════════════════════════════════ */

'use strict';

// ── STATE ─────────────────────────────────────────────────────────
let currentView     = 'dashboard';
let sidebarCollapsed = false;
let mobileSidebarOpen = false;
let aiOpen           = false;
let heroCanvasAnimId = null;
let realtimeTimer    = null;
const viewHistory    = [];

// ── SPLASH SEQUENCE ───────────────────────────────────────────────
const SPLASH_MESSAGES = [
  'Initializing systems…',
  'Loading environmental data…',
  'Connecting sensor network…',
  'Calibrating GIS engine…',
  'Activating AI intelligence…',
  'HydroVision ready.',
];

function runSplash() {
  const splash = document.getElementById('splash');
  const fill   = document.querySelector('.splash-bar-fill');
  const status = document.getElementById('splash-status');
  if (!splash) return;

  let step = 0;
  const total = SPLASH_MESSAGES.length;

  function advance() {
    if (step >= total) {
      splash.style.opacity = '0';
      splash.style.transition = 'opacity 0.7s ease';
      setTimeout(() => {
        splash.style.display = 'none';
        showLanding();
      }, 720);
      return;
    }
    if (status) status.textContent = SPLASH_MESSAGES[step];
    if (fill)   fill.style.width   = Math.round(((step + 1) / total) * 100) + '%';
    step++;
    setTimeout(advance, 390);
  }

  document.getElementById('landing-page').style.display = 'none';
  document.getElementById('app').style.display = 'none';
  advance();
}

function showLanding() {
  document.getElementById('landing-page').style.display = 'block';
  startHeroCanvas();
  startLandingChart();
  initLandingCounters();
  attachNavScroll();
}

// ── VIEW ROUTING ──────────────────────────────────────────────────
function showView(name) {
  const landing = document.getElementById('landing-page');
  const app     = document.getElementById('app');

  // Close mobile sidebar on navigation
  closeMobileSidebar();

  if (name === 'landing') {
    app.style.display = 'none';
    landing.style.display = 'block';
    stopClock();
    stopRealtime();
    if (!heroCanvasAnimId) startHeroCanvas();
    return;
  }

  landing.style.display = 'none';
  app.style.display = 'flex';
  startClock();
  startRealtime();

  // Deactivate all views + sidebar items
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.sn-item[data-view]').forEach(el => el.classList.remove('active'));

  const viewEl = document.getElementById('view-' + name);
  if (viewEl) viewEl.classList.add('active');

  const sideItem = document.querySelector(`.sn-item[data-view="${name}"]`);
  if (sideItem) sideItem.classList.add('active');

  // Breadcrumb
  const LABELS = {
    dashboard:'Dashboard', map:'GIS Map', monitoring:'Live Monitoring',
    analytics:'Analytics', stations:'Station Management',
    alerts:'Alert Center', reports:'Reports & Export',
    wfd:'WFD Status'
  };
  const lbl = document.getElementById('current-view-label');
  if (lbl) lbl.textContent = LABELS[name] || name;

  currentView = name;
  viewHistory.push(name);

  // Dashboard date
  if (name === 'dashboard') {
    const dd = document.getElementById('dash-date');
    if (dd) dd.textContent = new Date().toLocaleDateString('en-GB', {
      weekday:'long', day:'numeric', month:'long', year:'numeric'
    });
  }

  // Lazy-render view content
  setTimeout(() => {
    switch (name) {
      case 'dashboard':  renderDashboard();  break;
      case 'map':        initOrRefreshMap(); break;
      case 'monitoring': renderMonitoring(); break;
      case 'analytics':  renderAnalytics();  break;
      case 'stations':   renderStations();   break;
      case 'alerts':     renderAlerts();     break;
      case 'reports':    renderReports();    break;
      case 'wfd':        renderWFDStatus();  break;
    }
  }, 50);
}

// ── SIDEBAR (desktop) ─────────────────────────────────────────────
function toggleSidebar() {
  const sb   = document.getElementById('sidebar');
  const icon = document.getElementById('sb-toggle-icon');
  sidebarCollapsed = !sidebarCollapsed;
  sb.classList.toggle('collapsed', sidebarCollapsed);
  if (icon) icon.className = sidebarCollapsed ? 'fas fa-chevron-right' : 'fas fa-chevron-left';
  // Invalidate map after transition
  setTimeout(() => { if (window.hvMap) window.hvMap.invalidateSize(); }, 280);
}

// ── MOBILE SIDEBAR ────────────────────────────────────────────────
function toggleMobileSidebar() {
  mobileSidebarOpen ? closeMobileSidebar() : openMobileSidebar();
}
function openMobileSidebar() {
  mobileSidebarOpen = true;
  const sb = document.getElementById('sidebar');
  if (sb) sb.classList.add('mobile-open');
  let overlay = document.getElementById('sidebar-mobile-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'sidebar-mobile-overlay';
    overlay.className = 'sidebar-mobile-overlay';
    overlay.onclick = closeMobileSidebar;
    document.body.appendChild(overlay);
  }
  overlay.classList.add('show');
}
function closeMobileSidebar() {
  mobileSidebarOpen = false;
  const sb = document.getElementById('sidebar');
  if (sb) sb.classList.remove('mobile-open');
  const overlay = document.getElementById('sidebar-mobile-overlay');
  if (overlay) overlay.classList.remove('show');
}

// ── THEME TOGGLE ──────────────────────────────────────────────────
function toggleTheme() {
  const html   = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  html.setAttribute('data-theme', isDark ? 'light' : 'dark');
  document.querySelectorAll('#theme-icon, #tb-theme-icon').forEach(i => {
    i.className = isDark ? 'fas fa-sun' : 'fas fa-moon';
  });
  // Update landing bg
  document.querySelectorAll('.analytics-card').forEach(c => {
    c.style.background = isDark ? '' : '#ffffff';
  });
  if (typeof refreshMapTheme === 'function') refreshMapTheme();
  showToast(isDark ? '☀️ Light mode activated' : '🌙 Dark mode activated', 'info', 2000);
}

// ── TOPBAR CLOCK ──────────────────────────────────────────────────
let clockInterval = null;
function startClock() {
  if (clockInterval) return;
  const el = document.getElementById('tb-time');
  function tick() {
    if (!el) return;
    const now = new Date();
    el.textContent = now.toLocaleTimeString('en-GB', {
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    }) + ' UTC';
  }
  tick();
  clockInterval = setInterval(tick, 1000);
}
function stopClock() {
  if (clockInterval) { clearInterval(clockInterval); clockInterval = null; }
}

// ── REAL-TIME SENSOR SIMULATION ───────────────────────────────────
const rtDrift = {}; // per-station per-param drift

function startRealtime() {
  if (realtimeTimer) return;
  realtimeTimer = setInterval(() => {
    simulateSensorUpdates();
    if (currentView === 'dashboard') refreshLiveWidgets();
  }, 6000);
}

function stopRealtime() {
  if (realtimeTimer) { clearInterval(realtimeTimer); realtimeTimer = null; }
}

function simulateSensorUpdates() {
  STATIONS.forEach(s => {
    if (s.status === 'offline') return;
    if (!rtDrift[s.id]) rtDrift[s.id] = {};
    PARAM_DEFS.forEach(p => {
      const base = s.params[p.key];
      if (base === undefined) return;
      if (!rtDrift[s.id][p.key]) rtDrift[s.id][p.key] = 0;
      // Random walk with reversion to mean
      rtDrift[s.id][p.key] += (Math.random() - 0.5) * (p.barMax * 0.012);
      rtDrift[s.id][p.key] *= 0.92; // mean reversion
      const newVal = +(Math.max(0, base + rtDrift[s.id][p.key])).toFixed(
        p.key === 'ph' ? 2 : p.key === 'do' || p.key === 'nh4' || p.key === 'no3' ? 2 : 1
      );
      s.params[p.key] = newVal;
    });
    // Recalculate WQI with small variation
    s.wqi = Math.max(10, Math.min(100, s.wqi + (Math.random() - 0.5) * 1.4));
    s.wqi = +s.wqi.toFixed(1);
  });
}

function refreshLiveWidgets() {
  // Update gauge value
  const station0 = STATIONS[0];
  const wqi = +(STATIONS.reduce((a, s) => a + s.wqi, 0) / STATIONS.length).toFixed(1);
  const gv = document.getElementById('gauge-val');
  if (gv) {
    gv.textContent = wqi;
    gv.classList.remove('value-updated');
    void gv.offsetWidth;
    gv.classList.add('value-updated');
  }

  // Update params grid cells
  PARAM_DEFS.forEach(p => {
    const el = document.querySelector(`.pc-val[data-param="${p.key}"]`);
    if (el) {
      const newVal = STATIONS[0].params[p.key];
      if (el.dataset.last !== String(newVal)) {
        el.dataset.last = newVal;
        el.innerHTML = `${newVal}<span class="pc-unit">${p.unit}</span>`;
        el.classList.remove('value-updated');
        void el.offsetWidth;
        el.classList.add('value-updated');
      }
    }
  });

  // Update live timestamp in activity table
  const firstRow = document.querySelector('.at-table tbody tr:first-child td:first-child');
  if (firstRow) {
    const now = new Date();
    firstRow.textContent = now.toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit' });
  }
}

// ── GLOBAL SEARCH ─────────────────────────────────────────────────
let searchTimeout = null;
function handleGlobalSearch(q) {
  const dd = document.getElementById('search-dropdown');
  if (!dd) return;
  clearTimeout(searchTimeout);
  if (!q.trim()) { dd.innerHTML = ''; dd.style.display = 'none'; return; }
  searchTimeout = setTimeout(() => {
    const ql = q.toLowerCase();
    const stationResults = STATIONS.filter(s =>
      s.name.toLowerCase().includes(ql) ||
      s.basin.toLowerCase().includes(ql) ||
      s.id.toLowerCase().includes(ql)
    ).slice(0, 5);
    const alertResults = ALERTS.filter(a =>
      a.title.toLowerCase().includes(ql) ||
      a.station.toLowerCase().includes(ql)
    ).slice(0, 2);

    if (!stationResults.length && !alertResults.length) {
      dd.innerHTML = `<div class="sd-empty"><i class="fas fa-search" style="margin-right:6px;color:var(--text-4)"></i>No results for "${escSafe(q)}"</div>`;
      dd.style.display = 'block'; return;
    }

    let html = '';
    if (stationResults.length) {
      html += `<div class="sd-group-label">Stations</div>`;
      html += stationResults.map(s => `
        <div class="sd-item" onclick="openStationDrawer('${s.id}');document.getElementById('search-dropdown').style.display='none';document.getElementById('global-search').value=''">
          <div class="sd-icon ${s.type==='GW'?'gw':'sw'}"><i class="fas fa-${s.type==='GW'?'tint':'water'}"></i></div>
          <div class="sd-body">
            <div class="sd-name">${highlight(s.name, q)}</div>
            <div class="sd-sub">${s.basin} · ${s.type==='GW'?'Groundwater':'Surface Water'}</div>
          </div>
          <span class="sd-wfd" style="color:${WFD_COLORS[s.wfd].text}">${s.wfd}</span>
        </div>`).join('');
    }
    if (alertResults.length) {
      html += `<div class="sd-group-label">Alerts</div>`;
      html += alertResults.map(a => {
        const c = ALERT_COLORS[a.severity];
        return `<div class="sd-item" onclick="showView('alerts');document.getElementById('search-dropdown').style.display='none'">
          <div class="sd-icon" style="background:${c.bg};color:${c.text}"><i class="fas fa-exclamation-triangle"></i></div>
          <div class="sd-body">
            <div class="sd-name">${highlight(a.title, q)}</div>
            <div class="sd-sub">${a.station} · ${a.parameter}</div>
          </div>
          <span class="sd-wfd" style="color:${c.text}">${a.severity}</span>
        </div>`;
      }).join('');
    }
    dd.innerHTML = html;
    dd.style.display = 'block';
  }, 180);
}

function highlight(str, q) {
  const re = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')})`, 'gi');
  return str.replace(re, '<mark style="background:rgba(0,194,255,0.2);color:var(--cyan);border-radius:2px">$1</mark>');
}

function escSafe(s) { return s.replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

// Add extra search dropdown styles dynamically
const sdStyles = document.createElement('style');
sdStyles.textContent = `
  .sd-group-label { font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:var(--text-4);padding:8px 14px 4px; }
  .sd-body { flex:1; }
  mark { background:rgba(0,194,255,0.15)!important; color:var(--cyan)!important; border-radius:2px; }
`;
document.head.appendChild(sdStyles);

document.addEventListener('click', e => {
  const dd     = document.getElementById('search-dropdown');
  const search = document.getElementById('global-search');
  if (dd && !search?.contains(e.target) && !dd.contains(e.target)) {
    dd.style.display = 'none';
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const dd = document.getElementById('search-dropdown');
    if (dd) dd.style.display = 'none';
    if (aiOpen) toggleAI();
    closeCompareModal();
  }
  // Ctrl+K / Cmd+K focuses search
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    document.getElementById('global-search')?.focus();
  }
  // Ctrl+P / Cmd+P — print current view
  if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
    e.preventDefault();
    printCurrentView();
  }
});

// ── PRINT ─────────────────────────────────────────────────────────
function printCurrentView() {
  // Set data-date attribute for CSS @page footer
  document.body.setAttribute('data-date', new Date().toLocaleString('en-GB'));
  const mc = document.getElementById('main-content');
  if (mc) mc.setAttribute('data-print-title',
    { dashboard:'Environmental Dashboard', map:'GIS Map', monitoring:'Live Monitoring',
      analytics:'Analytics', stations:'Station Management', alerts:'Alert Center',
      reports:'Reports & Export', wfd:'WFD Ecological Status'
    }[currentView] || 'HydroVision Report'
  );
  showToast('Opening print dialog… (Ctrl+P / Cmd+P to print)', 'info', 3000);
  setTimeout(() => window.print(), 400);
}

// ── HERO CANVAS ───────────────────────────────────────────────────
function startHeroCanvas() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;
  if (heroCanvasAnimId) { cancelAnimationFrame(heroCanvasAnimId); heroCanvasAnimId = null; }
  const ctx = canvas.getContext('2d');
  let W, H, particles, waves;

  function resize() {
    W = canvas.width  = canvas.offsetWidth  || window.innerWidth;
    H = canvas.height = canvas.offsetHeight || window.innerHeight;
    initParticles(); initWaves();
  }

  function initParticles() {
    particles = Array.from({ length: 90 }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.45, vy: (Math.random() - 0.5) * 0.45,
      r: Math.random() * 2 + 0.5,
      alpha: Math.random() * 0.55 + 0.12,
      color: ['11,132,243', '0,194,255', '20,184,110'][Math.floor(Math.random() * 3)],
    }));
  }

  function initWaves() {
    waves = [
      { amp:48, freq:0.007, speed:0.007, phase:0,   alpha:0.07, color:'0,194,255' },
      { amp:32, freq:0.011, speed:0.011, phase:2.1, alpha:0.05, color:'11,132,243' },
      { amp:22, freq:0.017, speed:0.017, phase:4.2, alpha:0.04, color:'20,184,110' },
      { amp:14, freq:0.024, speed:0.022, phase:1.0, alpha:0.03, color:'139,92,246' },
    ];
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // Glow core
    const grad = ctx.createRadialGradient(W*0.35, H*0.38, 0, W*0.5, H*0.5, Math.max(W,H)*0.72);
    grad.addColorStop(0,   'rgba(11,132,243,0.09)');
    grad.addColorStop(0.4, 'rgba(0,194,255,0.05)');
    grad.addColorStop(1,   'rgba(0,0,0,0)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

    // Waves
    waves.forEach(w => {
      w.phase += w.speed;
      ctx.beginPath(); ctx.moveTo(0, H * 0.62);
      for (let x = 0; x <= W; x += 3) {
        const y = H*0.62 + Math.sin(x*w.freq+w.phase)*w.amp + Math.sin(x*w.freq*0.5+w.phase*0.6)*w.amp*0.4;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
      ctx.fillStyle = `rgba(${w.color},${w.alpha})`; ctx.fill();
    });

    // Particles
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
      ctx.fillStyle = `rgba(${p.color},${p.alpha})`; ctx.fill();
    });

    // Connection lines
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        if (dist < 110) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(11,132,243,${0.07*(1-dist/110)})`;
          ctx.lineWidth = 0.6; ctx.stroke();
        }
      }
    }
    heroCanvasAnimId = requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener('resize', resize);
  draw();
}

// ── COUNTER ANIMATION ─────────────────────────────────────────────
function countUp(el, target, duration = 1800, isFloat = false) {
  let startTime = null;
  function step(ts) {
    if (!startTime) startTime = ts;
    const prog = Math.min((ts - startTime) / duration, 1);
    const ease = 1 - Math.pow(1 - prog, 4);
    const val  = target * ease;
    el.textContent = isFloat
      ? val.toFixed(1)
      : target >= 1000 ? Math.floor(val).toLocaleString() : Math.floor(val);
    if (prog < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function initLandingCounters() {
  document.querySelectorAll('[data-count]').forEach(el => {
    const raw    = el.getAttribute('data-count');
    const target = parseFloat(raw);
    const isFloat = raw.includes('.');
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { countUp(el, target, 1900, isFloat); obs.disconnect(); }
      });
    }, { threshold: 0.3 });
    obs.observe(el);
  });
}

// ── LANDING CHART ─────────────────────────────────────────────────
function startLandingChart() {
  const canvas = document.getElementById('landing-chart');
  if (!canvas || typeof Chart === 'undefined') return;
  const days   = 30;
  const labels = Array.from({length:days}, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (days-1-i));
    return d.toLocaleDateString('en-GB', { day:'numeric', month:'short' });
  });
  const doData   = Array.from({length:days}, (_, i) => +(8.2 + Math.sin(i*0.28)*1.4 + (Math.random()-0.5)*0.5).toFixed(2));
  const tempData = Array.from({length:days}, (_, i) => +(13.8 + Math.sin(i*0.21)*2.8 + (Math.random()-0.5)*0.4).toFixed(1));

  new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'DO (mg/L)', data: doData,
          borderColor: '#00C2FF', backgroundColor: 'rgba(0,194,255,0.07)',
          borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, tension: 0.4, fill: true, yAxisID: 'y',
        },
        {
          label: 'Temp (°C)', data: tempData,
          borderColor: '#F97316', backgroundColor: 'rgba(249,115,22,0.04)',
          borderWidth: 1.5, pointRadius: 0, tension: 0.4, fill: false, yAxisID: 'y1',
        }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode:'index', intersect:false },
      plugins: {
        legend: { display: true, position: 'top', labels: { color:'#6A8AAA', font:{size:10}, boxWidth:10, padding:14 } },
        tooltip: { backgroundColor:'rgba(7,20,38,0.96)', borderColor:'rgba(11,132,243,0.3)', borderWidth:1, titleColor:'#E8F2FF', bodyColor:'#A0B8D8', cornerRadius:8 }
      },
      scales: {
        x:  { display:false },
        y:  { display:true, grid:{color:'rgba(255,255,255,0.04)',drawBorder:false}, ticks:{color:'#6A8AAA',font:{size:10},maxTicksLimit:5}, border:{display:false} },
        y1: { display:false, position:'right' }
      }
    }
  });
}

// ── NAV SCROLL ────────────────────────────────────────────────────
function attachNavScroll() {
  const nav = document.getElementById('landing-nav');
  if (!nav) return;
  window.addEventListener('scroll', () => nav.classList.toggle('scrolled', window.scrollY > 50), { passive:true });
}

// ── TOAST SYSTEM ─────────────────────────────────────────────────
function showToast(message, type = 'info', duration = 4500) {
  const container = document.getElementById('toasts');
  if (!container) return;
  const icons = { info:'fa-info-circle', success:'fa-check-circle', warning:'fa-exclamation-triangle', error:'fa-times-circle' };
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <i class="fas ${icons[type] || icons.info}"></i>
    <span>${message}</span>
    <button class="toast-close" onclick="this.parentElement.remove()"><i class="fas fa-times"></i></button>`;
  container.appendChild(toast);
  requestAnimationFrame(() => requestAnimationFrame(() => toast.classList.add('show')));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 420);
  }, duration);
}

// ── SCROLL-TO-TOP ─────────────────────────────────────────────────
function initScrollTop() {
  const mc  = document.getElementById('main-content');
  const btn = document.createElement('button');
  btn.className = 'scroll-top-btn';
  btn.innerHTML = '<i class="fas fa-chevron-up"></i>';
  btn.title = 'Scroll to top';
  btn.onclick = () => mc.scrollTo({ top: 0, behavior: 'smooth' });
  document.body.appendChild(btn);
  mc?.addEventListener('scroll', () => btn.classList.toggle('visible', mc.scrollTop > 320), { passive:true });
}

// ── HAMBURGER (mobile) ────────────────────────────────────────────
function injectHamburger() {
  const tbLeft = document.querySelector('.tb-left');
  if (!tbLeft || tbLeft.querySelector('.hamburger-btn')) return;
  const ham = document.createElement('button');
  ham.className = 'hamburger-btn';
  ham.innerHTML = '<i class="fas fa-bars"></i>';
  ham.onclick = toggleMobileSidebar;
  tbLeft.prepend(ham);
}

// ── HELPERS ───────────────────────────────────────────────────────
function refreshDashboard() {
  simulateSensorUpdates();
  renderDashboard();
  showToast('Dashboard refreshed with latest sensor data', 'success');
}
function refreshMonitoring() {
  simulateSensorUpdates();
  renderMonitoring();
  showToast('Monitoring data updated', 'success');
}
function exportAnalytics() { showToast('Analytics export initiated — generating PDF…', 'info'); }

let currentDORange = '7d';
function setDORange(btn, range) {
  document.querySelectorAll('.cc-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentDORange = range;
  if (typeof updateDOChart === 'function') updateDOChart(range);
}

function setMapLayer(btn, type) {
  document.querySelectorAll('.mt-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  if (typeof filterMapByType === 'function') filterMapByType(type);
}

function toggleAI() {
  const panel = document.getElementById('ai-panel');
  if (!panel) return;
  aiOpen = !aiOpen;
  panel.classList.toggle('open', aiOpen);
  if (aiOpen && !panel.dataset.initialized) {
    panel.dataset.initialized = '1';
    if (typeof initAIPanel === 'function') initAIPanel();
  }
  if (aiOpen) setTimeout(() => document.getElementById('ai-input')?.focus(), 350);
}

function openStationDrawer(stationId) {
  const s = STATIONS.find(st => st.id === stationId);
  if (!s) return;
  if (typeof renderDrawerContent === 'function') renderDrawerContent(s);
  document.getElementById('station-drawer').classList.add('open');
}
function closeDrawer() {
  document.getElementById('station-drawer').classList.remove('open');
}

function toggleMapFullscreen() {
  const mv = document.getElementById('view-map');
  if (!mv) return;
  mv.classList.toggle('map-fullscreen');
  const icon = mv.querySelector('.fa-expand, .fa-compress');
  if (icon) icon.className = mv.classList.contains('map-fullscreen') ? 'fas fa-compress' : 'fas fa-expand';
  setTimeout(() => window.hvMap && window.hvMap.invalidateSize(), 310);
}

function filterMapStations(q) {
  if (typeof filterMapBySearch === 'function') filterMapBySearch(q);
}

// ── INIT ──────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  runSplash();
  initScrollTop();
  injectHamburger();

  // Deferred first alert toast
  setTimeout(() => {
    showToast('⚠️ Critical: Fe 14.2× EQS at Strumica River — investigation required', 'error', 8000);
  }, 5200);

  // Second toast after delay
  setTimeout(() => {
    showToast('✅ Sensor network: 2,694 / 2,847 stations online (94.6%)', 'success', 5000);
  }, 9000);
});
