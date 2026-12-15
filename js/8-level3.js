'use strict';
/* =========================================================
   LEVEL 3 — 運動時間. The same courtyard, later. You shoot, you go and get the ball, you wait for them.
   Each time you bend down for the ball, something has changed when you straighten up.
   4th time: another ball rolls in from somewhere you weren't looking; look that way and there is a door.
   Runs inside the level-2 world (scene2, court-local coordinates in ZONE.courtG).
   ========================================================= */
const L3 = { on: false };
const BALL_R = 0.12, G3 = 9.8;
const HOOPS3 = [-1, 1].map(sd => ({ sd, c: new THREE.Vector3(sd * 12.55, 3.05, 0), bx: sd * 12.8, px: sd * 15.2 }));
const _l3v = new THREE.Vector3(), _l3f = new THREE.Vector3();
let powerEl = null;
function camLocal(out) { return out.copy(camera.position).sub(ZONE.courtG.position); }

/* ---------- things that only level 3 needs, built once ---------- */
function buildL3Extras() {
  if (L3.built) return; L3.built = true;
  const sc = ZONE.courtG;
  // a big invisible target so the ball is easy to look at
  L3.ballHit = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 6), M.hit); L3.ballHit.userData = { type: 'ball' }; sc.add(L3.ballHit);
  // three lit windows in a row on the north block, 2F — count them and you know whose rooms they are
  L3.curtain = ZONE.winMats[1];
  L3.three = [-0.8, 2.4, 5.6].map(t => { const m = new THREE.Mesh(plane(1.3, 1.25), new THREE.MeshBasicMaterial({ map: ZONE.winMats[0].map, color: 0xd8e4dc })); m.position.set(t, CT.fh + 1.75, -CT.hd + 0.035); m.visible = false; ZONE.facadeG.add(m); return m; });
  // what they left at the bench: two pairs of shoes, two towels
  L3.left = new THREE.Group(); L3.left.visible = false; sc.add(L3.left);
  { const cols = ['#2f4f9a', '#3f7a4c'];
    cols.forEach((c, i) => { const mats = sneakerMats(c, i + 1); for (const side of [-1, 1]) { const s = makeSneaker(side, mats); s.position.set(-6.6 + i * 1.1 + side * 0.07, 0, -9.05); s.rotation.y = Math.PI / 2 + (i ? 0.08 : -0.05); L3.left.add(s); } });
    for (const [x, c] of [[-6.4, 0xd9c7a2], [-5.3, 0xe6e2d6]]) { const tw = new THREE.Mesh(box(0.34, 0.03, 0.42), lam({ color: c })); tw.position.set(x, 0.49, -9.6); tw.rotation.y = x < -6 ? 0.12 : -0.2; L3.left.add(tw);
      const hang = new THREE.Mesh(plane(0.34, 0.28), lam({ color: c, side: THREE.DoubleSide })); hang.position.set(x, 0.34, -9.81); L3.left.add(hang); }
  }
  // the courtyard that goes on forever: copies of the court around this one, each with its floodlights
  L3.inf = new THREE.Group(); L3.inf.visible = false; sc.add(L3.inf);
  const glow = ZONE.lamps[0].sp.material, headMat = new THREE.MeshBasicMaterial({ color: 0xe6fff4 });
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    if (!i && !j) continue;
    const ring = Math.max(Math.abs(i), Math.abs(j)), ox = i * CT.hw * 2, oz = j * CT.hd * 2;
    if (ring === 1) { const c = ZONE.coreG.clone(); c.position.set(ox, 0, oz); L3.inf.add(c); }
    for (const [x, z] of ZONE.lampPos) {
      const hx = ox + x - Math.sign(x) * 0.25, hz = oz + z - Math.sign(z) * 0.1;
      const sp = new THREE.Sprite(glow); sp.scale.set(3.2, 3.2, 1); sp.position.set(hx, 7.2, hz); L3.inf.add(sp);
      if (ring === 1) { const h = new THREE.Mesh(box(0.5, 0.06, 0.3), headMat); h.position.set(hx, 7.2, hz); L3.inf.add(h); }
    }
  }
  // ground beyond the copies (so the far lights stand over something)
  { const g = new THREE.Mesh(plane(CT.hw * 10, CT.hd * 10, 4), ZONE.concrete); g.rotation.x = -Math.PI / 2; g.position.y = -0.03; L3.inf.add(g); }
  addFlat(COURT_O.x - CT.hw * 5, COURT_O.x + CT.hw * 5, COURT_O.z - CT.hd * 5, COURT_O.z + CT.hd * 5, COURT_O.y, { need: () => L3.on && L3.stage >= 3 });
  // the second ball
  L3.ball2 = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 12, 8), DM.ball); L3.ball2.visible = false; sc.add(L3.ball2);
  // the door: a wall standing on its own in the open, a green steel door, 洗衣間
  L3.doorG = new THREE.Group(); L3.doorG.visible = false; sc.add(L3.doorG);
  { const b = new Builder();
    b.add(box(0.75, 2.95, 0.22, 2), DM.wall, -0.93, 1.475, 0); b.add(box(0.75, 2.95, 0.22, 2), DM.wall, 0.93, 1.475, 0); b.add(box(1.11, 0.8, 0.22, 2), DM.wall, 0, 2.55, 0);
    for (const sx of [-0.93, 0.93]) b.add(box(0.76, 1.1, 0.235), DM.dado, sx, 0.55, 0);
    for (const sx of [-0.585, 0.585]) b.add(box(0.06, 2.16, 0.26), DM.doorFrame, sx, 1.08, 0); b.add(box(1.23, 0.06, 0.26), DM.doorFrame, 0, 2.17, 0);
    b.add(plane(0.84, 0.42), lam({ map: sloganTex('洗衣間', '衣服晾乾請收回　21:00 關燈', '#1d3d8a') }), 0, 2.55, 0.115);
    b.add(box(0.94, 0.012, 0.02), new THREE.MeshBasicMaterial({ color: 0xc9d8cf }), 0, 0.012, 0.0);   // light under the door
    for (const p of b.build()) { const m = new THREE.Mesh(p.geo, p.mat); L3.doorG.add(m); }
    L3.leaf = new THREE.Group(); L3.leaf.position.set(0.555, 0, 0.02);
    const lf = new THREE.Mesh(box(1.1, 2.12, 0.045), DM.door); lf.position.set(-0.55, 1.07, 0); L3.leaf.add(lf);
    const win = new THREE.Mesh(plane(0.26, 0.34), new THREE.MeshBasicMaterial({ color: 0x9fb7ad })); win.position.set(-0.55, 1.62, 0.024); L3.leaf.add(win);
    const knob = new THREE.Mesh(box(0.05, 0.12, 0.05), M.steel); knob.position.set(-0.98, 1.0, 0.05); L3.leaf.add(knob);
    L3.doorG.add(L3.leaf);
    L3.doorHit = new THREE.Mesh(box(1.1, 2.1, 0.5), M.hit); L3.doorHit.position.set(0, 1.05, 0.2); L3.doorHit.userData = { type: 'door3' }; L3.doorG.add(L3.doorHit);
    for (const o of L3.doorG.children) if (o.material && o.material !== M.hit) { o.material.polygonOffset = true; o.material.polygonOffsetFactor = -1; o.material.polygonOffsetUnits = -4; }
  }
  // shot power, under the crosshair
  powerEl = document.createElement('div');
  powerEl.style.cssText = 'position:fixed;left:50%;top:58%;width:120px;height:6px;margin-left:-60px;background:rgba(0,0,0,.45);border:1px solid rgba(230,230,220,.5);opacity:0;transition:opacity .15s;z-index:6;pointer-events:none';
  powerEl.innerHTML = '<div style="height:100%;width:0;background:#e8e4d8"></div>';
  document.body.appendChild(powerEl);
}

