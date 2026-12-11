'use strict';
/* =========================================================
   SCENE ASSEMBLY (3x3 tiled chunks)
   ========================================================= */
const scene = new THREE.Scene();
const FOG_ON = new THREE.Color(0x0b1417), FOG_OFF = new THREE.Color(0x010203);
scene.background = FOG_ON.clone();
scene.fog = new THREE.Fog(FOG_ON.clone(), 3.5, 26);

const OFFSETS = [];
for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) OFFSETS.push([i * CH, j * CH]);

function instantiate(parts, group) {
  const meshes = [];
  for (const [ox, oz] of OFFSETS) for (const p of parts) {
    const m = new THREE.Mesh(p.geo, p.mat);
    m.position.set(ox, 0, oz); m.matrixAutoUpdate = false; m.updateMatrix();
    group.add(m); meshes.push(m);
  }
  return meshes;
}
const world = new THREE.Group(); scene.add(world);
instantiate(staticB.build(), world);
const foodGroup = new THREE.Group(); world.add(foodGroup);
instantiate(foodB.build(), foodGroup);
const cardsGroup = new THREE.Group(); cardsGroup.visible = false; world.add(cardsGroup);
instantiate(cardsB.build(), cardsGroup);
const chairGroup = new THREE.Group(); world.add(chairGroup);
let chairMeshes = instantiate(buildChairs(false), chairGroup);
function rebuildChairs(faceSeat) {
  const parts = buildChairs(faceSeat);
  chairMeshes.forEach(m => { chairGroup.remove(m); });
  chairMeshes = instantiate(parts, chairGroup);
}

// fans & clocks (animated)
const fanBlades = [];
const secondHands = [];
function makeFan() {
  const g = new THREE.Group();
  const rod = new THREE.Mesh(cyl(0.015, 0.015, 0.32, 5), M.cream); rod.position.y = -0.16; g.add(rod);
  const motor = new THREE.Mesh(cyl(0.11, 0.09, 0.12, 10), M.cream); motor.position.y = -0.36; g.add(motor);
  const blades = new THREE.Group(); blades.position.y = -0.42; g.add(blades);
  for (let i = 0; i < 3; i++) {
    const bl = new THREE.Mesh(box(0.62, 0.012, 0.12), M.cream);
    const a = i / 3 * Math.PI * 2;
    bl.position.set(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4); bl.rotation.y = -a; bl.rotation.x = 0.12;
    blades.add(bl);
  }
  return { g, blades };
}
function makeClock() {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(cyl(0.22, 0.22, 0.05, 16), M.metalDark); rim.rotation.x = Math.PI / 2; g.add(rim);
  const face = new THREE.Mesh(plane(0.4, 0.4), M.clock); face.position.z = 0.027; g.add(face);
  const mk = (len, w, z) => {
    const piv = new THREE.Group(); piv.position.z = z;
    const h = new THREE.Mesh(box(w, len, 0.004), M.black); h.position.y = len / 2 - 0.02; piv.add(h);
    g.add(piv); return piv;
  };
  const hr = mk(0.11, 0.018, 0.03); hr.rotation.z = -(7 / 12) * Math.PI * 2;
  const mn = mk(0.16, 0.012, 0.032); mn.rotation.z = 0;
  const sc = mk(0.17, 0.005, 0.034); sc.children[0].material = M.red;
  return { g, sc };
}
for (const [ox, oz] of OFFSETS) {
  for (const [x, z] of FANS) {
    const f = makeFan(); f.g.position.set(ox + x, H - 0.4 + 0.02, oz + z);
    f.blades.rotation.y = R() * 6; world.add(f.g); fanBlades.push(f.blades);
  }
  for (const side of ['W', 'E']) {
    const [x, z, ry] = onWall(side, 0, 2.95);
    const c = makeClock(); c.g.position.set(ox + x + (side === 'W' ? 0.02 : -0.02), 2.95, oz + z); c.g.rotation.y = ry;
    world.add(c.g); secondHands.push(c.sc);
  }
}

