/* ═══════════════════════════════════════════════════════════════════
   HydroVision — Data Layer (data.js)
   Realistic demo data: stations, measurements, alerts, AI responses
═══════════════════════════════════════════════════════════════════ */

// ── WFD STATUS COLORS ──────────────────────────────────────────────
const WFD_COLORS = {
  'High':     { bg: 'rgba(11,132,243,0.15)',  text: '#0B84F3', border: 'rgba(11,132,243,0.3)'  },
  'Good':     { bg: 'rgba(20,184,110,0.15)',  text: '#14B86E', border: 'rgba(20,184,110,0.3)'  },
  'Moderate': { bg: 'rgba(245,200,66,0.15)',  text: '#F5C842', border: 'rgba(245,200,66,0.3)'  },
  'Poor':     { bg: 'rgba(249,115,22,0.15)',  text: '#F97316', border: 'rgba(249,115,22,0.3)'  },
  'Bad':      { bg: 'rgba(239,68,68,0.15)',   text: '#EF4444', border: 'rgba(239,68,68,0.3)'   }
};

// ── MONITORING STATIONS ────────────────────────────────────────────
const STATIONS = [
  // Surface Water — Vardar Basin
  { id:'SW001', name:'Vrutok', basin:'Vardar',      river:'Vardar',       type:'SW', lat:41.7822, lng:20.7651, wfd:'High',     wqi:91, status:'online',      params:{ ph:7.42, do:10.2, turb:1.1, cond:145, temp:9.8,  nh4:0.08, no3:0.42, toc:1.2  } },
  { id:'SW002', name:'Skopje · Vardar',  basin:'Vardar', river:'Vardar',  type:'SW', lat:41.9981, lng:21.4254, wfd:'Good',     wqi:79, status:'online',      params:{ ph:7.78, do:8.4,  turb:4.2, cond:310, temp:14.2, nh4:0.21, no3:1.84, toc:3.4  } },
  { id:'SW003', name:'Demir Kapija',     basin:'Vardar', river:'Vardar',  type:'SW', lat:41.4025, lng:22.2512, wfd:'Moderate', wqi:61, status:'online',      params:{ ph:7.95, do:7.1,  turb:8.4, cond:480, temp:16.8, nh4:0.44, no3:3.21, toc:5.8  } },
  { id:'SW004', name:'Negotino',         basin:'Vardar', river:'Vardar',  type:'SW', lat:41.4841, lng:22.0916, wfd:'Moderate', wqi:58, status:'online',      params:{ ph:8.10, do:6.8,  turb:11.2,cond:520, temp:18.1, nh4:0.68, no3:4.12, toc:7.2  } },
  { id:'SW005', name:'Gevgelija',        basin:'Vardar', river:'Vardar',  type:'SW', lat:41.1452, lng:22.4984, wfd:'Good',     wqi:74, status:'online',      params:{ ph:7.88, do:7.9,  turb:5.8, cond:390, temp:17.4, nh4:0.32, no3:2.44, toc:4.1  } },
  // Black Drim Basin
  { id:'SW006', name:'Ohrid · Lake',     basin:'Black Drim', river:'Ohrid Lake', type:'SW', lat:41.1231, lng:20.8016, wfd:'High', wqi:95, status:'online', params:{ ph:7.21, do:11.4, turb:0.4, cond:108, temp:7.2,  nh4:0.02, no3:0.14, toc:0.8  } },
  { id:'SW007', name:'Struga · Drim',   basin:'Black Drim', river:'Crni Drim', type:'SW', lat:41.1756, lng:20.6789, wfd:'Good', wqi:82, status:'online', params:{ ph:7.35, do:9.8,  turb:1.8, cond:178, temp:10.4, nh4:0.09, no3:0.68, toc:1.6  } },
  { id:'SW008', name:'Debar · Drim',    basin:'Black Drim', river:'Crni Drim', type:'SW', lat:41.5231, lng:20.5247, wfd:'Moderate', wqi:63, status:'maintenance', params:{ ph:7.67, do:7.6, turb:6.2, cond:298, temp:13.8, nh4:0.38, no3:2.18, toc:4.8 } },
  // Strumica Basin
  { id:'SW009', name:'Strumica · River', basin:'Strumica', river:'Strumica', type:'SW', lat:41.4376, lng:22.6438, wfd:'Poor', wqi:42, status:'online', params:{ ph:8.24, do:5.2, turb:18.4, cond:680, temp:19.2, nh4:1.24, no3:6.84, toc:12.1 } },
  { id:'SW010', name:'Valandovo',        basin:'Strumica', river:'Strumica', type:'SW', lat:41.3214, lng:22.5561, wfd:'Poor', wqi:39, status:'online', params:{ ph:8.41, do:4.8, turb:24.6, cond:740, temp:20.8, nh4:1.68, no3:8.42, toc:15.4 } },
  // Bregalnica Basin
  { id:'SW011', name:'Štip · Bregalnica',basin:'Bregalnica', river:'Bregalnica', type:'SW', lat:41.7419, lng:22.2011, wfd:'Moderate', wqi:55, status:'online', params:{ ph:7.92, do:6.4, turb:14.2, cond:560, temp:17.6, nh4:0.82, no3:5.12, toc:9.4 } },
  { id:'SW012', name:'Kočani · Br.',    basin:'Bregalnica', river:'Bregalnica', type:'SW', lat:41.9162, lng:22.4088, wfd:'Moderate', wqi:64, status:'online', params:{ ph:7.74, do:7.2, turb:9.8, cond:420, temp:15.4, nh4:0.52, no3:3.44, toc:6.2 } },
  // Pčinja Basin
  { id:'SW013', name:'Kumanovo · Pc.',  basin:'Pčinja',   river:'Pčinja',  type:'SW', lat:42.1321, lng:21.7144, wfd:'Poor', wqi:44, status:'online',  params:{ ph:8.18, do:5.6, turb:20.1, cond:640, temp:18.8, nh4:1.14, no3:7.22, toc:13.2 } },
  // Treska
  { id:'SW014', name:'Makedonski Brod', basin:'Vardar',   river:'Treska',  type:'SW', lat:41.5128, lng:21.2156, wfd:'High', wqi:88, status:'online',   params:{ ph:7.48, do:9.8, turb:1.6, cond:164, temp:11.2, nh4:0.11, no3:0.56, toc:1.4  } },

  // Groundwater — Skopje Basin
  { id:'GW001', name:'Skopje · GW North', basin:'Vardar', river:'Skopje Aquifer',   type:'GW', lat:42.0841, lng:21.3952, wfd:'Good',     wqi:81, status:'online', params:{ ph:7.12, do:6.8,  turb:0.2, cond:410, temp:12.8, nh4:0.04, no3:8.24, toc:0.9  } },
  { id:'GW002', name:'Skopje · GW South', basin:'Vardar', river:'Skopje Aquifer',   type:'GW', lat:41.9512, lng:21.4318, wfd:'Moderate', wqi:59, status:'online', params:{ ph:7.35, do:5.2,  turb:0.4, cond:580, temp:13.4, nh4:0.12, no3:18.4, toc:1.8  } },
  { id:'GW003', name:'Kavadarci · GW',    basin:'Vardar', river:'Tikvesh Aquifer',  type:'GW', lat:41.4321, lng:21.9844, wfd:'Moderate', wqi:52, status:'online', params:{ ph:7.68, do:4.8,  turb:0.6, cond:640, temp:14.8, nh4:0.18, no3:22.8, toc:2.4  } },
  { id:'GW004', name:'Bitola · GW Pelagonija', basin:'Crna', river:'Pelagonija Aquifer', type:'GW', lat:41.0321, lng:21.3388, wfd:'Good', wqi:77, status:'online', params:{ ph:7.24, do:7.1, turb:0.3, cond:380, temp:12.1, nh4:0.07, no3:11.2, toc:1.2 } },
  { id:'GW005', name:'Tetovo · GW Polog', basin:'Vardar', river:'Polog Aquifer',    type:'GW', lat:42.0021, lng:20.9712, wfd:'Poor',     wqi:41, status:'offline', params:{ ph:7.82, do:3.4,  turb:1.2, cond:820, temp:14.2, nh4:0.42, no3:38.6, toc:4.2  } },
  { id:'GW006', name:'Gevgelija · GW',    basin:'Vardar', river:'Gevgelija Aquifer',type:'GW', lat:41.1412, lng:22.5021, wfd:'Good',     wqi:73, status:'online', params:{ ph:7.41, do:6.2,  turb:0.4, cond:460, temp:15.8, nh4:0.09, no3:14.8, toc:1.6  } },
  { id:'GW007', name:'Strumica · GW',     basin:'Strumica', river:'Struma Valley Aq.', type:'GW', lat:41.4382, lng:22.6514, wfd:'Bad',  wqi:28, status:'online', params:{ ph:8.12, do:2.1,  turb:2.4, cond:1240, temp:16.8, nh4:0.84, no3:52.4, toc:8.4 } },
];

