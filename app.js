'use strict';
/* ==========================================================
   TUBI: tekan tubi untuk push-up board 4 warna
   Semua data disimpan dalam phone (localStorage). Tiada server.
   ========================================================== */

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const pad2 = (n) => String(n).padStart(2, '0');

/* ---------- Zones: app colours come from the palette; `hole` is the board's own colour ---------- */
const ZONES = [
  { id: 'dada',     name: 'Dada',     en: 'Chest',      hole: 'Biru',   holeHex: '#2F8FE6', color: '#E9857A', ink: '#2A2128', hint: 'Dua tangan atas lubang biru, satu tangan setiap belah papan.' },
  { id: 'bahu',     name: 'Bahu',     en: 'Shoulder',   hole: 'Merah',  holeHex: '#E5413B', color: '#A45A5A', ink: '#FFF4F2', hint: 'Tangan atas lubang merah. Badan lurus, core ketat.' },
  { id: 'trisep',   name: 'Trisep',   en: 'Triceps',    hole: 'Ungu',   holeHex: '#A452CF', color: '#6E4652', ink: '#F4D3D3', hint: 'Tangan atas lubang ungu. Siku rapat ke badan.' },
  { id: 'belakang', name: 'Belakang', en: 'Back · Lats', hole: 'Kuning', holeHex: '#E9D23C', color: '#F4D3D3', ink: '#3F3E48', hint: 'Ikut garisan kuning: posisi paling lebar.' },
];
const ZONE = Object.fromEntries(ZONES.map((z) => [z.id, z]));

const LEVELS = [
  { sets: 2, reps: 6 },
  { sets: 2, reps: 8 },
  { sets: 3, reps: 8 },
  { sets: 3, reps: 10 },
  { sets: 3, reps: 12 },
  { sets: 4, reps: 12 },
];
const SESSIONS_PER_LEVEL = 3;
const DAY_SHORT = ['I', 'S', 'R', 'K', 'J', 'S', 'A']; // Isnin..Ahad
const DAY_NAME = ['Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu', 'Ahad'];
const MONTH = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];

/* ---------- Icons (minimal line icons) ---------- */
const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
const I = {
  home: svg('<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>'),
  chart: svg('<path d="M5 20V11M12 20V5M19 20v-6"/>'),
  sliders: svg('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>'),
  moon: svg('<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>'),
  x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  play: svg('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'),
  check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 'stroke-width="2.6"'),
  camera: svg('<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.5"/>'),
  hand: svg('<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11M12 10V4.5a1.5 1.5 0 0 1 3 0V11M15 10.5V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7h-.5a6 6 0 0 1-5-2.7L3.4 14.6a1.6 1.6 0 0 1 2.5-2L9 15V7.5a1.5 1.5 0 0 0-3 0"/>'),
  minus: svg('<path d="M6 12h12"/>'),
  plus: svg('<path d="M12 6v12M6 12h12"/>'),
};
const MARK = `<svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
  <circle cx="16" cy="6.5" r="4.6" fill="#E9857A"/><circle cx="25.5" cy="16" r="4.6" fill="#A45A5A"/>
  <circle cx="16" cy="25.5" r="4.6" fill="#6E4652"/><circle cx="6.5" cy="16" r="4.6" fill="#F4D3D3"/></svg>`;

/* ==========================================================
   Storage
   ========================================================== */
const STORE = 'tubi.v1';
const DEFAULTS = {
  level: 1,
  levelProgress: 0,
  sessions: [],
  settings: { theme: 'auto', mode: 'camera', sens: 50, restSet: 40, restZone: 60, beep: true },
};
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE));
    if (d) return { ...JSON.parse(JSON.stringify(DEFAULTS)), ...d, settings: { ...DEFAULTS.settings, ...(d.settings || {}) } };
  } catch (e) { /* ignore */ }
  return JSON.parse(JSON.stringify(DEFAULTS));
}
let S = load();
const save = () => localStorage.setItem(STORE, JSON.stringify(S));

/* ==========================================================
   Theme
   ========================================================== */
const mq = matchMedia('(prefers-color-scheme: light)');
const currentTheme = () => (S.settings.theme === 'auto' ? (mq.matches ? 'light' : 'dark') : S.settings.theme);
function applyTheme() {
  const t = currentTheme();
  document.documentElement.dataset.theme = t;
  const meta = $('meta[name="theme-color"]');
  const work = $('#work');
  if (!work.hidden && work.style.getPropertyValue('--zc')) meta.content = work.style.getPropertyValue('--zc');
  else meta.content = t === 'light' ? '#F8EFEE' : '#18161B';
}
mq.addEventListener ? mq.addEventListener('change', applyTheme) : mq.addListener(applyTheme);

/* ==========================================================
   Sound + haptics (beep only)
   ========================================================== */
const Sound = {
  ctx: null,
  unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!this.ctx && AC) this.ctx = new AC();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  beep(freq = 880, dur = 0.08, vol = 0.28, when = 0) {
    if (!S.settings.beep || !this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.03);
  },
  rep() { this.beep(880, 0.07); buzz(18); },
  tick() { this.beep(560, 0.07, 0.22); buzz(10); },
  go() { this.beep(990, 0.22, 0.3); buzz(60); },
  setDone() { this.beep(660, 0.1); this.beep(990, 0.16, 0.3, 0.12); buzz([30, 60, 30]); },
  finish() { [660, 830, 990, 1320].forEach((f, i) => this.beep(f, 0.14, 0.3, i * 0.12)); buzz([40, 60, 40, 60, 80]); },
};
const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* ignore */ } };