/* ---------- lights ---------- */
const amb = new THREE.AmbientLight(0x9cc3cc, 1.0); scene.add(amb);
const POOL = [];
for (let i = 0; i < 9; i++) { const l = new THREE.PointLight(0xdcf5ff, 0, 11, 1.1); scene.add(l); POOL.push(l); }
const AMB_ON = 1.1, AMB_OFF = 0.09, PL_ON = 6.0;
const pilot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff2a1a }));
scene.add(pilot); pilot.visible = false;
const pilotLight = new THREE.PointLight(0xff3020, 0, 6, 1.2); scene.add(pilotLight);

/* ---------- interactables (center chunk only) ---------- */
const hits = [];
function hitBox(type, x, y, z, w, h, d, data = {}) {
  const m = new THREE.Mesh(box(w, h, d), M.hit); m.position.set(x, y, z); m.userData = { type, ...data };
  scene.add(m); hits.push(m); return m;
}
hitBox('trays', -3.78, 1.0, 0, 0.55, 0.35, 0.45);
PANS.forEach(p => hitBox('food', p.x, 0.97, p.z, 1.0, 0.16, 0.6, { food: p.food }));
hitBox('rice', 3.82, 1.15, 0, 0.62, 0.5, 0.62);
hitBox('seat', SEAT.x, 0.6, SEAT.z + 0.2, 0.7, 0.9, 0.9);
PANELS.forEach((p, i) => hitBox('switch', p.x + Math.sin(p.ry) * 0.05, 1.4, p.z + Math.cos(p.ry) * 0.05, 0.45, 0.6, 0.45, { idx: i }));
hitBox('slop', SLOP.x, 0.4, SLOP.z, 0.75, 0.8, 0.75);

/* ---------- tray model ---------- */
const SLOTS = [
  { x: -0.075, z: 0.075, w: 0.27, d: 0.13 },   // rice
  { x: -0.145, z: -0.075, w: 0.12, d: 0.12 },
  { x: 0, z: -0.075, w: 0.12, d: 0.12 },
  { x: 0.145, z: -0.075, w: 0.12, d: 0.12 },
  { x: 0.145, z: 0.075, w: 0.12, d: 0.13 },
];
function makeTray() {
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  add(box(0.46, 0.008, 0.32), M.steel, 0, 0.004, 0);
  const rh = 0.026, ry = rh / 2;
  add(box(0.46, rh, 0.008), M.steel, 0, ry, -0.16); add(box(0.46, rh, 0.008), M.steel, 0, ry, 0.16);
  add(box(0.008, rh, 0.32), M.steel, -0.23, ry, 0); add(box(0.008, rh, 0.32), M.steel, 0.23, ry, 0);
  add(box(0.46, rh * 0.8, 0.006), M.steel, 0, ry * 0.8, 0);
  add(box(0.006, rh * 0.8, 0.16), M.steel, -0.072, ry * 0.8, -0.08);
  add(box(0.006, rh * 0.8, 0.16), M.steel, 0.072, ry * 0.8, -0.08);
  add(box(0.006, rh * 0.8, 0.16), M.steel, 0.075, ry * 0.8, 0.08);
  return g;
}
function addHeap(tray, slot, mat, amount = 1) {
  const s = SLOTS[slot];
  const m = new THREE.Mesh(heapGeo, mat);
  m.position.set(s.x, 0.008, s.z);
  m.scale.set(s.w * 0.44 * (0.6 + 0.4 * amount), 0.045 * amount, s.d * 0.44 * (0.6 + 0.4 * amount));
  m.userData.base = m.scale.clone();
  tray.add(m); return m;
}
const tray = makeTray();
const trayHeaps = [];
const camera = new THREE.PerspectiveCamera(68, 16 / 9, 0.04, 80);
camera.rotation.order = 'YXZ';
scene.add(camera);
const HELD_POS = new THREE.Vector3(0.0, -0.27, -0.47);
function holdTray() { camera.add(tray); tray.position.copy(HELD_POS); tray.rotation.set(0.55, 0, 0); tray.visible = true; }
function putTrayOnTable() { scene.add(tray); tray.position.set(SEAT.x, 0.76, SEAT.tableZ - 0.18); tray.rotation.set(0, Math.PI, 0); }
tray.visible = false; scene.add(tray);