// ── MEASUREMENTS / TIME-SERIES ─────────────────────────────────────
function generateTimeSeries(days, baseVal, variance, trend = 0) {
  const arr = [];
  let v = baseVal;
  for (let i = days; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    v += (Math.random() - 0.48) * variance + trend * 0.01;
    v = Math.max(baseVal * 0.5, Math.min(baseVal * 1.5, v));
    arr.push({ date: d.toISOString().split('T')[0], value: +v.toFixed(3) });
  }
  return arr;
}

const MEASUREMENTS = {
  do_vardar:      generateTimeSeries(365, 8.4,  0.6, -0.02),
  ph_vardar:      generateTimeSeries(365, 7.78, 0.15, 0.005),
  turb_vardar:    generateTimeSeries(365, 4.2,  2.1,  0.01),
  cond_vardar:    generateTimeSeries(365, 310,  24,   0.5),
  temp_vardar:    generateTimeSeries(365, 14.2, 3.5,  0),
  nh4_vardar:     generateTimeSeries(365, 0.21, 0.08, 0.001),
  do_ohrid:       generateTimeSeries(365, 11.4, 0.2, -0.001),
  do_strumica:    generateTimeSeries(365, 5.2,  0.8, -0.05),
};

// ── HEAVY METALS (EQS check) ──────────────────────────────────────
const METALS_DATA = {
  labels: ['Fe', 'Mn', 'Zn', 'Cu', 'Pb', 'Cd', 'Cr', 'Ni'],
  measured: [2.84, 0.48, 0.124, 0.018, 0.008, 0.00024, 0.0041, 0.019],
  eqs:      [0.20, 0.05, 0.008, 0.013, 0.0072, 0.00008, 0.0034, 0.008],
};

