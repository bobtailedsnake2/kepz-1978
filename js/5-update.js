'use strict';
/* =========================================================
   UPDATE
   ========================================================= */
const fwd = new THREE.Vector3(), right = new THREE.Vector3();
const inHome = () => G.cx === 0 && G.cz === 0;
const inCorr = () => inHome() && G.pos.z > HALF - 0.2;
function chunkChanged() {
  const h = inHome();
  home.position.set(-G.cx * CH, 0, -G.cz * CH);
  home.visible = Math.abs(G.cx) <= 1 && Math.abs(G.cz) <= 1;
  corrGroup.visible = h;
  for (const o of BOTTOM) o.visible = !h;
  home.updateMatrixWorld(true);
}
chunkChanged();
function collide(p) {
  const lists = [COL, G.chairsUp ? GHOST_COL : CHAIR_COL];
  if (inHome()) { lists.push(CORR_COL); if (!DOOR_ST.open) lists.push([DOOR_COL]); else lists.push(DOOR_OPEN_COL); }
  for (let it = 0; it < 2; it++) for (const list of lists) for (const b of list) {
    const cx = Math.max(b[0], Math.min(p.x, b[2])), cz = Math.max(b[1], Math.min(p.z, b[3]));
    const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 < RADIUS * RADIUS) {
      if (d2 > 1e-8) { const d = Math.sqrt(d2), push = RADIUS - d; p.x += dx / d * push; p.z += dz / d * push; }
      else { // inside: push out along smallest axis
        const opts = [[p.x - b[0] + RADIUS, -1, 0], [b[2] - p.x + RADIUS, 1, 0], [p.z - b[1] + RADIUS, 0, -1], [b[3] - p.z + RADIUS, 0, 1]];
        opts.sort((a, c) => a[0] - c[0]); p.x += opts[0][1] * opts[0][0]; p.z += opts[0][2] * opts[0][0];
      }
    }
  }
}
// shared by every level: smoothed touch look + comfort vignette
function preUpdate(dt) {
  if (look.px || look.py) {
    const k = 1 - Math.exp(-dt * 22), ax = look.px * k, ay = look.py * k;
    G.yaw -= ax; G.pitch = Math.max(-1.45, Math.min(1.45, G.pitch - ay)); look.px -= ax; look.py -= ay;
    if (Math.abs(look.px) < 1e-4) look.px = 0; if (Math.abs(look.py) < 1e-4) look.py = 0;
  }
  // comfort vignette: the edges darken while you walk or turn
  {
    const turn = Math.abs(G.yaw - (G.lastYaw ?? G.yaw)) / Math.max(dt, 1e-3); G.lastYaw = G.yaw;
    const want = CFG.vig ? Math.min(1, Math.min(1, (G.spd || 0) / 3.2) * 0.55 + Math.min(1, turn / 2.2) * 0.7) : 0;
    G.vigA = (G.vigA || 0) + (want - (G.vigA || 0)) * (1 - Math.exp(-dt * (want > (G.vigA || 0) ? 10 : 4)));
    ui.vig.style.opacity = G.vigA.toFixed(3);
  }
}
function update(dt) {
  G.time += dt;
  preUpdate(dt);
  // --- movement ---
  if (!G.seated && !G.ended && !G.busy) {
    const sp = (keys.ShiftLeft || keys.ShiftRight) ? 4.0 : 2.5;
    fwd.set(-Math.sin(G.yaw), 0, -Math.cos(G.yaw)); right.set(Math.cos(G.yaw), 0, -Math.sin(G.yaw));
    let mx = 0, mz = 0;
    if (keys.KeyW || keys.ArrowUp) { mx += fwd.x; mz += fwd.z; }
    if (keys.KeyS || keys.ArrowDown) { mx -= fwd.x; mz -= fwd.z; }
    if (keys.KeyD || keys.ArrowRight) { mx += right.x; mz += right.z; }
    if (keys.KeyA || keys.ArrowLeft) { mx -= right.x; mz -= right.z; }
    let len = Math.hypot(mx, mz);
    let sp2 = sp;
    if (len === 0 && joy.m > 0.08) {
      mx = fwd.x * -joy.y + right.x * joy.x; mz = fwd.z * -joy.y + right.z * joy.x;
      len = Math.hypot(mx, mz); sp2 = joy.m > 0.95 ? 3.8 : 2.6 * Math.min(1, joy.m / 0.9);
    }
    // ease into and out of walking (no instant jolts), ~0.12 s
    const tx = len > 0 ? mx / len * sp2 : 0, tz = len > 0 ? mz / len * sp2 : 0, ka = 1 - Math.exp(-dt * 9);
    G.vx = (G.vx || 0) + (tx - (G.vx || 0)) * ka; G.vz = (G.vz || 0) + (tz - (G.vz || 0)) * ka;
    const spd = Math.hypot(G.vx, G.vz);
    if (spd > 0.02) {
      G.pos.x += G.vx * dt; G.pos.z += G.vz * dt;
      G.bob += dt * spd * 2.6;
      G.stepT -= dt * spd; if (G.stepT <= 0) { G.stepT = 1.55; sfx.step(); }
    }
    G.spd = spd;
    collide(G.pos);
    // wrap into the neighbouring room; HOME's south door leads to the corridor instead
    let moved = false;
    if (G.pos.x > HALF) { G.pos.x -= CH; G.cx++; moved = true; }
    else if (G.pos.x < -HALF) { G.pos.x += CH; G.cx--; moved = true; }
    if (G.pos.z > HALF && !inHome()) { G.pos.z -= CH; G.cz++; moved = true; }
    else if (G.pos.z < -HALF) { G.pos.z += CH; G.cz--; moved = true; }
    if (moved) chunkChanged();
  }
  if (G.seated || G.busy) { G.vx = G.vz = G.spd = 0; }
  if (!G.seated) {
    camera.position.set(G.pos.x, EYE + Math.sin(G.bob) * 0.03 * CFG.bob, G.pos.z);
  } else if (G.seated) {
    G.sitT = Math.min(1, G.sitT + dt * 3);
    const t = G.sitT * G.sitT * (3 - 2 * G.sitT);
    const tx = SEAT.x, tz = SEAT.z + 0.02, ty = 1.13;
    camera.position.set(G.sitFrom.x + (tx - G.sitFrom.x) * t, EYE + (ty - EYE) * t, G.sitFrom.z + (tz - G.sitFrom.z) * t);
  }
  camera.rotation.set(G.pitch, G.yaw, 0);

  // --- lights state machine ---
  let target = 1;
  if (G.light === 'flicker') {
    G.flickT -= dt; G.flickNext -= dt;
    if (G.flickNext <= 0) { G.flickNext = 0.04 + Math.random() * 0.18; G.level = Math.random() < 0.5 ? 0.08 : 0.9 + Math.random() * 0.1; if (G.level < 0.5) noiseHit({ type: 'highpass', f: 3500, peak: 0.08, dec: 0.02 }); }
    target = G.level;
    setGain(S.hum, G.level * 0.5, 0.01);
    if (G.flickT <= 0) { G.level = 0; target = 0; lightsOff(); }
  } else if (G.light === 'off') { target = 0; G.level = 0; }
  else if (G.light === 'starting') {
    G.flickT -= dt; G.flickNext -= dt;
    if (G.flickNext <= 0) { G.flickNext = 0.05 + Math.random() * 0.12; G.level = Math.random() < 0.4 ? 0.1 : 1; }
    target = G.level;
    if (G.flickT <= 0) { G.light = 'on'; G.level = 1; setGain(S.hum, 0.5, 0.05); }
  } else {
    // occasional tiny flicker while lit (unease)
    G.ambientFlickT -= dt;
    if (G.ambientFlickT <= 0 && G.bIdx >= 1) {
      G.ambientFlickT = 9 + Math.random() * 14;
      G.light = 'blip'; G.flickT = 0.25 + Math.random() * 0.3; G.flickNext = 0;
    }
    G.level = 1; target = 1 - (Math.random() < 0.02 ? 0.03 : 0);
  }
  if (G.light === 'blip') {
    G.flickT -= dt; G.flickNext -= dt;
    if (G.flickNext <= 0) { G.flickNext = 0.04 + Math.random() * 0.08; G.level = Math.random() < 0.5 ? 0.45 : 1; }
    target = G.level;
    if (G.flickT <= 0) { G.light = 'on'; G.level = 1; }
  }
  applyLights(target);

  // pilot pulse
  if (pilot.visible) { const k = 0.6 + 0.4 * Math.sin(G.time * 5); pilot.material.color.setRGB(1 * k + 0.2, 0.12 * k, 0.08 * k); pilotLight.intensity = 1.6 * (0.6 + 0.4 * k); }
  // dark-time phenomena: someone else's footsteps, a glass shattering
  const gh = G.ghost;
  if (G.light === 'off' && G.phase !== 'end2' && !G.ended) {
    if (!gh.ev) { gh.nextFoot -= dt; if (gh.nextFoot <= 0) startFootsteps(); }
    else {
      const ev = gh.ev; ev.t -= dt;
      if (ev.t <= 0) {
        const side = (ev.i & 1) ? 0.12 : -0.12;
        const x = ev.sx + ev.dx * ev.stride * ev.i + ev.dz * side, z = ev.sz + ev.dz * ev.stride * ev.i - ev.dx * side;
        sfx.footOther(spatial(x, z), ev.heavy);
        ev.i++; ev.t = ev.interval * (0.9 + Math.random() * 0.2);
        if (ev.i >= ev.n) { gh.ev = null; gh.nextFoot = (ev.kind === 'approach' ? 9 : 5) + Math.random() * Math.max(3, 10 - G.bIdx * 2); }
      }
    }
    if (!gh.glassDone) { gh.glassT -= dt; if (gh.glassT <= 0) { gh.glassDone = true; const a = Math.random() * 6.28, r = 4 + Math.random() * 5; sfx.glass(spatial(camera.position.x + Math.cos(a) * r, camera.position.z + Math.sin(a) * r)); } }
  } else if (gh.ev) gh.ev = null;     // the steps stop the instant the lights return

  // crowd in the dark
  if (G.light === 'off' && G.crowdOn) {
    setGain(S.crowd, 0.05 + Math.min(G.bIdx, 4) * 0.012, 1.2);
    G.crowdT -= dt;
    if (G.crowdT <= 0) { G.crowdT = 0.15 + Math.random() * 0.7; if (Math.random() < 0.6) sfx.clink(Math.random() * 2 - 1, 0.35 + Math.random() * 0.4); else sfx.chop(); }
  }

  // main door swing
  if (DOOR_ST.open && DOOR_ST.t < 1) {
    DOOR_ST.t = Math.min(1, DOOR_ST.t + dt / 1.6);
    const e = 1 - Math.pow(1 - DOOR_ST.t, 3), a = e * 1.75;
    doorL.rotation.y = a; doorR.rotation.y = -a;
  }
  // corridor tubes: old, buzzing, sometimes stutter
  G.corrFlickT -= dt;
  if (G.corrFlickT <= 0) { G.corrFlickT = 8 + Math.random() * 16; G.corrStutter = 0.3 + Math.random() * 0.5; }
  let cl = 1;
  if (G.corrStutter > 0) { G.corrStutter -= dt; cl = Math.random() < 0.5 ? 0.35 : 1; }
  // the corridor is on the same circuit: it goes dark (and flickers) with the canteen
  cl *= 0.005 + 0.995 * target;   // linear values: 0.005 still reads as near-black after sRGB output
  if (Math.abs(cl - G.corrLevel) > 0.004) {
    G.corrLevel = cl;
    for (const m of CORR_MATS) m.color.copy(m.userData.base).multiplyScalar(m === CMT.punch ? Math.max(cl, 0.05) : cl);   // the punch-clock dial keeps a faint glow
    for (const m of [M.ctubeOn, M.ctubeDim]) m.color.copy(m.userData.base).multiplyScalar(0.015 + 0.985 * cl);
  }

  // fans & clocks
  const fanSp = G.level > 0.5 ? 3.2 : 0;
  G.fanSpeed = (G.fanSpeed || 3.2) + (fanSp - (G.fanSpeed || 3.2)) * Math.min(1, dt * (fanSp ? 1.2 : 0.25));
  for (const b of fanBlades) b.rotation.y += G.fanSpeed * dt;
  G.sec += dt * G.secDir;
  const sa = -Math.floor(G.sec) / 60 * Math.PI * 2;
  for (const s of secondHands) s.rotation.z = sa;
  const si = Math.floor(G.sec);
  if (si !== G.lastSec) {
    G.lastSec = si;
    if (S.ctx && G.started && !G.ended && G.light !== 'off') {   // the clock falls silent in the dark
      // nearest wall clock (above W/E doors), panned in stereo
      const px = camera.position.x, pz = camera.position.z;
      let cx = px < 0 ? -HALF : HALF, cz = 0;
      const pd = Math.hypot(PUNCH.x - px, PUNCH.z - pz), punchNear = inHome() ? Math.pow(Math.max(0, 1 - pd / 7), 1.5) : 0;
      // loudness follows distance to the clock wall (W/E walls), audible everywhere
      const wallD = Math.max(0, HALF - Math.abs(px));       // 0 at the wall .. 14 at room centre line
      let near = !inCorr() ? Math.pow(1 - wallD / HALF, 1.6) : 0;
      if (punchNear > near) { near = punchNear; cx = PUNCH.x; cz = PUNCH.z; }
      const dx = cx - px, dz = cz - pz, d = Math.hypot(dx, dz) || 1;
      const vol = 0.5 + 1.7 * near;
      const pan = Math.max(-0.8, Math.min(0.8, (dx * Math.cos(G.yaw) - dz * Math.sin(G.yaw)) / d));
      sfx.tick((si & 1) === (G.secDir > 0 ? 0 : 1), vol, pan, near);
    }
  }

  // pool lights follow nearest fixtures
  const gx = Math.round((camera.position.x - 3.5) / 7) * 7 + 3.5;
  let gz = Math.round((camera.position.z - 3.5) / 7) * 7 + 3.5; if (inCorr()) gz = Math.min(gz, 3.5);
  let k = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const l = POOL[k++]; const x = gx + i * 7, z = gz + j * 7;
    l.position.set(x, H - 0.25, z);
    const d = Math.hypot(x - camera.position.x, z - camera.position.z);
    l.userData.fade = Math.max(0, Math.min(1, (10.5 - d) / 3.5));
  }
  for (const l of POOL) l.intensity = PL_ON * target * l.userData.fade;

  // interaction ray
  curHit = null;
  if (!G.seated) {
    ray.setFromCamera(center, camera);
    const r = ray.intersectObjects(hits, false);
    if (r.length) curHit = r[0].object;
  }
  const lab = G.seated ? null : (curHit ? labelFor(curHit) : null);
  if (lab) { ui.prompt.innerHTML = `<span class="key">${MOBILE ? '互動' : 'E'}</span>${lab}`; ui.prompt.style.opacity = 1; }
  else ui.prompt.style.opacity = 0;
  if (MOBILE) {
    tui.act.classList.toggle('ready', !!lab || G.seated);
    tui.act.textContent = G.seated ? '起身' : '互動';
    const showEat = G.seated && G.phase === 'eating';
    tui.eat.classList.toggle('show', showEat);
    if (!showEat && tui.eatDown) { tui.eatDown = false; mouseDown = false; tui.eat.classList.remove('down'); }
  }

  // eating
  if (G.seated && G.phase === 'eating') {
    const can = G.light === 'on' || G.light === 'blip';
    if (mouseDown && !can && G.light === 'off') { if (toastT <= 0) toast('太暗了，什麼都看不見。', 1.5); }
    G.eating = mouseDown && (G.light !== 'off' && G.light !== 'starting');
    if (G.eating) {
      G.progress = Math.min(1, G.progress + dt / EAT_TIME);
      G.chopT -= dt; if (G.chopT <= 0) { G.chopT = 0.35 + Math.random() * 0.4; sfx.chop(); }
      const p = G.progress;
      trayHeaps.forEach((h, i) => { const f = Math.max(0.12, 1 - p * (0.85 + i * 0.03)); h.scale.set(h.userData.base.x * (0.5 + f * 0.5), h.userData.base.y * f, h.userData.base.z * (0.5 + f * 0.5)); });
      if (G.bIdx < BLACKOUTS.length && p >= BLACKOUTS[G.bIdx] && G.light === 'on') triggerBlackout();
      if (p >= 1) finishEating();
    }
    ui.eatFill.style.width = (G.progress * 100).toFixed(1) + '%';
    ui.eatLabel.textContent = G.light === 'off' ? `燈熄了　${T.stand()}` : (MOBILE ? `用餐 ${Math.floor(G.progress * 100)}%` : `用餐 ${Math.floor(G.progress * 100)}%　·　按住左鍵吃飯　·　E 起身`);
  } else if (!G.seated && G.phase === 'eating') {
    ui.eatLabel.textContent = `用餐 ${Math.floor(G.progress * 100)}%`;
  }
  if (G.seated && G.phase === 'cleanup') { /* waiting for E */ }

  // HUD clock (always 19:00)
  ui.clock.textContent = '19:00';
  updatePA(dt);
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) ui.toast.style.opacity = 0; }
}
function applyLights(level) {
  amb.intensity = AMB_OFF + (AMB_ON - AMB_OFF) * level;
  M.tube.color.copy(TUBE_OFF).lerp(TUBE_ON, level);
  scene.fog.color.copy(FOG_OFF).lerp(FOG_ON, level);
  scene.background.copy(scene.fog.color);
  scene.fog.far = 21 + 5 * level; scene.fog.near = 2 + 1.5 * level;   // keep the lit corridor door visible as a beacon in the dark
}

