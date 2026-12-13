/* ═══════════════════════════════════════════════════════════════════
   HydroVision — Charts (charts.js)
   All Chart.js renderers: WQI gauge, DO trend, radar, eco doughnut,
   metals bar, analytics time-series, sparklines
═══════════════════════════════════════════════════════════════════ */

'use strict';

// ── CHART REGISTRY ────────────────────────────────────────────────
const HV_CHARTS = {};

function destroyChart(id) {
  if (HV_CHARTS[id]) { HV_CHARTS[id].destroy(); delete HV_CHARTS[id]; }
}

// ── CHART DEFAULTS ────────────────────────────────────────────────
Chart.defaults.font.family = "'Inter', sans-serif";
Chart.defaults.color = '#6A8AAA';

// ── WQI GAUGE (arc using doughnut) ───────────────────────────────
function renderGauge(canvasId, value, maxVal = 100) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  // Gauge segments: bad(0-25), poor(25-50), mod(50-75), good(75-100)
  const pct = Math.min(Math.max(value, 0), maxVal) / maxVal;
  const filled = pct;
  const empty  = 1 - filled;

  let color;
  if (value >= 75)      color = '#14B86E';
  else if (value >= 50) color = '#F5C842';
  else if (value >= 25) color = '#F97316';
  else                  color = '#EF4444';

  HV_CHARTS[canvasId] = new Chart(canvas, {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [filled, empty],
        backgroundColor: [color, 'rgba(255,255,255,0.05)'],
        borderWidth: 0,
        circumference: 220,
        rotation: -110,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      cutout: '72%',
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      animation: { duration: 1200, easing: 'easeOutQuart' },
    }
  });
}

