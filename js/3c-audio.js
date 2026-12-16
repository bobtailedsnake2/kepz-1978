'use strict';
/* =========================================================
   RENDERER
   ========================================================= */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
/* ---------- comfort settings (motion sickness) ---------- */
const CFG = { fov: 90, bob: 0, vig: 1, sens: 1 };   // horizontal FOV, head-bob amount, comfort vignette, turn speed
try { Object.assign(CFG, JSON.parse(localStorage.getItem('kepz-comfort') || '{}')); } catch (e) { }
function saveCfg() { try { localStorage.setItem('kepz-comfort', JSON.stringify(CFG)); } catch (e) { } }
function applyFov() {
  // keep the HORIZONTAL field of view fixed, so wide phone screens don't get a fish-eye stretch
  const v = 2 * Math.atan(Math.tan(CFG.fov * Math.PI / 360) / camera.aspect) * 180 / Math.PI;
  camera.fov = Math.max(42, Math.min(85, v)); camera.updateProjectionMatrix();
}
let RES_H = 300;
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  const rh = RES_H, rw = Math.round(w * rh / h);
  renderer.setSize(rw, rh, false);
  camera.aspect = w / h; applyFov();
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
  // broken factory loudspeaker bus: overdriven, crunchy, horn-limited
  S.paIn = ctx.createGain(); S.paIn.gain.value = 1;
  const shaper = ctx.createWaveShaper();
  { const n = 1024, cur = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; cur[i] = Math.round(Math.tanh(x * 9) / Math.tanh(9) * 20) / 20; } shaper.curve = cur; }
  const paHp = ctx.createBiquadFilter(); paHp.type = 'highpass'; paHp.frequency.value = 450;
  const paPk = ctx.createBiquadFilter(); paPk.type = 'peaking'; paPk.frequency.value = 1700; paPk.Q.value = 1.3; paPk.gain.value = 9;
  const paLp = ctx.createBiquadFilter(); paLp.type = 'lowpass'; paLp.frequency.value = 3200;
  S.paOut = ctx.createGain(); S.paOut.gain.value = 0.3;
  S.paIn.connect(shaper).connect(paHp).connect(paPk).connect(paLp).connect(S.paOut).connect(S.master);
  S.paNoise = ctx.createGain(); S.paNoise.gain.value = 0;
  const pnb = ctx.createBiquadFilter(); pnb.type = 'bandpass'; pnb.frequency.value = 1500; pnb.Q.value = 0.5;
  loop(S.white).connect(pnb).connect(S.paNoise).connect(S.paIn);
  S.paBuzz = ctx.createGain(); S.paBuzz.gain.value = 0;
  const bz = ctx.createOscillator(); bz.type = 'square'; bz.frequency.value = 120; const bzl = ctx.createBiquadFilter(); bzl.type = 'lowpass'; bzl.frequency.value = 1100;
  bz.connect(bzl).connect(S.paBuzz).connect(S.paIn); bz.start();
  S.paSqueal = ctx.createGain(); S.paSqueal.gain.value = 0;
  const sq = ctx.createOscillator(); sq.frequency.value = 2750; const vib = ctx.createOscillator(); vib.frequency.value = 5.5; const vg = ctx.createGain(); vg.gain.value = 30;
  vib.connect(vg).connect(sq.frequency); vib.start(); sq.connect(S.paSqueal).connect(S.paIn); sq.start();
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
function farVerb() {
  if (S.farV) return S.farV;
  const ctx = S.ctx, sr = ctx.sampleRate, len = Math.floor(sr * 3.4), ir = ctx.createBuffer(2, len, sr);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) { const t = i / sr; d[i] = t < 0.06 ? 0 : (Math.random() * 2 - 1) * Math.exp(-(t - 0.06) / 0.75) * 0.5; }
    for (const [t, a] of [[0.19, 0.7], [0.34, 0.45], [0.52, 0.32], [0.81, 0.2]]) { const i = Math.floor((t + c * 0.013) * sr); for (let k = 0; k < 90; k++) d[i + k] += (Math.random() * 2 - 1) * a * Math.exp(-k / 25); }   // slaps off far walls
  }
  const cv = ctx.createConvolver(); cv.buffer = ir;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1300;
  const wet = ctx.createGain(); wet.gain.value = 1.1;
  lp.connect(cv).connect(wet).connect(S.master);
  return (S.farV = lp);
}
// a sound a long way off: thin, muffled direct sound, and most of it arriving as echo
function farDest(sp, wet = 1) {
  const ctx = S.ctx, lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650;
  const dry = ctx.createGain(); dry.gain.value = 0.35; lp.connect(dry).connect(outNode(sp.pan || 0.0001));
  const send = ctx.createGain(); send.gain.value = wet; lp.connect(send).connect(farVerb());
  return lp;
}
function spatialDest(sp) {
  const ctx = S.ctx;
  if (sp.far) return farDest(sp, sp.far);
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
  chime(bad) {
    const dest = bad && S.paIn ? S.paIn : null, k = bad ? 1.6 : 1, d = bad ? 0.985 : 1;   // broken speaker: louder into the clipper, slightly flat
    tone({ f: 659.25 * d, peak: 0.12 * k, dec: 1.6, dest }); tone({ f: 1318.5, peak: 0.02 * k, dec: 1.0, dest });
    tone({ f: 523.25 * d, peak: 0.12 * k, dec: 2.0, when: 0.6, dest }); tone({ f: 1046.5, peak: 0.02 * k, dec: 1.2, when: 0.6, dest });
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
  punch() {   // time recorder: heavy clunk, ratchet, little bell
    noiseHit({ type: 'lowpass', f: 380, peak: 0.7, dec: 0.22 }); tone({ f: 85, peak: 0.3, dec: 0.25, f2: 55 });
    for (let i = 0; i < 5; i++) noiseHit({ type: 'highpass', f: 3500, peak: 0.12, dec: 0.012, when: 0.05 + i * 0.03 });
    noiseHit({ type: 'lowpass', f: 600, peak: 0.45, dec: 0.12, when: 0.22 });
    tone({ f: 1760, peak: 0.08, dec: 1.1, when: 0.26 }); tone({ f: 3520, peak: 0.015, dec: 0.6, when: 0.26 });
  },
  creak() {   // the double door swinging open
    noiseHit({ f: 320, f2: 760, q: 9, peak: 0.12, a: 0.25, dec: 1.3 });
    noiseHit({ f: 900, f2: 520, q: 12, peak: 0.05, a: 0.4, dec: 0.9, when: 0.3 });
    noiseHit({ type: 'lowpass', f: 300, peak: 0.35, dec: 0.25, when: 1.55 }); tone({ f: 70, peak: 0.15, dec: 0.3, when: 1.55 });
  },
  rattle() { for (let i = 0; i < 4; i++) noiseHit({ type: 'lowpass', f: 900, peak: 0.3, dec: 0.05, when: i * 0.09 + Math.random() * 0.03 }); },
  knock(sp) {
    if (!S.ctx) return; const dest = spatialDest(sp);
    for (let i = 0; i < 3; i++) { noiseHit({ type: 'lowpass', f: 420, peak: 0.6 * sp.vol, dec: 0.08, when: i * 0.3, dest }); tone({ f: 110, peak: 0.25 * sp.vol, dec: 0.1, when: i * 0.3, dest }); }
  },
  clatter() {   // every chair turned upside down onto the tables at once
    for (let i = 0; i < 22; i++) {
      const w = Math.random() * 0.9, pan = Math.random() * 1.6 - 0.8;
      noiseHit({ type: 'lowpass', f: 700 + Math.random() * 500, peak: 0.16, dec: 0.06, when: w, pan });
      tone({ f: 150 + Math.random() * 140, peak: 0.06, dec: 0.08, when: w, pan });
    }
  },
  pour() { noiseHit({ type: 'lowpass', f: 600, q: 0.5, peak: 0.25, a: 0.05, dec: 0.9 }); tone({ f: 90, peak: 0.1, dec: 0.3, when: 0.4 }); },
};
function setGain(node, v, tc = 0.03) { if (S.ctx && node) node.gain.setTargetAtTime(v, S.ctx.currentTime, tc); }