/* Keep the screen awake during a session */
const Wake = {
  lock: null,
  async on() { try { if ('wakeLock' in navigator) this.lock = await navigator.wakeLock.request('screen'); } catch (e) { /* ignore */ } },
  off() { try { this.lock && this.lock.release(); } catch (e) { /* ignore */ } this.lock = null; },
};
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && W.active) Wake.on(); });

/* ==========================================================
   Camera rep sensor
   Phone lies under the chest, front camera up. When the chest comes
   down, the picture gets dark. Dark = 1 rep, bright again = ready.
   ========================================================== */
class DarkSensor {
  constructor() {
    this.onRep = () => {};
    this.onLevel = () => {};
    this.enabled = false;
    this.state = 'up';
    this.baseline = null;
    this.lastRep = 0;
  }
  async start() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } },
      audio: false,
    });
    this.track = this.stream.getVideoTracks()[0];
    this.video = document.createElement('video');
    this.video.setAttribute('playsinline', '');
    this.video.muted = true;
    this.video.srcObject = this.stream;
    await this.video.play().catch(() => {});
    this.canvas = document.createElement('canvas');
    this.canvas.width = 32;
    this.canvas.height = 24;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.samples = 0;
    this.timer = setInterval(() => this.tick(), 50);
  }
  lockExposure() {
    // Auto-exposure fights us (brightens the dark frame). Lock it where the browser allows.
    try {
      const caps = this.track.getCapabilities ? this.track.getCapabilities() : {};
      if (caps.exposureMode && caps.exposureMode.includes('manual')) {
        this.track.applyConstraints({ advanced: [{ exposureMode: 'manual' }] }).catch(() => {});
      }
    } catch (e) { /* ignore */ }
  }
  thresholds() {
    const down = 0.25 + S.settings.sens * 0.004; // sens 0..100 -> 0.25..0.65
    return { down, up: Math.min(0.92, down + 0.2) };
  }
  tick() {
    if (!this.video || !this.video.videoWidth) return;
    this.ctx.drawImage(this.video, 0, 0, 32, 24);
    const d = this.ctx.getImageData(0, 0, 32, 24).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
    const lum = sum / (d.length / 4);
    if (this.baseline == null) this.baseline = lum;
    if (++this.samples === 20) this.lockExposure();

    // The "open" brightness follows the room slowly, and only while the chest is up.
    if (this.state === 'up') this.baseline += (lum - this.baseline) * (lum > this.baseline ? 0.08 : 0.01);
    const ratio = lum / Math.max(this.baseline, 6);
    const { down, up } = this.thresholds();
    const now = performance.now();
    if (this.state === 'up' && ratio < down) {
      this.state = 'down';
      if (this.enabled && now - this.lastRep > 400) { this.lastRep = now; this.onRep(); }
    } else if (this.state === 'down' && ratio > up) {
      this.state = 'up';
    }
    this.onLevel({ close: Math.min(1, Math.max(0, 1 - ratio)), mark: 1 - down, dim: this.baseline < 14, state: this.state });
  }
  stop() {
    clearInterval(this.timer);
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video = null;
  }
}

/* ==========================================================
   Helpers
   ========================================================== */
const dayKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const mondayIndex = (d) => (d.getDay() + 6) % 7;
function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Selamat pagi';
  if (h < 15) return 'Selamat tengah hari';
  if (h < 19) return 'Selamat petang';
  return 'Selamat malam';
}
function doneDays() { return new Set(S.sessions.map((s) => dayKey(new Date(s.date)))); }
function streak() {
  const days = doneDays();
  const d = new Date();
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const totalReps = () => S.sessions.reduce((a, s) => a + s.total, 0);
const bestSession = () => S.sessions.reduce((a, s) => Math.max(a, s.total), 0);
const levelCfg = () => LEVELS[S.level - 1];
const sessionTarget = () => levelCfg().sets * levelCfg().reps * ZONES.length;
function estimateMin() {
  const L = levelCfg();
  const work = L.sets * ZONES.length * L.reps * 2.6;
  const rest = (L.sets - 1) * ZONES.length * S.settings.restSet + (ZONES.length - 1) * S.settings.restZone;
  return Math.max(1, Math.round((work + rest + 5) / 60));
}
const fmtTime = (sec) => `${Math.floor(sec / 60)}:${pad2(Math.floor(sec % 60))}`;

/* ==========================================================
   Navigation
   ========================================================== */
let tab = 'home';
function go(t) {
  tab = t;
  $$('.screen').forEach((s) => { s.hidden = s.dataset.tab !== t; });
  $$('.nav-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.go === t));
  render();
  window.scrollTo(0, 0);
}
function render() {
  if (tab === 'home') renderHome();
  if (tab === 'progress') renderProgress();
  if (tab === 'settings') renderSettings();
}
$('#nav').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
[['home', I.home], ['progress', I.chart], ['settings', I.sliders]].forEach(([k, ic]) => { $(`.nav-btn[data-go="${k}"]`).innerHTML = ic; });

/* ==========================================================
   Home
   ========================================================== */
function renderHome() {
  const L = levelCfg();
  const days = doneDays();
  const today = new Date();
  const monday = new Date(today);
  monday.setDate(today.getDate() - mondayIndex(today));
  const week = DAY_SHORT.map((lbl, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const k = dayKey(d);
    const cls = [days.has(k) ? 'done' : '', k === dayKey(today) ? 'today' : ''].join(' ');
    return `<div class="day ${cls}"><b>${I.check}</b>${lbl}</div>`;
  }).join('');

  const levels = LEVELS.map((_, i) => {
    const n = i + 1;
    if (n < S.level) return `<div class="lv done">${I.check}<span>${pad2(n)}</span></div>`;
    if (n === S.level) {
      const h = Math.round((S.levelProgress / SESSIONS_PER_LEVEL) * 100);
      return `<div class="lv cur"><div class="fill" style="height:${h}%"></div><span></span><span>${pad2(n)}</span></div>`;
    }
    return `<div class="lv"><span></span><span>${pad2(n)}</span></div>`;
  }).join('');
  const left = SESSIONS_PER_LEVEL - S.levelProgress;
  const levelNote = S.level >= LEVELS.length && left <= 0
    ? 'Level max. Kau dah power, bro.'
    : `${left} sesi lagi untuk naik ke Level ${pad2(Math.min(S.level + 1, LEVELS.length))}.`;
  const st = streak();

  $('#screen-home').innerHTML = `
    <header class="topbar">
      <div class="brand">${MARK}<span class="brand-name">TUBI</span></div>
      <button class="icon-btn" id="themeBtn" aria-label="Tukar tema">${currentTheme() === 'dark' ? I.sun : I.moon}</button>
    </header>

    <section class="greet">
      <p>${greeting()},</p>
      <h1 class="display">Jom tekan.</h1>
    </section>

    <section class="hero">
      <div class="hero-row">
        <div>
          <div class="eyebrow">Today's session · Level ${pad2(S.level)}</div>
          <h2 class="display">4 Zon.<br>Satu Sesi.</h2>
        </div>
        <div class="hero-total"><span class="dot">${sessionTarget()}</span><small>reps</small></div>
      </div>
      <p class="hero-meta">${L.sets} set × ${L.reps} reps setiap zon · ~${estimateMin()} min</p>
      <div class="zone-strip">
        ${ZONES.map((z) => `<div class="zone-chip" style="--c:${z.color}"><i></i>${z.name}</div>`).join('')}
      </div>
      <button class="btn-go" id="startBtn"><span>Jom Mula</span><span class="go-ico">${I.play}</span></button>
    </section>

    <section class="card">
      <div class="card-head">
        <h3 class="card-title">Minggu ni</h3>
        <div class="streak"><span class="dot">${pad2(st)}</span><small>hari streak</small></div>
      </div>
      <div class="week">${week}</div>
    </section>

    <section class="card">
      <div class="card-head">
        <h3 class="card-title">Level</h3>
        <div class="level-num"><span class="dot">${pad2(S.level)}</span><small>/ ${pad2(LEVELS.length)}</small></div>
      </div>
      <div class="levels">${levels}</div>
      <p class="level-note">${levelNote}</p>
    </section>

    <section class="stats">
      <div class="stat"><div class="eyebrow">Total reps</div><span class="dot">${totalReps()}</span></div>
      <div class="stat"><div class="eyebrow">Sesi</div><span class="dot">${S.sessions.length}</span></div>
      <div class="stat"><div class="eyebrow">Best</div><span class="dot">${bestSession()}</span></div>
    </section>
  `;
  $('#themeBtn').onclick = () => {
    S.settings.theme = currentTheme() === 'dark' ? 'light' : 'dark';
    save(); applyTheme(); renderHome();
  };
  $('#startBtn').onclick = openSetup;
}

/* ==========================================================
   Progress
   ========================================================== */
function chart7() {
  const days = [];
  for (let k = 6; k >= 0; k--) {
    const d = new Date();
    d.setDate(d.getDate() - k);
    const key = dayKey(d);
    const reps = S.sessions.filter((s) => dayKey(new Date(s.date)) === key).reduce((a, s) => a + s.total, 0);
    days.push({ key, reps, label: DAY_SHORT[mondayIndex(d)], name: DAY_NAME[mondayIndex(d)], today: k === 0 });
  }
  const Wd = 320, H = 160, padB = 26, padT = 24, bw = 16;
  const base = H - padB;
  const max = Math.max(...days.map((x) => x.reps));
  const scaleMax = Math.max(10, max);
  const step = Wd / 7;
  let bars = '', labels = '', hits = '', top = '';
  days.forEach((x, i) => {
    const cx = step * i + step / 2;
    const xL = cx - bw / 2;
    if (x.reps > 0) {
      const h = Math.max(6, (x.reps / scaleMax) * (base - padT));
      const y = base - h;
      const r = Math.min(4, h, bw / 2);
      bars += `<path class="bar" data-i="${i}" d="M${xL},${base} V${y + r} Q${xL},${y} ${xL + r},${y} H${xL + bw - r} Q${xL + bw},${y} ${xL + bw},${y + r} V${base} Z"/>`;
      if (x.reps === max && !top) top = `<text class="val" x="${cx}" y="${y - 8}" text-anchor="middle">${x.reps}</text>`;
    } else {
      bars += `<rect class="stub" x="${xL}" y="${base - 3}" width="${bw}" height="3" rx="1.5"/>`;
    }
    labels += `<text class="axis ${x.today ? 'today' : ''}" x="${cx}" y="${H - 6}" text-anchor="middle">${x.label}</text>`;
    hits += `<rect data-i="${i}" x="${step * i}" y="0" width="${step}" height="${H}" fill="transparent"/>`;
  });
  const total = days.reduce((a, x) => a + x.reps, 0);
  const table = `<table class="sr-only"><caption>Reps 7 hari</caption><tr><th>Hari</th><th>Reps</th></tr>${days.map((x) => `<tr><td>${x.name}</td><td>${x.reps}</td></tr>`).join('')}</table>`;
  return {
    total,
    days,
    html: `<div class="chart-wrap" id="chart">
      <svg viewBox="0 0 ${Wd} ${H}" role="img" aria-label="Reps 7 hari lepas, jumlah ${total}">
        <line class="base" x1="0" x2="${Wd}" y1="${base + 0.5}" y2="${base + 0.5}"/>
        ${bars}${top}${labels}<g class="hits">${hits}</g>
      </svg>
      <div class="tip" id="tip" style="opacity:0"></div>
      ${table}
    </div>`,
  };
}

function renderProgress() {
  const c = chart7();
  const zoneCards = ZONES.map((z) => {
    let done = 0, target = 0;
    S.sessions.forEach((s) => { done += s.reps[z.id] || 0; target += (s.targets && s.targets[z.id]) || 0; });
    const pct = target ? Math.min(100, Math.round((done / target) * 100)) : 0;
    return `<div class="zcard ${z.id === 'trisep' ? 'low' : ''}" style="--c:${z.color};--ink:${z.ink};--p:${pct}%">
      <div class="left"><div><h3>${z.name}</h3><p>${z.en} · lubang ${z.hole.toLowerCase()}</p></div><span class="reps">${done} reps</span></div>
      <span class="pct dot">${pct}<sup>%</sup></span>
    </div>`;
  }).join('');

  const recent = [...S.sessions].reverse().slice(0, 12);
  const hist = recent.length
    ? `<ul class="hist">${recent.map((s) => {
        const d = new Date(s.date);
        const tgt = s.targets || {};
        const bars = ZONES.map((z) => {
          const o = tgt[z.id] ? Math.max(0.25, Math.min(1, (s.reps[z.id] || 0) / tgt[z.id])) : 0.25;
          return `<i style="--c:${z.color};--o:${o.toFixed(2)}"></i>`;
        }).join('');
        return `<li>
          <div class="mini-zones" aria-hidden="true">${bars}</div>
          <div class="when"><b>${DAY_NAME[mondayIndex(d)]}, ${d.getDate()} ${MONTH[d.getMonth()]}</b><span>Level ${pad2(s.level)} · ${fmtTime(s.dur)} min${s.complete ? '' : ' · tak habis'}</span></div>
          <div class="r"><span class="dot">${s.total}</span><small>reps</small></div>
        </li>`;
      }).join('')}</ul>`
    : `<p class="empty">Belum ada sesi lagi. Jom buat yang pertama!</p>`;

  $('#screen-progress').innerHTML = `
    <header class="topbar"><div class="brand">${MARK}<span class="brand-name">TUBI</span></div></header>
    <h1 class="page-title display">Progress</h1>
    <section class="card">
      <div class="card-head"><h3 class="card-title">Reps · 7 hari</h3><div class="total-chip"><span class="dot">${c.total}</span><small>reps</small></div></div>
      ${c.html}
    </section>
    <div class="group-title eyebrow">Zon otot · % target tercapai</div>
    ${zoneCards}
    <div class="group-title eyebrow">Sejarah</div>
    <section class="card">${hist}</section>
  `;

  // Tooltip on tap / hover
  const wrap = $('#chart');
  const tip = $('#tip');
  const show = (i) => {
    const x = c.days[i];
    const box = wrap.getBoundingClientRect();
    tip.textContent = `${x.name} · ${x.reps} reps`;
    tip.style.left = `${((i + 0.5) / 7) * box.width}px`;
    tip.style.top = '0px';
    tip.style.opacity = 1;
    $$('.bar', wrap).forEach((b) => b.classList.toggle('dim', +b.dataset.i !== i));
  };
  const hide = () => { tip.style.opacity = 0; $$('.bar', wrap).forEach((b) => b.classList.remove('dim')); };
  $$('.hits rect', wrap).forEach((r) => {
    r.addEventListener('pointerenter', () => show(+r.dataset.i));
    r.addEventListener('pointerdown', () => show(+r.dataset.i));
  });
  wrap.addEventListener('pointerleave', hide);
}

/* ==========================================================
   Settings
   ========================================================== */
function seg(key, opts) {
  return `<div class="seg" data-seg="${key}">${opts.map(([v, l]) => `<button data-v="${v}" class="${S.settings[key] === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
}
function stepper(id, val, unit) {
  return `<div class="stepper" data-step="${id}"><button data-d="-1" aria-label="Kurang">${I.minus}</button><output>${val}${unit}</output><button data-d="1" aria-label="Tambah">${I.plus}</button></div>`;
}
function renderSettings() {
  $('#screen-settings').innerHTML = `
    <header class="topbar"><div class="brand">${MARK}<span class="brand-name">TUBI</span></div></header>
    <h1 class="page-title display">Setting</h1>

    <div class="group-title eyebrow">Paparan</div>
    <section class="group">
      <div class="row"><div class="row-label"><b>Tema</b><span>Dual mode: cerah / gelap</span></div>${seg('theme', [['auto', 'Auto'], ['light', 'Cerah'], ['dark', 'Gelap']])}</div>
    </section>

    <div class="group-title eyebrow">Kira rep</div>
    <section class="group">
      <div class="row"><div class="row-label"><b>Sensor</b><span>Kamera bawah dada, atau sentuh skrin</span></div>${seg('mode', [['camera', 'Kamera'], ['touch', 'Sentuh']])}</div>
      <div class="row"><div class="row-label"><b>Sensitiviti</b><span>Tinggi = kira walau tak rapat sangat</span></div><input type="range" id="sens" min="0" max="100" step="5" value="${S.settings.sens}" aria-label="Sensitiviti"></div>
      <div class="row"><div class="row-label"><b>Beep</b><span>Bunyi setiap rep & rehat</span></div><button class="switch ${S.settings.beep ? 'on' : ''}" id="beep" role="switch" aria-checked="${S.settings.beep}" aria-label="Beep"></button></div>
    </section>

    <div class="group-title eyebrow">Sesi</div>
    <section class="group">
      <div class="row"><div class="row-label"><b>Rehat antara set</b><span>Zon sama</span></div>${stepper('restSet', S.settings.restSet, 's')}</div>
      <div class="row"><div class="row-label"><b>Rehat antara zon</b><span>Tukar warna lubang</span></div>${stepper('restZone', S.settings.restZone, 's')}</div>
      <div class="row"><div class="row-label"><b>Level</b><span>${levelCfg().sets} set × ${levelCfg().reps} reps setiap zon</span></div>${stepper('level', pad2(S.level), '')}</div>
    </section>

    <div class="group-title eyebrow">Cara guna</div>
    <section class="card">
      <ol class="howto">
        <li>Letak push-up board atas lantai. Letak phone di tengah, antara dua belah papan, skrin menghadap atas.</li>
        <li>Tekan <b>Jom Mula</b>, bagi izin kamera, buat 1–2 tekan tubi untuk test.</li>
        <li>App bawa kau pusing 4 zon: Dada → Bahu → Trisep → Belakang. Ikut warna lubang yang keluar.</li>
        <li>Siap 3 sesi (90% target) untuk naik level.</li>
      </ol>
    </section>

    <section class="group">
      <div class="row"><div class="row-label"><b>Reset data</b><span>Padam semua sesi & level</span></div><button class="btn-danger" id="reset">Reset</button></div>
    </section>
    <p class="foot">TUBI · data simpan dalam phone ni sahaja</p>
  `;
  const el = $('#screen-settings');
  $$('[data-seg]', el).forEach((g) => g.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    S.settings[g.dataset.seg] = b.dataset.v; save();
    if (g.dataset.seg === 'theme') applyTheme();
    renderSettings();
  }));
  $('#sens').addEventListener('input', (e) => { S.settings.sens = +e.target.value; save(); });
  $('#beep').onclick = () => { S.settings.beep = !S.settings.beep; save(); Sound.unlock(); if (S.settings.beep) Sound.rep(); renderSettings(); };
  $$('[data-step]', el).forEach((g) => g.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = +b.dataset.d, k = g.dataset.step;
    if (k === 'level') {
      const n = Math.min(LEVELS.length, Math.max(1, S.level + d));
      if (n !== S.level) { S.level = n; S.levelProgress = 0; }
    } else {
      S.settings[k] = Math.min(180, Math.max(10, S.settings[k] + d * 5));
    }
    save(); renderSettings();
  }));
  $('#reset').onclick = async () => {
    const ok = await ask('Reset semua?', 'Semua sesi, streak dan level akan dipadam. Tak boleh undo.', 'Ya, reset');
    if (ok) { const keep = S.settings; S = JSON.parse(JSON.stringify(DEFAULTS)); S.settings = keep; save(); renderSettings(); }
  };
}