/* ---------- start ---------- */
function startLevel3(cp) {
  buildLevel2(); buildL3Extras();
  LEVEL = 2; G.ended = false; G.busy = false; G.seated = false; L2.ended = false; L2.t = L2.t || 0;
  scene2.add(camera); if (tray.parent === camera) camera.remove(tray);
  ui.eat.style.display = 'none'; ui.clock.textContent = '20:30';
  initL2Audio(); setGain(S.hum, 0, 0.2); setGain(S.crowd, 0, 0.1); if (L2.audio) { setGain(L2.audio.radio, 0, 0.1); setGain(L2.audio.bus, 0, 0.1); }
  L2.lockerOpen = false; L2.holding = false; L2.heldBall.visible = false; L2.note = null;
  ZONE.doorOpen = true; ZONE.doorT = 1; ZONE.door.rotation.y = -1.75; ZONE.lampK = 1; ZONE.placed = true; ZONE.flash = false; ZONE.saidCourt = ZONE.said1F = ZONE.saidDown = true;
  for (let i = 0; i < 5; i++) { ZONE.lampOn[i] = false; ZONE.bulbs[i].material.color.setHex(0x22302c); }
  ZONE.winDark.color.setHex(0x10181a); ZONE.winMats.forEach(m => m.color.setHex(0x9aa6a0));
  Object.assign(L3, { on: true, stage: 0, shots: 0, makes: 0, picks: 0, holding: false, charge: 0, charging: false, pick: null, roll: null, doorUp: false, doorT: 0, ended: false, blink: 0, t: 0, lampDead: [false, false, true, false], flying: false, said: '' });
  L3.v = new THREE.Vector3(); L3.ball = ZONE.placedBall; L3.ball.visible = true; L3.ball.position.set(-0.25, BALL_R, 0);
  ZONE.shoes.forEach((pr, i) => pr.forEach(s => s.visible = i === 0));   // only one pair is still there
  L3.three.forEach(m => { m.visible = false; m.material.map = ZONE.winMats[0].map; });
  L3.left.visible = false; L3.inf.visible = false; ZONE.facadeG.visible = true; ZONE.lowG.visible = true; ZONE.door.visible = true; L3.ball2.visible = false; L3.doorG.visible = false; L3.leaf.rotation.y = 0;
  L2.zone = 'court';
  const O = ZONE.courtG.position;
  G.pos.set(O.x - 2.1, 0, O.z + 1.3); G.y = COURT_O.y; ZONE.camY = G.y + EYE; G.vx = G.vz = 0;
  G.yaw = Math.atan2(-(-0.25 + 2.1), -(0 - 1.3)); G.pitch = -0.56;
  setObjective('撿起籃球<small>她們說好要一起來打球</small>');
  if (cp === 'l3-late') {   // testing: straight to the fourth pick-up
    L3.shots = 3; L3.picks = 3; for (let s = 1; s <= 3; s++) applyStage3(s, true);
    L3.ball.position.set(0.8, BALL_R, 1.0); setObjective('去撿球');
  }
  setTimeout(() => toast(MOBILE ? '看著球按「互動」撿起來　·　按住「投籃」蓄力，放開投出' : 'E 撿球　·　按住滑鼠左鍵（或空白鍵）蓄力，放開投籃', 5), 900);
}