// ── ALERTS ────────────────────────────────────────────────────────
const ALERTS = [
  { id:'A001', severity:'critical', title:'Fe Exceedance', station:'Strumica · River', stationId:'SW009', parameter:'Iron (Fe)', measured:'2.84 mg/L', threshold:'0.20 mg/L', time:'2025-05-29T08:14:00', type:'threshold', acknowledged:false, description:'Iron concentration 14.2× above EQS limit. Potential industrial discharge upstream. Immediate investigation required.' },
  { id:'A002', severity:'critical', title:'Low Dissolved Oxygen', station:'Strumica GW', stationId:'GW007', parameter:'DO', measured:'2.1 mg/L', threshold:'5.0 mg/L', time:'2025-05-29T07:52:00', type:'threshold', acknowledged:false, description:'Critically low dissolved oxygen in Strumica groundwater aquifer. Risk of fish kill. Contamination event suspected.' },
  { id:'A003', severity:'high',     title:'Nitrate Exceedance', station:'Tetovo · GW Polog', stationId:'GW005', parameter:'NO₃', measured:'38.6 mg/L', threshold:'25.0 mg/L', time:'2025-05-29T06:30:00', type:'threshold', acknowledged:false, description:'Nitrate levels exceeding drinking water standards. Likely agricultural runoff source. Station offline — remote data only.' },
  { id:'A004', severity:'high',     title:'High Turbidity',     station:'Valandovo', stationId:'SW010', parameter:'Turbidity', measured:'24.6 NTU', threshold:'10.0 NTU', time:'2025-05-28T21:18:00', type:'threshold', acknowledged:true,  description:'Extreme turbidity following heavy rainfall event. Sediment loading elevated. Suspended solids exceed Class IV threshold.' },
  { id:'A005', severity:'medium',   title:'pH Elevated',        station:'Negotino', stationId:'SW004', parameter:'pH', measured:'8.41', threshold:'8.30', time:'2025-05-28T18:44:00', type:'threshold', acknowledged:false, description:'pH trending above acceptable range. Possible algal bloom activity. Monitor closely over next 48 hours.' },
  { id:'A006', severity:'medium',   title:'Station Offline',    station:'Tetovo · GW Polog', stationId:'GW005', parameter:'System', measured:'N/A', threshold:'N/A', time:'2025-05-28T14:22:00', type:'sensor', acknowledged:false, description:'Remote telemetry failure. Last successful transmission 14:22 UTC. Field inspection scheduled for 2025-05-30.' },
  { id:'A007', severity:'low',      title:'NH₄ Elevated',       station:'Štip · Bregalnica', stationId:'SW011', parameter:'Ammonium', measured:'0.82 mg/L', threshold:'0.50 mg/L', time:'2025-05-28T10:08:00', type:'threshold', acknowledged:true,  description:'Ammonium concentration slightly above WFD Good status threshold. Likely wastewater treatment plant discharge. WWTP operator notified.' },
];

