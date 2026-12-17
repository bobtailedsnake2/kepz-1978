'use strict';
/* =========================================================
   HUD
   ========================================================= */
const $ = (id) => document.getElementById(id);
const ui = {
  obj: $('obj'), prompt: $('prompt'), sub: $('sub'), toast: $('toast'), eat: $('eat'), eatFill: $('eatFill'),
  eatLabel: $('eatLabel'), vig: $('vig'), start: $('start'), pause: $('pause'), end: $('end'), fade: $('fade'), hud: $('hud'), clock: $('hudclock'),
};
function setObjective(t) { ui.obj.innerHTML = t; ui.obj.classList.remove('flash'); void ui.obj.offsetWidth; ui.obj.classList.add('flash'); }
let toastT = 0;
function toast(t, d = 3.5) { ui.toast.textContent = t; ui.toast.style.opacity = 1; toastT = d; }

/* broadcast (PA) */
const paQueue = []; let paCur = null, paT = 0;
let paBad = false, paBadT = 0;
function broadcast(ids, glitch = false) {
  const bad = ids[0] >= 4;          // from the 3rd lights-on onward the loudspeaker is falling apart
  if (bad && S.ctx) { paBad = true; paBadT = 0; noiseHit({ type: 'lowpass', f: 300, peak: 0.6, dec: 0.15, dest: S.paIn }); setGain(S.paBuzz, 0.012, 0.05); setGain(S.paNoise, 0.05, 0.05); }
  sfx.chime(bad);
  paQueue.push({ wait: 1.9 });
  ids.forEach(i => paQueue.push({ id: i, text: VOICE[i].sub, glitch, bad }));
}
function updateBadPA(dt) {
  if (!paBad || !S.ctx) return;
  const t = S.ctx.currentTime;
  paBadT += dt;
  // crackle: the noise level jumps around every few frames
  if (Math.random() < dt * 18) S.paNoise.gain.setValueAtTime(0.015 + Math.pow(Math.random(), 3) * 0.32, t);
  // pops and scratches straight through the overdriven horn
  if (Math.random() < dt * 4) noiseHit({ type: 'highpass', f: 900 + Math.random() * 2500, peak: 0.2 + Math.random() * 0.5, dec: 0.008 + Math.random() * 0.03, dest: S.paIn });
  // mains buzz surging
  if (Math.random() < dt * 2) S.paBuzz.gain.setTargetAtTime(0.006 + Math.random() * 0.022, t, 0.05);   // hum stays in the background
  // short dropouts: the cable cuts out
  if (Math.random() < dt * 0.9) { S.paOut.gain.setValueAtTime(0.02, t); S.paOut.gain.setValueAtTime(0.3, t + 0.06 + Math.random() * 0.22); }
  // feedback squeal on the glitching lines
  if (paCur && paCur.glitch && Math.random() < dt * 0.35) { S.paSqueal.gain.setTargetAtTime(0.05 + Math.random() * 0.05, t, 0.15); S.paSqueal.gain.setTargetAtTime(0, t + 0.5 + Math.random() * 0.9, 0.12); }
  // switch the speaker off once the announcement is over
  if (!paCur && !paQueue.length && paBadT > 1) {
    paBad = false;
    setGain(S.paNoise, 0, 0.04); setGain(S.paBuzz, 0, 0.04); setGain(S.paSqueal, 0, 0.04);
    noiseHit({ type: 'lowpass', f: 260, peak: 0.5, dec: 0.12, dest: S.paIn });
  }
}
function updatePA(dt) {
  updateBadPA(dt);
  if (paCur) {
    paT -= dt;
    if (paCur.glitch && paCur.text && Math.random() < dt * 6) {
      const chars = [...paCur.text];
      ui.sub.textContent = '【廣播】' + chars.map(c => Math.random() < 0.12 ? '▒' : c).join('');
    }
    if (paT <= 0) { paCur = null; ui.sub.style.opacity = 0; setGain(S.stat, 0, 0.1); }
  }
  if (!paCur && paQueue.length) {
    paCur = paQueue.shift();
    if (paCur.text) {
      const cur = paCur, say = VOICE[cur.id].say || cur.text;
      if (TTS.mode === 'device' && TTS.voice && !S.muted) {
        paT = 3 + [...say].length * 0.38;           // safety in case onend never fires
        speakText(say, cur.glitch, () => { if (paCur === cur) paT = Math.min(paT, 0.35); });
      } else {
        const dur = playVoice(cur.id);
        paT = dur ? Math.max(1.2, dur - 0.45) : 1.8 + [...cur.text].length * 0.16;
      }
      ui.sub.textContent = '【廣播】' + paCur.text; ui.sub.style.opacity = 1;
      setGain(S.stat, paCur.bad ? 0 : (paCur.glitch ? 0.04 : (TTS.mode === 'device' ? 0.022 : 0.008)), 0.05);
    } else paT = paCur.wait;
  }
}

/* =========================================================
   GAME STATE
   ========================================================= */