/* ---------- what changes each time you bend down ---------- */
function lampClunk(vol = 0.3) { if (S.ctx) { noiseHit({ type: 'lowpass', f: 300, peak: vol, dec: 0.22 }); tone({ f: 60, peak: vol * 0.6, dec: 0.25 }); } }
function applyStage3(n, silent) {
  L3.stage = n;
  if (n === 1) {          // a floodlight dies; every lit window goes dark except three in a row — yours
    L3.lampDead[0] = true; ZONE.winMats.forEach(m => m.color.setHex(0x10181a)); L3.three.forEach(m => m.visible = true);
    if (!silent) lampClunk(0.35);
  } else if (n === 2) {   // they were here: their shoes and towels by the bench; the three windows have drawn their curtains
    L3.left.visible = true; ZONE.shoes.forEach((pr, i) => pr.forEach(s => s.visible = i === 0));
    L3.three.forEach((m, i) => { m.material.map = ZONE.winMats[1 + i].map; m.material.needsUpdate = true; });
  } else if (n === 3) {   // the dorm is gone; the courtyard goes on forever
    ZONE.facadeG.visible = false; ZONE.lowG.visible = false; ZONE.door.visible = false; L3.inf.visible = true; L3.lampDead = [false, false, false, false]; L3.left.visible = false;
  }
}

