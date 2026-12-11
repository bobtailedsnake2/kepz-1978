'use strict';
/* =========================================================
   HUD
   ========================================================= */
const $ = (id) => document.getElementById(id);
const ui = {
  obj: $('obj'), prompt: $('prompt'), sub: $('sub'), toast: $('toast'), eat: $('eat'), eatFill: $('eatFill'),
  eatLabel: $('eatLabel'), start: $('start'), pause: $('pause'), end: $('end'), fade: $('fade'), hud: $('hud'), clock: $('hudclock'),
};
function setObjective(t) { ui.obj.innerHTML = t; ui.obj.classList.remove('flash'); void ui.obj.offsetWidth; ui.obj.classList.add('flash'); }
let toastT = 0;
function toast(t, d = 3.5) { ui.toast.textContent = t; ui.toast.style.opacity = 1; toastT = d; }

/* broadcast (PA) */
const paQueue = []; let paCur = null, paT = 0;
function broadcast(ids, glitch = false) {
  sfx.chime();
  paQueue.push({ wait: 1.9 });
  ids.forEach(i => paQueue.push({ id: i, text: VOICE[i].sub, glitch }));
}
function updatePA(dt) {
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
      setGain(S.stat, paCur.glitch ? 0.04 : (TTS.mode === 'device' ? 0.022 : 0.008), 0.05);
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
const T = {
  eat: () => MOBILE ? '按住「吃」' : '按住滑鼠左鍵',
  stand: () => MOBILE ? '按「起身」' : '按 E 起身',
};
let locked = false, mouseDown = false;

let freeLook = false, everLocked = false;
function requestLock() {
  try {
    const r = canvas.requestPointerLock?.();
    if (r && r.catch) r.catch(() => lockFailed());
    if (!canvas.requestPointerLock) lockFailed();
  } catch (e) { lockFailed(); }
}
function lockFailed() {
  if (freeLook) return;
  freeLook = true; G.running = true; ui.pause.style.display = 'none';
  toast('這個視窗無法鎖定滑鼠：按住右鍵拖曳轉視角，空白鍵吃飯', 6);
}
document.addEventListener('pointerlockerror', lockFailed);
document.addEventListener('contextmenu', (e) => { if (G.started) e.preventDefault(); });
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === canvas;
  if (locked) everLocked = true;
  if (!locked && everLocked && G.started && !G.ended) { ui.pause.style.display = 'flex'; G.running = false; }
  if (locked) { ui.pause.style.display = 'none'; G.running = true; }
});
document.addEventListener('mousemove', (e) => {
  if (!locked && !(freeLook && G.running && (e.buttons & 3))) return;
  G.yaw -= e.movementX * 0.0022; G.pitch -= e.movementY * 0.0022;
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
$('startBtn').addEventListener('click', () => {
  audioInit(); unlockSpeech(); ui.start.style.display = 'none'; ui.hud.style.display = 'block';
  document.body.classList.add('playing');
  G.started = true; G.running = true;
  if (!MOBILE) requestLock();
  setGain(S.hum, 0.5, 0.5);
  setObjective('打卡上班<small>門右邊的打卡鐘</small>');
  setTimeout(() => toast(MOBILE ? '左邊拖曳走路　·　右邊拖曳轉頭' : 'E 互動　·　按住滑鼠左鍵吃飯', 4), 900);
});
ui.pause.addEventListener('click', () => { audioInit(); if (freeLook || MOBILE) { ui.pause.style.display = 'none'; G.running = true; } else requestLock(); });
$('againBtn').addEventListener('click', () => location.reload());

/* ---------- mode switch ---------- */
function setMode(m) {
  MOBILE = m === 'mobile';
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
const look = { id: null, x: 0, y: 0 };
const tui = { layer: $('touch'), base: $('joyBase'), knob: $('joyKnob'), act: $('btnAct'), eat: $('btnEat'), eatDown: false };
const JOY_R = 52, LOOK_S = 0.0052;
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
    G.yaw -= (e.clientX - look.x) * LOOK_S; G.pitch -= (e.clientY - look.y) * LOOK_S;
    G.pitch = Math.max(-1.45, Math.min(1.45, G.pitch));
    look.x = e.clientX; look.y = e.clientY;
  }
});
const endTouch = (e) => { if (e.pointerId === joy.id) joyReset(); if (e.pointerId === look.id) look.id = null; };
tui.layer.addEventListener('pointerup', endTouch); tui.layer.addEventListener('pointercancel', endTouch);
function tbtn(el, down, up) {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (G.running) down(); }, { passive: false });
  if (up) { const u = (e) => { e.stopPropagation(); up(); }; el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u); el.addEventListener('pointerleave', u); }
}
tbtn(tui.act, () => { tui.act.classList.add('down'); interact(); });
tui.act.addEventListener('pointerup', () => tui.act.classList.remove('down'));
tbtn(tui.eat, () => { tui.eatDown = true; mouseDown = true; tui.eat.classList.add('down'); }, () => { tui.eatDown = false; mouseDown = false; tui.eat.classList.remove('down'); });
tbtn($('btnPause'), () => { G.running = false; joyReset(); look.id = null; ui.pause.style.display = 'flex'; });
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
const CARD_ROWS = [['12/08', '18:52', '03:31'], ['12/09', '18:55', '03:30'], ['12/10', '18:57', ''], ['12/11', '', '']];
function renderCard(stamp) {
  $('tcRows').innerHTML = CARD_ROWS.map((r, i) => `<tr><td>${r[0]}</td><td class="${stamp === 'in' && i === 3 ? 'stamp' : ''}">${r[1]}</td><td class="${stamp === 'out' && i === 3 ? 'stamp' : ''}">${r[2]}</td></tr>`).join('');
}
function punchCard(kind) {
  G.busy = true;
  renderCard(null); $('card').classList.add('show');
  setTimeout(() => {
    sfx.punch();
    if (kind === 'in') CARD_ROWS[3][1] = '19:00'; else CARD_ROWS[3][2] = '19:00';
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
    rebuildChairs('up'); G.chairsUp = true; tableItemsGroup.visible = false; sfx.clatter();
    broadcast([4, 5, 6], true);
  } else if (n === 4) {
    cardsGroup.visible = true; foodGroup.visible = false;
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
  }, 4500);
}
