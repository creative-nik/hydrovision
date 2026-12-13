/* ═══════════════════════════════════════════════════════════════════
   HydroVision — AI Assistant (ai.js)
   Chat UI, typing animation, contextual responses, suggestions
═══════════════════════════════════════════════════════════════════ */

'use strict';

let aiMessageCount = 0;
let isTyping = false;
const AI_GREETING = `Hello! I'm **HydroAI**, your environmental intelligence assistant. I can help you:

• Interpret water quality metrics and WFD status
• Explain parameter anomalies and threshold exceedances  
• Forecast trends using historical data
• Generate scientific summaries and reports
• Answer hydrology and environmental science questions

I'm currently monitoring **${STATIONS.length} stations** across **5 river basins**. There are **${ALERTS.filter(a=>!a.acknowledged).length} active alerts** requiring attention.

How can I help you today?`;

// ── INIT AI PANEL ─────────────────────────────────────────────────
function initAIPanel() {
  const msgs = document.getElementById('ai-messages');
  const sugg = document.getElementById('ai-suggestions');
  if (!msgs) return;
  msgs.innerHTML = '';
  appendAIMessage('ai', AI_GREETING, true);
  renderAISuggestions();
}

// ── RENDER SUGGESTIONS ────────────────────────────────────────────
function renderAISuggestions() {
  const sugg = document.getElementById('ai-suggestions');
  if (!sugg) return;
  sugg.innerHTML = AI_RESPONSES.suggestions.slice(0, 4).map((s, i) => `
    <button class="ai-sug-btn" onclick="sendAIMessageText('${s.replace(/'/g, "\\'")}')">
      ${s}
    </button>`).join('');
}

// ── SEND MESSAGE ──────────────────────────────────────────────────
function sendAIMessage() {
  const input = document.getElementById('ai-input');
  if (!input) return;
  const text = input.value.trim();
  if (!text || isTyping) return;
  input.value = '';
  sendAIMessageText(text);
}

function sendAIMessageText(text) {
  if (!text || isTyping) return;
  appendAIMessage('user', text);
  // Hide suggestions after first message
  const sugg = document.getElementById('ai-suggestions');
  if (sugg && aiMessageCount > 2) sugg.style.display = 'none';
  // Generate response
  setTimeout(() => showAITyping(), 300);
  const delay = 800 + Math.random() * 600;
  setTimeout(() => {
    removeAITyping();
    const resp = generateAIResponse(text);
    appendAIMessage('ai', resp.body, true, resp.title, resp.icon);
    scrollAIMessages();
  }, delay + 400);
}

// ── MESSAGE RENDERING ─────────────────────────────────────────────
function appendAIMessage(role, text, isAI = false, title = '', icon = '') {
  const msgs = document.getElementById('ai-messages');
  if (!msgs) return;
  aiMessageCount++;

  const el = document.createElement('div');
  el.className = `ai-msg ai-msg-${role}`;

  if (role === 'ai') {
    el.innerHTML = `
      <div class="aim-avatar"><i class="fas fa-brain"></i></div>
      <div class="aim-bubble ai">
        ${title ? `<div class="aim-title"><span class="aim-icon">${icon}</span>${title}</div>` : ''}
        <div class="aim-text">${formatAIText(text)}</div>
        <div class="aim-time">${new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</div>
      </div>`;
  } else {
    el.innerHTML = `
      <div class="aim-bubble user">
        <div class="aim-text">${escapeHtml(text)}</div>
        <div class="aim-time">${new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</div>
      </div>
      <div class="aim-avatar user"><span>EA</span></div>`;
  }

  msgs.appendChild(el);
  scrollAIMessages();
}

function showAITyping() {
  isTyping = true;
  const msgs = document.getElementById('ai-messages');
  if (!msgs) return;
  const el = document.createElement('div');
  el.className = 'ai-msg ai-msg-ai ai-typing-row';
  el.id = 'ai-typing-indicator';
  el.innerHTML = `
    <div class="aim-avatar"><i class="fas fa-brain"></i></div>
    <div class="aim-bubble ai" style="padding:14px 16px">
      <div class="ai-typing-dots">
        <span></span><span></span><span></span>
      </div>
    </div>`;
  msgs.appendChild(el);
  scrollAIMessages();
}

