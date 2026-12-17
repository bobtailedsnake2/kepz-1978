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
  L3.ball2Hit = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 6), M.hit); L3.ball2Hit.userData = { type: 'ball2' }; sc.add(L3.ball2Hit);
  // three lit windows in a row, 2F, behind the basket you shoot at (placed at the first pick-up) — count them and you know whose rooms they are
  L3.curtain = ZONE.winMats[1];
  L3.three = [-3.2, 0, 3.2].map(t => { const m = new THREE.Mesh(plane(1.3, 1.25), new THREE.MeshBasicMaterial({ map: ZONE.winMats[0].map, color: 0xd8e4dc })); m.userData.t = t; m.visible = false; m.material.polygonOffset = true; m.material.polygonOffsetFactor = -2; m.material.polygonOffsetUnits = -8; ZONE.facadeG.add(m); return m; });
  // what they left at the bench: two pairs of shoes, two towels
  L3.left = new THREE.Group(); L3.left.visible = false; sc.add(L3.left);
  for (const [z, c] of [[0.02, 0xd9c7a2], [0.52, 0xe6e2d6]]) {
    // a folded towel: the same woven bands and fringe as the ones on the washing lines, folded in three
    const tm = garmentMat('towel', c === 0xd9c7a2 ? 10 : 0, c === 0xd9c7a2 ? 1 : 0), tw = new THREE.Group(); tw.position.set(0.68, 0, z); tw.rotation.y = (z - 0.2) * 0.4; L3.left.add(tw);
    for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(box(0.3 - k * 0.006, 0.016, 0.22 - k * 0.004), tm); f.position.set(k * 0.004, 0.008 + k * 0.016, -k * 0.003); tw.add(f); }
    const bt = new THREE.Mesh(cyl(0.04, 0.04, 0.2, 10), M.steel); bt.position.set(0.95, 0.1, z + 0.05); L3.left.add(bt);
    const cap = new THREE.Mesh(cyl(0.025, 0.025, 0.03, 8), M.red); cap.position.set(0.95, 0.215, z + 0.05); L3.left.add(cap);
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
      const sp = new THREE.Sprite(glow); sp.scale.set(3.2, 3.2, 1); sp.position.set(hx, 7.2, hz); sp.userData.ring = ring; L3.inf.add(sp);
      if (ring === 1) { const h = new THREE.Mesh(box(0.5, 0.06, 0.3), headMat); h.position.set(hx, 7.2, hz); h.userData.ring = ring; L3.inf.add(h); }
    }
  }
  // ground beyond the copies (so the far lights stand over something)
  { const g = new THREE.Mesh(plane(CT.hw * 10, CT.hd * 10, 4), ZONE.concrete); g.rotation.x = -Math.PI / 2; g.position.y = -0.03; L3.inf.add(g); }
  addFlat(COURT_O.x - CT.hw * 5, COURT_O.x + CT.hw * 5, COURT_O.z - CT.hd * 5, COURT_O.z + CT.hd * 5, COURT_O.y, { need: () => L3.on && L3.endless });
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
    const wTex = makeTex(32, 40, (g) => { g.fillStyle = '#3c4a46'; g.fillRect(0, 0, 32, 40); grain(g, 32, 40, 12); g.strokeStyle = 'rgba(160,175,168,.35)'; g.lineWidth = 1; for (let i = -40; i < 72; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 40, 40); g.moveTo(i + 40, 0); g.lineTo(i, 40); g.stroke(); } });
    const wm = lam({ map: wTex }); wm.polygonOffset = true; wm.polygonOffsetFactor = -2; wm.polygonOffsetUnits = -8;
    for (const sz of [1, -1]) { const win = new THREE.Mesh(plane(0.26, 0.34), wm); win.position.set(-0.55, 1.62, sz * 0.031); win.rotation.y = sz > 0 ? 0 : Math.PI; L3.leaf.add(win); }
    const wf = new THREE.Mesh(box(0.3, 0.38, 0.05), DM.doorFrame); wf.position.set(-0.55, 1.62, 0); L3.leaf.add(wf);
    const knob = new THREE.Mesh(box(0.05, 0.12, 0.05), M.steel); knob.position.set(-0.98, 1.0, 0.05); L3.leaf.add(knob);
    L3.doorG.add(L3.leaf);
    L3.doorHit = new THREE.Mesh(box(1.1, 2.1, 0.5), M.hit); L3.doorHit.position.set(0, 1.05, 0.2); L3.doorHit.userData = { type: 'door3' }; L3.doorG.add(L3.doorHit);
    for (const o of L3.doorG.children) if (o.material && o.material !== M.hit) { o.material.polygonOffset = true; o.material.polygonOffsetFactor = -1; o.material.polygonOffsetUnits = -4; }
  }
  buildLaundry();
  // shot power, under the crosshair
  powerEl = document.createElement('div');
  powerEl.style.cssText = 'position:fixed;left:50%;top:58%;width:120px;height:6px;margin-left:-60px;background:rgba(0,0,0,.45);border:1px solid rgba(230,230,220,.5);opacity:0;transition:opacity .15s;z-index:6;pointer-events:none';
  powerEl.innerHTML = '<div style="height:100%;width:0;background:#e8e4d8"></div>';
  document.body.appendChild(powerEl);
}