/* ---------- per frame ---------- */
const rayL3 = new THREE.Raycaster(); rayL3.far = 2.6;
function updateL3(dt) {
  G.time += dt; L2.t += dt; L3.t += dt; preUpdate(dt);
  if (L3.pick) pickAnim(dt); else if (!L3.ended) moveLow(dt);
  const L = toLocal(G.pos);
  ZONE.camY += (G.y + EYE - ZONE.camY) * (1 - Math.exp(-dt * 16));
  const dip = L3.pick ? L3.pick.dip : 0;
  camera.position.set(G.pos.x, ZONE.camY - dip + Math.sin(G.bob) * 0.03 * CFG.bob, G.pos.z);
  camera.rotation.set(G.pitch, G.yaw, 0); camera.updateMatrixWorld();
  lowState(dt, L);
  if (L3.stage >= 3) { WS.low.near = 9; WS.low.far = 42; WS.low.amb = 0.08; }
  // floodlights (and a short blink when the door arrives)
  if (L3.blink > 0) L3.blink -= dt;
  ZONE.lamps.forEach((lp, i) => {
    const dead = L3.lampDead[i], f = L3.blink > 0 ? 0 : (Math.random() < 0.004 ? 0.6 : 1);
    lp.l.intensity = dead ? 0 : 11 * f; lp.sp.material.opacity = 0.8; lp.sp.visible = !dead && f > 0; lp.head.material.color.setHex(dead || !f ? 0x1a2220 : 0xe6fff4);
  });
  // the ball(s)
  ballStep(dt);
  if (L3.roll) rollStep(dt);
  // holding: charge while the button is down, throw on release
  if (L3.holding && !L3.pick && !L3.ended) {
    if (mouseDown) { L3.charging = true; L3.charge = Math.min(1, L3.charge + dt / 1.1); }
    else if (L3.charging) { throwBall(); }
    placeHeldBall(Math.sin(L3.t * 2) * 0.004 + L3.charge * 0.05);
  }
  if (powerEl) { powerEl.style.opacity = L3.charging ? 1 : 0; powerEl.firstChild.style.width = (L3.charge * 100).toFixed(0) + '%'; }
  // the door appears when you look the way the second ball came from
  if (L3.roll && L3.roll.done && !L3.doorUp) {
    _l3f.set(-Math.sin(G.yaw), 0, -Math.cos(G.yaw));
    if (_l3f.dot(L3.roll.from) > 0.86) showDoor3();
  }
  if (L3.doorUp && L3.doorOpen && L3.doorT < 1) { L3.doorT = Math.min(1, L3.doorT + dt / 1.3); L3.leaf.rotation.y = -1.5 * (1 - Math.pow(1 - L3.doorT, 3)); }
  // what you are looking at
  let lab = null; L3.cur = null;
  if (!G.busy && !L3.pick && !L3.ended) {
    const hits = [];
    if (!L3.holding && !L3.flying && L3.v.length() < 1.4) { L3.ballHit.position.copy(L3.ball.position); L3.ballHit.updateMatrixWorld(); hits.push(L3.ballHit); }
    if (L3.doorUp && !L3.doorOpen) { L3.doorHit.updateMatrixWorld(); hits.push(L3.doorHit); }
    if (hits.length) {
      rayL3.setFromCamera(center, camera); const r = rayL3.intersectObjects(hits, false);
      if (r.length) { L3.cur = r[0].object; lab = L3.cur.userData.type === 'ball' ? '撿起籃球' : '推開門（洗衣間）'; }
    }
  }
  if (lab) { ui.prompt.innerHTML = `<span class="key">${MOBILE ? '互動' : 'E'}</span>${lab}`; ui.prompt.style.opacity = 1; } else ui.prompt.style.opacity = 0;
  if (MOBILE) {
    tui.act.classList.toggle('ready', !!lab); tui.act.textContent = '互動';
    const show = L3.holding && !L3.pick && !L3.ended; tui.eat.classList.toggle('show', show); if (tui.eat.textContent !== '投籃') tui.eat.textContent = '投籃';
  }
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) ui.toast.style.opacity = 0; }
}
function interactL3() {
  if (G.busy || L3.ended || L3.pick || !L3.cur) return;
  if (L3.cur.userData.type === 'ball') startPick();
  else if (L3.cur.userData.type === 'door3' && !L3.doorOpen) { L3.doorOpen = true; sfx.creak(); setTimeout(() => finishLevel3(), 1400); }
}