/* =========================================================
   LOOP
   ========================================================= */
let last = performance.now();
let raf = 0;
let LEVEL = 1;   // 1 = canteen, 2 = dormitory
function loop(now) {
  raf = requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (LEVEL === 2) { if (G.running) update2(dt); else if (!G.started && L3.preview) bdPreview(dt, now); renderL2(); return; }
  if (G.running) update(dt);
  else if (!G.started) { // idle camera on title
    G.yaw = Math.sin(now / 9000) * 0.5 + 0.2; G.pitch = 0.02;
    camera.position.set(-2.5, EYE, 11.5); camera.rotation.set(G.pitch, G.yaw, 0);
    for (const l of POOL) l.intensity = 0;
    POOLsetup(); for (const b of fanBlades) b.rotation.y += 3 * dt;
  }
  renderer.render(scene, camera);
}
function POOLsetup() {
  const gx = Math.round((camera.position.x - 3.5) / 7) * 7 + 3.5;
  let gz = Math.round((camera.position.z - 3.5) / 7) * 7 + 3.5; if (inCorr()) gz = Math.min(gz, 3.5);
  let k = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const l = POOL[k++]; const x = gx + i * 7, z = gz + j * 7;
    l.position.set(x, H - 0.25, z);
    const d = Math.hypot(x - camera.position.x, z - camera.position.z);
    l.intensity = PL_ON * Math.max(0, Math.min(1, (10.5 - d) / 3.5));
  }
}
applyLights(1);
raf = requestAnimationFrame(loop);