function removeAITyping() {
  isTyping = false;
  const el = document.getElementById('ai-typing-indicator');
  if (el) el.remove();
}

function scrollAIMessages() {
  const msgs = document.getElementById('ai-messages');
  if (msgs) setTimeout(() => msgs.scrollTop = msgs.scrollHeight, 50);
}

// ── RESPONSE GENERATION ───────────────────────────────────────────
function generateAIResponse(query) {
  const q = query.toLowerCase();
  const kb = AI_RESPONSES.keywords;

  // Priority keyword matching
  const priority = ['wfd','iron','dissolved oxygen','nitrate','turbidity','ph','ohrid','vardar','eqs','anomaly','forecast','report','do'];
  for (const key of priority) {
    if (q.includes(key) && kb[key]) return kb[key];
  }

  // Station-specific queries
  const station = STATIONS.find(s => q.includes(s.name.toLowerCase()) || q.includes(s.id.toLowerCase()));
  if (station) {
    const c = WFD_COLORS[station.wfd];
    return {
      title: `Station Report: ${station.name}`,
      icon: '📡',
      body: `**${station.name}** (${station.id}) is located in the **${station.basin}** basin.\n\n` +
            `Current WFD Status: **${station.wfd}** | WQI Score: **${station.wqi}/100**\n\n` +
            `Key readings:\n` +
            `• pH: ${station.params.ph} | DO: ${station.params.do} mg/L\n` +
            `• Turbidity: ${station.params.turb} NTU | Temp: ${station.params.temp}°C\n` +
            `• NH₄: ${station.params.nh4} mg/L | NO₃: ${station.params.no3} mg/L\n\n` +
            `Station status: **${station.status}**. ${station.wfd === 'Bad' || station.wfd === 'Poor' ? '⚠️ Immediate attention required.' : '✅ Parameters within acceptable range.'}`
    };
  }

  // Alert queries
  if (q.includes('alert') || q.includes('critical') || q.includes('exceedance')) {
    const criticals = ALERTS.filter(a => a.severity === 'critical');
    return {
      title: 'Active Alert Summary',
      icon: '⚠️',
      body: `There are currently **${ALERTS.length} active alerts** across the monitoring network:\n\n` +
            ALERTS.slice(0,4).map(a => `• **[${a.severity.toUpperCase()}]** ${a.title} — ${a.station} (${a.parameter}: ${a.measured})`).join('\n') +
            `\n\nMost critical: **${criticals[0]?.title || 'None'}**. Navigate to the Alert Center for full details and acknowledgment workflow.`
    };
  }

  // Greeting / general
  if (q.includes('hello') || q.includes('hi ') || q.includes('help')) {
    return {
      title: 'HydroAI — Ready to Assist',
      icon: '👋',
      body: 'Hello! I\'m ready to help you analyze environmental data. You can ask me about:\n\n' +
            '• **Specific stations**: "Tell me about Strumica River"\n' +
            '• **Parameters**: "Explain turbidity"\n' +
            '• **Status**: "What is WFD Good status?"\n' +
            '• **Predictions**: "Forecast DO for June"\n' +
            '• **Science**: "What are EQS limits?"\n\n' +
            'What would you like to know?'
    };
  }

  // Basin summary
  if (q.includes('basin') || q.includes('summary') || q.includes('overview')) {
    const goodPct = Math.round((STATIONS.filter(s => s.wfd === 'High' || s.wfd === 'Good').length / STATIONS.length) * 100);
    return {
      title: 'Basin Network Overview',
      icon: '🗺️',
      body: `The monitoring network covers **5 river basin districts** with ${STATIONS.length} stations:\n\n` +
            `• Vardar Basin: 9 stations (primary basin)\n` +
            `• Black Drim: 3 stations (Ohrid Lake area)\n` +
            `• Strumica: 2 stations (⚠️ contamination concern)\n` +
            `• Bregalnica: 2 stations\n` +
            `• Pčinja: 1 station\n\n` +
            `**${goodPct}%** of stations are in High/Good WFD status. ` +
            `Average WQI: **78.4**. ${ALERTS.filter(a=>a.severity==='critical').length} critical alerts active.`
    };
  }

  return kb['default'];
}

// ── TEXT FORMATTING ───────────────────────────────────────────────
function formatAIText(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>')
    .replace(/^/, '<p>')
    .replace(/$/, '</p>');
}

function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}