/* ---------- bending down for the ball ---------- */
function startPick() { L3.pick = { t: 0, p0: G.pitch, dip: 0, swapped: false }; G.vx = G.vz = 0; }
function pickAnim(dt) {
  const P = L3.pick; P.t = Math.min(1, P.t + dt / 0.85);
  const u = P.t, ease = (x) => x * x * (3 - 2 * x);
  P.dip = 0.55 * Math.sin(Math.PI * u);
  G.pitch = u < 0.5 ? lerp(P.p0, -1.1, ease(u / 0.5)) : lerp(-1.1, -0.1, ease((u - 0.5) / 0.5));
  if (u >= 0.5 && !P.swapped) {   // hands on the ball, eyes on the ground: this is when the world changes
    P.swapped = true;
    L3.ball.visible = false; L3.holding = true; L2.heldBall.visible = true; L3.v.set(0, 0, 0);
    sfx2.bounce({ vol: 0.12, pan: 0, bright: 0.4 });
    if (L3.shots > 0) { L3.picks++; if (L3.picks <= 3) applyStage3(L3.picks); }
  }
  if (P.t >= 1) {
    L3.pick = null;
    if (L3.picks >= 4 && !L3.roll) startRollIn();
    else setObjective(L3.picks >= 4 ? '……' : '投籃<small>等她們來</small>');
  }
}

