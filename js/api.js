/* ═══════════════════════════════════════════════════════════════════
   HydroVision — Table API Persistence Layer (api.js)
   REST CRUD for stations, alerts, and readings via RESTful Table API
   Tables: hv_stations · hv_alerts · hv_readings
═══════════════════════════════════════════════════════════════════ */

'use strict';

// ── API CONFIGURATION ─────────────────────────────────────────────
const HV_API = {
  tables: {
    stations: 'hv_stations',
    alerts:   'hv_alerts',
    readings: 'hv_readings',
  },

  // ── Core fetch wrapper with error handling ──────────────────────
  offline: false, // set to true when no Table API backend exists (e.g. GitHub Pages)

  async request(method, path, body = null) {
    if (this.offline) return null;
    try {
      const opts = {
        method,
        headers: { 'Content-Type': 'application/json' },
      };
      if (body) opts.body = JSON.stringify(body);
      const res = await fetch(path, opts);
      if (res.status === 204) return null; // DELETE
      if (!res.ok) {
        const err = await res.text();
        console.warn(`[HydroVision API] ${method} ${path} → ${res.status}: ${err}`);
        return null;
      }
      return await res.json();
    } catch (e) {
      console.warn(`[HydroVision API] Network error: ${e.message}`);
      return null;
    }
  },

  // ── STATIONS ─────────────────────────────────────────────────────

  /** Load all stations from API, merge into STATIONS array */
  async loadStations() {
    const result = await this.request('GET', `tables/${this.tables.stations}?limit=100`);
    if (!result || !result.data || result.data.length === 0) return false;

    // Map API rows back to STATIONS format
    result.data.forEach(row => {
      const idx = STATIONS.findIndex(s => s.id === row.id);
      const mapped = this._rowToStation(row);
      if (idx >= 0) {
        // Merge: preserve real-time simulation values, update persistent fields
        Object.assign(STATIONS[idx], {
          wfd: mapped.wfd,
          status: mapped.status,
          notes: mapped.notes,
        });
      }
    });
    return true;
  },

  /** Save a single station's current state to the API */
  async saveStation(station) {
    // Find the API row ID for this station
    const result = await this.request('GET', `tables/${this.tables.stations}?limit=100`);
    if (!result) return null;
    const row = result.data.find(r => r.id === station.id);
    if (!row) return null;

    return this.request('PATCH', `tables/${this.tables.stations}/${row.gs_id || row.id}`, {
      wfd: station.wfd,
      wqi: Math.round(station.wqi),
      status: station.status,
      ph: +station.params.ph.toFixed(3),
      do_val: +station.params.do.toFixed(3),
      turb: +station.params.turb.toFixed(3),
      cond: +station.params.cond.toFixed(1),
      temp: +station.params.temp.toFixed(2),
      nh4: +station.params.nh4.toFixed(4),
      no3: +station.params.no3.toFixed(3),
      toc: +station.params.toc.toFixed(2),
    });
  },

  /** Update station status and notes */
  async updateStationNotes(stationId, notes) {
    const result = await this.request('GET', `tables/${this.tables.stations}?limit=100`);
    if (!result) return null;
    const row = result.data.find(r => r.id === stationId);
    if (!row) return null;
    const apiId = row.gs_id || row.id;
    return this.request('PATCH', `tables/${this.tables.stations}/${apiId}`, { notes });
  },

  // ── ALERTS ────────────────────────────────────────────────────────

  /** Load all alerts from API, sync into ALERTS array */
  async loadAlerts() {
    const result = await this.request('GET', `tables/${this.tables.alerts}?limit=50&sort=alert_time`);
    if (!result || !result.data || result.data.length === 0) return false;

    // Sync acknowledged status from API into local ALERTS
    result.data.forEach(row => {
      const alert = ALERTS.find(a => a.id === row.id);
      if (alert && typeof row.acknowledged === 'boolean') {
        alert.acknowledged = row.acknowledged;
      }
    });

    // Store API row IDs for future PATCH operations
    window._apiAlertRows = {};
    result.data.forEach(row => {
      window._apiAlertRows[row.id] = row;
    });

    return true;
  },

  /** Acknowledge an alert via API PATCH */
  async acknowledgeAlert(alertId) {
    const rows = window._apiAlertRows || {};
    const row = rows[alertId];
    if (!row) {
      // Try to find it
      const result = await this.request('GET', `tables/${this.tables.alerts}?limit=50`);
      if (!result) return null;
      const found = result.data.find(r => r.id === alertId);
      if (!found) return null;
      return this.request('PATCH', `tables/${this.tables.alerts}/${found.id}`, { acknowledged: true });
    }
    return this.request('PATCH', `tables/${this.tables.alerts}/${row.id}`, { acknowledged: true });
  },

  /** Create a new alert and append to ALERTS array */
  async createAlert(alertData) {
    const result = await this.request('POST', `tables/${this.tables.alerts}`, {
      id:          alertData.id,
      severity:    alertData.severity,
      title:       alertData.title,
      station:     alertData.station,
      station_id:  alertData.stationId,
      parameter:   alertData.parameter,
      measured:    alertData.measured,
      threshold:   alertData.threshold,
      alert_time:  alertData.time,
      type:        alertData.type,
      acknowledged: false,
      description: alertData.description,
    });
    if (result) {
      ALERTS.unshift({ ...alertData, acknowledged: false });
      if (!window._apiAlertRows) window._apiAlertRows = {};
      window._apiAlertRows[alertData.id] = result;
    }
    return result;
  },

  // ── READINGS ──────────────────────────────────────────────────────

  /** Log a sensor reading to the API (called periodically from simulation) */
  async logReading(station) {
    return this.request('POST', `tables/${this.tables.readings}`, {
      id:           `${station.id}-${Date.now()}`,
      station_id:   station.id,
      station_name: station.name,
      read_time:    new Date().toISOString(),
      ph:           +station.params.ph.toFixed(3),
      do_val:       +station.params.do.toFixed(3),
      turb:         +station.params.turb.toFixed(3),
      cond:         +station.params.cond.toFixed(1),
      temp:         +station.params.temp.toFixed(2),
      nh4:          +station.params.nh4.toFixed(4),
      no3:          +station.params.no3.toFixed(3),
      toc:          +station.params.toc.toFixed(2),
      wqi:          Math.round(station.wqi),
    });
  },

  /** Get recent readings for a station */
  async getStationReadings(stationId, limit = 20) {
    const result = await this.request('GET', `tables/${this.tables.readings}?limit=${limit}&sort=read_time`);
    if (!result) return [];
    return result.data.filter(r => r.station_id === stationId);
  },

  // ── UTILS ─────────────────────────────────────────────────────────

  _rowToStation(row) {
    return {
      id:     row.id,
      name:   row.name,
      basin:  row.basin,
      river:  row.river,
      type:   row.type,
      lat:    +row.lat,
      lng:    +row.lng,
      wfd:    row.wfd,
      wqi:    +row.wqi,
      status: row.status,
      notes:  row.notes || '',
      params: {
        ph:   +row.ph,
        do:   +row.do_val,
        turb: +row.turb,
        cond: +row.cond,
        temp: +row.temp,
        nh4:  +row.nh4,
        no3:  +row.no3,
        toc:  +row.toc,
      }
    };
  },

  // ── SYNC STATUS INDICATOR ─────────────────────────────────────────

  _syncTimer: null,
  _syncCount: 0,
  _readingTimer: null,

  /** Start periodic sync: push real-time station data + log readings */
  startSync(intervalMs = 30000) {
    this.stopSync();
    // Initial load
    this.loadAlerts().then(ok => {
      if (ok) showToast('Alert status synced from database', 'success', 2500);
    });
    // Periodic: push readings for 3 random stations every 30s
    this._syncTimer = setInterval(async () => {
      this._syncCount++;
      // Pick 3 random online stations
      const online = STATIONS.filter(s => s.status === 'online');
      const picks  = online.sort(() => Math.random() - 0.5).slice(0, 3);
      for (const s of picks) {
        await this.logReading(s);
      }
      // Update sync indicator
      this._updateSyncUI(true);
    }, intervalMs);

    console.log('[HydroVision API] Sync started — pushing readings every', intervalMs / 1000, 's');
  },

  stopSync() {
    if (this._syncTimer) { clearInterval(this._syncTimer); this._syncTimer = null; }
    if (this._readingTimer) { clearInterval(this._readingTimer); this._readingTimer = null; }
  },

  _updateSyncUI(success) {
    const el = document.getElementById('api-sync-indicator');
    if (!el) return;
    el.className = 'api-sync-dot ' + (success ? 'synced' : 'error');
    el.title = success
      ? `Last sync: ${new Date().toLocaleTimeString('en-GB')} · ${this._syncCount} pushes`
      : 'Sync error — using cached data';
    setTimeout(() => { if (el) el.className = 'api-sync-dot idle'; }, 3000);
  },
};