// ghost tray across (event 3)
const ghostTray = makeTray();
addHeap(ghostTray, 0, M.rice, 0.45); addHeap(ghostTray, 1, FOODS[0].mat, 0.3); addHeap(ghostTray, 3, FOODS[5].mat, 0.5); addHeap(ghostTray, 4, FOODS[3].mat, 0.6);
for (const dx of [-0.02, 0.02]) { const c = new THREE.Mesh(box(0.006, 0.006, 0.24), M.wood); c.position.set(0.25 + dx, 0.03, 0); ghostTray.add(c); }
ghostTray.position.set(SEAT.x, 0.76, SEAT.tableZ + 0.2); ghostTray.rotation.y = 0.08;
ghostTray.visible = false; scene.add(ghostTray);
// own name card
const myCard = new THREE.Mesh(box(0.16, 0.08, 0.01), M.nameCard);
myCard.position.set(SEAT.x + 0.3, 0.8, SEAT.tableZ - 0.02); myCard.rotation.y = Math.PI; scene.add(myCard);

/* =========================================================
   RENDERER
   ========================================================= */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
let RES_H = 300;
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  const rh = RES_H, rw = Math.round(w * rh / h);
  renderer.setSize(rw, rh, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();

/* =========================================================
   AUDIO (WebAudio, procedural)
   ========================================================= */
const S = { ctx: null, muted: false };
function audioInit() {
  if (S.ctx) { S.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
  const ctx = new C(); S.ctx = ctx;
  S.master = ctx.createGain(); S.master.gain.value = 0.8; S.master.connect(ctx.destination);
  const len = ctx.sampleRate * 2;
  const wb = ctx.createBuffer(1, len, ctx.sampleRate), wd = wb.getChannelData(0);
  for (let i = 0; i < len; i++) wd[i] = Math.random() * 2 - 1;
  const bb = ctx.createBuffer(1, len, ctx.sampleRate), bd = bb.getChannelData(0);
  let l = 0; for (let i = 0; i < len; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = l * 3.5; }
  S.white = wb; S.brown = bb;
  const loop = (buf) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; };
  // hum
  S.hum = ctx.createGain(); S.hum.gain.value = 0; S.hum.connect(S.master);
  const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 60;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240;
  const g1 = ctx.createGain(); g1.gain.value = 0.06; o1.connect(lp).connect(g1).connect(S.hum); o1.start();
  const o2 = ctx.createOscillator(); o2.frequency.value = 120; const g2 = ctx.createGain(); g2.gain.value = 0.03; o2.connect(g2).connect(S.hum); o2.start();
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 5200; bp.Q.value = 4;
  const g3 = ctx.createGain(); g3.gain.value = 0.025; loop(S.white).connect(bp).connect(g3).connect(S.hum);
  // crowd murmur (only in the dark)
  S.crowd = ctx.createGain(); S.crowd.gain.value = 0; S.crowd.connect(S.master);
  const cb = ctx.createBiquadFilter(); cb.type = 'bandpass'; cb.frequency.value = 420; cb.Q.value = 0.9;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.7; const lg = ctx.createGain(); lg.gain.value = 0.35;
  const cg = ctx.createGain(); cg.gain.value = 0.6; lfo.connect(lg).connect(cg.gain); lfo.start();
  loop(S.brown).connect(cb).connect(cg).connect(S.crowd);
  // PA static
  S.stat = ctx.createGain(); S.stat.gain.value = 0; S.stat.connect(S.master);
  const sb = ctx.createBiquadFilter(); sb.type = 'bandpass'; sb.frequency.value = 1900; sb.Q.value = 0.8;
  loop(S.white).connect(sb).connect(S.stat);
  // announcer voice clips
  S.voiceG = ctx.createGain(); S.voiceG.gain.value = 1.0; S.voiceG.connect(S.master);
  S.voice = [];
  VOICE.forEach((v, i) => {
    if (!v.d) return;   // announcer voice removed: subtitles + chime only
    try {
      const bin = atob(v.d), bytes = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
      ctx.decodeAudioData(bytes.buffer).then(b => { S.voice[i] = b; }).catch(() => { });
    } catch (e) { }
  });
}
/* ---- device Taiwan-Mandarin voice (speechSynthesis) ---- */
const TTS = { ok: false, voice: null, mode: 'clip' };   // device voices disabled: always use the embedded PA clips
function voiceScore(v) {
  let sc = 0;
  if (/zh[-_]TW/i.test(v.lang)) sc += 4;
  if (/美佳|Meijia|HsiaoChen|HsiaoYu|Hanhan|Yating|Google/i.test(v.name)) sc += 3;
  if (/Enhanced|Premium|Natural|加強|優化/i.test(v.name)) sc += 1;
  if (/Zhiwei|Yunjhe|男/i.test(v.name)) sc -= 6;
  return sc;
}
function pickVoice() {
  if (!TTS.ok) return updateVoiceUI();
  let vs = [];
  try { vs = speechSynthesis.getVoices() || []; } catch (e) { }
  const tw = vs.filter(v => /zh[-_]TW/i.test(v.lang) || /臺灣|台灣|Taiwan|Meijia|美佳/i.test(v.name));
  tw.sort((a, b) => voiceScore(b) - voiceScore(a));
  const had = !!TTS.voice;
  TTS.voice = tw[0] || null;
  if (TTS.voice && !had && !TTS.userPicked) TTS.mode = 'device';
  if (!TTS.voice) TTS.mode = 'clip';
  updateVoiceUI();
}
function updateVoiceUI() {
  const info = document.getElementById('voiceInfo'); if (!info) return;
  document.querySelectorAll('[data-voice]').forEach(b => {
    b.classList.toggle('on', b.dataset.voice === TTS.mode);
    if (b.dataset.voice === 'device') b.disabled = !TTS.voice;
  });
  info.textContent = TTS.voice ? (TTS.mode === 'device' ? `使用裝置語音：${TTS.voice.name}` : '老式喇叭音色，口音較不道地') : '這台裝置沒有台灣國語語音，改用老式喇叭版';
}
if (TTS.ok) { try { speechSynthesis.onvoiceschanged = pickVoice; } catch (e) { } setTimeout(pickVoice, 50); setTimeout(pickVoice, 1200); }
document.querySelectorAll('[data-voice]').forEach(b => b.addEventListener('click', (e) => {
  e.stopPropagation(); if (b.disabled) return; TTS.mode = b.dataset.voice; TTS.userPicked = true; updateVoiceUI();
  if (TTS.mode === 'device') speakText('各位同仁請注意。', false, null, true);
}));
function speakText(text, glitch, onEnd, preview) {
  if (!TTS.voice) return false;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = TTS.voice; u.lang = TTS.voice.lang || 'zh-TW';
    u.rate = glitch ? 0.72 : 0.9; u.pitch = glitch ? 0.8 : 1.04; u.volume = S.muted ? 0 : 1;
    if (onEnd) { u.onend = onEnd; u.onerror = onEnd; }
    if (preview) speechSynthesis.cancel();
    speechSynthesis.speak(u);
    return true;
  } catch (e) { return false; }
}
function unlockSpeech() {
  if (!TTS.ok || TTS.mode !== 'device') return;
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.voice = TTS.voice; speechSynthesis.speak(u); } catch (e) { }
}
function playVoice(i) {
  const b = S.voice && S.voice[i]; if (!b) return 0;
  const src = S.ctx.createBufferSource(); src.buffer = b; src.connect(S.voiceG); src.start();
  return b.duration;
}
function env(g, t0, a, peak, dec) {
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + dec);
}
function outNode(pan) {
  if (pan && S.ctx.createStereoPanner) { const p = S.ctx.createStereoPanner(); p.pan.value = pan; p.connect(S.master); return p; }
  return S.master;
}
function noiseHit({ type = 'bandpass', f = 1000, q = 1, peak = 0.3, a = 0.002, dec = 0.08, pan = 0, when = 0, f2 = 0, dest = null } = {}) {
  if (!S.ctx) return;
  const ctx = S.ctx, t = ctx.currentTime + when;
  const s = ctx.createBufferSource(); s.buffer = S.white;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (f2) fl.frequency.linearRampToValueAtTime(f2, t + a + dec);
  const g = ctx.createGain(); env(g, t, a, peak, dec);
  s.connect(fl).connect(g).connect(dest || outNode(pan));
  s.start(t, Math.random() * 1.5); s.stop(t + a + dec + 0.05);
}
function tone({ f = 440, type = 'sine', peak = 0.2, a = 0.004, dec = 0.5, when = 0, pan = 0, f2 = 0, dest = null } = {}) {
  if (!S.ctx) return;
  const ctx = S.ctx, t = ctx.currentTime + when;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + dec);
  const g = ctx.createGain(); env(g, t, a, peak, dec);
  o.connect(g).connect(dest || outNode(pan)); o.start(t); o.stop(t + a + dec + 0.05);
}
/* positional sound relative to the listener (camera) */
function spatial(x, z) {
  const px = camera.position.x, pz = camera.position.z;
  const dx = x - px, dz = z - pz, d = Math.max(0.3, Math.hypot(dx, dz));
  const pan = Math.max(-0.9, Math.min(0.9, (dx * Math.cos(G.yaw) - dz * Math.sin(G.yaw)) / d));
  const front = (dx * -Math.sin(G.yaw) + dz * -Math.cos(G.yaw)) / d;     // 1 ahead, -1 behind
  const vol = 1 / (1 + Math.pow(d / 2.6, 1.35));
  const bright = Math.max(0.15, Math.min(1, 1.15 - d / 14)) * (front < -0.3 ? 0.65 : 1);
  return { vol, pan, bright, d };
}
function spatialDest(sp) {
  const ctx = S.ctx;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700 + 9000 * sp.bright * sp.bright;
  lp.connect(outNode(sp.pan || 0.0001));
  return lp;
}
const sfx = {
  // someone else's plastic slippers on terrazzo: "啪-嗒"
  footOther(sp, heavy = 1) {
    if (!S.ctx) return; const dest = spatialDest(sp), v = sp.vol * heavy;
    noiseHit({ f: 1300 + Math.random() * 500, q: 0.9, peak: 0.34 * v, dec: 0.045, dest });
    tone({ f: 95, peak: 0.16 * v, dec: 0.09, f2: 60, dest });
    noiseHit({ f: 2200 + Math.random() * 600, q: 1.2, peak: 0.13 * v, dec: 0.03, when: 0.075 + Math.random() * 0.02, dest });
    noiseHit({ type: 'highpass', f: 3000, peak: 0.035 * v, a: 0.02, dec: 0.12, when: 0.01, dest });   // scuff
  },
  // a drinking glass hits the floor and shatters
  glass(sp) {
    if (!S.ctx) return; const dest = spatialDest(sp), v = Math.min(1.4, sp.vol * 1.6);
    noiseHit({ type: 'highpass', f: 1500, peak: 0.6 * v, dec: 0.16, dest });
    noiseHit({ f: 5200, q: 1.8, peak: 0.32 * v, a: 0.004, dec: 0.32, dest });
    tone({ f: 140, peak: 0.12 * v, dec: 0.08, f2: 70, dest });
    for (let i = 0; i < 34; i++) {
      const early = i < 22, when = early ? Math.random() * 0.22 : 0.25 + Math.pow(Math.random(), 1.6) * 1.1;
      tone({ f: 2600 + Math.random() * 6200, peak: (early ? 0.07 : 0.035) * v * Math.random(), dec: 0.04 + Math.random() * 0.28, when, dest });
      if (!early && Math.random() < 0.5) noiseHit({ type: 'highpass', f: 4000, peak: 0.05 * v, dec: 0.02, when, dest });
    }
    tone({ f: 4800, peak: 0.03 * v, dec: 0.5, when: 1.6, dest }); tone({ f: 6100, peak: 0.02 * v, dec: 0.3, when: 1.75, dest });  // last shard rolling
  },
  step() { noiseHit({ f: 700 + Math.random() * 500, q: 1.3, peak: 0.1, dec: 0.06 }); tone({ f: 80, peak: 0.05, dec: 0.07, f2: 50 }); },
  clink(pan = 0, vol = 1) { [1870, 2630, 3910, 5230].forEach((f, i) => tone({ f: f * (0.97 + Math.random() * 0.06), peak: 0.045 * vol / (i * 0.4 + 1), dec: 0.5 + Math.random() * 0.4, pan })); },
  click() { noiseHit({ type: 'highpass', f: 3000, peak: 0.5, dec: 0.018 }); tone({ f: 1300, type: 'square', peak: 0.04, dec: 0.025 }); noiseHit({ type: 'lowpass', f: 400, peak: 0.2, dec: 0.05, when: 0.01 }); },
  clunk() { noiseHit({ type: 'lowpass', f: 260, peak: 0.7, dec: 0.35 }); tone({ f: 60, peak: 0.35, dec: 0.5, f2: 35 }); },
  chime() {
    tone({ f: 659.25, peak: 0.12, dec: 1.6 }); tone({ f: 1318.5, peak: 0.02, dec: 1.0 });
    tone({ f: 523.25, peak: 0.12, dec: 2.0, when: 0.6 }); tone({ f: 1046.5, peak: 0.02, dec: 1.2, when: 0.6 });
  },
  scrape(when = 0, pan = 0) { noiseHit({ f: 300, f2: 900, q: 4, peak: 0.12, a: 0.06, dec: 0.5, when, pan }); },
  chop() { noiseHit({ type: 'highpass', f: 2500, peak: 0.1, dec: 0.02 }); tone({ f: 2300 + Math.random() * 400, peak: 0.015, dec: 0.05 }); },
  tubeStart() { for (let i = 0; i < 4; i++) { noiseHit({ type: 'highpass', f: 2000, peak: 0.25, dec: 0.02, when: i * 0.12 + Math.random() * 0.05 }); } },
  wrong() { tone({ f: 180, type: 'square', peak: 0.03, dec: 0.12 }); },
  // near: 0 (far side of room) .. 1 (right under the clock wall)
  tick(hi, vol, pan, near) {
    const bright = 0.45 + 0.55 * near;                      // farther = duller
    noiseHit({ type: 'bandpass', f: (hi ? 4200 : 2700) * bright, q: 1.4, peak: 0.16 * vol, dec: 0.014, pan });
    tone({ f: hi ? 3150 : 2050, peak: 0.022 * vol * bright, dec: 0.025, pan });
    tone({ f: hi ? 900 : 700, peak: 0.016 * vol, dec: 0.045, pan });
    // room echo, stronger when far from the clock
    noiseHit({ type: 'bandpass', f: (hi ? 2600 : 1800) * bright, q: 1.2, peak: 0.05 * vol * (1.2 - near), dec: 0.05, when: 0.07, pan: -pan * 0.5 });
  },
  pour() { noiseHit({ type: 'lowpass', f: 600, q: 0.5, peak: 0.25, a: 0.05, dec: 0.9 }); tone({ f: 90, peak: 0.1, dec: 0.3, when: 0.4 }); },
};
function setGain(node, v, tc = 0.03) { if (S.ctx && node) node.gain.setTargetAtTime(v, S.ctx.currentTime, tc); }