/* ---------- throwing ---------- */
function throwBall() {
  const c = L3.charge; L3.charging = false; L3.charge = 0;
  L3.holding = false; L2.heldBall.visible = false;
  const cp = camLocal(_l3v);
  _l3f.set(-Math.sin(G.yaw) * Math.cos(G.pitch), Math.sin(G.pitch), -Math.cos(G.yaw) * Math.cos(G.pitch));
  L3.ball.position.copy(cp).addScaledVector(_l3f, 0.35); L3.ball.position.y -= 0.14;
  // a gentle aim assist: if you're roughly facing a hoop, the ball goes at it
  for (const H of HOOPS3) {
    const hx = H.c.x - cp.x, hz = H.c.z - cp.z, hd = Math.hypot(hx, hz), fl = Math.hypot(_l3f.x, _l3f.z) || 1;
    const cos = (hx * _l3f.x + hz * _l3f.z) / (hd * fl);
    if (hd < 10 && cos > Math.cos(0.16)) { _l3f.x = hx / hd * fl; _l3f.z = hz / hd * fl; }
  }
  _l3f.y += 0.95; _l3f.normalize();   // shots go up in an arc, the way people actually shoot
  L3.v.copy(_l3f).multiplyScalar(4.8 + c * 7.2);
  L3.ball.visible = true; L3.flying = true; L3.shots++;
  noiseHit({ type: 'bandpass', f: 700, peak: 0.05, dec: 0.08 });
  if (L3.picks < 4) setObjective('去撿球');
}
function ballStep(dt) {
  const p = L3.ball.position, v = L3.v;
  if (!L3.ball.visible || (v.lengthSq() < 1e-6 && p.y <= BALL_R + 1e-4)) return;
  const n = 6, h = dt / n, lim = L3.stage >= 3 ? 5 : 1;
  for (let s = 0; s < n; s++) {
    const py = p.y;
    v.y -= G3 * h; p.addScaledVector(v, h);
    // floor
    if (p.y < BALL_R) {
      p.y = BALL_R;
      if (v.y < -0.9) { const sp = spatial(p.x + ZONE.courtG.position.x, p.z + ZONE.courtG.position.z); sp.vol = Math.min(1, sp.vol * (0.4 + Math.min(1, -v.y / 6))); playBounce(sp, 'floor'); v.y = -v.y * 0.64; v.x *= 0.8; v.z *= 0.8; }
      else { v.y = 0; const k = Math.exp(-1.5 * h); v.x *= k; v.z *= k; L3.flying = false; }
    }
    for (const H of HOOPS3) {
      // rim: closest point on the ring
      const dx = p.x - H.c.x, dz = p.z - H.c.z, dh = Math.hypot(dx, dz) || 1e-6, qx = H.c.x + dx / dh * 0.23, qz = H.c.z + dz / dh * 0.23;
      const ex = p.x - qx, ey = p.y - H.c.y, ez = p.z - qz, d = Math.hypot(ex, ey, ez), rr = BALL_R * 0.75 + 0.02;   // a little forgiving
      if (d < rr) {
        const nx = ex / d, ny = ey / d, nz = ez / d, vn = v.x * nx + v.y * ny + v.z * nz;
        p.x += nx * (rr - d); p.y += ny * (rr - d); p.z += nz * (rr - d);
        if (vn < 0) { v.x -= 1.6 * vn * nx; v.y -= 1.6 * vn * ny; v.z -= 1.6 * vn * nz; const sp = spatial(p.x + ZONE.courtG.position.x, p.z + ZONE.courtG.position.z); sp.bright = 1; sp.vol *= Math.min(1, -vn / 4); playBounce(sp, 'rim'); L3.rimT = L3.t; }
      }
      // through the hoop, going down
      if (py > H.c.y && p.y <= H.c.y && dh < 0.22) { L3.makes++; v.x *= 0.35; v.z *= 0.35; v.y *= 0.6; playSwish(spatial(H.c.x + ZONE.courtG.position.x, H.c.z + ZONE.courtG.position.z), L3.rimT > 0 && L3.t - L3.rimT < 0.6); }
      // backboard
      const bf = H.bx - H.sd * 0.03;
      if (Math.abs(p.z) < 0.9 + BALL_R && p.y > 2.875 - BALL_R && p.y < 3.925 + BALL_R && (p.x - bf) * H.sd > -BALL_R && (p.x - H.bx) * H.sd < 0.05) {
        if (v.x * H.sd > 0) { v.x = -v.x * 0.6; p.x = bf - H.sd * BALL_R; const sp = spatial(p.x + ZONE.courtG.position.x, p.z + ZONE.courtG.position.z); sp.bright = 0.8; sp.vol *= Math.min(1, Math.abs(v.x) / 4 + 0.2); playBounce(sp, 'board'); }
      }
      // post
      const ddx = p.x - H.px, ddz = p.z; if (p.y < 3.4 && ddx * ddx + ddz * ddz < (0.1 + BALL_R) ** 2) { const dd = Math.hypot(ddx, ddz) || 1e-6; p.x = H.px + ddx / dd * (0.1 + BALL_R); p.z = ddz / dd * (0.1 + BALL_R); const vn = (v.x * ddx + v.z * ddz) / dd; if (vn < 0) { v.x -= 1.6 * vn * ddx / dd; v.z -= 1.6 * vn * ddz / dd; } }
    }
    // lamp poles and benches
    for (const b of ZONE.ccol) {
      if (p.y > 0.5 + BALL_R && (b[2] - b[0]) > 1) continue;
      const cx = Math.max(b[0], Math.min(p.x, b[2])), cz = Math.max(b[1], Math.min(p.z, b[3])), ex = p.x - cx, ez = p.z - cz, d2 = ex * ex + ez * ez;
      if (d2 < BALL_R * BALL_R && d2 > 1e-9) { const d = Math.sqrt(d2); p.x = cx + ex / d * BALL_R; p.z = cz + ez / d * BALL_R; const vn = (v.x * ex + v.z * ez) / d; if (vn < 0) { v.x -= 1.5 * vn * ex / d; v.z -= 1.5 * vn * ez / d; } }
    }
    // the walls of the courtyard (or, later, nothing for a long way)
    const W = (CT.hw - 0.4) * lim, D = (CT.hd - 0.4) * lim;
    if (Math.abs(p.x) > W) { p.x = Math.sign(p.x) * W; v.x = -v.x * 0.5; }
    if (Math.abs(p.z) > D) { p.z = Math.sign(p.z) * D; v.z = -v.z * 0.5; }
  }
  const hs = Math.hypot(v.x, v.z);
  if (p.y <= BALL_R + 1e-3 && hs < 0.12 && Math.abs(v.y) < 0.01) { v.set(0, 0, 0); L3.flying = false; }
  L3.ball.rotation.x += v.z * dt / BALL_R; L3.ball.rotation.z -= v.x * dt / BALL_R;
}