// ── DO TREND CHART ────────────────────────────────────────────────
let doChartRange = '7d';
function renderDOChart(canvasId, range = '7d') {
  doChartRange = range;
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const rangeMap = { '7d':7, '30d':30, '90d':90, '1y':365 };
  const days = rangeMap[range] || 7;
  const raw  = MEASUREMENTS.do_vardar.slice(-days);

  const labels  = raw.map(d => {
    const dt = new Date(d.date);
    if (days <= 7)   return dt.toLocaleDateString('en-GB', { weekday:'short' });
    if (days <= 30)  return dt.toLocaleDateString('en-GB', { day:'numeric', month:'short' });
    if (days <= 90)  return dt.toLocaleDateString('en-GB', { day:'numeric', month:'short' });
    return dt.toLocaleDateString('en-GB', { month:'short', year:'2-digit' });
  });
  const values = raw.map(d => d.value);

  HV_CHARTS[canvasId] = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'DO (mg/L)',
          data: values,
          borderColor: '#00C2FF',
          backgroundColor: (ctx) => {
            const chart = ctx.chart; const {top, bottom} = chart.chartArea || {};
            if (!top) return 'rgba(0,194,255,0.1)';
            const grad = chart.ctx.createLinearGradient(0, top, 0, bottom);
            grad.addColorStop(0, 'rgba(0,194,255,0.2)'); grad.addColorStop(1, 'rgba(0,194,255,0)');
            return grad;
          },
          borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, tension: 0.4, fill: true,
        },
        {
          label: 'WFD Good Min',
          data: Array(values.length).fill(6),
          borderColor: 'rgba(20,184,110,0.4)', borderDash: [4, 4], borderWidth: 1,
          pointRadius: 0, fill: false,
        }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(7,20,38,0.96)', borderColor: 'rgba(11,132,243,0.3)',
          borderWidth: 1, titleColor: '#E8F2FF', bodyColor: '#A0B8D8',
          padding: 10, cornerRadius: 8,
          callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.parsed.y.toFixed(2)}` }
        }
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)', drawBorder: false }, ticks: { color: '#6A8AAA', font: { size: 10 }, maxTicksLimit: 8 }, border: { display: false } },
        y: { grid: { color: 'rgba(255,255,255,0.04)', drawBorder: false }, ticks: { color: '#6A8AAA', font: { size: 10 } }, border: { display: false }, title: { display: true, text: 'mg/L', color: '#3D5A7A', font: { size: 10 } } }
      },
      animation: { duration: 800, easing: 'easeOutQuart' }
    }
  });
}

function updateDOChart(range) {
  renderDOChart('do-chart', range);
}

// ── WFD STATUS RADAR ──────────────────────────────────────────────
function renderRadarChart(canvasId) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  HV_CHARTS[canvasId] = new Chart(canvas, {
    type: 'radar',
    data: {
      labels: ['Phytobenthos', 'Macrophytes', 'Fish Fauna', 'Macroinvert.', 'Hydrology', 'Morphology'],
      datasets: [
        {
          label: 'Vardar (Vrutok)',
          data: [0.92, 0.88, 0.86, 0.91, 0.94, 0.89],
          borderColor: '#0B84F3', backgroundColor: 'rgba(11,132,243,0.12)',
          borderWidth: 2, pointBackgroundColor: '#0B84F3', pointRadius: 3,
        },
        {
          label: 'Strumica River',
          data: [0.41, 0.38, 0.35, 0.42, 0.48, 0.36],
          borderColor: '#EF4444', backgroundColor: 'rgba(239,68,68,0.08)',
          borderWidth: 2, pointBackgroundColor: '#EF4444', pointRadius: 3,
        }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: true, position: 'bottom', labels: { color: '#A0B8D8', font: { size: 10 }, boxWidth: 10, padding: 12 } },
        tooltip: { backgroundColor: 'rgba(7,20,38,0.96)', borderColor: 'rgba(11,132,243,0.3)', borderWidth: 1, titleColor: '#E8F2FF', bodyColor: '#A0B8D8' }
      },
      scales: {
        r: {
          min: 0, max: 1,
          grid:  { color: 'rgba(255,255,255,0.06)' },
          angleLines: { color: 'rgba(255,255,255,0.06)' },
          ticks: { color: '#3D5A7A', backdropColor: 'transparent', font: { size: 9 }, stepSize: 0.25 },
          pointLabels: { color: '#A0B8D8', font: { size: 9 } }
        }
      }
    }
  });
}

// ── ECOLOGICAL STATUS DOUGHNUT ────────────────────────────────────
function renderEcoChart(canvasId) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  HV_CHARTS[canvasId] = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: ['High', 'Good', 'Moderate', 'Poor', 'Bad'],
      datasets: [{
        data: [14, 38, 28, 14, 6],
        backgroundColor: ['#0B84F3','#14B86E','#F5C842','#F97316','#EF4444'],
        borderWidth: 2,
        borderColor: 'rgba(8,21,37,0.9)',
        hoverBorderWidth: 0,
        hoverOffset: 6,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '62%',
      plugins: {
        legend: { display: true, position: 'right', labels: { color: '#A0B8D8', font: { size: 10 }, boxWidth: 10, padding: 10 } },
        tooltip: {
          backgroundColor: 'rgba(7,20,38,0.96)', borderColor: 'rgba(11,132,243,0.3)', borderWidth: 1,
          titleColor: '#E8F2FF', bodyColor: '#A0B8D8',
          callbacks: { label: ctx => ` ${ctx.label}: ${ctx.parsed}%` }
        }
      },
      animation: { duration: 1000, easing: 'easeOutQuart' }
    }
  });
}

// ── HEAVY METALS BAR ──────────────────────────────────────────────
function renderMetalsChart(canvasId) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const measured = METALS_DATA.measured;
  const eqs      = METALS_DATA.eqs;
  const ratios   = measured.map((v, i) => +(v / eqs[i]).toFixed(2));
  const colors   = ratios.map(r => r > 1 ? '#EF4444' : r > 0.7 ? '#F97316' : '#14B86E');

  HV_CHARTS[canvasId] = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: METALS_DATA.labels,
      datasets: [
        {
          label: 'Ratio (measured/EQS)',
          data: ratios,
          backgroundColor: colors,
          borderRadius: 4,
          borderSkipped: false,
        },
        {
          label: 'EQS Limit (ratio=1)',
          data: Array(METALS_DATA.labels.length).fill(1),
          type: 'line',
          borderColor: 'rgba(245,200,66,0.7)',
          borderDash: [4, 4], borderWidth: 1.5, pointRadius: 0,
        }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(7,20,38,0.96)', borderColor: 'rgba(11,132,243,0.3)', borderWidth: 1,
          titleColor: '#E8F2FF', bodyColor: '#A0B8D8',
          callbacks: {
            label: ctx => {
              if (ctx.datasetIndex === 0) {
                const r = ctx.parsed.y;
                return ` Measured: ${measured[ctx.dataIndex]} mg/L | EQS: ${eqs[ctx.dataIndex]} mg/L | Ratio: ${r}×`;
              }
              return ` EQS Limit (1×)`;
            }
          }
        }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#6A8AAA', font: { size: 11, weight: '600' } }, border: { display: false } },
        y: { grid: { color: 'rgba(255,255,255,0.04)', drawBorder: false }, ticks: { color: '#6A8AAA', font: { size: 10 } }, border: { display: false }, title: { display: true, text: 'Concentration / EQS', color: '#3D5A7A', font: { size: 10 } } }
      },
      animation: { duration: 800 }
    }
  });
}

// ── ANALYTICS TIME-SERIES (full) ──────────────────────────────────
function renderAnalyticsChart(canvasId, param = 'do_vardar', label = 'Dissolved O₂ (mg/L)', color = '#00C2FF') {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const data   = (MEASUREMENTS[param] || MEASUREMENTS.do_vardar).slice(-180);
  const labels = data.map(d => new Date(d.date).toLocaleDateString('en-GB', { day:'numeric', month:'short' }));
  const values = data.map(d => d.value);

  HV_CHARTS[canvasId] = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label,
        data: values,
        borderColor: color,
        backgroundColor: (ctx) => {
          const chart = ctx.chart; const {top, bottom} = chart.chartArea || {};
          if (!top) return `${color}22`;
          const grad = chart.ctx.createLinearGradient(0, top, 0, bottom);
          grad.addColorStop(0, `${color}33`); grad.addColorStop(1, `${color}00`);
          return grad;
        },
        borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, tension: 0.3, fill: true,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: 'rgba(7,20,38,0.96)', borderColor: `${color}66`, borderWidth: 1, titleColor: '#E8F2FF', bodyColor: '#A0B8D8', cornerRadius: 8 }
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.03)', drawBorder: false }, ticks: { color: '#6A8AAA', font: { size: 9 }, maxTicksLimit: 10 }, border: { display: false } },
        y: { grid: { color: 'rgba(255,255,255,0.04)', drawBorder: false }, ticks: { color: '#6A8AAA', font: { size: 10 } }, border: { display: false } }
      }
    }
  });
}

// ── SPARKLINE (KPI cards) ─────────────────────────────────────────
function renderSparkline(canvasId, data, color) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  HV_CHARTS[canvasId] = new Chart(canvas, {
    type: 'line',
    data: {
      labels: data.map((_, i) => i),
      datasets: [{ data, borderColor: color, borderWidth: 1.5, pointRadius: 0, tension: 0.4, fill: false }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: { x: { display: false }, y: { display: false } },
      animation: { duration: 600 }
    }
  });
}

// ── pH TREND (analytics) ──────────────────────────────────────────
function renderPhChart(canvasId) {
  renderAnalyticsChart(canvasId, 'ph_vardar', 'pH', '#8B5CF6');
}
function renderTurbChart(canvasId) {
  renderAnalyticsChart(canvasId, 'turb_vardar', 'Turbidity (NTU)', '#F5C842');
}
function renderCondChart(canvasId) {
  renderAnalyticsChart(canvasId, 'cond_vardar', 'Conductivity (µS/cm)', '#F97316');
}
function renderTempChart(canvasId) {
  renderAnalyticsChart(canvasId, 'temp_vardar', 'Temperature (°C)', '#F43F5E');
}