// ── REPORTS ───────────────────────────────────────────────────────
const REPORTS = [
  { id:'R001', name:'WFD Annual Status Report 2024',         type:'WFD',      date:'2025-01-15', size:'4.2 MB',  format:'pdf',   icon:'📋' },
  { id:'R002', name:'Vardar Basin Q1 2025 Water Quality',   type:'Quarterly',date:'2025-04-01', size:'2.8 MB',  format:'pdf',   icon:'📊' },
  { id:'R003', name:'Groundwater Monitoring Report 2024',    type:'Annual',   date:'2025-02-20', size:'6.1 MB',  format:'pdf',   icon:'💧' },
  { id:'R004', name:'Heavy Metals EQS Compliance 2025',      type:'Compliance',date:'2025-03-10',size:'1.4 MB', format:'xlsx',  icon:'⚗️'  },
  { id:'R005', name:'Strumica Basin Contamination Analysis', type:'Incident', date:'2025-05-15', size:'3.7 MB',  format:'pdf',   icon:'⚠️'  },
];

// ── AI KNOWLEDGE BASE RESPONSES ───────────────────────────────────
const AI_RESPONSES = {
  keywords: {
    'ph': {
      title: 'pH — Acid-Base Balance',
      body: 'pH measures the hydrogen ion concentration in water. The WFD Good Ecological Status target is 6.5–8.5. Values above 8.5 indicate alkalinity stress, often linked to algal photosynthesis or carbonate chemistry. Current Vardar pH: 7.78 — within Good range. Strumica at 8.41 — borderline elevated.',
      icon: '🔬'
    },
    'dissolved oxygen': {
      title: 'Dissolved Oxygen (DO)',
      body: 'DO is critical for aquatic life. Fish require ≥6 mg/L. Acute stress occurs below 4 mg/L. Strumica GW (GW007) currently at 2.1 mg/L — critical. Ohrid Lake maintains excellent DO at 11.4 mg/L due to high elevation and low pollution. DO is inversely correlated with temperature.',
      icon: '🫧'
    },
    'do': {
      title: 'Dissolved Oxygen (DO)',
      body: 'DO is critical for aquatic life. Fish require ≥6 mg/L. Acute stress occurs below 4 mg/L. Strumica GW (GW007) currently at 2.1 mg/L — critical. Ohrid Lake maintains excellent DO at 11.4 mg/L due to high elevation and low pollution. DO is inversely correlated with temperature.',
      icon: '🫧'
    },
    'wfd': {
      title: 'Water Framework Directive (WFD 2000/60/EC)',
      body: 'The WFD establishes a framework for EU water protection, requiring member states to achieve at least Good Ecological and Chemical Status by 2027. Status is classified in 5 levels: High, Good, Moderate, Poor, Bad — based on biological (BQE), hydromorphological, and physico-chemical quality elements. North Macedonia implements WFD as part of EU accession process.',
      icon: '🇪🇺'
    },
    'iron': {
      title: 'Iron (Fe) — Priority Substance',
      body: 'Iron EQS (Environmental Quality Standard): 0.20 mg/L (annual average). Current reading at Strumica: 2.84 mg/L — 14.2× above limit. This indicates significant industrial contamination, likely from mining activities in the Strumica basin. Speciation into Fe²⁺/Fe³⁺ is recommended. WWTP upgrade required.',
      icon: '⚗️'
    },
    'nitrate': {
      title: 'Nitrates (NO₃)',
      body: 'Nitrate threshold for drinking water: 50 mg/L (WHO/EU Drinking Water Directive). WFD Groundwater Good Status: <25 mg/L for most aquifer types. Tetovo GW Polog at 38.6 mg/L exceeds GW threshold. Primary source: agricultural diffuse pollution (fertilizer application in Polog plain). Denitrification measures needed.',
      icon: '🌾'
    },
    'turbidity': {
      title: 'Turbidity',
      body: 'Turbidity indicates suspended particle load. WFD Good status typically requires <5 NTU for rivers. Values >25 NTU indicate severe suspended solids. Current anomaly at Valandovo (24.6 NTU) correlates with recent 48mm precipitation event. Light penetration reduction harms aquatic photosynthesis.',
      icon: '🌊'
    },
    'forecast': {
      title: 'AI Predictive Forecast',
      body: 'Based on seasonal trends and current sensor data: DO at Skopje expected to decrease by ~0.8 mg/L in June–August due to temperature rise (+4°C projected). Turbidity events likely during May–June storm season. Iron exceedances at Strumica predicted to continue — source control essential. Confidence: 78%.',
      icon: '🤖'
    },
    'anomaly': {
      title: 'Anomaly Detection Report',
      body: 'HydroAI has detected 3 statistical anomalies in the last 24 hours: (1) Fe spike at SW009 — Z-score: 4.8σ; (2) DO drop at GW007 — 3.2σ below seasonal norm; (3) pH oscillation at SW004 — diurnal amplitude exceeds 0.8 units. All anomalies flagged for field verification.',
      icon: '⚡'
    },
    'ohrid': {
      title: 'Ohrid Lake — UNESCO Heritage',
      body: 'Lake Ohrid is one of Europe\'s oldest and deepest lakes (~288m). WFD status: HIGH. The endemic biodiversity (≥200 endemic species) makes it critically important. Key threats: eutrophication from urban runoff, tourism pressure, introduced fish species. Current WQI: 95. NO₃ at 0.14 mg/L — excellently low. Ohrid serves as a reference condition for calibrating regional ecological standards.',
      icon: '🏔️'
    },
    'vardar': {
      title: 'Vardar River Basin',
      body: 'The Vardar is North Macedonia\'s largest river (388km), flowing into Greece (Axios). Basin area: 25,433 km². Current WFD status varies from High (Vrutok source) to Moderate (middle reaches, Demir Kapija) due to agricultural and urban pressures. Key monitoring stations: 8 surface water sites from source to border.',
      icon: '🏞️'
    },
    'eqs': {
      title: 'Environmental Quality Standards (EQS)',
      body: 'EQS are concentration limits for priority substances in water. They are set under WFD Annex X and Directive 2013/39/EU. Key EQS for current alerts: Fe=0.20mg/L, Pb=0.0072µg/L, Cd=0.08µg/L, Hg=0.05µg/L. HydroVision monitors 24 priority substances in real-time against these standards.',
      icon: '⚖️'
    },
    'report': {
      title: 'Scientific Report Generation',
      body: 'HydroVision can generate WFD Article 15 status reports, INSPIRE-compliant metadata records, quarterly monitoring summaries, contamination incident reports, and regulatory compliance certificates. All reports use standardized nomenclature (CIS guidance documents) and include uncertainty analysis. Go to Reports → Generate New Report to create a customized document.',
      icon: '📋'
    },
    'default': {
      title: 'HydroAI Environmental Intelligence',
      body: 'I can help you interpret water quality data, explain WFD status classifications, analyze anomalies, forecast parameter trends, and generate scientific reports. Try asking about: pH, dissolved oxygen, turbidity, nitrates, iron, WFD status, Ohrid Lake, Vardar River, anomalies, or forecasts.',
      icon: '🧠'
    }
  },

  suggestions: [
    'What does the WFD status mean?',
    'Explain the Strumica iron anomaly',
    'Forecast DO levels for next month',
    'Why is Ohrid Lake in High status?',
    'What are EQS limits for iron?',
    'Show anomaly detection summary',
    'Generate a basin report',
    'Explain nitrate exceedance at Tetovo',
  ]
};