/* ---------- the fourth time: another ball ---------- */
// The second ball comes bouncing in. Its bounces are the bounces in the recording ('ball basketball drop'):
// impact times (s, from the first impact), then it rolls for ROLL_T and stops.
const BALL2_B = [0, 0.579, 1.056, 1.458, 1.802, 2.094, 2.346, 2.563, 2.750, 2.910, 3.048, 3.173, 3.278, 3.367], BALL2_ROLL = 1.98;
function ball2At(R, t, out) {
  const B = BALL2_B, n = B.length, vh = (i) => R.vh0 * Math.pow(0.95, i);
  let y = BALL_R, d = 0;
  if (t < 0) { const s = -t, vy = G3 * (B[1] - B[0]) / 2; y = BALL_R + vy * s - 0.5 * G3 * s * s; d = -vh(0) * s; }
  else if (t < B[n - 1]) {
    let i = 0; while (B[i + 1] <= t) i++;
    for (let j = 0; j < i; j++) d += vh(j) * (B[j + 1] - B[j]);
    const s = t - B[i], dl = B[i + 1] - B[i]; y = BALL_R + (G3 * dl / 2) * s - 0.5 * G3 * s * s; d += vh(i) * s;
  } else {
    for (let j = 0; j < n - 1; j++) d += vh(j) * (B[j + 1] - B[j]);
    const s = Math.min(t - B[n - 1], BALL2_ROLL), vr = vh(n - 1); d += vr * (s - s * s / (2 * BALL2_ROLL));
  }
  out.copy(R.start).addScaledVector(R.dir, d); out.y = Math.max(BALL_R, y);
  return d;
}
function startRollIn() {
  setObjective('……');
  const me = toLocal(G.pos); me.x -= COURT_O.x; me.z -= COURT_O.z;   // court-local
  const f = new THREE.Vector3(-Math.sin(G.yaw), 0, -Math.cos(G.yaw));
  const ang = 0.8 * (Math.random() < 0.5 ? 1 : -1);   // from the edge of your view: you see it come bouncing in
  const from = f.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang).normalize();
  const side = new THREE.Vector3(-f.z, 0, f.x).multiplyScalar(Math.sign(ang) * -0.6);   // stops a little to the side it came from, not behind the ball in your hands
  const target = new THREE.Vector3(me.x, BALL_R, me.z).addScaledVector(f, 2.6).add(side);
  const D = 7.0, start = target.clone().addScaledVector(from, D), dir = from.clone().negate();
  // horizontal speed so that it ends up exactly at the target when the recording stops rolling
  let k = 0; for (let j = 0; j < BALL2_B.length - 1; j++) k += Math.pow(0.95, j) * (BALL2_B[j + 1] - BALL2_B[j]);
  k += Math.pow(0.95, BALL2_B.length - 1) * BALL2_ROLL / 2;
  const R = L3.roll = { start, dir, from, vh0: D / k, done: false, t: -0.05, lastD: -1e9, t0: null };
  ball2At(R, R.t, L3.ball2.position); L3.ball2.visible = true;
  if (S.ctx && S.ballInBuf) {
    const ctx = S.ctx, src = ctx.createBufferSource(); src.buffer = S.ballInBuf;
    const g = ctx.createGain(); g.gain.value = 0; const pn = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 8000;
    src.connect(g).connect(lp).connect(pn).connect(S.master);
    const when = ctx.currentTime + 0.05; src.start(when);
    R.t0 = when + S.ballInOff; R.snd = { src, g, pn, lp };
  }
}
function rollStep(dt) {
  const R = L3.roll; if (R.done) return;
  R.t = R.t0 != null ? S.ctx.currentTime - R.t0 : R.t + dt;   // follow the recording's clock
  const d = ball2At(R, R.t, L3.ball2.position);
  if (R.lastD > -1e8) { const dd = d - R.lastD; L3.ball2.rotation.x += R.dir.z * dd / BALL_R; L3.ball2.rotation.z -= R.dir.x * dd / BALL_R; }
  R.lastD = d;
  if (R.snd) {
    const p = L3.ball2.position, w = spatial(p.x + ZONE.courtG.position.x, p.z + ZONE.courtG.position.z), now = S.ctx.currentTime;
    R.snd.g.gain.setTargetAtTime(Math.min(1, 0.25 + w.vol * 1.6), now, 0.03);
    if (R.snd.pn.pan) R.snd.pn.pan.setTargetAtTime(w.pan, now, 0.03);
    R.snd.lp.frequency.setTargetAtTime(1500 + 6500 * (w.bright != null ? w.bright : 1), now, 0.05);
  }
  if (R.t > BALL2_B[BALL2_B.length - 1] + BALL2_ROLL) R.done = true;
}
function showDoor3() {
  L3.doorUp = true; L3.blink = 0.16; lampClunk(0.28);
  const me = toLocal(G.pos); me.x -= COURT_O.x; me.z -= COURT_O.z;
  const at = new THREE.Vector3(me.x, 0, me.z).addScaledVector(L3.roll.from, 5.2);
  L3.doorG.position.set(at.x, 0, at.z);
  L3.doorG.rotation.y = Math.atan2(-L3.roll.from.x, -L3.roll.from.z);   // facing you
  L3.doorG.visible = true; L3.doorG.updateMatrixWorld(true);
  setObjective('');
}
function finishLevel3() {
  L3.ended = true; G.busy = true;
  setTimeout(() => { ui.fade.style.opacity = 1; }, 300);
  setTimeout(() => {
    document.exitPointerLock?.();
    $('endEyebrow').textContent = 'LEVEL 03 · EXERCISE TIME';
    $('endTitle').textContent = '第三關　完成';
    $('endText').textContent = `投了 ${L3.shots} 顆球，進了 ${L3.makes} 顆。她們一直沒有來。`;
    $('stats').textContent = '另一顆球上，寫著「美」　·　下一關：洗衣間（製作中）';
    $('nextBtn').style.display = 'none';
    ui.end.style.display = 'flex'; ui.hud.style.display = 'none'; G.ended = true;
    if (powerEl) powerEl.style.opacity = 0;
  }, 3300);
}
window.__kepz.l3 = { L3, start: (cp) => startLevel3(cp), pick: () => startPick(), throwIt: (c) => { L3.charge = c; throwBall(); }, iz: () => interactL3() };