const G = {
  started: false, running: false, ended: false,
  pos: new THREE.Vector3(0.5, 0, CZ0 + 1.9), yaw: -0.35, pitch: -0.02,
  bob: 0, stepT: 0, lastSec: -1,
  phase: 'punchIn',      // punchIn, getTray, pickFood, goSeat, eating, cleanup, end2, punchOut, end
  busy: false, chairsUp: false, corrLevel: 1, corrFlickT: 12,
  cx: 0, cz: 0, leftHome: false,
  holding: false, seated: false, sitT: 0, sitFrom: null,
  dishes: [], rice: false,
  progress: 0, eating: false, chopT: 0,
  light: 'on', level: 1, flickT: 0, flickNext: 0,
  bIdx: 0, activeSwitch: -1, lastSwitch: -1, blackouts: 0,
  secDir: 1, sec: 0, time: 0,
  crowdT: 0, crowdOn: false,
  ghost: { ev: null, nextFoot: 99, glassT: 99, glassDone: true },
  ambientFlickT: 8,
};
const keys = {};
let MOBILE = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
// phones: turn speed starts at 0.6 (also resets older saved settings once)
function mobileSensDefault() { if (MOBILE && !(CFG.v >= 2)) { CFG.sens = 0.6; CFG.v = 2; saveCfg(); } }
mobileSensDefault();
const T = {
  eat: () => MOBILE ? '按住「吃」' : '按住滑鼠左鍵',
  stand: () => MOBILE ? '按「起身」' : '按 E 起身',
};
let locked = false, mouseDown = false;

let freeLook = false, everLocked = false;
function requestLock() {
  if (!canvas.requestPointerLock) { lockFailed(); return; }
  // raw (unaccelerated) mouse input where supported: avoids the sudden jumps some browsers produce
  const plain = () => { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => lockFailed()); } catch (e) { lockFailed(); } };
  try {
    const r = canvas.requestPointerLock({ unadjustedMovement: true });
    if (r && r.catch) r.catch(plain);
  } catch (e) { plain(); }
}
let skipMouse = 0;
function lockFailed() {
  if (freeLook) return;
  freeLook = true; G.running = true; ui.pause.style.display = 'none';
  toast('這個視窗無法鎖定滑鼠：按住右鍵拖曳轉視角，空白鍵吃飯', 6);
}
document.addEventListener('pointerlockerror', lockFailed);
document.addEventListener('contextmenu', (e) => { if (G.started) e.preventDefault(); });
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === canvas;
  if (locked) { everLocked = true; skipMouse = 2; }   // the first events after locking can carry a huge jump
  if (!locked && everLocked && G.started && !G.ended) { ui.pause.style.display = 'flex'; G.running = false; }
  if (locked) { ui.pause.style.display = 'none'; G.running = true; }
});
document.addEventListener('mousemove', (e) => {
  if (!locked && !(freeLook && G.running && (e.buttons & 3))) return;
  if (skipMouse > 0) { skipMouse--; return; }
  // browsers occasionally report one bogus giant movement under pointer lock: drop it
  if (Math.abs(e.movementX) > 220 || Math.abs(e.movementY) > 220) return;
  G.yaw -= e.movementX * 0.0022 * CFG.sens; G.pitch -= e.movementY * 0.0022 * CFG.sens;
  G.pitch = Math.max(-1.45, Math.min(1.45, G.pitch));
});
document.addEventListener('mousedown', (e) => { if ((locked || (freeLook && G.running)) && e.button === 0) mouseDown = true; });
document.addEventListener('mouseup', (e) => { if (e.button === 0) mouseDown = false; });
document.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (!G.running) return;
  if (e.code === 'KeyE') interact();
  if (e.code === 'KeyM') { S.muted = !S.muted; if (S.muted && TTS.ok) try { speechSynthesis.cancel(); } catch (e) { } if (S.master) S.master.gain.value = S.muted ? 0 : 0.8; toast(S.muted ? '靜音' : '聲音開啟', 1.2); }
  if (e.code === 'Space' && G.seated) mouseDown = true;
});
document.addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'Space') mouseDown = false; });