// ── INIT ON DOM READY ─────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  // Inject sync indicator dot into topbar
  const tbRight = document.querySelector('.tb-right');
  if (tbRight) {
    const dot = document.createElement('div');
    dot.id = 'api-sync-indicator';
    dot.className = 'api-sync-dot idle';
    dot.title = 'Database sync: idle';
    dot.onclick = () => showApiStatus();
    tbRight.insertBefore(dot, tbRight.firstChild);
  }

  // Start sync after app initializes (delayed to let splash finish)
  // On static hosting (e.g. GitHub Pages) there is no Table API backend:
  // probe once and run in demo mode with in-memory data if it is missing.
  setTimeout(async () => {
    let ok = false;
    try {
      const res = await fetch(`tables/${HV_API.tables.stations}?limit=1`);
      ok = res.ok && (res.headers.get('content-type') || '').includes('json');
    } catch (e) { ok = false; }
    if (!ok) {
      HV_API.offline = true;
      const dot = document.getElementById('api-sync-indicator');
      if (dot) { dot.className = 'api-sync-dot idle'; dot.title = 'Demo mode — simulated data, no database'; }
      console.info('[HydroVision API] No backend found — running in demo mode');
      return;
    }
    HV_API.startSync(30000);
  }, 3500);
});

function showApiStatus() {
  if (HV_API.offline) {
    showToast('🧪 Demo mode: all station data is simulated in the browser. No database is connected.', 'info', 5000);
    return;
  }
  const lines = [
    `📡 Tables: hv_stations (${STATIONS.length}), hv_alerts (${ALERTS.length}), hv_readings`,
    `🔄 Sync interval: 30s · ${HV_API._syncCount} pushes since load`,
    `✅ API base: tables/ (relative REST endpoint)`,
  ];
  showToast(lines.join('\n'), 'info', 5000);
}

// ── PATCH acknowledgeAlert to also call API ───────────────────────
// This wraps the existing views.js acknowledgeAlert with an API call
const _origAckAlert = window.acknowledgeAlert;
window.acknowledgeAlert = function(id) {
  if (typeof _origAckAlert === 'function') _origAckAlert(id);
  HV_API.acknowledgeAlert(id).then(ok => {
    if (ok) console.log(`[HydroVision API] Alert ${id} acknowledged in database`);
  });
};