// debug hook (used for testing)
window.__kepz = {
  S,
  G, camera, renderer, scene,
  stop() { cancelAnimationFrame(raf); },
  pose(x, z, yaw, pitch = 0, y = EYE) { G.pos.set(x, 0, z); G.yaw = yaw; G.pitch = pitch; camera.position.set(x, y, z); camera.rotation.set(pitch, yaw, 0); POOLsetup(); },
  level(v) { applyLights(v); for (const l of POOL) l.intensity *= v; },
  frame() { if (LEVEL === 2) renderL2(); else renderer.render(scene, camera); },
  event(n) { runEvent(n); },
  tts: TTS,
  punch(kind) { punchCard(kind); },
  room(cx, cz) { G.cx = cx; G.cz = cz; chunkChanged(); },
  openDoor() { openDoor(); DOOR_ST.t = 1; doorL.rotation.y = 1.75; doorR.rotation.y = -1.75; },
  chairs(m) { rebuildChairs(m); G.chairsUp = m === 'up'; tableItemsGroup.visible = m !== 'up'; },
  mobile(m) { setMode(m ? 'mobile' : 'desktop'); },
  hit(type, key, val) { curHit = hits.find(h => h.userData.type === type && (key ? h.userData[key] === val : true)); interact(); },
  press() { interact(); },
  step(n, dt, mouse) { mouseDown = !!mouse; for (let i = 0; i < n; i++) update(dt); mouseDown = false; },
  seatTest() { holdTray(); addHeap(tray, 0, M.rice); addHeap(tray, 1, FOODS[0].mat); addHeap(tray, 2, FOODS[2].mat); addHeap(tray, 3, FOODS[5].mat); addHeap(tray, 4, FOODS[3].mat); putTrayOnTable(); camera.position.set(SEAT.x, 1.13, SEAT.z + 0.02); camera.rotation.set(-0.55, Math.PI, 0); POOLsetup(); },
  tray() { holdTray(); addHeap(tray, 0, M.rice); addHeap(tray, 1, FOODS[0].mat); addHeap(tray, 2, FOODS[2].mat); },
  pilot(i) { G.activeSwitch = i; G.bIdx = 1; const p = PANELS[i]; pilot.position.set(p.x + Math.sin(p.ry) * 0.085, 1.66, p.z + Math.cos(p.ry) * 0.085); pilot.visible = true; pilotLight.position.set(p.x + Math.sin(p.ry) * 0.35, 1.7, p.z + Math.cos(p.ry) * 0.35); pilotLight.intensity = 1.6; },
};