document.querySelectorAll('[data-res]').forEach(b => b.addEventListener('click', (e) => {
  e.stopPropagation();
  RES_H = +b.dataset.res; resize();
  document.querySelectorAll('[data-res]').forEach(x => x.classList.toggle('on', x === b));
}));
/* ---------- level select (visible on the title card) ---------- */
const CHECKPOINTS = [
  ['l1', '第一關　食堂｜開場（打卡上班）'],
  ['l1-eat', '第一關　食堂｜吃飯中'],
  ['l1-b3', '第一關　食堂｜第三次熄燈前'],
  ['l1-out', '第一關　食堂｜打卡下班'],
  ['l2', '第二關　宿舍｜開場（走廊）'],
  ['l2-203', '第二關　宿舍｜去 203 找莉華'],
  ['l2-201', '第二關　宿舍｜讀完 203 的紙條'],
  ['l2-stairs', '第二關　宿舍｜拿到籃球之後'],
  ['l2-court', '第二關　宿舍｜中庭球場'],
  ['l3', '第三關　運動時間｜中庭球場'],
  ['l3-late', '第三關　運動時間｜最後一次撿球前'],
];
const levelSel = $('levelSel');
levelSel.innerHTML = CHECKPOINTS.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
{ const h = (location.hash || '').replace('#', '').replace(/^level-1/, 'l1').replace(/^level-2/, 'l2').replace(/^level-3/, 'l3'); if (CHECKPOINTS.some(c => c[0] === h)) levelSel.value = h; }
function syncTitle() {
  const two = levelSel.value.startsWith('l2'), three = levelSel.value.startsWith('l3');
  $('lvTitle').textContent = three ? '第三關　運動時間　20:30' : two ? '第二關　宿舍　19:00' : '第一關　食堂　19:00';
  $('lvLede').innerHTML = three ? '中庭的球場，燈還亮著。<br>說好要一起打球的。妳先投幾球，等她們來。' : two ? '吃過飯了。晚間活動時間，七點到九點半。<br>妳想找美心和莉華去打籃球。她們住 202 和 203。' : '晚班七點半開工。現在是七點，先打卡，再去放飯。<br>食堂裡，只剩你一個人。';
}
if (window.KEPZ_BDAY) {   // birthday build: only this one, and a start window that just says so
  levelSel.value = 'l3'; levelSel.parentElement.style.display = 'none';
  const card = document.querySelector('#start .card');
  card.querySelectorAll('.eyebrow, h2, p.lede, .controls').forEach(e => e.style.display = 'none');
  card.querySelector('h1').textContent = '今天有人生日';
  $('startBtn').textContent = '開　始';
}
levelSel.addEventListener('change', syncTitle); syncTitle();
$('startBtn').addEventListener('click', () => {
  audioInit(); unlockSpeech(); ui.start.style.display = 'none'; ui.hud.style.display = 'block';
  document.body.classList.add('playing');
  G.started = true; G.running = true; if (typeof L3 !== 'undefined') L3.preview = false;
  if (!MOBILE) requestLock();
  const cp = levelSel.value;
  setTimeout(() => toast(MOBILE ? '左邊拖曳走路　·　右邊拖曳轉頭' : (cp.startsWith('l2') ? 'E 互動' : 'E 互動　·　按住滑鼠左鍵吃飯'), 4), 900);
  if (cp.startsWith('l3')) { startLevel3(cp); return; }
  if (cp.startsWith('l2')) { startLevel2(cp); return; }
  setGain(S.hum, 0.5, 0.5);
  setObjective('打卡上班<small>門右邊的打卡鐘</small>');
  if (cp !== 'l1') applyCheckpoint1(cp);
});
// jump straight into a later point of level 1
function applyCheckpoint1(cp) {
  DOOR_ST.open = true; DOOR_ST.t = 1; doorL.rotation.y = 1.75; doorR.rotation.y = -1.75;
  { const i = hits.indexOf(doorHit); if (i >= 0) hits.splice(i, 1); }
  G.phase = 'goSeat'; G.holding = true; holdTray();
  G.rice = true; trayHeaps.push(addHeap(tray, 0, M.rice));
  [0, 2, 5, 3].forEach((f, i) => { G.dishes.push(f); trayHeaps.push(addHeap(tray, i + 1, FOODS[f].mat)); });
  G.pos.set(SEAT.x, 0, SEAT.z - 0.85);
  sitDown();
  const shrink = (p) => trayHeaps.forEach((h, i) => { const f = Math.max(0.12, 1 - p * (0.85 + i * 0.03)); h.scale.set(h.userData.base.x * (0.5 + f * 0.5), h.userData.base.y * f, h.userData.base.z * (0.5 + f * 0.5)); });
  if (cp === 'l1-b3') {
    G.progress = 0.58; G.bIdx = 2; G.blackouts = 2; G.lastSwitch = 0; rebuildChairs('face'); shrink(0.58);
  } else if (cp === 'l1-out') {
    G.progress = 1; G.bIdx = 4; G.blackouts = 4; G.secDir = -1; ghostTray.visible = true; runEvent(4); shrink(1);
    G.seated = false; ui.eat.style.display = 'none'; G.holding = false; tray.visible = false;
    G.pos.set(SEAT.x, 0, SEAT.z - 0.85); G.yaw = 0; G.pitch = 0;
    G.phase = 'end2'; G.light = 'off'; G.level = 0; lightsOff();
  }
}
$('resumeBtn').addEventListener('click', () => { audioInit(); if (freeLook || MOBILE) { ui.pause.style.display = 'none'; G.running = true; } else requestLock(); });
// comfort panel (same controls on the title card and in the pause menu)
const COMFORT_HTML = `
  <div class="crow"><span class="cl">視野</span><button data-step="fov" data-d="-5">－</button><b class="c-fovv"></b><button data-step="fov" data-d="5">＋</button></div>
  <div class="crow"><span class="cl">走路晃動</span><button data-bob="0">關</button><button data-bob="0.5">輕</button><button data-bob="1">強</button></div>
  <div class="crow"><span class="cl">移動暗角</span><button data-vig="0">關</button><button data-vig="1">開</button></div>
  <div class="crow"><span class="cl">轉頭速度</span><button data-step="sens" data-d="-0.1">－</button><b class="c-sensv"></b><button data-step="sens" data-d="0.1">＋</button></div>
  <p class="chint">容易 3D 暈：視野調大一點、關掉晃動、打開暗角、轉頭速度調慢。手機轉太慢就把轉頭速度調高。</p>`;
document.querySelectorAll('.cslot').forEach(el => { el.innerHTML = COMFORT_HTML; });
function syncComfortUI() {
  document.querySelectorAll('.c-fov').forEach(i => { i.value = CFG.fov; });
  document.querySelectorAll('.c-fovv').forEach(b => { b.textContent = CFG.fov + '°'; });
  document.querySelectorAll('.c-sens').forEach(i => { i.value = CFG.sens; });
  document.querySelectorAll('.c-sensv').forEach(b => { b.textContent = (+CFG.sens).toFixed(1); });
  document.querySelectorAll('[data-bob]').forEach(b => b.classList.toggle('on', +b.dataset.bob === +CFG.bob));
  document.querySelectorAll('[data-vig]').forEach(b => b.classList.toggle('on', +b.dataset.vig === +CFG.vig));
}
document.querySelectorAll('.c-fov').forEach(i => i.addEventListener('input', () => { CFG.fov = +i.value; applyFov(); saveCfg(); syncComfortUI(); }));
document.querySelectorAll('.c-sens').forEach(i => i.addEventListener('input', () => { CFG.sens = +i.value; saveCfg(); syncComfortUI(); }));
const STEP_LIM = { fov: [70, 110], sens: [0.4, 3.0] };
document.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', (e) => {
  e.stopPropagation(); const key = b.dataset.step, [lo, hi] = STEP_LIM[key];
  CFG[key] = Math.round(Math.max(lo, Math.min(hi, +CFG[key] + +b.dataset.d)) * 10) / 10;
  if (key === 'fov') applyFov(); saveCfg(); syncComfortUI();
}));
document.querySelectorAll('[data-bob]').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); CFG.bob = +b.dataset.bob; saveCfg(); syncComfortUI(); }));
document.querySelectorAll('[data-vig]').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); CFG.vig = +b.dataset.vig; saveCfg(); syncComfortUI(); }));
syncComfortUI(); applyFov();