// ── KPI CONFIGURATION ─────────────────────────────────────────────
const KPI_CONFIG = [
  { key:'stations',   label:'Active Stations', value:'2,694', sub:'of 2,847 total', trend:'+2.4%', dir:'up', color:'blue', icon:'fas fa-broadcast-tower' },
  { key:'wqi',        label:'Avg. WQI Score',  value:'78.4',  sub:'Good status',    trend:'+1.2',  dir:'up', color:'emerald', icon:'fas fa-tachometer-alt' },
  { key:'alerts',     label:'Active Alerts',   value:'7',     sub:'3 critical',     trend:'+3',    dir:'down', color:'rose', icon:'fas fa-bell' },
  { key:'bodies',     label:'Water Bodies',    value:'412',   sub:'WFD monitored',  trend:'0',     dir:'neutral', color:'cyan', icon:'fas fa-water' },
  { key:'samples',    label:'Samples Today',   value:'18,943',sub:'Real-time feeds', trend:'+8.1%', dir:'up', color:'amber', icon:'fas fa-flask' },
];

// ── PARAMETER DEFINITIONS ─────────────────────────────────────────
const PARAM_DEFS = [
  { key:'ph',    label:'pH',            unit:'',       good:[6.5,8.5], warn:[6.0,9.0], barMax:14,  color:'#0B84F3' },
  { key:'do',    label:'Dissolved O₂',  unit:'mg/L',   good:[6,15],    warn:[4,15],    barMax:15,  color:'#00C2FF' },
  { key:'turb',  label:'Turbidity',     unit:'NTU',    good:[0,5],     warn:[0,10],    barMax:50,  color:'#F5C842' },
  { key:'cond',  label:'Conductivity',  unit:'µS/cm',  good:[0,500],   warn:[0,800],   barMax:1200,color:'#8B5CF6' },
  { key:'temp',  label:'Temperature',   unit:'°C',     good:[5,22],    warn:[4,26],    barMax:35,  color:'#F97316' },
  { key:'nh4',   label:'Ammonium NH₄', unit:'mg/L',   good:[0,0.5],   warn:[0,1.0],   barMax:3,   color:'#14B86E' },
  { key:'no3',   label:'Nitrate NO₃',  unit:'mg/L',   good:[0,5],     warn:[0,10],    barMax:60,  color:'#F43F5E' },
  { key:'toc',   label:'TOC',           unit:'mg/L',   good:[0,4],     warn:[0,8],     barMax:20,  color:'#06B6D4' },
];