/* ---------- start ---------- */
function startLevel3(cp, preview) {
  buildLevel2(); buildL3Extras();
  LEVEL = 2; G.ended = false; G.busy = false; G.seated = false; L2.ended = false; L2.t = L2.t || 0;
  scene2.add(camera); if (tray.parent === camera) camera.remove(tray);
  ui.eat.style.display = 'none'; ui.clock.textContent = '20:30';
  initL2Audio(); setGain(S.hum, 0.62, 0.6); setGain(S.crowd, 0, 0.1); if (L2.audio) { setGain(L2.audio.radio, 0, 0.1); setGain(L2.audio.bus, 0, 0.1); }   // the fluorescent hum, all level long
  initL3Music();
  L2.lockerOpen = false; L2.holding = false; L2.heldBall.visible = false; L2.note = null;
  ZONE.doorOpen = true; ZONE.doorT = 1; ZONE.door.rotation.y = -1.75; ZONE.lampK = 1; ZONE.placed = true; ZONE.flash = false; ZONE.saidCourt = ZONE.said1F = ZONE.saidDown = true;
  for (let i = 0; i < 5; i++) { ZONE.lampOn[i] = false; ZONE.bulbs[i].material.color.setHex(0x22302c); }
  ZONE.winDark.color.setHex(0x10181a); ZONE.winMats.forEach(m => m.color.setHex(0x9aa6a0));
  if (L3.room) { L3.room.visible = false; } 
  if (L3.rball) L3.rball.visible = false;
  if (L3.held1) { L3.held1.removeFromParent(); L3.held1 = null; }
  if (MK.built) resetMarket(); L3.market = false; L3.bday = !!BD; L3.scare = false; SC.on = false; if (SC.g) SC.g.visible = false;
  Object.assign(L3, { aimSd: 1, endless: false, timers: [], pend: [], shotEv: 0, rball: null, got2: false, inRoom: false, saidRoom: false, pendLeft: false, doorOpen: false, doorT0: null, dripT: 2, on: true, stage: 0, shots: 0, makes: 0, picks: 0, holding: false, charge: 0, charging: false, pick: null, roll: null, doorUp: false, doorT: 0, ended: false, blink: 0, t: 0, lampDead: [false, false, true, false], flying: false, said: '' });
  L3.v = new THREE.Vector3(); L3.ball = ZONE.placedBall; L3.ball.visible = true; L3.ball.position.set(-0.25, BALL_R, 0);
  ZONE.shoes.forEach((pr, i) => pr.forEach(s => { s.userData.p0 = s.userData.p0 || s.position.clone(); s.position.copy(s.userData.p0); s.visible = i === 0; }));   // only one pair is still there
  L3.left.position.set(0, 0, 0); L3.inf.children.forEach(c => c.visible = true); ZONE.door.visible = true;
  L3.three.forEach(m => { m.visible = false; m.material.map = ZONE.winMats[0].map; });
  L3.left.visible = false; L3.inf.visible = false; ZONE.facadeG.visible = true; ZONE.lowG.visible = true; ZONE.door.visible = true; L3.ball2.visible = false; L3.doorG.visible = false; L3.leaf.rotation.y = 0;
  L2.zone = 'court';
  const O = ZONE.courtG.position;
  G.pos.set(O.x - 1.45, 0, O.z + 0.95); G.y = COURT_O.y; ZONE.camY = G.y + EYE; G.vx = G.vz = 0;   // the ball within reach
  G.yaw = Math.atan2(-(-0.25 + 1.45), -(0 - 0.95)); G.pitch = -0.72;
  setObjective('撿起籃球<small>她們說好要一起來打球</small>');
  if (cp === 'l3-late') {   // testing: straight to the last pick-up
    L3.shots = 9; L3.picks = 9; for (let s = 1; s <= 9; s++) applyStage3(s, true); L3.pend.forEach(p => p.fn()); L3.pend = []; L3.timers.forEach(t => t.fn()); L3.timers = [];
    L3.ball.position.set(0.8, BALL_R, 1.0); setObjective('去撿球');
  }
  if (!preview) setTimeout(() => toast(MOBILE ? '看著球按「互動」撿起來　·　按住「投籃」蓄力，放開投出' : 'E 撿球　·　按住滑鼠左鍵（或空白鍵）蓄力，放開投籃', 5), 900);
}

/* ---------- what changes each time you bend down ---------- */
function lampClunk(vol = 0.3) { if (S.ctx) { noiseHit({ type: 'lowpass', f: 300, peak: vol, dec: 0.22 }); tone({ f: 60, peak: vol * 0.6, dec: 0.25 }); } }
const SHOTS3 = 10;   // the tenth time you bend down, another ball comes
function at3(dt, fn) { L3.timers.push({ t: L3.t + dt, fn }); }
function whenUnseen(pts, fn) { L3.pend.push({ pts, fn }); }   // court-local points that must all be out of view
// the music thins out while something far away is happening, so you actually hear it
function duckMusic3(sec) {
  if (!L3.mus || L3.musStop) return;
  setGain(L3.mus.bus, 0.25, 0.35); at3(sec, () => { if (!L3.musStop) setGain(L3.mus.bus, 1, 1.8); });
}
function farClunk(vol) { if (S.ctx) { noiseHit({ type: 'lowpass', f: 180, peak: vol, dec: 0.4 }); tone({ f: 48, peak: vol * 0.5, dec: 0.4 }); } }
const _cw = new THREE.Vector3();
function courtW(x, z) { return spatial(x + ZONE.courtG.position.x, z + ZONE.courtG.position.z); }
function meLocal() { const me = toLocal(G.pos); return { x: me.x - COURT_O.x, z: me.z - COURT_O.z }; }
// after these shots, whatever the ball does first (goes in, or hits the floor)
function onShotLanded(n) {
  if (n === 3) playClaps('far');
  if (n === 6) playClaps('near');
}
// the three lit windows: 3F of the block straight behind the basket you first shot at — the row just above the backboard, so it is in view every time you aim
function placeThree(sd) {
  L3.three.forEach(m => { m.position.set(sd * (CT.hw - 0.07), CT.fh * 2 + 1.75, sd * m.userData.t); m.rotation.y = sd > 0 ? -Math.PI / 2 : Math.PI / 2; });
}
function applyStage3(n, silent) {
  L3.stage = n;
  if (n === 1) {          // a floodlight dies; every lit window goes dark except three in a row — yours
    L3.lampDead[0] = true; ZONE.winMats.forEach(m => m.color.setHex(0x10181a)); placeThree(L3.aimSd || 1); L3.three.forEach(m => m.visible = true);
    if (!silent) lampClunk(0.35);
  } else if (n === 2) {   // they were here: their shoes are back next to yours, towels and water bottles beside them; curtains drawn
    L3.pendLeft = true;   // (shown the moment the centre circle is out of view)
    L3.three.forEach((m, i) => { m.material.map = ZONE.winMats[1 + i].map; m.material.needsUpdate = true; });
  } else if (n === 3) {   // the three windows go out one after another; the door you came in by is shut
    L3.three.forEach((m, i) => at3(silent ? 0 : 0.8 + i * 1.1, () => { m.visible = false; if (!silent) farClunk(0.08); }));
    const dw = ZONE.door.getWorldPosition(new THREE.Vector3()).sub(ZONE.courtG.position);
    whenUnseen([dw], () => { ZONE.door.rotation.y = 0; });
  } else if (n === 4) {   // someone scores on the other basket behind you: the net, the ball bouncing away. Nobody there.
    if (silent) return;
    const me = meLocal(), H = HOOPS3.slice().sort((a, b) => Math.hypot(b.c.x - me.x, b.c.z - me.z) - Math.hypot(a.c.x - me.x, a.c.z - me.z))[0];
    duckMusic3(5.5);
    at3(1.4, () => { const sp = courtW(H.c.x, H.c.z); sp.vol = Math.max(sp.vol, 0.7); sp.far = 0.6; playSwish(sp, false); });
    [0.75, 1.25, 1.66, 2.0, 2.28, 2.5].forEach((t, i) => at3(1.4 + t, () => { const sp = courtW(H.c.x - H.sd * (0.6 + i * 0.5), 0.3 * i); sp.vol = Math.max(sp.vol, 0.75) * Math.pow(0.82, i); sp.far = 0.6; playBounce(sp, 'floor'); }));
  } else if (n === 5) {   // the dorm is gone; the courtyard goes on forever
    ZONE.facadeG.visible = false; ZONE.lowG.visible = false; ZONE.door.visible = false; L3.inf.visible = true; L3.endless = true; L3.lampDead = [false, false, false, false];
  } else if (n === 6) {   // a long way off, on one of the other courts, someone dribbles, then shoots
    if (silent) return;
    const me = meLocal(), a = Math.random() * Math.PI * 2, fx = me.x + Math.cos(a) * 26, fz = me.z + Math.sin(a) * 26;
    duckMusic3(9.5);
    for (let i = 0; i < 9; i++) at3(1 + i * 0.52, () => { const sp = courtW(fx, fz); sp.vol = 1; sp.far = 1; playBounce(sp, 'floor'); });
    at3(1 + 9 * 0.52 + 1.3, () => { const sp = courtW(fx, fz); sp.vol = 1; sp.far = 1; playSwish(sp, true); });
  } else if (n === 7) {   // the far courts go dark, ring by ring
    for (const r of [2, 1]) at3(silent ? 0 : (r === 2 ? 0.6 : 2.4), () => { L3.inf.children.forEach(c => { if (c.userData.ring === r) c.visible = false; }); if (!silent) farClunk(r === 2 ? 0.1 : 0.18); });
  } else if (n === 8) {   // then this court: every floodlight but the one nearest you
    const me = meLocal(); let keep = 0, best = 1e9;
    ZONE.lampPos.forEach(([x, z], i) => { const d = Math.hypot(x - me.x, z - me.z); if (d < best) { best = d; keep = i; } });
    let k = 0; ZONE.lampPos.forEach((_, i) => { if (i !== keep) at3(silent ? 0 : 0.4 + 0.9 * k++, () => { L3.lampDead[i] = true; if (!silent) lampClunk(0.25); }); });
  } else if (n === 9) {   // their shoes and towels are right behind you now
    const me = meLocal(), bx = Math.sin(G.yaw) * 1.25, bz = Math.cos(G.yaw) * 1.25;
    const to = new THREE.Vector3(me.x + bx, 0, me.z + bz), from = new THREE.Vector3(0.45, 0.1, 0);
    whenUnseen([from, to.clone().setY(0.1)], () => {
      const d = to.clone().sub(from); d.y = 0;
      ZONE.shoes.forEach(pr => pr.forEach(s => { s.position.copy(s.userData.p0).add(d); s.visible = true; }));
      L3.left.position.copy(d); L3.left.visible = true; L3.pendLeft = false;
    });
  }
}