// iOS Safari ignores user-scalable=no: block pinch / double-tap zoom ourselves
['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.touches.length > 1 || document.body.classList.contains('playing')) e.preventDefault(); }, { passive: false });
let lastTouchEnd = 0;
document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastTouchEnd < 320 && document.body.classList.contains('playing')) e.preventDefault(); lastTouchEnd = n; }, { passive: false });
$('againBtn').addEventListener('click', () => location.reload());
$('nextBtn').addEventListener('click', () => {
  audioInit(); ui.end.style.display = 'none'; ui.fade.style.opacity = 0; ui.hud.style.display = 'block';
  G.ended = false; G.running = true; if (!MOBILE) requestLock();
  setGain(S.crowd, 0, 0.1);
  if (LEVEL === 2) startLevel3('l3'); else startLevel2('l2');
});

/* ---------- mode switch ---------- */
function setMode(m) {
  MOBILE = m === 'mobile'; mobileSensDefault(); if (typeof syncComfortUI === 'function') syncComfortUI();
  document.body.classList.toggle('mobile', MOBILE);
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  const want = MOBILE ? 240 : 300;
  RES_H = want; resize();
  document.querySelectorAll('[data-res]').forEach(x => x.classList.toggle('on', +x.dataset.res === want));
}
document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); setMode(b.dataset.mode); }));
setMode(MOBILE ? 'mobile' : 'desktop');

/* ---------- touch controls ---------- */
const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0, m: 0 };
const look = { id: null, x: 0, y: 0, px: 0, py: 0 };
const tui = { layer: $('touch'), base: $('joyBase'), knob: $('joyKnob'), act: $('btnAct'), eat: $('btnEat'), eatDown: false };
const JOY_R = 52, LOOK_S = 0.0072;
function joyReset() {
  joy.id = null; joy.x = joy.y = joy.m = 0;
  tui.base.classList.remove('active'); tui.base.style.left = ''; tui.base.style.top = '';
  tui.knob.style.transform = '';
}
tui.layer.addEventListener('pointerdown', (e) => {
  if (!G.running) return;
  e.preventDefault();
  if (e.clientX < window.innerWidth * 0.45 && joy.id === null) {
    joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY;
    tui.base.classList.add('active'); tui.base.style.left = e.clientX + 'px'; tui.base.style.top = e.clientY + 'px';
  } else if (look.id === null) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; }
  try { tui.layer.setPointerCapture(e.pointerId); } catch (_) { }
}, { passive: false });
tui.layer.addEventListener('pointermove', (e) => {
  if (e.pointerId === joy.id) {
    let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const d = Math.hypot(dx, dy);
    if (d > JOY_R) { dx *= JOY_R / d; dy *= JOY_R / d; }
    joy.x = dx / JOY_R; joy.y = dy / JOY_R; joy.m = Math.min(1, d / JOY_R);
    tui.knob.style.transform = `translate(${dx}px,${dy}px)`;
  } else if (e.pointerId === look.id && G.running) {
    look.px += (e.clientX - look.x) * LOOK_S * CFG.sens; look.py += (e.clientY - look.y) * LOOK_S * CFG.sens;   // applied smoothly in update()
    look.x = e.clientX; look.y = e.clientY;
  }
});
const endTouch = (e) => { if (e.pointerId === joy.id) joyReset(); if (e.pointerId === look.id) look.id = null; };
// rotating the phone: iOS can leave the page scrolled/offset and drop touches mid-gesture,
// so the on-screen buttons stop lining up with where you tap. Reset everything and re-measure.
function afterRotate() {
  window.scrollTo(0, 0); document.documentElement.scrollTop = 0; document.body.scrollTop = 0;
  joyReset(); look.id = null; look.px = look.py = 0;
  if (tui.eatDown) { tui.eatDown = false; mouseDown = false; tui.eat.classList.remove('down'); }
  tui.act.classList.remove('down');
  resize();
}
const settle = () => { afterRotate(); [120, 400, 900].forEach(t => setTimeout(afterRotate, t)); };
window.addEventListener('orientationchange', settle);
if (window.visualViewport) window.visualViewport.addEventListener('resize', () => { if (MOBILE) settle(); });
window.addEventListener('resize', () => { if (MOBILE) afterRotate(); });
tui.layer.addEventListener('pointerup', endTouch); tui.layer.addEventListener('pointercancel', endTouch);
function tbtn(el, down, up) {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (G.running) down(); }, { passive: false });
  if (up) { const u = (e) => { e.stopPropagation(); up(); }; el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u); el.addEventListener('pointerleave', u); }
}
tbtn(tui.act, () => { tui.act.classList.add('down'); interact(); });
tui.act.addEventListener('pointerup', () => tui.act.classList.remove('down'));
tbtn(tui.eat, () => { tui.eatDown = true; mouseDown = true; tui.eat.classList.add('down'); }, () => { tui.eatDown = false; mouseDown = false; tui.eat.classList.remove('down'); });
tbtn($('btnPause'), () => { G.running = false; joyReset(); look.id = null; ui.toast.style.opacity = 0; ui.pause.style.display = 'flex'; });
tbtn($('btnMute'), () => { S.muted = !S.muted; if (S.muted && TTS.ok) try { speechSynthesis.cancel(); } catch (e) { } if (S.master) S.master.gain.value = S.muted ? 0 : 0.8; $('btnMute').textContent = S.muted ? '靜音中' : '聲音'; });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && G.started && !G.ended && G.running) { G.running = false; joyReset(); ui.pause.style.display = 'flex'; }
});