/* ==========================================================
   Dialog
   ========================================================== */
function ask(title, body, okLabel = 'OK', cancelLabel = 'Batal') {
  return new Promise((resolve) => {
    const wrap = $('#dialog');
    wrap.innerHTML = `<div class="sheet dialog" role="dialog" aria-modal="true"><div class="grab"></div>
      <h2 class="display">${title}</h2><p>${body}</p>
      <div class="dialog-actions"><button class="btn-primary" data-r="1">${okLabel}</button><button class="btn-ghost" data-r="0">${cancelLabel}</button></div></div>`;
    wrap.hidden = false;
    const done = (v) => { wrap.hidden = true; wrap.innerHTML = ''; resolve(v); };
    wrap.onclick = (e) => {
      if (e.target === wrap) return done(false);
      const b = e.target.closest('[data-r]'); if (b) done(b.dataset.r === '1');
    };
  });
}

/* ==========================================================
   Setup sheet (choose sensor, test it)
   ========================================================== */
let sensor = null;
let testReps = 0;

function openSetup() {
  Sound.unlock();
  const wrap = $('#setup');
  wrap.hidden = false;
  testReps = 0;
  drawSetup();
  wrap.onclick = (e) => { if (e.target === wrap) closeSetup(true); };
  if (S.settings.mode === 'camera') startCamera();
}
function closeSetup(stopCam) {
  const wrap = $('#setup');
  wrap.hidden = true;
  wrap.innerHTML = '';
  if (stopCam && sensor) { sensor.stop(); sensor = null; }
}
function drawSetup(msg) {
  const cam = S.settings.mode === 'camera';
  $('#setup').innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="Setup sesi">
    <div class="grab"></div>
    <h2 class="display">Setup sesi</h2>
    <p>Pilih cara app kira rep kau.</p>
    <div class="modes">
      <button class="mode ${cam ? 'on' : ''}" data-mode="camera">${I.camera}<b>Kamera</b><span>Phone bawah dada. Dada turun = 1 rep.</span></button>
      <button class="mode ${!cam ? 'on' : ''}" data-mode="touch">${I.hand}<b>Sentuh</b><span>Sentuh skrin dengan dada / hidung.</span></button>
    </div>
    ${cam ? `
      <div class="diagram">
        <svg viewBox="0 0 96 64" aria-hidden="true">
          <rect x="2" y="44" width="92" height="12" rx="6" fill="none" stroke="currentColor" stroke-width="2"/>
          <circle cx="16" cy="50" r="2.4" fill="currentColor"/><circle cx="80" cy="50" r="2.4" fill="currentColor"/>
          <rect x="40" y="38" width="16" height="9" rx="2.5" fill="#E9857A"/>
          <path d="M48 32V12" stroke="#E9857A" stroke-width="2" stroke-dasharray="3 3"/>
          <path d="M10 10c12-6 64-6 76 0" stroke="currentColor" stroke-width="2" fill="none"/>
        </svg>
        <ol><li>Letak phone di tengah papan.</li><li>Kamera depan menghadap atas.</li><li>Buat 1 tekan tubi untuk test.</li></ol>
      </div>
      <div class="sense">
        <div class="sense-top"><b>Live sensor</b><div class="test-count"><span class="dot" id="testN">${pad2(testReps)}</span><small class="muted">test reps</small></div></div>
        <div class="meter"><i id="meterFill"></i><em id="meterMark"></em></div>
        <p class="sense-note ${msg ? 'warn' : ''}" id="senseNote">${msg || 'Bar penuh sampai garisan = 1 rep dikira.'}</p>
      </div>` : `
      <div class="sense"><p class="sense-note" style="margin:0">Masa set, seluruh skrin jadi butang. Setiap kali dada atau hidung sentuh skrin = 1 rep. Sesuai kalau bilik gelap.</p></div>`}
    <button class="btn-primary" id="beginBtn">Mula sesi</button>
    <button class="btn-ghost" id="cancelSetup">Batal</button>
  </div>`;
  $$('#setup [data-mode]').forEach((b) => b.onclick = () => {
    S.settings.mode = b.dataset.mode; save();
    if (S.settings.mode === 'camera') { drawSetup(); startCamera(); }
    else { if (sensor) { sensor.stop(); sensor = null; } drawSetup(); }
  });
  $('#beginBtn').onclick = () => { closeSetup(false); startSession(); };
  $('#cancelSetup').onclick = () => closeSetup(true);
}
async function startCamera() {
  if (sensor) { bindSetupSensor(); return; }
  sensor = new DarkSensor();
  try {
    await sensor.start();
    bindSetupSensor();
  } catch (e) {
    sensor = null;
    S.settings.mode = 'touch'; save();
    drawSetup();
    const n = $('#setup .sense-note');
    if (n) { n.classList.add('warn'); n.textContent = 'Kamera tak dapat dibuka (izin ditolak?). App guna mode Sentuh. Boleh cuba lagi kat Setting.'; }
  }
}
function bindSetupSensor() {
  sensor.enabled = true;
  sensor.onRep = () => { testReps++; Sound.rep(); const n = $('#testN'); if (n) n.textContent = pad2(testReps); };
  sensor.onLevel = (v) => {
    const f = $('#meterFill'), m = $('#meterMark'), note = $('#senseNote');
    if (!f) return;
    f.style.width = `${(v.close * 100).toFixed(1)}%`;
    m.style.left = `${(v.mark * 100).toFixed(1)}%`;
    if (note) {
      if (v.dim) { note.classList.add('warn'); note.textContent = 'Bilik gelap sangat. Buka lampu, atau guna mode Sentuh.'; }
      else if (note.classList.contains('warn')) { note.classList.remove('warn'); note.textContent = 'Bar penuh sampai garisan = 1 rep dikira.'; }
    }
  };
}

/* ==========================================================
   Workout session
   ========================================================== */
const W = { active: false };

function buildSteps() {
  const L = levelCfg();
  const sets = [];
  ZONES.forEach((z, zi) => { for (let s = 1; s <= L.sets; s++) sets.push({ type: 'set', zone: z, zi, set: s, sets: L.sets, target: L.reps }); });
  const steps = [{ type: 'ready', dur: 5, next: sets[0] }];
  sets.forEach((st, i) => {
    steps.push(st);
    const nx = sets[i + 1];
    if (nx) steps.push({ type: 'rest', dur: nx.zone.id !== st.zone.id ? S.settings.restZone : S.settings.restSet, next: nx });
  });
  return steps;
}

function startSession() {
  Sound.unlock();
  Object.assign(W, {
    active: true,
    steps: buildSteps(),
    i: 0,
    count: 0,
    locked: false,
    startedAt: Date.now(),
    reps: Object.fromEntries(ZONES.map((z) => [z.id, 0])),
    targets: Object.fromEntries(ZONES.map((z) => [z.id, 0])),
    mode: sensor ? 'camera' : 'touch',
    timer: null,
  });
  if (sensor) {
    sensor.enabled = false;
    sensor.onRep = () => addRep(1);
    sensor.onLevel = (v) => {
      const f = $('#wFill'), m = $('#wMark');
      if (f) { f.style.width = `${(v.close * 100).toFixed(1)}%`; m.style.left = `${(v.mark * 100).toFixed(1)}%`; }
    };
  }
  $('#work').hidden = false;
  document.body.style.overflow = 'hidden';
  Wake.on();
  showStep();
}

function segsHtml() {
  const sets = W.steps.filter((s) => s.type === 'set');
  const cur = W.steps[W.i];
  return sets.map((s) => {
    const idx = W.steps.indexOf(s);
    const cls = idx < W.i ? 'done' : (s === cur || (cur.next === s) ? 'now' : '');
    return `<i class="${cls}"></i>`;
  }).join('');
}

function showStep() {
  clearInterval(W.timer);
  const st = W.steps[W.i];
  if (!st) return finish(true);
  if (st.type === 'set') renderSet(st);
  else renderRest(st);
}

function setWorkColors(bg, ink) {
  const w = $('#work');
  if (bg) { w.style.setProperty('--zc', bg); w.style.setProperty('--zi', ink); }
  else { w.style.removeProperty('--zc'); w.style.removeProperty('--zi'); }
  applyTheme();
}

function renderSet(st) {
  const z = st.zone;
  W.count = 0;
  W.locked = false;
  setWorkColors(z.color, z.ink);
  const touch = W.mode === 'touch';
  const w = $('#work');
  w.classList.toggle('touch', touch);
  w.innerHTML = `
    ${touch ? '<div class="tapzone" id="tapzone" aria-label="Sentuh untuk kira rep"></div>' : ''}
    <div class="w-top">
      <button class="w-close" id="wClose" aria-label="Keluar">${I.x}</button>
      <div class="segs">${segsHtml()}</div>
    </div>
    <div class="w-body">
      <span class="hole" style="--h:${z.holeHex}"><i></i>Lubang ${z.hole.toUpperCase()}</span>
      <h2 class="w-zone display">${z.name}</h2>
      <p class="w-sub">${z.en} · Set ${st.set}/${st.sets} · Zon ${st.zi + 1}/4</p>
      <div class="w-count"><span class="n dot" id="wN">00</span><span class="of dot">/${pad2(st.target)}</span></div>
      <p class="w-hint">${touch ? 'Sentuh skrin dengan dada / hidung setiap rep.' : z.hint}</p>
      ${touch ? '' : '<div class="w-meter" aria-hidden="true"><i id="wFill"></i><em id="wMark"></em></div>'}
    </div>
    <div class="w-actions">
      <button id="wMinus" aria-label="Tolak 1 rep">−1</button>
      <button id="wPlus" aria-label="Tambah 1 rep">+1</button>
      <button class="done-btn" id="wDone">Habis set</button>
    </div>`;
  if (sensor) { sensor.enabled = true; sensor.state = 'up'; }
  if (touch) {
    let last = 0;
    $('#tapzone').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const now = performance.now();
      if (now - last > 350) { last = now; addRep(1); }
    });
  }
  $('#wPlus').onclick = () => addRep(1);
  $('#wMinus').onclick = () => addRep(-1);
  $('#wDone').onclick = () => completeSet();
  $('#wClose').onclick = quitSession;
}

function addRep(n) {
  const st = W.steps[W.i];
  if (!W.active || !st || st.type !== 'set' || W.locked) return;
  W.count = Math.max(0, W.count + n);
  const el = $('#wN');
  if (el) {
    el.textContent = pad2(W.count);
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }
  if (n > 0) Sound.rep();
  if (W.count >= st.target && n > 0) {
    W.locked = true;
    setTimeout(completeSet, 450);
  }
}

function completeSet() {
  const st = W.steps[W.i];
  if (!st || st.type !== 'set') return;
  W.locked = true;
  if (sensor) sensor.enabled = false;
  W.reps[st.zone.id] += W.count;
  W.targets[st.zone.id] += st.target;
  W.count = 0;
  W.i++;
  if (W.i >= W.steps.length) return finish(true);
  Sound.setDone();
  showStep();
}

function renderRest(st) {
  setWorkColors(null);
  const ready = st.type === 'ready';
  const nx = st.next;
  const w = $('#work');
  w.classList.remove('touch');
  const C = 2 * Math.PI * 120;
  w.innerHTML = `
    <div class="w-top">
      <button class="w-close" id="wClose" aria-label="Keluar" style="background:var(--surface)">${I.x}</button>
      <div class="segs" style="color:var(--coral)">${segsHtml()}</div>
    </div>
    <div class="w-body">
      <div class="rest-label">
        <div class="eyebrow">${ready ? 'Get ready' : 'Rehat'}</div>
        <h2 class="display">${ready ? 'Ambil posisi' : 'Tarik nafas'}</h2>
      </div>
      <div class="rest-ring">
        <svg viewBox="0 0 260 260"><circle class="trk" cx="130" cy="130" r="120" fill="none" stroke-width="8"/>
          <circle class="prg" id="rPrg" cx="130" cy="130" r="120" fill="none" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="0"/></svg>
        <div class="mid"><span class="dot" id="rT">${ready ? st.dur : fmtTime(st.dur)}</span></div>
      </div>
      <div class="next">
        <div class="sw" style="--c:${nx.zone.color}"></div>
        <div><span>Next up</span><b>${nx.zone.name} · Set ${nx.set}/${nx.sets}</b><span>Lubang ${nx.zone.hole.toLowerCase()} · ${nx.target} reps</span></div>
      </div>
    </div>
    <div class="rest-actions">
      ${ready ? '<button id="rAdd" style="visibility:hidden"></button>' : '<button id="rAdd">+15s</button>'}
      <button class="skip" id="rSkip">${ready ? 'Mula sekarang' : 'Skip rehat'}</button>
    </div>`;
  let end = Date.now() + st.dur * 1000;
  let total = st.dur;
  let lastSec = null;
  const tick = () => {
    const left = Math.max(0, (end - Date.now()) / 1000);
    const sec = Math.ceil(left);
    const t = $('#rT');
    if (t) t.textContent = ready ? sec : fmtTime(sec);
    const p = $('#rPrg');
    if (p) p.style.strokeDashoffset = `${C * (1 - left / total)}`;
    if (sec !== lastSec) {
      if (sec <= 3 && sec > 0) Sound.tick();
      lastSec = sec;
    }
    if (left <= 0) { clearInterval(W.timer); Sound.go(); W.i++; showStep(); }
  };
  W.timer = setInterval(tick, 200);
  tick();
  const add = $('#rAdd');
  if (!ready) add.onclick = () => { end += 15000; total += 15; };
  $('#rSkip').onclick = () => { clearInterval(W.timer); Sound.go(); W.i++; showStep(); };
  $('#wClose').onclick = quitSession;
}

async function quitSession() {
  const any = Object.values(W.reps).some((n) => n > 0) || W.count > 0;
  const ok = await ask('Keluar sesi?', any ? 'Reps yang dah buat akan disimpan, tapi tak dikira untuk naik level.' : 'Sesi ni belum ada rep lagi.', 'Keluar', 'Sambung');
  if (!ok) return;
  const st = W.steps[W.i];
  if (st && st.type === 'set' && W.count > 0) { W.reps[st.zone.id] += W.count; W.targets[st.zone.id] += st.target; }
  finish(false);
}

function finish(complete) {
  clearInterval(W.timer);
  if (sensor) { sensor.stop(); sensor = null; }
  Wake.off();
  const total = Object.values(W.reps).reduce((a, n) => a + n, 0);
  const target = Object.values(W.targets).reduce((a, n) => a + n, 0);
  const dur = Math.round((Date.now() - W.startedAt) / 1000);
  W.active = false;

  if (total === 0) return closeWork();

  const session = { date: new Date().toISOString(), dur, total, reps: W.reps, targets: W.targets, level: S.level, complete };
  S.sessions.push(session);
  let leveled = false;
  if (complete && target > 0 && total / target >= 0.9) {
    S.levelProgress++;
    if (S.levelProgress >= SESSIONS_PER_LEVEL && S.level < LEVELS.length) { S.level++; S.levelProgress = 0; leveled = true; }
    if (S.level >= LEVELS.length) S.levelProgress = Math.min(S.levelProgress, SESSIONS_PER_LEVEL);
  }
  save();
  if (complete) Sound.finish();
  renderDone(session, leveled);
}

function renderDone(s, leveled) {
  setWorkColors(null);
  const w = $('#work');
  w.classList.remove('touch');
  const rows = ZONES.map((z) => {
    const t = s.targets[z.id] || 0;
    const p = t ? Math.min(100, (s.reps[z.id] / t) * 100) : 0;
    return `<div class="zrow" style="--c:${z.color}"><span>${z.name}</span><div class="bar"><i data-w="${p}"></i></div><span>${s.reps[z.id]}/${t}</span></div>`;
  }).join('');
  w.innerHTML = `
    <div class="w-top"></div>
    <div class="w-body">
      <div class="done-hero">
        <div class="eyebrow">${s.complete ? 'Session complete' : 'Sesi tamat awal'}</div>
        <h2 class="display">${s.complete ? 'Siap. Power!' : 'Ok, rehat dulu.'}</h2>
      </div>
      <div class="done-total"><span class="dot">${s.total}</span><small>reps</small></div>
      <p class="done-meta">${fmtTime(s.dur)} min · Level ${pad2(s.level)} · streak ${streak()} hari</p>
      <section class="card">${rows}</section>
      ${leveled ? `<div class="lvup"><span class="dot">${pad2(S.level)}</span><div><b>Naik level!</b><span>${levelCfg().sets} set × ${levelCfg().reps} reps setiap zon mulai sesi depan.</span></div></div>` : ''}
    </div>
    <button class="btn-primary" id="doneBtn">Balik Home</button>`;
  requestAnimationFrame(() => requestAnimationFrame(() => $$('.zrow .bar i', w).forEach((i) => { i.style.width = `${i.dataset.w}%`; })));
  $('#doneBtn').onclick = closeWork;
}

function closeWork() {
  const w = $('#work');
  w.hidden = true;
  w.innerHTML = '';
  setWorkColors(null);
  document.body.style.overflow = '';
  go('home');
}

/* ==========================================================
   Boot
   ========================================================== */
applyTheme();
go('home');

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// Debug/test hook (used by automated screenshots only)
window.__tubi = { S: () => S, addRep, completeSet, startSession, go };