/* ---------- per frame ---------- */
const rayL3 = new THREE.Raycaster(); rayL3.far = 2.6;
const _bw = new THREE.Vector3(), _cf = new THREE.Vector3();
function ballInReach(mesh) {   // within 1.8 m of where you stand (on the ground or up to 2.6 m in the air) and roughly in front of you
  _bw.copy(mesh.position).add(ZONE.courtG.position).sub(camera.position);
  const h = Math.hypot(_bw.x, _bw.z); if (h > 1.8 || mesh.position.y > 2.6) return false;
  return h < 0.5 || (_bw.x * -Math.sin(G.yaw) + _bw.z * -Math.cos(G.yaw)) / h > 0.5;
}
function updateL3(dt) {
  G.time += dt; L2.t += dt; L3.t += dt; preUpdate(dt);
  if (L3.market) { if (L3.pick) pickAnim(dt); updateMarket(dt); return; }   // the birthday build's Christmas market
  if (L3.pick) pickAnim(dt); else if (!L3.ended && !(L3.scare && SC.stage !== 'wait')) moveLow(dt, L3.inRoom);
  if (L3.scare) { updateScare(dt); if (L3.market) return; }
  doorPhysics();
  scheduleMusic3();
  const L = toLocal(G.pos);
  ZONE.camY += (G.y + EYE - ZONE.camY) * (1 - Math.exp(-dt * 16));
  const dip = L3.pick ? L3.pick.dip : 0;
  camera.position.set(G.pos.x, ZONE.camY - dip + Math.sin(G.bob) * 0.03 * CFG.bob, G.pos.z);
  camera.rotation.set(G.pitch, G.yaw, 0); camera.updateMatrixWorld();
  lowState(dt, L);
  if (L3.inRoom) { WS.low.near = 1.5; WS.low.far = 15; WS.low.amb = 0.025; }
  else if (L3.endless) { WS.low.near = 9; WS.low.far = 42; WS.low.amb = 0.08; }
  // floodlights (and a short blink when the door arrives)
  if (L3.blink > 0) L3.blink -= dt;
  ZONE.lamps.forEach((lp, i) => {
    const dead = L3.lampDead[i], f = L3.blink > 0 ? 0 : (Math.random() < 0.004 ? 0.6 : 1);
    lp.l.intensity = dead ? 0 : 11 * f; lp.sp.material.opacity = 0.8; lp.sp.visible = !dead && f > 0; lp.head.material.color.setHex(dead || !f ? 0x1a2220 : 0xe6fff4);
  });
  // the ball(s)
  ballStep(dt);
  if (L3.roll) rollStep(dt);
  roomBallStep(dt);
  // holding: charge while the button is down, throw on release
  if (L3.holding && !L3.pick && !L3.ended) {
    if (L3.inRoom || L3.got2 || L3.scare) { L3.charging = false; L3.charge = 0; }   // hands full, or indoors: no shooting
    else if (mouseDown) { L3.charging = true; L3.charge = Math.min(1, L3.charge + dt / 1.1); }
    else if (L3.charging) { throwBall(); }
    placeHeldBall(Math.sin(L3.t * 2) * 0.004 + L3.charge * 0.05);
  }
  if (powerEl) { powerEl.style.opacity = L3.charging ? 1 : 0; powerEl.firstChild.style.width = (L3.charge * 100).toFixed(0) + '%'; }
  // the door appears when you look the way the second ball came from
  // the door: on the side the second ball came from — but it only arrives while that spot is out of view
  if (L3.got2 && !L3.doorUp && !L3.pick) {
    const me = meLocal(), f = L3.roll.from, sx = -f.z, sz = f.x, at = new THREE.Vector3(me.x + f.x * 5.2, 0, me.z + f.z * 5.2);
    _frus.setFromProjectionMatrix(_pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    let seen = false;
    for (const [a, y] of [[-0.9, 0], [0.9, 0], [-0.9, 2.4], [0.9, 2.4], [0, 1.2]]) {
      if (_frus.containsPoint(_l3v.set(at.x + sx * a, y, at.z + sz * a).add(ZONE.courtG.position))) { seen = true; break; }
    }
    if (!seen) showDoor3(at);
  }
  if (L3.doorUp && L3.doorOpen) {   // the door swings open on the iron-door recording's timing (outwards, towards you)
    const t = L3.doorT0 != null && S.ctx ? S.ctx.currentTime - L3.doorT0 : (L3.doorTT = (L3.doorTT || 0) + dt);
    const a = -doorAngle(t) * (1.5 / 1.86); L3.leaf.rotation.y = a; L3.doorT = Math.min(1, a / 1.5);
  }
  for (let i = L3.timers.length - 1; i >= 0; i--) if (L3.t >= L3.timers[i].t) { const f = L3.timers[i].fn; L3.timers.splice(i, 1); f(); }
  if (L3.pend.length) {
    _frus.setFromProjectionMatrix(_pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (let i = L3.pend.length - 1; i >= 0; i--) {
      const P = L3.pend[i]; if (P.pts.every(q => !_frus.containsPoint(_l3v.copy(ZONE.courtG.position).add(q)))) { L3.pend.splice(i, 1); P.fn(); }
    }
  }
  if (L3.pendLeft) {   // their things appear the moment the centre circle is out of view
    _frus.setFromProjectionMatrix(_pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    if (!_frus.containsPoint(_l3v.copy(ZONE.courtG.position).add(new THREE.Vector3(0.5, 0.1, 0.2)))) { L3.pendLeft = false; L3.left.visible = true; ZONE.shoes.forEach(pr => pr.forEach(s => s.visible = true)); }
  }
  if (L3.room && L3.room.visible) {
    if (Math.random() < 0.02) L3.stut = 0.05 + Math.random() * 0.5;   // the stuttering tube: off for a moment, now and then
    if (L3.stut > 0) L3.stut -= dt;
    L3.roomL.forEach((l, i) => { const base = LR_TUBE_I[i], f = i === 1 && (L3.stut > 0 || Math.random() < 0.04) ? 0.08 : 1; l.intensity = base * f; L3.roomTubes[i].material.color.setScalar(base === 0 ? 0.12 : f < 1 ? 0.25 : 0.35 + base * 0.9); });
    if (L3.inRoom) { L3.dripT -= dt; if (L3.dripT <= 0) { L3.dripT = 1.5 + Math.random() * 4; const sd = Math.random() < 0.5 ? -1 : 1; fromDoorLocal(sd * (LR.w - 0.35), -1.8 - Math.random() * 12, _l3f); sfx2.drip(spatial(_l3f.x, _l3f.z)); } }
  }
  // what you are looking at
  let lab = null; L3.cur = null;
  if (!G.busy && !L3.pick && !L3.ended) {
    const hits = [];
    // the balls: close enough and roughly in front of you is enough — on the ground, rolling, or in the air
    if (!L3.holding && !L3.got2 && L3.ball.visible && L3.t - (L3.throwT || -9) > 0.7 && ballInReach(L3.ball)) L3.cur = L3.ballHit;
    else if (L3.roll && L3.roll.done && !L3.got2 && ballInReach(L3.ball2)) L3.cur = L3.ball2Hit;
    if (!L3.cur && scareTarget()) { L3.cur = { userData: { type: 'switch' } }; lab = '打開開關'; }
    else if (L3.cur) lab = '撿起籃球';
    else if (L3.doorUp && !L3.doorOpen) {
      L3.doorHit.updateMatrixWorld(); rayL3.setFromCamera(center, camera); const r = rayL3.intersectObjects([L3.doorHit], false);
      if (r.length) { L3.cur = r[0].object; lab = '打開門（洗衣間）'; }
    }
  }
  if (lab) { ui.prompt.innerHTML = `<span class="key">${MOBILE ? '互動' : 'E'}</span>${lab}`; ui.prompt.style.opacity = 1; } else ui.prompt.style.opacity = 0;
  if (MOBILE) {
    tui.act.classList.toggle('ready', !!lab); tui.act.textContent = '互動';
    const show = L3.holding && !L3.pick && !L3.ended && !L3.inRoom && !L3.got2 && !L3.scare; tui.eat.classList.toggle('show', show); if (tui.eat.textContent !== '投籃') tui.eat.textContent = '投籃';
  }
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) ui.toast.style.opacity = 0; }
}
function interactL3() {
  if (L3.market) return interactMarket();
  if (G.busy || L3.ended || L3.pick || !L3.cur) return;
  if (L3.cur.userData.type === 'ball') startPick();
  else if (L3.cur.userData.type === 'ball2') startPick(2);
  else if (L3.cur.userData.type === 'switch') flipSwitch();
  else if (L3.cur.userData.type === 'door3' && !L3.doorOpen) {
    L3.doorOpen = true; placeLaundry(); L3.doorTT = 0;
    if (S.ctx && S.lockerBuf) {   // the same iron-door recording as your locker
      const P = _l3v.copy(ZONE.courtG.position).add(L3.doorG.position), sp = spatial(P.x, P.z); sp.bright = Math.max(0.8, sp.bright);
      const src = S.ctx.createBufferSource(); src.buffer = S.lockerBuf; const g = S.ctx.createGain(); g.gain.value = 0.9;
      src.connect(g).connect(spatialDest(sp)); src.start(); L3.doorT0 = S.ctx.currentTime;
    } else L3.doorT0 = null;
  }
}

/* ---------- bending down for the ball ---------- */
function startPick(which = 1) {
  L3.pick = { t: 0, p0: G.pitch, dip: 0, swapped: false, which }; G.vx = G.vz = 0; L3.charging = false; L3.charge = 0;
  if (which === 1 && (L3.ball.position.y > 0.45 || L3.v.length() > 0.6)) {   // in the air / still moving: you catch it
    const cp = camLocal(_l3v), b = L3.ball.position;
    Object.assign(L3.pick, { catch: true, tp: Math.max(-1.1, Math.min(0.5, Math.atan2(b.y - cp.y, Math.hypot(b.x - cp.x, b.z - cp.z)))) });
    L3.v.set(0, 0, 0); L3.pick.freeze = true;
  }
}
function pickAnim(dt) {
  const P = L3.pick; P.t = Math.min(1, P.t + dt / (P.catch ? 0.4 : 0.85));
  const u = P.t, ease = (x) => x * x * (3 - 2 * x), us = P.catch ? 0.4 : 0.5;
  if (P.catch) {   // a quick grab: eyes to the ball, then back up
    P.dip = 0.12 * Math.max(0, -P.tp) * Math.sin(Math.PI * u);
    G.pitch = u < us ? lerp(P.p0, P.tp, ease(u / us)) : lerp(P.tp, Math.max(P.tp, -0.1), ease((u - us) / (1 - us)));
  } else {
    P.dip = 0.55 * Math.sin(Math.PI * u);
    G.pitch = u < 0.5 ? lerp(P.p0, -1.1, ease(u / 0.5)) : lerp(-1.1, -0.1, ease((u - 0.5) / 0.5));
  }
  if (u >= us && !P.swapped) {   // hands on the ball, eyes on the ground: this is when the world changes
    P.swapped = true;
    if (P.which === 2) {   // the second ball: you take it, and let the first one go
      L3.ball2.visible = false; L3.got2 = true; dropBall1();
    } else {
    L3.ball.visible = false; L3.holding = true; L2.heldBall.visible = true; L3.v.set(0, 0, 0);
    sfx2.bounce({ vol: 0.12, pan: 0, bright: 0.4 });
    if (L3.shots > 0) { L3.picks++; if (L3.bday && L3.picks === 2) startScare(); else if (L3.picks < SHOTS3) applyStage3(L3.picks); }
    }
  }
  if (P.t >= 1) {
    L3.pick = null;
    if (L3.market || L3.scare) { }
    else if (P.which === 2) setObjective('……');
    else if (L3.picks >= SHOTS3 && !L3.roll) startRollIn();
    else setObjective(L3.picks >= SHOTS3 ? '……' : '投籃<small>等她們來</small>');
  }
}

// the first ball slips out of your hands, bounces at your feet and rolls off
function dropBall1() {
  const cp = camLocal(_l3v); _l3f.set(-Math.sin(G.yaw), 0, -Math.cos(G.yaw));
  L3.ball.position.copy(cp).addScaledVector(_l3f, 0.3); L3.ball.position.x += _l3f.z * 0.15; L3.ball.position.z -= _l3f.x * 0.15; L3.ball.position.y -= 0.5;
  L3.v.set(_l3f.x * 0.9 + _l3f.z * 0.35, -0.6, _l3f.z * 0.9 - _l3f.x * 0.35); L3.ball.visible = true; L3.flying = false; L3.shotEv = 0;
}
/* ---------- throwing ---------- */
function throwBall() {
  const c = L3.charge; L3.charging = false; L3.charge = 0;
  L3.holding = false; L2.heldBall.visible = false;
  const cp = camLocal(_l3v);
  _l3f.set(-Math.sin(G.yaw) * Math.cos(G.pitch), Math.sin(G.pitch), -Math.cos(G.yaw) * Math.cos(G.pitch));
  L3.ball.position.copy(cp).addScaledVector(_l3f, 0.35); L3.ball.position.y -= 0.14;
  if (L3.shots === 0) L3.aimSd = _l3f.x < 0 ? -1 : 1;   // which basket you went for first
  // a gentle aim assist: if you're roughly facing a hoop, the ball goes at it
  for (const H of HOOPS3) {
    const hx = H.c.x - cp.x, hz = H.c.z - cp.z, hd = Math.hypot(hx, hz), fl = Math.hypot(_l3f.x, _l3f.z) || 1;
    const cos = (hx * _l3f.x + hz * _l3f.z) / (hd * fl);
    if (hd < 10 && cos > Math.cos(0.16)) { _l3f.x = hx / hd * fl; _l3f.z = hz / hd * fl; }
  }
  _l3f.y += 0.95; _l3f.normalize();   // shots go up in an arc, the way people actually shoot
  L3.v.copy(_l3f).multiplyScalar(4.8 + c * 7.2);
  L3.ball.visible = true; L3.flying = true; L3.shots++; L3.throwT = L3.t;
  noiseHit({ type: 'bandpass', f: 700, peak: 0.05, dec: 0.08 });
  if (L3.picks < SHOTS3) setObjective('去撿球');
  L3.shotEv = L3.shots;
}
function ballStep(dt) {
  const p = L3.ball.position, v = L3.v;
  if ((L3.pick && L3.pick.freeze && !L3.pick.swapped) || !L3.ball.visible || (v.lengthSq() < 1e-6 && p.y <= BALL_R + 1e-4)) return;
  const n = 6, h = dt / n, lim = L3.endless ? 5 : 1;
  for (let s = 0; s < n; s++) {
    const py = p.y;
    v.y -= G3 * h; p.addScaledVector(v, h);
    // floor
    if (p.y < BALL_R) {
      p.y = BALL_R;
      if (v.y < -0.9) { if (L3.shotEv) { onShotLanded(L3.shotEv); L3.shotEv = 0; } const sp = spatial(p.x + ZONE.courtG.position.x, p.z + ZONE.courtG.position.z); sp.vol = Math.min(1, sp.vol * (0.4 + Math.min(1, -v.y / 6))); playBounce(sp, 'floor'); v.y = -v.y * 0.64; v.x *= 0.8; v.z *= 0.8; }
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
      if (py > H.c.y && p.y <= H.c.y && dh < 0.22) { L3.makes++; if (L3.shotEv) { onShotLanded(L3.shotEv); L3.shotEv = 0; } v.x *= 0.35; v.z *= 0.35; v.y *= 0.6; playSwish(spatial(H.c.x + ZONE.courtG.position.x, H.c.z + ZONE.courtG.position.z), L3.rimT > 0 && L3.t - L3.rimT < 0.6); }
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
    const rolling = R.t > BALL2_B[BALL2_B.length - 1] - 0.02;   // the roll in the recording is much quieter than the bounces
    R.snd.g.gain.setTargetAtTime(Math.min(1.4, 0.3 + w.vol * 1.8) * (rolling ? 3.4 : 1), now, rolling ? 0.12 : 0.03);
    if (R.snd.pn.pan) R.snd.pn.pan.setTargetAtTime(w.pan, now, 0.03);
    R.snd.lp.frequency.setTargetAtTime(1500 + 6500 * (w.bright != null ? w.bright : 1), now, 0.05);
  }
  if (R.t > BALL2_B[BALL2_B.length - 1] + BALL2_ROLL) R.done = true;
}
function showDoor3(at) {
  L3.doorUp = true; lampClunk(0.28);   // a dull clunk somewhere behind you, and the music is gone
  stopMusic3();
  if (!at) { const me = meLocal(); at = new THREE.Vector3(me.x, 0, me.z).addScaledVector(L3.roll.from, 5.2); }
  L3.doorG.position.set(at.x, 0, at.z);
  L3.doorG.rotation.y = Math.atan2(-L3.roll.from.x, -L3.roll.from.z);   // facing you
  L3.doorG.visible = true; L3.doorG.updateMatrixWorld(true);
  setObjective('');
}
function finishLevel3(wait = 300) {
  L3.ended = true; G.busy = true; G.vx = G.vz = 0;
  setTimeout(() => { ui.fade.style.opacity = 1; }, wait);
  setTimeout(() => {
    document.exitPointerLock?.();
    $('endEyebrow').textContent = 'LEVEL 03 · EXERCISE TIME';
    $('endTitle').textContent = '第三關　完成';
    $('endText').textContent = `投了 ${L3.shots} 顆球，進了 ${L3.makes} 顆。她們一直沒有來。`;
    $('stats').textContent = '下一關：洗衣間（製作中）';
    $('nextBtn').style.display = 'none';
    ui.end.style.display = 'flex'; ui.hud.style.display = 'none'; G.ended = true;
    if (powerEl) powerEl.style.opacity = 0;
  }, wait + 3000);
}

function stopMusic3() {   // cut, mid-note, echo and all
  const M3 = L3.mus; L3.musStop = true; if (!M3 || !S.ctx) return;
  const now = S.ctx.currentTime;
  for (const g of [M3.bus.gain, M3.out.gain, M3.fb.gain]) { g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + 0.015); }
}
/* ---------- level 3 music: the dorm's song, slowed and detuned, coming from a loudspeaker somewhere across the courtyard ---------- */
function initL3Music() {
  const ctx = S.ctx; if (!ctx || !L2.audio) return;
  if (!L3.mus) {
    const M3 = L3.mus = {};
    M3.bus = ctx.createGain(); M3.bus.gain.value = 0;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 260;
    const lp = M3.lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500;
    // echo off the dorm blocks
    const dl = M3.dl = ctx.createDelay(1.5); dl.delayTime.value = 0.37; const fb = M3.fb = ctx.createGain(); fb.gain.value = 0.38; const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 1400;
    const out = M3.out = ctx.createGain(); out.gain.value = 0.55;
    M3.bus.connect(hp).connect(lp).connect(out);
    lp.connect(dl); dl.connect(dlp).connect(fb).connect(dl); dlp.connect(out);
    out.connect(S.master);
    // tape wobble shared by every note
    M3.wob = 0;
  }
  L3.mus.next = ctx.currentTime + 0.4; L3.mus.step = 0; L3.mus.cut = 0; L3.musStop = false;
  for (const g of [L3.mus.out.gain, L3.mus.fb.gain]) g.cancelScheduledValues(ctx.currentTime);
  L3.mus.out.gain.value = 0.5; L3.mus.fb.gain.value = 0.38;
  setGain(L3.mus.bus, 1, 1.5);
}
function scheduleMusic3() {
  const ctx = S.ctx, M3 = L3.mus; if (!ctx || !M3 || !L2.audio || L3.musStop) return;
  const eighth = 60 / 56 / 2;   // much slower than the dorm's 84
  while (M3.next < ctx.currentTime + 0.4) {
    const t = M3.next, st = M3.step, bar = Math.floor(st / 8) % SONG.length, pos = st % 8;
    const wob = 0.955 + Math.sin(t * 0.37) * 0.012 + Math.sin(t * 1.9) * 0.003;   // pitch sags and wavers like an old tape
    // every few bars the loudspeaker cuts out for a moment
    if (pos === 0 && Math.random() < 0.18) M3.cut = 2 + ((Math.random() * 4) | 0);
    const audible = M3.cut <= 0; if (M3.cut > 0) M3.cut--;
    const pattern = [0.55, 0, 0, 0, 0.3, 0, 0, 0];   // soft, sparse strums: only a pulse under the humming
    if (audible && pattern[pos]) {
      const s = ctx.createBufferSource(); s.buffer = L2.audio.strums[SONG[bar]]; s.playbackRate.value = wob * (1 + (Math.random() - 0.5) * 0.01);
      const g = ctx.createGain(); g.gain.value = pattern[pos] * 0.8; s.connect(g).connect(M3.bus); s.start(t);
    }
    if (audible && pos % 2 === 0 && Math.random() > 0.25) {   // one voice humming the tune, some notes missing
      const note = HUM[(Math.floor(st / 2)) % HUM.length] * wob * 0.985;
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = note;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = 1.4;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.12); g.gain.setValueAtTime(0.07, t + eighth * 1.5); g.gain.exponentialRampToValueAtTime(0.0001, t + eighth * 2.4);
      o.connect(f).connect(g).connect(M3.bus); o.start(t); o.stop(t + eighth * 2.5);
    }
    M3.next += eighth; M3.step++;
  }
  // further away once the dorm is gone
  const far = L3.endless || L3.inRoom;
  M3.lp.frequency.setTargetAtTime(far ? 900 : 1500, ctx.currentTime, 0.8); M3.fb.gain.setTargetAtTime(far ? 0.55 : 0.38, ctx.currentTime, 0.8); M3.out.gain.setTargetAtTime(far ? 0.38 : 0.5, ctx.currentTime, 0.8);
}