/* ---------- interaction ---------- */
const ray = new THREE.Raycaster(); ray.far = 2.4;
const center = new THREE.Vector2(0, 0);
let curHit = null;
function labelFor(h) {
  const u = h.userData;
  const dark = G.light !== 'on' && G.light !== 'blip';
  switch (u.type) {
    case 'trays': return G.phase === 'getTray' ? '拿一個鐵餐盤' : null;
    case 'food': {
      if (G.phase !== 'pickFood' || dark) return null;
      if (foodGroup.visible === false) return '（是空的）';
      const f = FOODS[u.food];
      if (G.dishes.includes(u.food)) return `已經夾了${f.name}`;
      if (G.dishes.length >= 4) return '菜夾滿了';
      return `夾　${f.name}`;
    }
    case 'rice': return G.phase === 'pickFood' && !dark ? (G.rice ? '已經盛了飯' : '盛一匙白飯') : null;
    case 'seat':
      if (G.seated) return null;
      if (G.phase === 'goSeat') return '坐下（你的座位）';
      if (G.phase === 'eating') return dark ? null : '坐回座位';
      if (G.phase === 'cleanup' && !G.holding) return '拿起餐盤';
      return G.phase === 'getTray' || G.phase === 'pickFood' ? '工號牌：0347' : null;
    case 'switch': return dark ? '扳開電燈開關' : '電燈開關';
    case 'punch': return G.phase === 'punchIn' ? '打卡（上班）' : G.phase === 'punchOut' ? '打卡（下班）' : '打卡鐘';
    case 'door': return DOOR_ST.open ? null : (G.phase === 'punchIn' ? '門關著' : null);
    case 'locked': return '門';
    case 'slop': return G.phase === 'cleanup' && G.holding ? '倒掉剩菜，放回餐盤' : (G.phase === 'cleanup' ? null : '餿水桶');
  }
  return null;
}
function interact() {
  if (LEVEL === 2) return interact2();
  if (G.busy) return;
  if (G.seated) { standUp(); return; }
  if (!curHit) return;
  const u = curHit.userData;
  const dark = G.light !== 'on' && G.light !== 'blip';
  if (u.type === 'trays' && G.phase === 'getTray') {
    G.phase = 'pickFood'; G.holding = true; holdTray(); sfx.clink(0, 1.4);
    setObjective(objFood());
  } else if (u.type === 'food' && G.phase === 'pickFood' && !dark) {
    if (G.dishes.includes(u.food) || G.dishes.length >= 4) { sfx.wrong(); return; }
    G.dishes.push(u.food);
    trayHeaps.push(addHeap(tray, G.dishes.length, FOODS[u.food].mat));
    sfx.clink(0, 0.7); noiseHit({ type: 'lowpass', f: 900, peak: 0.12, dec: 0.12 });
    afterPick();
  } else if (u.type === 'rice' && G.phase === 'pickFood' && !dark) {
    if (G.rice) { sfx.wrong(); return; }
    G.rice = true; trayHeaps.push(addHeap(tray, 0, M.rice));
    noiseHit({ type: 'lowpass', f: 700, peak: 0.15, dec: 0.15 }); afterPick();
  } else if (u.type === 'seat') {
    if (G.phase === 'goSeat' || (G.phase === 'eating' && !dark)) sitDown();
    else if (G.phase === 'cleanup' && !G.holding) { G.holding = true; holdTray(); sfx.clink(0, 0.8); setObjective('把剩菜倒進<b>餿水桶</b><small>餐檯右端的紅色大桶</small>'); }
    else if (dark && G.phase === 'eating') toast('太暗了，先把燈打開。', 2);
  } else if (u.type === 'switch') {
    sfx.click();
    if (dark && G.light === 'off' && u.idx === G.activeSwitch) restoreLights();
    else if (dark) toast(G.light === 'off' ? '這個開關……沒有反應。' : '……', 2);
    else toast('燈是亮的。', 1.5);
  } else if (u.type === 'punch') {
    if (G.phase === 'punchIn' || G.phase === 'punchOut') punchCard(G.phase === 'punchIn' ? 'in' : 'out');
    else toast('還不是打卡的時候。', 2);
  } else if (u.type === 'door' && !DOOR_ST.open) {
    sfx.rattle(); toast('門關著。先打卡。', 2);
  } else if (u.type === 'locked') {
    sfx.rattle(); toast('門鎖住了。', 2);
    if (G.light === 'off' && Math.random() < 0.6) { const sp = spatial(u.x, u.z); setTimeout(() => sfx.knock(spatial(u.x, u.z)), 1300); }
  } else if (u.type === 'slop' && G.phase === 'cleanup' && G.holding) {
    finishLevel();
  }
}
/* ---------- time card & door ---------- */
// time card: drawn into a tiny canvas and blown up with nearest-neighbour scaling (pixelated, worn)
const CARD = { in: '', out: '' };
const CARD_DAYS = { 1: ['18:52', '03:31'], 2: ['18:55', '03:30'], 4: ['18:50', '03:32'], 5: ['18:54', '03:30'], 6: ['18:56', '03:31'],
  7: ['18:53', '03:30'], 8: ['18:52', '03:31'], 9: ['18:55', '03:30'], 10: ['18:57', ''] };