function getParamStatus(key, val) {
  const d = PARAM_DEFS.find(p => p.key === key);
  if (!d) return 'good';
  if (val >= d.good[0] && val <= d.good[1]) return 'good';
  if (val >= d.warn[0] && val <= d.warn[1]) return 'moderate';
  return 'bad';
}

// ── ALERT STATUS COLORS ───────────────────────────────────────────
const ALERT_COLORS = {
  critical: { bg:'rgba(244,63,94,0.15)',  text:'#EF4444', border:'rgba(244,63,94,0.3)'  },
  high:     { bg:'rgba(249,115,22,0.15)', text:'#F97316', border:'rgba(249,115,22,0.3)' },
  medium:   { bg:'rgba(245,200,66,0.15)', text:'#F5C842', border:'rgba(245,200,66,0.3)' },
  low:      { bg:'rgba(11,132,243,0.15)', text:'#0B84F3', border:'rgba(11,132,243,0.3)' },
};

// ── HEALTH SIMULATION ─────────────────────────────────────────────
const HEALTH_DATA = [
  { name:'Surface Water Net',  pct:96, color:'#14B86E', stations:84  },
  { name:'Groundwater Net',    pct:89, color:'#0B84F3', stations:103 },
  { name:'Data Transmission',  pct:98, color:'#00C2FF', stations:187 },
  { name:'Sensor Calibration', pct:74, color:'#F5C842', stations:138 },
];

