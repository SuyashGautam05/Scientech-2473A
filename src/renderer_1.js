/* ═══════════════════════════════════════════════════════════
   STATE
═══════════════════════════════════════════════════════════ */
const state = {
  connected: false,
  running:   false,
  pump:      false,
  solenoid:  false,
  buzzer:    false,
  logging:   false,
  level:     0,       // 0-1
  setpoint:  80,
  logs:      [],
  logCount:  0
};

/* ═══════════════════════════════════════════════════════════
   CANVAS SCENE
═══════════════════════════════════════════════════════════ */
const canvas = document.getElementById('scene');
const ctx    = canvas.getContext('2d');
let animFrame;

function resizeCanvas() {
  const wrap = document.getElementById('canvas-wrap');
  canvas.width  = wrap.clientWidth;
  canvas.height = wrap.clientHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function drawScene() {
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#f0f4fc');
  bg.addColorStop(1, '#e8eef8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Grid lines
  ctx.strokeStyle = 'rgba(42,82,152,0.07)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y < H; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  const cx = W * 0.5;
  const scale = Math.min(W, H) / 700;

  // ── Measuring Tank (left) ────────────────────────────────
  const tankX = W * 0.08, tankY = H * 0.15;
  const tankW = W * 0.16, tankH = H * 0.65;

  // Tank body
  ctx.strokeStyle = '#9ab0d0';
  ctx.lineWidth = 2;
  ctx.fillStyle = '#eef2f9';
  ctx.beginPath();
  ctx.rect(tankX, tankY, tankW, tankH);
  ctx.fill();
  ctx.stroke();

  // Water fill
  const waterH = tankH * state.level;
  const waterY = tankY + tankH - waterH;

  if (waterH > 2) {
    // Animated water gradient
    const wGrad = ctx.createLinearGradient(0, waterY, 0, tankY + tankH);
    wGrad.addColorStop(0, 'rgba(70,140,230,0.65)');
    wGrad.addColorStop(1, 'rgba(30,80,180,0.85)');
    ctx.fillStyle = wGrad;
    ctx.fillRect(tankX + 1, waterY, tankW - 2, waterH);

    // Wave animation on top
    const t = Date.now() / 800;
    ctx.fillStyle = 'rgba(100,170,255,0.3)';
    ctx.beginPath();
    ctx.moveTo(tankX + 1, waterY);
    for (let x = 0; x <= tankW - 2; x++) {
      const wave = Math.sin((x / 20) + t) * 3;
      ctx.lineTo(tankX + 1 + x, waterY + wave);
    }
    ctx.lineTo(tankX + tankW - 1, waterY);
    ctx.closePath();
    ctx.fill();
  }

  // Tank label
  ctx.fillStyle = '#2a5298';
  ctx.font = `bold ${Math.max(9,11*scale)}px Rajdhani`;
  ctx.textAlign = 'center';
  ctx.fillText('MEASURING TANK', tankX + tankW/2, tankY - 22);
  ctx.fillStyle = '#7a8aaa';
  ctx.font = `${Math.max(8,10*scale)}px Rajdhani`;
  ctx.fillText('w/ Ultrasonic Sensor', tankX + tankW/2, tankY - 8);

  // Level gauge marks
  for (let i = 0; i <= 10; i++) {
    const gy = tankY + tankH - (tankH * i / 10);
    ctx.strokeStyle = i % 5 === 0 ? '#9ab0d0' : '#c0cce0';
    ctx.lineWidth = i % 5 === 0 ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(tankX + tankW, gy);
    ctx.lineTo(tankX + tankW + (i % 5 === 0 ? 8 : 4), gy);
    ctx.stroke();
    if (i % 5 === 0) {
      ctx.fillStyle = '#9ab0d0';
      ctx.font = `9px Share Tech Mono`;
      ctx.textAlign = 'left';
      ctx.fillText(i * 10 + '%', tankX + tankW + 10, gy + 4);
    }
  }
  ctx.textAlign = 'center';

  // Setpoint line
  const spY = tankY + tankH - tankH * (state.setpoint / 100);
  ctx.strokeStyle = 'rgba(240,160,32,0.8)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 3]);
  ctx.beginPath();
  ctx.moveTo(tankX); ctx.lineTo(tankX + tankW, spY); ctx.stroke();
  ctx.setLineDash([]);

  // Sensor unit on top
  ctx.fillStyle = '#dce6f4';
  ctx.strokeStyle = '#9ab0d0';
  ctx.lineWidth = 1.5;
  const sensorX = tankX + tankW/2 - 14, sensorY = tankY - 45;
  roundRect(ctx, sensorX, sensorY, 28, 22, 4);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2a5298';
  ctx.font = `bold 9px Share Tech Mono`;
  ctx.fillText('US', tankX + tankW/2, sensorY + 15);

  // ── Pipes ────────────────────────────────────────────────
  const pipeW = 10;
  const pipeColor = '#d0daea';
  const pipeStroke = '#9ab0d0';

  function drawPipe(x1, y1, x2, y2) {
    ctx.fillStyle = pipeColor;
    ctx.strokeStyle = pipeStroke;
    ctx.lineWidth = 1;
    const dx = Math.abs(x2 - x1), dy = Math.abs(y2 - y1);
    if (dx > dy) {
      ctx.fillRect(Math.min(x1,x2), Math.min(y1,y2) - pipeW/2, dx, pipeW);
      ctx.strokeRect(Math.min(x1,x2), Math.min(y1,y2) - pipeW/2, dx, pipeW);
    } else {
      ctx.fillRect(Math.min(x1,x2) - pipeW/2, Math.min(y1,y2), pipeW, dy);
      ctx.strokeRect(Math.min(x1,x2) - pipeW/2, Math.min(y1,y2), pipeW, dy);
    }
  }

  // Bottom outlet pipe
  const outY = tankY + tankH;
  const mainY = H * 0.72;
  drawPipe(tankX + tankW/2, outY, tankX + tankW/2, mainY);
  drawPipe(tankX + tankW/2, mainY, W * 0.6, mainY);

  // ── Valve ────────────────────────────────────────────────
  const valveX = W * 0.38, valveY = mainY;
  ctx.fillStyle = state.solenoid && state.running ? '#dce8f8' : '#e8eef8';
  ctx.strokeStyle = state.solenoid && state.running ? '#2a5298' : '#9ab0d0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(valveX - 12, valveY - 10);
  ctx.lineTo(valveX + 12, valveY + 10);
  ctx.lineTo(valveX + 12, valveY - 10);
  ctx.lineTo(valveX - 12, valveY + 10);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7a8aaa';
  ctx.font = `10px Rajdhani`;
  ctx.fillText('Valve', valveX, valveY + 26);

  // ── Storage Tank (right) ─────────────────────────────────
  const stX = W * 0.55, stY = H * 0.3;
  const stW = W * 0.38, stH = H * 0.58;

  ctx.fillStyle = '#eef2f9';
  ctx.strokeStyle = '#9ab0d0';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.rect(stX, stY, stW, stH); ctx.fill(); ctx.stroke();

  // Storage tank fill (always shows water)
  const stFill = 0.75;
  const stWaterY = stY + stH * (1 - stFill);
  const stGrad = ctx.createLinearGradient(0, stWaterY, 0, stY + stH);
  stGrad.addColorStop(0, 'rgba(70,140,230,0.55)');
  stGrad.addColorStop(1, 'rgba(30,70,180,0.80)');
  ctx.fillStyle = stGrad;
  ctx.fillRect(stX + 1, stWaterY, stW - 2, stH * stFill);

  // Pipe from valve to storage tank
  drawPipe(valveX, valveY, stX + stW/2, valveY);
  drawPipe(stX + stW/2, valveY, stX + stW/2, stY + stH);

  // ── Pump ─────────────────────────────────────────────────
  const pumpX = stX + stW/2 - 20, pumpY = stY + stH + 12;
  ctx.fillStyle = state.pump && state.running ? '#dce8f8' : '#e8eef8';
  ctx.strokeStyle = state.pump && state.running ? '#2a5298' : '#9ab0d0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(pumpX + 20, pumpY + 16, 18, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  // Pump blades
  if (state.pump && state.running) {
    const t = Date.now() / 200;
    ctx.strokeStyle = 'rgba(42,82,152,0.7)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const a = t + i * Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(pumpX + 20, pumpY + 16);
      ctx.lineTo(pumpX + 20 + Math.cos(a) * 12, pumpY + 16 + Math.sin(a) * 12);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = '#9ab0d0';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(pumpX + 20, pumpY + 16);
      ctx.lineTo(pumpX + 20 + Math.cos(a) * 10, pumpY + 16 + Math.sin(a) * 10);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#7a8aaa';
  ctx.font = `10px Rajdhani`;
  ctx.textAlign = 'center';
  ctx.fillText('Pump', pumpX + 20, pumpY + 44);

  // Pump glow when active
  if (state.pump && state.running) {
    ctx.shadowColor = '#2a5298';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(pumpX + 20, pumpY + 16, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Status overlay
  if (!state.connected) {
    ctx.fillStyle = 'rgba(240,244,252,0.75)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#9ab0d0';
    ctx.font = `bold 18px Orbitron`;
    ctx.textAlign = 'center';
    ctx.fillText('CONNECT A COM PORT TO BEGIN', W/2, H/2);
    ctx.font = `13px Rajdhani`;
    ctx.fillStyle = '#b0bcd0';
    ctx.fillText('Use "Select COM" in the menu bar', W/2, H/2 + 28);
  }

  animFrame = requestAnimationFrame(drawScene);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

drawScene();

/* ═══════════════════════════════════════════════════════════
   CLOCK
═══════════════════════════════════════════════════════════ */
function updateClock() {
  document.getElementById('clock-txt').textContent =
    new Date().toLocaleTimeString('en-GB');
}
setInterval(updateClock, 1000);
updateClock();

/* ═══════════════════════════════════════════════════════════
   TABS
═══════════════════════════════════════════════════════════ */
function switchTab(t) {
  document.getElementById('tab-live').classList.toggle('active', t === 'live');
  document.getElementById('tab-log-btn').classList.toggle('active', t === 'log');
  document.getElementById('live-wrap').classList.toggle('hidden', t !== 'live');
  document.getElementById('log-tab').classList.toggle('visible', t === 'log');
}

/* ═══════════════════════════════════════════════════════════
   MODAL
═══════════════════════════════════════════════════════════ */
async function openModal() {
  document.getElementById('modal-overlay').classList.add('visible');
  const ports = await window.api.listPorts();
  const sel = document.getElementById('modal-port');
  sel.innerHTML = '<option value="">Select Port…</option>';
  ports.forEach(p => {
    const o = document.createElement('option');
    o.value = o.textContent = p;
    sel.appendChild(o);
  });
}
function closeModal() {
  document.getElementById('modal-overlay').classList.remove('visible');
}
document.getElementById('modal-overlay').addEventListener('click', e => {
  if (e.target === e.currentTarget) closeModal();
});

/* ═══════════════════════════════════════════════════════════
   CONNECT / DISCONNECT
═══════════════════════════════════════════════════════════ */
async function doConnect() {
  const port = document.getElementById('modal-port').value;
  const baud = document.getElementById('modal-baud').value;
  if (!port) { toast('Select a COM port first', 'error'); return; }
  const r = await window.api.connectPort(port, baud);
  if (r.success) {
    setConnected(true, port);
    closeModal();
    toast(`Connected to ${port} @ ${baud}`, 'success');
  } else {
    toast('Connection failed: ' + r.error, 'error');
  }
}

async function doDisconnect() {
  await window.api.disconnectPort();
  setConnected(false);
  closeModal();
  toast('Disconnected', 'info');
}

function setConnected(yes, portName) {
  state.connected = yes;
  const chip = document.getElementById('chip-conn');
  document.getElementById('chip-txt').textContent = yes ? portName : 'DISCONNECTED';
  chip.classList.toggle('connected', yes);
  ['btn-start','btn-stop'].forEach(id =>
    document.getElementById(id).disabled = !yes
  );
  ['ctrl-start','ctrl-stop','ctrl-pump','ctrl-sol'].forEach(id =>
    document.getElementById(id).disabled = !yes
  );
  if (!yes) {
    state.running = false; state.pump = false; state.solenoid = false;
    updateUI();
  }
}

/* ═══════════════════════════════════════════════════════════
   COMMANDS
═══════════════════════════════════════════════════════════ */
async function cmdStart() {
  const r = await window.api.sendCommand('START');
  if (r.success) { state.running = true; updateUI(); }
}
async function cmdStop() {
  const r = await window.api.sendCommand('STOP');
  if (r.success) { state.running = false; state.pump = false; state.solenoid = false; updateUI(); }
}
async function togglePump() {
  if (!state.running) { toast('Start system first', 'info'); return; }
  const cmd = state.pump ? 'PUMP OFF' : 'PUMP ON';
  const r = await window.api.sendCommand(cmd);
  if (r.success) { state.pump = !state.pump; updateUI(); }
}
async function toggleSolenoid() {
  if (!state.running) { toast('Start system first', 'info'); return; }
  const cmd = state.solenoid ? 'SOL OFF' : 'SOL ON';
  const r = await window.api.sendCommand(cmd);
  if (r.success) { state.solenoid = !state.solenoid; updateUI(); }
}

/* ═══════════════════════════════════════════════════════════
   SETPOINT
═══════════════════════════════════════════════════════════ */
function adjustSetpoint(d) {
  state.setpoint = Math.max(0, Math.min(100, state.setpoint + d));
  document.getElementById('setpoint-display').textContent = state.setpoint;
}

/* ═══════════════════════════════════════════════════════════
   SERIAL DATA PARSER
═══════════════════════════════════════════════════════════ */
window.api.onSerialData(line => {
  // Parse: MODE:MANUAL | RUN:1 | PUMP:0 | SOL:0 | LEVEL_V:x.xx | AI1_V:x.xx | …
  const extract = (key) => {
    const m = line.match(new RegExp(key + ':([\\d.]+)'));
    return m ? parseFloat(m[1]) : null;
  };
  const extractStr = (key) => {
    const m = line.match(new RegExp(key + ':(\\w+)'));
    return m ? m[1] : null;
  };

  const run    = extract('RUN');
  const pump   = extract('PUMP');
  const sol    = extract('SOL');
  const levelV = extract('LEVEL_V');
  const ai1    = extract('AI1_V');
  const ai2    = extract('AI2_V');
  const ai3    = extract('AI3_V');
  const ai4    = extract('AI4_V');

  if (run  !== null) state.running  = !!run;
  if (pump !== null) state.pump     = !!pump;
  if (sol  !== null) state.solenoid = !!sol;

  if (levelV !== null) {
    state.level = Math.min(1, levelV / 5.0);   // 0-5V → 0-100%
    const pct = (state.level * 100).toFixed(1);
    const mA  = (4 + state.level * 16).toFixed(2);  // 4-20mA
    document.getElementById('disp-level').textContent = levelV.toFixed(2);
    document.getElementById('disp-pct').textContent   = pct;
    document.getElementById('disp-mA').textContent    = mA;
    setAI('level', levelV);
  }
  if (ai1 !== null) setAI('ai1', ai1);
  if (ai2 !== null) setAI('ai2', ai2);
  if (ai3 !== null) setAI('ai3', ai3);
  if (ai4 !== null) setAI('ai4', ai4);

  updateUI();
  addLogEntry(line, levelV);
});

window.api.onSerialError(msg => toast('Serial error: ' + msg, 'error'));
window.api.onPortClosed(() => { setConnected(false); toast('Port closed', 'info'); });

function setAI(id, v) {
  const pct = Math.min(100, (v / 5) * 100).toFixed(0) + '%';
  const el = document.getElementById('bar-' + id);
  const vl = document.getElementById('val-' + id);
  if (el) el.style.width = pct;
  if (vl) vl.textContent = v.toFixed(2) + 'V';
}

/* ═══════════════════════════════════════════════════════════
   UI UPDATE
═══════════════════════════════════════════════════════════ */
function updateUI() {
  // Start/stop buttons
  const cStart = document.getElementById('ctrl-start');
  const cStop  = document.getElementById('ctrl-stop');
  const cPump  = document.getElementById('ctrl-pump');
  const cSol   = document.getElementById('ctrl-sol');
  if (cStart) cStart.classList.toggle('active', state.running);
  if (cStop)  cStop.classList.toggle('active', !state.running && state.connected);
  if (cPump)  cPump.classList.toggle('active', state.pump);
  if (cSol)   cSol.classList.toggle('active', state.solenoid);

  // LEDs
  setLED('led-pump', state.pump && state.running, 'green');
  setLED('led-sol',  state.solenoid && state.running, 'yellow');
  setLED('led-vis',  state.running, 'blue');
  setLED('led-buz',  state.buzzer,  'red');
}

function setLED(id, on, color) {
  const el = document.getElementById(id);
  if (!el) return;
  el.className = 'led-ind' + (on ? ` on ${color}` : '');
}

/* ═══════════════════════════════════════════════════════════
   LOGGING
═══════════════════════════════════════════════════════════ */
let isLoggingUI = false;

async function toggleLogging() {
  if (!isLoggingUI) {
    const r = await window.api.startLogging();
    if (!r.success) { toast('Logging cancelled', 'info'); return; }
    isLoggingUI = true;
    document.getElementById('log-btn-txt').textContent = 'Stop Logging';
    document.getElementById('btn-log').classList.add('active');
    document.getElementById('log-file-path').textContent = r.filePath || '';
    toast('Logging started', 'success');
  } else {
    const r = await window.api.stopLogging();
    isLoggingUI = false;
    document.getElementById('log-btn-txt').textContent = 'Start Logging';
    document.getElementById('btn-log').classList.remove('active');
    toast('Logging stopped – file saved', 'info');
  }
}

function addLogEntry(raw, levelV) {
  const now = new Date();
  const ts  = now.toTimeString().split(' ')[0];
  state.logCount++;

  const row = document.createElement('div');
  row.className = 'log-row';
  row.innerHTML = `
    <span class="log-ts">${ts}</span>
    <span class="log-raw">${raw}</span>
    <span class="log-level">${levelV !== null ? levelV.toFixed(2) + 'V' : '—'}</span>
  `;
  const body = document.getElementById('log-body');
  body.appendChild(row);
  body.scrollTop = body.scrollHeight;

  // Keep max 500 rows in DOM
  while (body.children.length > 500) body.removeChild(body.firstChild);

  document.getElementById('log-count').textContent = `${state.logCount} entries`;
}

function clearLog() {
  document.getElementById('log-body').innerHTML = '';
  state.logCount = 0;
  document.getElementById('log-count').textContent = '0 entries';
}

/* ═══════════════════════════════════════════════════════════
   TOAST
═══════════════════════════════════════════════════════════ */
let toastTimer;
function toast(msg, type='info') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.className = '', 3000);
}