const cardRng = rng(347);
const cardPaper = (() => {   // the aged paper + printed form, drawn once
  const W = 150, H = 300, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), r = cardRng;
  g.fillStyle = '#dccc9c'; g.fillRect(0, 0, W, H);
  // yellowing towards the edges, stains, a fold crease
  const eg = g.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 190);
  eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(1, 'rgba(120,90,30,0.35)');
  g.fillStyle = eg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 7; i++) {
    const x = r() * W, y = r() * H, rr = 6 + r() * 26, gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, 'rgba(130,95,40,0.16)'); gr.addColorStop(0.8, 'rgba(130,95,40,0.06)'); gr.addColorStop(1, 'rgba(130,95,40,0)');
    g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  g.strokeStyle = 'rgba(110,80,30,0.28)'; g.lineWidth = 1.2; g.beginPath(); g.arc(112, 58, 13, 0.4, 5.6); g.stroke();   // old cup ring
  const ink = 'rgba(52,96,150,0.78)', inkL = 'rgba(52,96,150,0.55)';
  g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 1;
  const line = (x0, y0, x1, y1, st = ink) => { g.strokeStyle = st; g.beginPath(); g.moveTo(x0 + 0.5, y0 + 0.5); g.lineTo(x1 + 0.5, y1 + 0.5); g.stroke(); };
  const txt = (t, x, y, size, col = ink, align = 'left', font = FONT) => { g.fillStyle = col; g.font = `${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  // header band
  g.fillStyle = 'rgba(52,96,150,0.82)'; g.fillRect(4, 4, W - 8, 15);
  txt('打 卡 鐘 專 用', W / 2 + 8, 12, 10, '#e6dab4', 'center', SERIF);
  g.strokeStyle = '#e6dab4'; g.beginPath(); g.arc(17, 11.5, 4.5, 0, 6.3); g.stroke();
  // NO. / name
  txt('NO.', 6, 27, 8); line(22, 32, 66, 32); txt('姓名', 72, 27, 8); line(92, 32, W - 6, 32);
  // info boxes
  g.strokeStyle = ink; g.strokeRect(4.5, 36.5, W - 9, 30);
  line(4, 46, W - 4, 46); line(30, 36, 30, 46); line(92, 36, 92, 46); line(108, 36, 108, 46);
  txt('部門', 7, 41, 6.5); txt('職位', 94, 41, 6);
  const heads = ['日數', '工作日數', '加班數', '扣除數', '實付工資'];
  heads.forEach((h, i) => { const x = 4 + i * 28.4; if (i) line(x, 46, x, 66); txt(h, x + 14, 51, 5.5, ink, 'center'); });
  line(4, 56, W - 4, 56);
  // title
  txt('考　勤　表', W / 2, 78, 10, ink, 'center', SERIF);
  txt('年', 72, 92, 7.5); txt('月份', 112, 92, 7.5); line(40, 97, 68, 97, inkL); line(84, 97, 110, 97, inkL);
  // table
  const top = 102, hh = 18, rh = 11, x0 = 4, cols = [12, 20, 20, 20, 20, 20, 20, 10];
  const xs = [x0]; cols.forEach(w => xs.push(xs[xs.length - 1] + w));
  const bottom = top + hh + rh * 15;
  g.strokeStyle = ink; g.strokeRect(x0 + 0.5, top + 0.5, xs[xs.length - 1] - x0, bottom - top);
  xs.slice(1, -1).forEach((x, i) => line(x, i % 2 === 0 || i === 6 ? top : top + 9, x, bottom));
  line(xs[1], top + 9, xs[7], top + 9); line(x0, top + hh, xs[8], top + hh);
  txt('日', x0 + 6, top + 9, 6.5, ink, 'center');
  [['上', 1], ['下', 3], ['加　班', 5]].forEach(([t, i]) => txt(t, (xs[i] + xs[i + 2]) / 2, top + 5, 6, ink, 'center'));
  for (let i = 1; i <= 6; i++) txt(i % 2 ? '上班' : '下班', (xs[i] + xs[i + 1]) / 2, top + 14, 5, ink, 'center');
  txt('小計', (xs[7] + xs[8]) / 2, top + 9, 4.5, ink, 'center');
  for (let d = 1; d <= 15; d++) {
    const y = top + hh + rh * d;
    if (d < 15) line(x0, y, xs[8], y, d % 5 ? inkL : ink);
    txt(String(d), x0 + 6, y - rh / 2 + 0.5, 6, ink, 'center');
  }
  // footer
  txt('01型（臺式）', 6, bottom + 8, 6);
  ['主管', '審核', '會計'].forEach((t, i) => { const x = 82 + i * 21; g.strokeStyle = inkL; g.strokeRect(x + 0.5, bottom + 2.5, 20, 10); txt(t, x + 10, bottom + 7.5, 5, inkL, 'center'); });
  // pen fill-ins (blue-black, a bit smudged)
  const pen = 'rgba(30,34,70,0.85)';
  txt('0347', 26, 27, 9, pen, 'left', '"Courier New",monospace');
  txt('第三廠', 34, 41, 7, pen);
  txt('67', 46, 91, 9, pen); txt('12', 90, 91, 9, pen);
  // creases + wear on top
  g.fillStyle = 'rgba(255,250,230,0.18)'; g.fillRect(0, 148, W, 1); g.fillStyle = 'rgba(90,60,20,0.18)'; g.fillRect(0, 149, W, 1);
  g.fillStyle = 'rgba(255,250,230,0.12)'; g.fillRect(74, 0, 1, H);
  const d = g.getImageData(0, 0, W, H);
  for (let i = 0; i < d.data.length; i += 4) { const n = (r() - 0.5) * 22; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n * 0.8; }
  g.putImageData(d, 0, 0);
  // torn / worn corners
  g.clearRect(0, 0, 2, 2); g.clearRect(W - 3, 0, 3, 1); g.clearRect(W - 1, 0, 1, 3); g.clearRect(0, H - 2, 2, 2); g.clearRect(W - 2, H - 2, 2, 2);
  return { c, top, hh, rh, xs };
})();
function renderCard(stamp) {
  const cv = $('tcCanvas'), g = cv.getContext('2d'), P = cardPaper, r = rng(11);
  g.clearRect(0, 0, cv.width, cv.height); g.drawImage(P.c, 0, 0);
  const put = (t, col, d, fresh) => {
    const y = P.top + P.hh + P.rh * d - P.rh / 2 + 0.5 + (r() - 0.5) * 1.2, x = (P.xs[col] + P.xs[col + 1]) / 2 + (r() - 0.5) * 1.5;
    g.font = `bold 7px "Courier New",monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = fresh ? 'rgba(78,40,128,0.95)' : `rgba(92,58,128,${0.55 + r() * 0.25})`;
    g.fillText(t, x, y, 17);   // squeeze to fit the column, like a cramped clock print
  };
  for (const [day, [a, b]] of Object.entries(CARD_DAYS)) { if (a) put(a, 1, +day); if (b) put(b, 2, +day); }
  if (CARD.in) put(CARD.in, 1, 11, stamp === 'in');
  if (CARD.out) put(CARD.out, 2, 11, stamp === 'out');
  $('card').dataset.today = `${CARD.in}|${CARD.out}`;
  if (stamp) { const c = $('card'); c.classList.remove('thunk'); void c.offsetWidth; c.classList.add('thunk'); }
}
function punchCard(kind) {
  G.busy = true;
  renderCard(null); $('card').classList.add('show');
  setTimeout(() => {
    sfx.punch();
    if (kind === 'in') CARD.in = '19:00'; else CARD.out = '19:00';
    renderCard(kind);
  }, 650);
  setTimeout(() => {
    $('card').classList.remove('show'); G.busy = false;
    if (kind === 'in') {
      openDoor();
    } else {
      G.phase = 'end'; setObjective(''); endSequence();
    }
  }, 2900);
}
function openDoor() {
  if (DOOR_ST.open) return;
  DOOR_ST.open = true; DOOR_ST.t = 0; sfx.creak();
  const i = hits.indexOf(doorHit); if (i >= 0) hits.splice(i, 1);
  G.phase = 'getTray';
  setTimeout(() => { if (G.phase === 'getTray') setObjective('拿一個鐵餐盤<small>餐檯左端</small>'); }, 900);
  setTimeout(() => broadcast([0, 1]), 2600);
}
function objFood() {
  return `夾菜　<b>${G.dishes.length}/4</b>　盛飯　<b>${G.rice ? 1 : 0}/1</b><small>四菜一湯，三素一葷</small>`;
}
function afterPick() {
  if (G.dishes.length >= 4 && G.rice) {
    G.phase = 'goSeat';
    setObjective('回到你的座位<small>桌上有 <b>0347</b> 工號牌</small>');
    toast('你的座位在西南側，柱子旁邊那一桌。', 3.5);
  } else setObjective(objFood());
}
function sitDown() {
  G.seated = true; G.sitT = 0; G.sitFrom = G.pos.clone();
  if (G.holding) { G.holding = false; putTrayOnTable(); sfx.clink(0, 0.9); }
  sfx.scrape(0, -0.2);
  G.yaw = Math.PI; G.pitch = -0.55;
  if (G.phase === 'goSeat') {
    G.phase = 'eating';
    setObjective(`吃飯<small>${T.eat()}</small>`);
  } else if (G.phase === 'eating') setObjective(`吃飯<small>${T.eat()}</small>`);
  ui.eat.style.display = 'block';
}
function standUp() {
  G.seated = false; ui.eat.style.display = G.phase === 'eating' ? 'block' : 'none';
  G.pos.set(SEAT.x, 0, SEAT.z - 0.85);
  sfx.scrape(0, 0.2);
  if (G.phase === 'cleanup') ui.eat.style.display = 'none';
}