// ── ACTIVITY LOG (recent measurements) ───────────────────────────
const ACTIVITY_LOG = [
  { time:'09:14', station:'Vrutok',          param:'DO',          val:'10.2 mg/L',  status:'High',     color:'#0B84F3' },
  { time:'09:11', station:'Ohrid Lake',      param:'pH',          val:'7.21',       status:'High',     color:'#0B84F3' },
  { time:'09:08', station:'Strumica River',  param:'Fe',          val:'2.84 mg/L',  status:'Bad',      color:'#EF4444' },
  { time:'09:05', station:'Skopje GW N',     param:'NO₃',         val:'8.24 mg/L',  status:'Good',     color:'#14B86E' },
  { time:'08:58', station:'Negotino',        param:'Turbidity',   val:'11.2 NTU',   status:'Moderate', color:'#F5C842' },
  { time:'08:52', station:'Gevgelija',       param:'DO',          val:'7.9 mg/L',   status:'Good',     color:'#14B86E' },
  { time:'08:44', station:'Štip · Br.',      param:'NH₄',         val:'0.82 mg/L',  status:'Poor',     color:'#F97316' },
];

// ── ANALYTICS FORECASTS ───────────────────────────────────────────
const FORECASTS = [
  { label:'DO — June Forecast',         val:'7.8',   unit:'mg/L',   badge:'down',   direction:'-0.6' },
  { label:'pH — June Forecast',         val:'7.91',  unit:'',       badge:'up',     direction:'+0.13' },
  { label:'Temp — June Forecast',       val:'18.4',  unit:'°C',     badge:'up',     direction:'+4.2°C' },
  { label:'Turbidity — Storm Risk',     val:'HIGH',  unit:'',       badge:'down',   direction:'May–Jun' },
  { label:'Fe at Strumica — Trend',     val:'3.1',   unit:'mg/L',   badge:'down',   direction:'+0.3' },
  { label:'WQI Basin Avg — Q3',         val:'76.2',  unit:'',       badge:'stable', direction:'-2.2' },
];

// ── ANOMALIES ─────────────────────────────────────────────────────
const ANOMALIES = [
  { type:'critical', icon:'fas fa-exclamation-circle', title:'Fe Spike — SW009 Strumica',      desc:'Z-score: 4.8σ. Iron concentration 14.2× above EQS. Statistical anomaly confirmed.', time:'2h ago' },
  { type:'critical', icon:'fas fa-tint-slash',         title:'DO Collapse — GW007 Strumica',   desc:'3.2σ below seasonal norm. Possible organic contamination or biological oxygen demand surge.', time:'3h ago' },
  { type:'warning',  icon:'fas fa-wave-square',        title:'pH Diurnal Oscillation — SW004', desc:'Diurnal pH amplitude of 0.8 units suggests active algal photosynthesis. Bloom likely.', time:'6h ago' },
  { type:'info',     icon:'fas fa-thermometer-half',   title:'Temp Anomaly — SW010',           desc:'Water temperature 2.8°C above seasonal baseline. Thermal discharge from industrial cooling.', time:'12h ago' },
];

// ── STATION MAINTENANCE LOG ───────────────────────────────────────
const MAINTENANCE_LOGS = {
  'SW001': [
    { time:'2025-05-20', text:'Routine calibration completed. All sensors within ±2% accuracy.' },
    { time:'2025-04-15', text:'Probe replacement: DO electrode (Clark-type) replaced. Unit: #DO-4821.' },
    { time:'2025-03-10', text:'Data gap 03-08 to 03-10 due to telemetry failure. Resolved.' },
  ],
  'SW009': [
    { time:'2025-05-29', text:'CRITICAL: Fe spike detected. SEPA notified. Site inspection dispatched.' },
    { time:'2025-05-15', text:'Upstream survey conducted. Potential discharge source identified (mining facility).' },
    { time:'2025-04-22', text:'Turbidity sensor replaced due to biofouling. New optical probe installed.' },
  ],
};

// ── BASEMAP OPTIONS ───────────────────────────────────────────────
const BASEMAPS = {
  'dark':      { url:'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', name:'Dark (Esri)', attr:'© Esri, HERE, Garmin, © OpenStreetMap contributors' },
  'light':     { url:'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', name:'Light (Esri)', attr:'© Esri, HERE, Garmin, © OpenStreetMap contributors' },
  'satellite': { url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', name:'Satellite (Esri)', attr:'© Esri, Maxar' },
  'osm':       { url:'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', name:'OpenStreetMap', attr:'© OpenStreetMap contributors' },
  'topo':      { url:'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', name:'Topographic', attr:'© OpenTopoMap' },
};