/* ---------- 洗衣間: a laundry room behind the door. It is built far away (L3_Q) and seen through the doorway; stepping through moves you there. ---------- */
const L3_Q = new THREE.Vector3(400, 0, 0);
const LR = { w: 1.85, d: 72.0, h: 2.8 };   // narrow, and it just keeps going: 3.7 m across; the far end is lost in the dark long before 72 m
function laundryTex() {
  return {
    tile: makeTex(64, 64, (g) => { g.fillStyle = '#9fb9a8'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) { g.fillStyle = `rgba(255,255,255,${0.05 + Math.random() * 0.08})`; g.fillRect(x + 1, y + 1, 6, 6); } g.fillStyle = 'rgba(60,70,62,.55)'; for (let i = 0; i < 64; i += 8) { g.fillRect(i, 0, 1, 64); g.fillRect(0, i, 64, 1); } blots(g, 64, 64, 3, 'rgba(70,60,40,.18)', 4, 14); }),
    wet: makeTex(64, 64, (g) => { g.fillStyle = '#4c4f4c'; g.fillRect(0, 0, 64, 64); grain(g, 64, 64, 18); blots(g, 64, 64, 6, 'rgba(15,18,18,.35)', 6, 22); blots(g, 64, 64, 3, 'rgba(160,175,170,.08)', 4, 10); }),
    rib: makeTex(32, 32, (g) => { g.fillStyle = '#7d7f7a'; g.fillRect(0, 0, 32, 32); for (let y = 0; y < 32; y += 4) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y, 32, 1); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, y + 2, 32, 1); } }),
    grate: makeTex(32, 8, (g) => { g.fillStyle = '#1a1c1b'; g.fillRect(0, 0, 32, 8); g.fillStyle = '#5b5e5a'; for (let x = 0; x < 32; x += 3) g.fillRect(x, 1, 1, 6); }),
  };
}
// ceiling tubes down the room: [z, brightness]. the second one stutters, the third is dead, the far one barely glows
const LR_TUBES = Array.from({ length: 17 }, (_, i) => -2.4 - i * 4), LR_TUBE_I = [0.7, 0.5, 0, 0.22];   // only the first four cast light; the rest just glow, or don't
function buildLaundry() {
  const T = laundryTex(), b = new Builder(), W = LR.w, D = LR.d, H = LR.h;
  const tile = lam({ map: T.tile }), wet = lam({ map: T.wet }), rib = lam({ map: T.rib }), grate = lam({ map: T.grate }), conc = lam({ color: 0x8b8d87 });
  const g = L3.room = new THREE.Group(); g.visible = false; scene2.add(g);
  // floor, ceiling, walls (inside faces), the front wall with the doorway
  b.add(plane(W * 2, D, 3), wet, 0, 0.002, -D / 2, 0, -Math.PI / 2);
  b.add(plane(W * 2, D, 3), M.ceil, 0, H, -D / 2, 0, Math.PI / 2);
  b.add(box(0.2, H, D, 2), DM.wall, -W - 0.1, H / 2, -D / 2); b.add(box(0.2, H, D, 2), DM.wall, W + 0.1, H / 2, -D / 2);
  b.add(box(W * 2 + 0.4, H, 0.2, 2), DM.wall, 0, H / 2, -D - 0.1);
  b.add(box(W - 0.555, H, 0.22, 2), DM.wall, -(W + 0.555) / 2, H / 2, 0); b.add(box(W - 0.555, H, 0.22, 2), DM.wall, (W + 0.555) / 2, H / 2, 0); b.add(box(1.11, H - 2.14, 0.22, 2), DM.wall, 0, (H + 2.14) / 2, 0);
  for (const sx of [-0.585, 0.585]) b.add(box(0.06, 2.16, 0.26), DM.doorFrame, sx, 1.08, 0); b.add(box(1.23, 0.06, 0.26), DM.doorFrame, 0, 2.17, 0);
  // tiled dado, 1.4 m
  b.add(plane(D, 1.4, 1), tile, -W + 0.005, 0.7, -D / 2, Math.PI / 2); b.add(plane(D, 1.4, 1), tile, W - 0.005, 0.7, -D / 2, -Math.PI / 2);
  b.add(plane(W * 2, 1.4, 1), tile, 0, 0.7, -D + 0.005, 0);
  for (const sd of [-1, 1]) b.add(plane(W - 0.555, 1.4, 1), tile, sd * (W + 0.555) / 2, 0.7, -0.115, Math.PI);
  // two long concrete wash troughs along the side walls, with ribbed scrubbing slabs and a tap every 0.9 m
  const col = L3.roomCol = [];
  for (const sd of [-1, 1]) {
    const x0 = sd * (W - 0.33), z0 = -1.3, z1 = -D + 0.5, L = z0 - z1, zc = (z0 + z1) / 2;
    b.add(box(0.06, 0.86, L), conc, sd * (W - 0.64), 0.43, zc);                          // front lip
    b.add(box(0.6, 0.08, L), conc, x0, 0.55, zc);                                          // bottom
    for (const z of [z0, z1]) b.add(box(0.6, 0.86, 0.06), conc, x0, 0.43, z);              // ends
    b.add(box(0.5, 0.5, L), lam({ color: 0x3d403d }), x0, 0.25, zc);                       // under it
    for (let z = z0 - 0.6; z > z1 + 0.4; z -= 1.8) b.add(box(0.36, 0.04, 0.55), rib, sd * (W - 0.42), 0.68, z, 0, 0, sd * 0.35);   // scrubbing slabs
    for (let z = z0 - 0.45; z > z1 + 0.2; z -= 0.9) {
      b.add(cyl(0.015, 0.015, 0.16, 5), M.steel, sd * (W - 0.08), 1.15, z, 0, 0, Math.PI / 2);
      b.add(cyl(0.013, 0.013, 0.1, 5), M.steel, sd * (W - 0.16), 1.1, z); b.add(box(0.05, 0.02, 0.02), M.steel, sd * (W - 0.12), 1.2, z);
    }
    b.add(box(0.12, 0.03, L + 0.4), grate, sd * (W - 0.78), 0.012, zc);                    // drain channel along the trough
    col.push([Math.min(sd * (W - 0.67), sd * W), z1 - 0.1, Math.max(sd * (W - 0.67), sd * W), z0 + 0.1]);
  }
  // clotheslines across the room: work uniforms, towels
  const rr = rng(2103);
  for (let z = -3.2; z > -LR.d + 2; z -= 2.85) {
    b.add(cyl(0.004, 0.004, W * 2, 3), M.metalDark, 0, 2.3, z, 0, 0, Math.PI / 2);
    const n = Math.floor((W * 2 - 0.5) / 0.72);
    for (let i = 0; i < n; i++) { if (rr() < 0.2) continue; const k = i % 3 === 1 ? 'towel' : 'blouse'; hangGarment(b, k, k === 'blouse' ? (rr() < 0.7 ? 9 : 10) : (rr() * 7) | 0, -W + 0.5 + i * 0.72 + (rr() - 0.5) * 0.12, 2.3, z, (rr() - 0.5) * 0.1, 0.92); }
  }
  // basins, a bucket, stools
  for (const [x, z, c] of [[-0.75, -2.6, M.red], [0.7, -6.4, M.blue], [-0.5, -10.8, M.red], [0.6, -19.5, M.red], [-0.7, -27.2, M.blue], [0.4, -38, M.red]]) { b.add(cyl(0.3, 0.22, 0.14, 14, true), c, x, 0.07, z); b.add(cyl(0.22, 0.22, 0.01, 14), c, x, 0.005, z); col.push([x - 0.32, z - 0.32, x + 0.32, z + 0.32]); }
  b.add(cyl(0.16, 0.13, 0.32, 12, true), M.steel, 0.85, 0.16, -13.4); col.push([0.69, -13.56, 1.01, -13.24]);
  for (const [x, z] of [[-0.95, -4.1], [0.9, -9.3]]) { b.add(box(0.3, 0.03, 0.24), DM.wood, x, 0.26, z); for (const dx of [-0.12, 0.12]) b.add(box(0.03, 0.25, 0.2), DM.wood, x + dx, 0.125, z); col.push([x - 0.18, z - 0.15, x + 0.18, z + 0.15]); }
  // back wall: two small frosted windows up high, notices
  for (const x of [-0.95, 0.95]) { b.add(plane(0.6, 0.42), DM.frosted, x, 2.35, -D + 0.01); b.add(box(0.64, 0.04, 0.05), DM.doorFrame, x, 2.14, -D + 0.03); }
  b.add(plane(0.84, 0.42), lam({ map: sloganTex('節約用水', '洗完請關水龍頭', '#1d3d8a') }), 0, 1.6, -D + 0.012, 0);
  b.add(plane(0.84, 0.42), lam({ map: sloganTex('晚間　21:00　關燈', '衣物請勿隔夜晾放', '#7a1d16') }), -W + 0.012, 1.75, -1.6, Math.PI / 2);
  // ceiling tubes
  L3.roomTubes = [];
  for (const z of LR_TUBES) { b.add(box(1.25, 0.05, 0.14), M.batten, 0, H - 0.04, z); const tm = new THREE.Mesh(cyl(0.02, 0.02, 1.15, 6), new THREE.MeshBasicMaterial({ color: 0xe8f6ee })); tm.position.set(0, H - 0.09, z); tm.rotation.z = Math.PI / 2; g.add(tm); L3.roomTubes.push(tm); if (L3.roomTubes.length > 4) tm.material.color.setScalar(rr() < 0.55 ? 0.55 : 0.1); }
  for (const p of b.build()) { const m = new THREE.Mesh(p.geo, p.mat); g.add(m); }
  L3.roomL = LR_TUBES.slice(0, 4).map(z => { const l = new THREE.PointLight(0xdcf2e6, 0, 7, 1.4); l.position.set(0, H - 0.35, z); g.add(l); return l; });
  // portals: in the courtyard (in the doorway, going back behind the wall) and in the room (in the doorway, going out)
  const none = new THREE.MeshBasicMaterial({ visible: false }), pm = ZONE.pMat;
  L3.portalA = new THREE.Mesh(box(1.1, 2.12, 0.8), [pm, pm, pm, pm, none, pm]); L3.portalA.position.set(0, 1.065, -0.3); L3.portalA.visible = false; L3.doorG.add(L3.portalA);
  L3.portalB = new THREE.Mesh(box(1.1, 2.12, 0.8), [pm, pm, pm, pm, pm, none]); L3.portalB.position.set(0, 1.065, 0.3); L3.portalB.visible = false; g.add(L3.portalB);
  for (const p of [L3.portalA, L3.portalB]) p.geometry.computeBoundingSphere();
  for (const o of g.children) if (o.material && !Array.isArray(o.material) && !o.isLight && o.material !== M.ceil && o.material !== DM.wall && !o.material.isShaderMaterial) { o.material.polygonOffset = true; o.material.polygonOffsetFactor = -1; o.material.polygonOffsetUnits = -4; }
}
function placeLaundry() {
  // same orientation as the door, offset far away: going through the doorway is a pure shift by L3_Q
  const P = new THREE.Vector3().copy(ZONE.courtG.position).add(L3.doorG.position);
  L3.room.position.copy(P).add(L3_Q); L3.room.rotation.y = L3.doorG.rotation.y; L3.room.visible = true; L3.room.updateMatrixWorld(true);
  L3.doorG.updateMatrixWorld(true);
}
// position in the door's own frame (x across the doorway, z out towards the courtyard)
function doorLocal(p, inRoom) {
  const o = L3.inRoom || inRoom ? L3.room.position : _l3v.copy(ZONE.courtG.position).add(L3.doorG.position), th = L3.doorG.rotation.y;
  const dx = p.x - o.x, dz = p.z - o.z, c = Math.cos(th), s = Math.sin(th);
  return { x: dx * c - dz * s, z: dx * s + dz * c };
}
function fromDoorLocal(lx, lz, out, inRoom) {
  const o = L3.inRoom || inRoom ? L3.room.position : _l3v.copy(ZONE.courtG.position).add(L3.doorG.position), th = L3.doorG.rotation.y, c = Math.cos(th), s = Math.sin(th);
  out.x = o.x + lx * c + lz * s; out.z = o.z - lx * s + lz * c;
}
function pushOutBoxes(lx, lz, boxes, r) {
  for (const b of boxes) {
    const cx = Math.max(b[0], Math.min(lx, b[2])), cz = Math.max(b[1], Math.min(lz, b[3])), dx = lx - cx, dz = lz - cz, d2 = dx * dx + dz * dz;
    if (d2 < r * r) { if (d2 > 1e-9) { const d = Math.sqrt(d2); lx = cx + dx / d * r; lz = cz + dz / d * r; } else { lz = b[3] + r; } }
  }
  return [lx, lz];
}
// after walking: the door's wall is solid, the doorway only when open; inside the room, its walls, troughs and things on the floor
function doorPhysics() {
  if (!L3.doorUp) return;
  const r = 0.25, L = doorLocal(G.pos);
  let lx = L.x, lz = L.z;
  if (!L3.inRoom) {
    if (Math.abs(lx) > 2 || Math.abs(lz) > 2) return;
    const open = L3.doorOpen && L3.doorT > 0.5;
    const boxes = [[-1.32, -0.12, -0.555, 0.12], [0.555, -0.12, 1.32, 0.12]];
    if (!open) boxes.push([-0.555, -0.12, 0.555, 0.12]); else boxes.push([0.53, 0.0, 0.6, 1.12]);   // the open leaf
    if (open && Math.abs(lx) < 0.5 && lz < 0.25) lx = Math.max(-0.3, Math.min(0.3, lx));             // in the doorway: stay in it
    else [lx, lz] = pushOutBoxes(lx, lz, boxes, r);
    fromDoorLocal(lx, lz, G.pos);
    if (open && lz < -0.18 && Math.abs(lx) < 0.45) enterRoom();
  } else {
    if (lz > -0.36 && Math.abs(lx) < 0.5) lx = Math.max(-0.3, Math.min(0.3, lx));
    else { lx = Math.max(-LR.w + r, Math.min(LR.w - r, lx)); lz = Math.min(-0.11 - r, lz); }
    lz = Math.max(-LR.d + r, Math.min(0.2, lz));
    [lx, lz] = pushOutBoxes(lx, lz, L3.roomCol, r);
    fromDoorLocal(lx, lz, G.pos);
    if (lz > -0.02) leaveRoom();
  }
}
function enterRoom() {
  G.pos.add(L3_Q); L3.inRoom = true; L3.charging = false; L3.charge = 0;
  if (L3.holding) dropRoomBall();
  if (!L3.saidRoom) { L3.saidRoom = true; setObjective('洗衣間'); finishLevel3(1500); }   // a moment to see the corridor, then the end
}
// the ball you were holding falls from your hands onto the wet floor and rolls a little way in
function dropRoomBall() {
  L3.holding = false; L2.heldBall.visible = false;
  if (!L3.rball) { L3.rball = new THREE.Mesh(L3.ball2.geometry, DM.ball); scene2.add(L3.rball); }
  _l3f.set(-Math.sin(G.yaw), 0, -Math.cos(G.yaw));
  L3.rball.position.set(G.pos.x + _l3f.x * 0.35, G.y + EYE - 0.55, G.pos.z + _l3f.z * 0.35); L3.rball.visible = true;
  L3.rv = new THREE.Vector3(_l3f.x * 0.8, -0.5, _l3f.z * 0.8); L3.rfloor = G.y;
}
function roomBallStep(dt) {
  const B = L3.rball; if (!B || !B.visible) return;
  const p = B.position, v = L3.rv, fl = L3.rfloor + BALL_R;
  if (v.lengthSq() < 1e-6 && p.y <= fl + 1e-4) return;
  v.y -= G3 * dt; p.addScaledVector(v, dt);
  if (p.y < fl) {
    p.y = fl;
    if (v.y < -0.9) { const sp = spatial(p.x, p.z); sp.bright = 0.7; sp.vol = Math.min(1, sp.vol * (0.5 + Math.min(1, -v.y / 5))); playBounce(sp, 'floor'); v.y = -v.y * 0.55; v.x *= 0.8; v.z *= 0.8; }
    else { v.y = 0; const k = Math.exp(-2.2 * dt); v.x *= k; v.z *= k; if (Math.hypot(v.x, v.z) < 0.05) v.set(0, 0, 0); }
  }
  // stay inside the room (door frame: x across, z negative going in)
  const q = doorLocal(p, true), mx = LR.w - BALL_R - 0.05;
  let ch = false; if (Math.abs(q.x) > mx) { q.x = Math.sign(q.x) * mx; ch = true; } if (q.z < -LR.d + BALL_R + 0.05) { q.z = -LR.d + BALL_R + 0.05; ch = true; }
  if (ch) { const y = p.y; fromDoorLocal(q.x, q.z, p, true); p.y = y; v.x *= -0.4; v.z *= -0.4; }
  B.rotation.x += v.z * dt / BALL_R; B.rotation.z -= v.x * dt / BALL_R;
}
function leaveRoom() { G.pos.sub(L3_Q); L3.inRoom = false; }
const _clipL3 = new THREE.Plane();
function renderL3(cam) {
  if (L3.market) { renderer.render(sceneM, cam); return; }
  applyWorld('low');
  const show = L3.doorUp && L3.doorOpen && L3.room && L3.room.visible;
  if (L3.portalA) L3.portalA.visible = L3.portalB.visible = false;
  if (!show) { renderer.render(scene2, cam); return; }
  const pm = L3.inRoom ? L3.portalB : L3.portalA;
  cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); pm.updateMatrixWorld();
  _frus.setFromProjectionMatrix(_pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  if (_frus.intersectsObject(pm)) {
    resizePortalRT();
    vcam.fov = cam.fov; vcam.aspect = cam.aspect; vcam.near = cam.near; vcam.far = cam.far; vcam.projectionMatrix.copy(cam.projectionMatrix); vcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    cam.getWorldPosition(vcam.position).addScaledVector(L3_Q, L3.inRoom ? -1 : 1); cam.getWorldQuaternion(vcam.quaternion); vcam.updateMatrixWorld();
    const th = L3.doorG.rotation.y, fwd = _l3f.set(Math.sin(th), 0, Math.cos(th));
    if (L3.inRoom) { const P = _l3v.copy(ZONE.courtG.position).add(L3.doorG.position); _clipL3.set(fwd.clone(), -fwd.dot(P) + 0.12); }   // courtyard side of the door
    else { const P = L3.room.position; _clipL3.set(fwd.clone().negate(), fwd.dot(P) + 0.12); }                                         // room side of the doorway
    renderer.clippingPlanes = [_clipL3];
    renderer.setRenderTarget(ZONE.rt); renderer.clear(); renderer.render(scene2, vcam);
    renderer.setRenderTarget(null); renderer.clippingPlanes = [];
    pm.visible = true;
  }
  renderer.render(scene2, cam);
}
window.__kepz.l3 = { L3, start: (cp) => startLevel3(cp), pick: () => startPick(), throwIt: (c) => { L3.charge = c; throwBall(); }, iz: () => interactL3(), bounce: (sp, k) => playBounce(sp, k), stage: (n) => applyStage3(n) };