/* ---------- lights & events ---------- */
function triggerBlackout() {
  G.light = 'flicker'; G.flickT = 2.0; G.flickNext = 0;
  G.bIdx++; G.blackouts++;
  const n = G.bIdx;
  if (n === 1) G.activeSwitch = 0;
  else {
    // pick a different panel, preferably far from the seat
    const cand = PANELS.map((p, i) => ({ i, d: Math.hypot(p.x - SEAT.x, p.z - SEAT.z) })).filter(c => c.i !== G.lastSwitch);
    cand.sort((a, b) => b.d - a.d);
    G.activeSwitch = cand[Math.min(cand.length - 1, (Math.random() * 2) | 0)].i;
  }
}
function startFootsteps() {
  const px = camera.position.x, pz = camera.position.z;
  const approach = G.bIdx >= 3 && Math.random() < 0.55;
  const a = Math.random() * Math.PI * 2;
  let ev;
  if (approach) {
    // walks straight toward you, stops just behind your back
    const behind = G.yaw + (Math.random() - 0.5) * 1.2;     // roughly behind the camera
    const sx = px + Math.sin(behind) * 9, sz = pz + Math.cos(behind) * 9;
    const dx = (px - sx) / 9, dz = (pz - sz) / 9;
    ev = { kind: 'approach', sx, sz, dx, dz, stride: 0.68, n: 11, interval: 0.62, heavy: 1.15 };
  } else {
    // passes by at a few metres, left to right or right to left
    const off = 2.5 + Math.random() * 4, dx = Math.cos(a), dz = Math.sin(a);
    const cx = px - dz * off, cz = pz + dx * off;
    const hurried = Math.random() < 0.35;
    ev = { kind: 'pass', sx: cx - dx * 7, sz: cz - dz * 7, dx, dz, stride: hurried ? 0.8 : 0.66, n: hurried ? 18 : 21, interval: hurried ? 0.36 : 0.56, heavy: 1 };
  }
  ev.i = 0; ev.t = 0; G.ghost.ev = ev;
}
function lightsOff() {
  G.light = 'off'; sfx.clunk(); setGain(S.hum, 0, 0.02);
  if (G.phase === 'end2') {
    G.phase = 'punchOut'; G.crowdOn = true; G.bIdx = 5;
    G.ghost.ev = null; G.ghost.nextFoot = 3 + Math.random() * 2; G.ghost.glassDone = true;
    toast('燈全熄了。回到門外，打卡下班。', 5);
    setObjective('打卡下班<small>門外走廊的打卡鐘</small>');
    return;
  }
  const p = PANELS[G.activeSwitch];
  pilot.position.set(p.x + Math.sin(p.ry) * 0.085, 1.66, p.z + Math.cos(p.ry) * 0.085); pilot.visible = true;
  pilotLight.position.set(p.x + Math.sin(p.ry) * 0.35, 1.7, p.z + Math.cos(p.ry) * 0.35);
  const msgs = [
    '燈熄了。入口旁邊有電燈開關——找那顆紅色的小燈。',
    '又熄了。……開關好像不在原來的地方。',
    '燈又熄了。',
    '……',
  ];
  toast(msgs[Math.min(G.bIdx - 1, msgs.length - 1)], 5);
  setObjective('打開電燈開關<small>循著紅色指示燈</small>');
  G.crowdOn = G.bIdx >= 2;
  // arm the dark-time phenomena
  G.ghost.ev = null;
  G.ghost.nextFoot = G.bIdx === 1 ? 4 + Math.random() * 3 : 1.5 + Math.random() * 3;
  G.ghost.glassDone = G.bIdx !== 3; G.ghost.glassT = 2.5 + Math.random() * 6;   // the glass breaks during one blackout only
}
function restoreLights() {
  G.light = 'starting'; G.flickT = 0.9; G.flickNext = 0; pilot.visible = false; pilotLight.intensity = 0;
  G.lastSwitch = G.activeSwitch; G.activeSwitch = -1; G.crowdOn = false; setGain(S.crowd, 0, 0.05);
  sfx.tubeStart();
  setTimeout(() => runEvent(G.bIdx), 950);
  setObjective(G.phase === 'eating' ? `回座位，把飯吃完<small>${T.eat()}</small>` : '');
}
function runEvent(n) {
  if (n === 1) {
    broadcast([2, 3]);
  } else if (n === 2) {
    rebuildChairs(true);
    for (let i = 0; i < 7; i++) sfx.scrape(i * 0.07 + Math.random() * 0.05, Math.random() * 2 - 1);
  } else if (n === 3) {
    ghostTray.visible = true; G.secDir = -1;
    broadcast([4, 5, 6], true);
  } else if (n === 4) {
    cardsGroup.visible = true; foodGroup.visible = false;
    rebuildChairs('up'); G.chairsUp = true; tableItemsGroup.visible = false; sfx.clatter();   // every chair upside down on the tables
    M.posters.forEach(m => { m.map = TEX.posterAllSame; m.needsUpdate = true; });
    M.vposters.forEach(m => { m.map = TEX.vposterAllSame; m.needsUpdate = true; });
    M.menu.map = TEX.menuBlank; M.menu.needsUpdate = true;
  }
}
function finishEating() {
  G.phase = 'cleanup'; G.eating = false;
  setObjective(`起身，拿起餐盤<small>${T.stand()}</small>`);
  broadcast([7, 8]);
  ui.eat.style.display = 'none';
}
function finishLevel() {
  G.holding = false; tray.visible = false; camera.remove(tray);
  sfx.pour(); setTimeout(() => sfx.clink(0, 1.2), 700);
  setObjective('');
  G.phase = 'end2';
  setTimeout(() => {
    broadcast([9, 10]);
  }, 1200);
  setTimeout(() => { G.light = 'flicker'; G.flickT = 2.4; G.activeSwitch = -1; }, 6500);
}
function endSequence() {
  G.ended = true;
  setTimeout(() => { ui.fade.style.opacity = 1; }, 1500);
  setTimeout(() => {
    setGain(S.crowd, 0, 0.5); setGain(S.hum, 0, 0.1);
    document.exitPointerLock?.();
    ui.end.style.display = 'flex'; ui.hud.style.display = 'none';
    $('stats').textContent = `熄燈 ${G.blackouts + 1} 次　·　上班、下班都打在 19:00`;
    $('nextBtn').style.display = '';
  }, 4500);
}
