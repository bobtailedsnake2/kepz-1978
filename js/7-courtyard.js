'use strict';
/* =========================================================
   LEVEL 2 (end) — one continuous walk, no cuts:
   your locker → a normal stair that should not fit behind it → a stairwell (2F, 2F, 1F) → a 1F hallway → the courtyard
   The space behind the locker is built far away (PORTAL_P) and seen through the locker opening with a
   render-to-texture portal; stepping through the opening moves you there. Both sides look the same at the seam.
   ========================================================= */
function curScene2() { return scene2; }
const ZONE = { built: false };
const PORTAL_P = new THREE.Vector3(0, 0, -200);           // dorm → the space behind your locker
const LOW_OFF = new THREE.Vector3(0, 0, -197.26);          // world = low-local + LOW_OFF  (locker front: dorm z -0.62 = local z -3.36)
const VEST = { x0: 1.63, x1: 2.07, zF: -3.36, zB: -2.8 };  // inside of the locker, in low-local coords
const ST = { top: -2.05, H: 2.9, E: 1.2, EX: 2.4, W: -1.04, WX: -2.24, zN0: 0.2, zN1: 1.3, zS0: 1.4, zS1: 2.5, ceil: 0.6, fx0: 1.4, fx1: 2.3 };
ST.yE = [0, 1, 2].map(k => ST.top - k * ST.H);            // east landings: the ones with the floor numbers
ST.yW = [0, 1].map(k => ST.top - ST.H / 2 - k * ST.H);     // west half-landings
ST.bot = ST.yE[2];                                         // 1F
const COURT_O = new THREE.Vector3(1.8, ST.bot, -26);       // centre of the courtyard; its north block's outer wall is at z = -7.5
const HALL_Z0 = COURT_O.z + 18.5;                          // where the 1F hallway meets that wall
const FLOOR_LABELS = ['2F', '2F', '1F'];
function floorSignTex(t) {
  return textTex(96, 64, (g) => {
    g.fillStyle = '#c9cbc2'; g.fillRect(0, 0, 96, 64); grain(g, 96, 64, 14);
    g.fillStyle = '#7a1d16'; g.font = `bold 44px "Courier New",monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 48, 34);
    blots(g, 96, 64, 3, 'rgba(60,50,30,0.25)', 6, 20);
  });
}

/* ---------- where you can stand (and how high the floor is there) ---------- */
const WALK = [];
const addFlat = (x0, x1, z0, z1, y, opt = {}) => WALK.push({ x0, x1, z0, z1, h: () => y, ...opt });
const addRampX = (x0, x1, z0, z1, ya, yb) => WALK.push({ x0, x1, z0, z1, h: (x) => ya + (yb - ya) * (x - x0) / (x1 - x0) });
const addRampZ = (x0, x1, z0, z1, ya, yb) => WALK.push({ x0, x1, z0, z1, h: (x, z) => ya + (yb - ya) * (z - z0) / (z1 - z0) });
function groundAt(x, z, nearY, tol = 0.45) {
  let best = null, bd = 1e9;
  for (const r of WALK) {
    if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue;
    if (r.need && !r.need()) continue;
    const h = r.h(x, z), d = Math.abs(h - nearY);
    if (d <= tol && d < bd) { bd = d; best = h; }
  }
  return best;
}
function canStand(x, z, y) {   // world coords in, floor height out (or null)
  x -= LOW_OFF.x; z -= LOW_OFF.z;
  const R0 = 0.2;
  const h = groundAt(x, z, y); if (h === null) return null;
  for (const [dx, dz] of [[R0, 0], [-R0, 0], [0, R0], [0, -R0], [R0 * 0.7, R0 * 0.7], [-R0 * 0.7, R0 * 0.7], [R0 * 0.7, -R0 * 0.7], [-R0 * 0.7, -R0 * 0.7]]) if (groundAt(x + dx, z + dz, h) === null) return null;
  return h;
}

/* ---------- the stairwell ---------- */
function rectsMinus(x0, x1, y0, y1, holes) {
  // split a wall rectangle into pieces around rectangular holes (holes given as [hx0, hx1, hy0, hy1])
  const xs = [x0, x1]; for (const h of holes) xs.push(Math.max(x0, Math.min(x1, h[0])), Math.max(x0, Math.min(x1, h[1])));
  const ux = [...new Set(xs)].sort((a, b) => a - b), out = [];
  for (let i = 0; i < ux.length - 1; i++) {
    const a = ux[i], b = ux[i + 1]; if (b - a < 1e-4) continue; const mid = (a + b) / 2;
    const cut = holes.filter(h => mid > h[0] && mid < h[1]).map(h => [h[2], h[3]]).sort((p, q) => p[0] - q[0]);
    let y = y0; for (const [c0, c1] of cut) { if (c0 > y) out.push([a, b, y, Math.min(c0, y1)]); y = Math.max(y, c1); } if (y < y1) out.push([a, b, y, y1]);
  }
  return out;
}
function buildStairwell() {
  const b = new Builder(), S2 = ST, T = 0.2;
  ZONE.lowG = new THREE.Group(); ZONE.lowG.position.copy(LOW_OFF); scene2.add(ZONE.lowG);
  const cem = DM.wall, dado = DM.dado, metal = DM.lockerSide, newWall = lam({ color: 0xd3d6cf });
  const boxXY = (x0, x1, y0, y1, z0, z1, mat = cem) => b.add(box(x1 - x0, y1 - y0, z1 - z0, 1.5), mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const yLow = S2.bot - 0.3;
  // --- landings and the 1F hallway (slabs) ---
  for (const y of S2.yE) { boxXY(S2.E, S2.EX, y - T, y, S2.zN0, S2.zS1, DM.floor); addFlat(S2.E, S2.EX, S2.zN0, S2.zS1, y); }
  for (const y of S2.yW) { boxXY(S2.WX, S2.W, y - T, y, S2.zN0, S2.zS1, DM.floor); addFlat(S2.WX, S2.W, S2.zN0, S2.zS1, y); }
  boxXY(S2.E, S2.EX, S2.bot - T, S2.bot, HALL_Z0, S2.zN0, DM.floor); addFlat(S2.E, S2.EX, HALL_Z0, S2.zN0 + 0.01, S2.bot);
  // --- flights: 9 risers, 8 treads of 0.28 m ---
  const run = (S2.E - S2.W) / 8;
  const flight = (z0, z1, yHi, yLo, hiAtE) => {
    const r = (yHi - yLo) / 9;
    for (let i = 1; i <= 8; i++) {
      const xa = hiAtE ? S2.E - i * run : S2.W + (i - 1) * run, top = yHi - i * r;
      b.add(box(run, r + 0.05, z1 - z0, 0.6), DM.floor, xa + run / 2, top - (r + 0.05) / 2, (z0 + z1) / 2);
      b.add(box(0.03, 0.02, z1 - z0), M.metalDark, hiAtE ? xa + run - 0.015 : xa + 0.015, top + 0.005, (z0 + z1) / 2);   // steel nosing
    }
    const L = Math.hypot(S2.E - S2.W, yHi - yLo), th = Math.atan2(yHi - yLo, S2.E - S2.W);
    b.add(box(L + 0.2, 0.16, z1 - z0), cem, (S2.E + S2.W) / 2, (yHi + yLo) / 2 - 0.32, (z0 + z1) / 2, 0, 0, hiAtE ? th : -th);   // underside
    if (hiAtE) addRampX(S2.W, S2.E, z0, z1, yLo, yHi); else addRampX(S2.W, S2.E, z0, z1, yHi, yLo);
    // handrail along the outer wall
    const zr = hiAtE ? z1 - 0.06 : z0 + 0.06;
    b.add(cyl(0.022, 0.022, L, 6), DM.bunk, (S2.E + S2.W) / 2, (yHi + yLo) / 2 + 0.88, zr, 0, 0, Math.PI / 2 + (hiAtE ? th : -th));
    // sloping green dado on the outer wall
    b.add(plane(L, 1.0), dado, (S2.E + S2.W) / 2, (yHi + yLo) / 2 + 0.45, hiAtE ? z1 - 0.005 : z0 + 0.005, hiAtE ? Math.PI : 0, 0, -th);
  };
  for (let k = 0; k < 2; k++) {
    flight(S2.zS0, S2.zS1, S2.yE[k], S2.yW[k], true);       // east → west, down
    flight(S2.zN0, S2.zN1, S2.yW[k], S2.yE[k + 1], false);  // west → east, down
  }
  // --- shell: walls, divider, ceiling ---
  boxXY(S2.WX - T, S2.WX, yLow, S2.ceil, S2.zN0, S2.zS1);                       // west
  boxXY(S2.EX, S2.EX + T, yLow, S2.ceil, S2.zN0, S2.zS1);                       // east
  boxXY(S2.WX - T, S2.EX + T, yLow, S2.ceil, S2.zS1, S2.zS1 + T);               // south
  for (const [x0, x1, y0, y1] of rectsMinus(S2.WX - T, S2.EX + T, yLow, S2.ceil, [[S2.fx0, S2.fx1, S2.yE[0], 0.2], [S2.E, S2.EX, S2.bot, S2.bot + 2.6]])) boxXY(x0, x1, y0, y1, S2.zN0 - T, S2.zN0);   // north (two openings)
  boxXY(S2.W, S2.E, yLow, S2.ceil, S2.zN1, S2.zS0);                             // divider between the two flights
  boxXY(S2.WX - T, S2.EX + T, S2.ceil - 0.08, S2.ceil, S2.zN0 - T, S2.zS1 + T, DM.ceil);   // ceiling, right under the corridor floor
  // dado bands on the landing walls
  const band = (x0, x1, z, y, ry) => b.add(plane(x1 - x0, 1.0), dado, (x0 + x1) / 2, y + 0.5, z, ry);
  S2.yE.forEach((y, k) => {
    b.add(plane(S2.zS1 - S2.zN0, 1.0), dado, S2.EX - 0.005, y + 0.5, (S2.zN0 + S2.zS1) / 2, -Math.PI / 2);
    band(S2.E, S2.EX, S2.zS1 - 0.005, y, Math.PI);
    if (k === 1) band(S2.E, S2.EX, S2.zN0 + 0.005, y, 0);
    if (k === 0) { band(S2.E, S2.fx0, S2.zN0 + 0.005, y, 0); band(S2.fx1, S2.EX, S2.zN0 + 0.005, y, 0); }
  });
  for (const y of S2.yW) { b.add(plane(S2.zS1 - S2.zN0, 1.0), dado, S2.WX + 0.005, y + 0.5, (S2.zN0 + S2.zS1) / 2, Math.PI / 2); band(S2.WX, S2.W, S2.zS1 - 0.005, y, Math.PI); band(S2.WX, S2.W, S2.zN0 + 0.005, y, 0); }
  // top landing: a railing where the lower flight drops away
  b.add(cyl(0.022, 0.022, S2.zN1 - S2.zN0, 6), DM.bunk, S2.E - 0.04, S2.yE[0] + 0.92, (S2.zN0 + S2.zN1) / 2, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++) b.add(cyl(0.012, 0.012, 0.92, 5), DM.bunk, S2.E - 0.04, S2.yE[0] + 0.46, S2.zN0 + 0.08 + i * 0.24);
  b.add(box(0.08, 0.1, S2.zN1 - S2.zN0), cem, S2.E - 0.04, S2.yE[0] - 0.05, (S2.zN0 + S2.zN1) / 2);
  // 1F: the way further down has been walled up (newer, cleaner plaster)
  boxXY(S2.E - 0.1, S2.E + 0.06, S2.bot, S2.yE[1] - 0.3, S2.zS0, S2.zS1, newWall);
  // --- the 1F hallway to the courtyard ---
  const hy = S2.bot + 2.6;
  boxXY(S2.E - T, S2.E, S2.bot - T, hy, HALL_Z0, S2.zN0 - T);
  boxXY(S2.EX, S2.EX + T, S2.bot - T, hy, HALL_Z0, S2.zN0 - T);
  boxXY(S2.E - T, S2.EX + T, hy, hy + 0.1, HALL_Z0, S2.zN0, DM.ceil);
  b.add(plane(S2.zN0 - HALL_Z0, 1.1), dado, S2.E + 0.005, S2.bot + 0.55, (HALL_Z0 + S2.zN0) / 2, Math.PI / 2);
  b.add(plane(S2.zN0 - HALL_Z0, 1.1), dado, S2.EX - 0.005, S2.bot + 0.55, (HALL_Z0 + S2.zN0) / 2, -Math.PI / 2);
  b.add(plane(0.84, 0.42), DM.safety, S2.EX - 0.01, S2.bot + 1.7, -3.2, -Math.PI / 2);
  // --- behind your locker: the inside of the locker (no back), then an ordinary flight of stairs going down ---
  const V = VEST, lsd = DM.lockerSide;
  boxXY(V.x0 - 0.02, V.x0, 0, 1.8, V.zF, V.zB - 0.08, lsd); boxXY(V.x1, V.x1 + 0.02, 0, 1.8, V.zF, V.zB - 0.08, lsd); boxXY(V.x0 - 0.02, V.x1 + 0.02, 1.78, 1.8, V.zF, V.zB - 0.08, lsd);
  b.add(plane(V.x1 - V.x0 + 0.04, V.zB - V.zF, 1.4), DM.floor, (V.x0 + V.x1) / 2, 0.001, (V.zF + V.zB) / 2, 0, -Math.PI / 2);
  for (const [x0, x1, y0, y1] of rectsMinus(1.0, 2.7, -0.4, 2.7, [[V.x0, V.x1, 0, 1.78]])) boxXY(x0, x1, y0, y1, V.zB - 0.08, V.zB);   // the wall the locker is set into
  addFlat(V.x0 - 0.05, V.x1 + 0.05, V.zF - 0.4, V.zB + 0.02, 0);
  {
    const z0 = V.zB, z1 = S2.zN0, y0 = 0, y1 = S2.yE[0], n = 12, rise = (y0 - y1) / n, run = (z1 - z0) / (n - 1), w = S2.fx1 - S2.fx0, xc = (S2.fx0 + S2.fx1) / 2;
    for (let i = 1; i < n; i++) { const top = y0 - i * rise; b.add(box(w, rise + 0.05, run, 0.6), DM.floor, xc, top - (rise + 0.05) / 2, z0 + (i - 0.5) * run); b.add(box(w, 0.02, 0.03), M.metalDark, xc, top + 0.005, z0 + (i - 1) * run + 0.015); }
    const L = Math.hypot(z1 - z0, y0 - y1), th = Math.atan2(y0 - y1, z1 - z0);
    addRampZ(S2.fx0, S2.fx1, z0, z1, y0, y1);
    boxXY(S2.fx0 - T / 2, S2.fx0, y1 - 0.4, 2.7, z0, z1); boxXY(S2.fx1, S2.fx1 + T / 2, y1 - 0.4, 2.7, z0, z1);           // side walls
    b.add(box(w + 0.2, 0.12, L + 0.4), DM.ceil, xc, (y0 + y1) / 2 + 2.3, (z0 + z1) / 2, 0, th);                             // ceiling, parallel to the stairs
    b.add(box(w, 0.16, L + 0.2), cem, xc, (y0 + y1) / 2 - 0.3, (z0 + z1) / 2, 0, th);                                       // underside
    for (const sd of [-1, 1]) b.add(plane(L, 1.0), dado, sd < 0 ? S2.fx0 + 0.005 : S2.fx1 - 0.005, (y0 + y1) / 2 + 0.45, (z0 + z1) / 2, sd < 0 ? Math.PI / 2 : -Math.PI / 2, 0, sd < 0 ? -th : th);
    b.add(cyl(0.022, 0.022, L, 6), DM.bunk, S2.fx1 - 0.06, (y0 + y1) / 2 + 0.88, (z0 + z1) / 2, 0, Math.PI / 2 + th);
  }
  // --- lamps (bulkhead lights on the landing walls) ---
  ZONE.lampSt = [];
  const bulb = new THREE.MeshBasicMaterial({ color: 0xe8f6ee });
  ZONE.bulbs = [];
  const lamp = (x, y, z, ry) => { b.add(box(0.26, 0.14, 0.1), M.metalDark, x, y, z, ry); const bm = new THREE.Mesh(box(0.2, 0.09, 0.02), bulb.clone()); bm.position.set(x + Math.sin(ry) * 0.06, y, z + Math.cos(ry) * 0.06); bm.rotation.y = ry; ZONE.lowG.add(bm); ZONE.bulbs.push(bm); ZONE.lampSt.push(new THREE.Vector3(x + Math.sin(ry) * 0.4, y - 0.1, z + Math.cos(ry) * 0.4)); };
  S2.yE.forEach(y => lamp(S2.EX - 0.05, y + 2.15, 1.85, -Math.PI / 2));
  S2.yW.forEach(y => lamp(S2.WX + 0.05, y + 2.15, 0.95, Math.PI / 2));
  for (const z of [-1.8, -5.0]) { b.add(box(0.9, 0.05, 0.12), M.batten, 1.8, hy - 0.03, z); const tm = new THREE.Mesh(cyl(0.02, 0.02, 0.8, 6), bulb.clone()); tm.position.set(1.8, hy - 0.08, z); tm.rotation.z = Math.PI / 2; ZONE.lowG.add(tm); ZONE.bulbs.push(tm); ZONE.lampSt.push(new THREE.Vector3(1.8, hy - 0.3, z)); }
  // --- floor numbers on the east wall, and a sign for the courtyard on 1F ---
  S2.yE.forEach((y, k) => b.add(plane(0.72, 0.48), lam({ map: floorSignTex(FLOOR_LABELS[k]) }), S2.EX - 0.01, y + 1.62, 0.8, -Math.PI / 2));
  b.add(plane(0.84, 0.42), lam({ map: sloganTex('中　庭', '往前直走　晚間活動', '#1d3d8a') }), S2.EX - 0.01, S2.bot + 1.65, 1.95, -Math.PI / 2);
  for (const p of b.build()) ZONE.lowG.add(new THREE.Mesh(p.geo, p.mat));
  ZONE.stL = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xd8f0e8, 0, 5.5, 1.2); ZONE.lowG.add(l); return l; });
  ZONE.lampOn = ZONE.lampSt.map(() => true); ZONE.lampOn[S2.yE.length] = false; ZONE.bulbs[S2.yE.length].material.color.setHex(0x22302c);   // the first west landing's lamp is dead
}

/* ---------- courtyard basketball court ---------- */
const CT = { hw: 22, hd: 18, floors: 4, fh: 3.2 };
function courtTex() {
  // concrete court, worn white paint; 1970s rules: trapezoid key, no three-point line
  return makeTex(560, 300, (g) => {
    const s = 20, X = (x) => 0 + (x + 14) * s, Z = (z) => (z + 7.5) * s;
    g.fillStyle = '#6f7271'; g.fillRect(0, 0, 560, 300); grain(g, 560, 300, 16);
    blots(g, 560, 300, 14, 'rgba(30,30,28,0.18)', 10, 60);
    g.strokeStyle = 'rgba(40,40,38,0.22)'; g.lineWidth = 1;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(R() * 560, R() * 300); for (let k = 0; k < 4; k++) g.lineTo(R() * 560, R() * 300); g.stroke(); }
    g.strokeStyle = 'rgba(232,232,222,0.82)'; g.lineWidth = 2.4;
    g.strokeRect(X(-14), Z(-7.5), 28 * s, 15 * s);
    g.beginPath(); g.moveTo(X(0), Z(-7.5)); g.lineTo(X(0), Z(7.5)); g.stroke();
    g.beginPath(); g.arc(X(0), Z(0), 1.8 * s, 0, Math.PI * 2); g.stroke();
    for (const sd of [-1, 1]) {
      const bx = sd * 14, fx = sd * (14 - 5.8);
      g.beginPath(); g.moveTo(X(bx), Z(-3)); g.lineTo(X(fx), Z(-1.8)); g.lineTo(X(fx), Z(1.8)); g.lineTo(X(bx), Z(3)); g.stroke();   // trapezoid lane
      g.beginPath(); g.arc(X(fx), Z(0), 1.8 * s, 0, Math.PI * 2); g.stroke();
    }
    // paint wear
    for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(111,114,113,0.9)'; g.fillRect(R() * 560, R() * 300, 2 + R() * 6, 1 + R() * 2); }
  }, false);
}
function windowTex(curtain) {
  return textTex(32, 32, (g) => {
    g.fillStyle = '#d9ece6'; g.fillRect(0, 0, 32, 32);
    if (curtain) { g.fillStyle = curtain; g.fillRect(0, 0, 32, 32); g.fillStyle = 'rgba(255,255,255,.25)'; for (let x = 2; x < 32; x += 5) g.fillRect(x, 0, 2, 32); }
    g.fillStyle = 'rgba(60,70,70,0.75)'; g.fillRect(15, 0, 2, 32); g.fillRect(0, 15, 32, 2);
    g.fillStyle = 'rgba(25,30,30,0.9)'; for (let x = 3; x < 32; x += 5) g.fillRect(x, 0, 1, 32);   // iron grille
    g.strokeStyle = '#3a4a44'; g.lineWidth = 2; g.strokeRect(1, 1, 30, 30);
  });
}
function glowTex() { return textTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(230,255,245,1)'); gr.addColorStop(0.25, 'rgba(180,240,220,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }); }
function buildCourt() {
  const sc = ZONE.courtG = new THREE.Group(), b = new Builder(), bF = new Builder(), col = ZONE.ccol = [];
  sc.position.copy(COURT_O).add(LOW_OFF); scene2.add(sc);
  ZONE.facadeG = new THREE.Group(); ZONE.coreG = new THREE.Group(); sc.add(ZONE.facadeG, ZONE.coreG); ZONE.shoes = [];
  const concrete = ZONE.concrete = lam({ map: makeTex(64, 64, (g) => { g.fillStyle = '#5d605f'; g.fillRect(0, 0, 64, 64); grain(g, 64, 64, 18); blots(g, 64, 64, 4, 'rgba(20,20,18,.2)', 4, 18); }) });
  b.add(plane(CT.hw * 2, CT.hd * 2, 4), concrete, 0, -0.002, 0, 0, -Math.PI / 2);
  b.add(plane(29, 16), lam({ map: courtTex() }), 0, 0.012, 0, 0, -Math.PI / 2);
  // the four dorm blocks around the courtyard
  const H = CT.floors * CT.fh + 0.6;
  // most rooms around the courtyard are dark; a few windows are lit
  ZONE.winMats = [windowTex(null), windowTex('#d98a9a'), windowTex('#8fb0d6'), windowTex('#e0d39a')].map(t => new THREE.MeshBasicMaterial({ map: t, color: 0x9aa6a0 }));
  ZONE.winDark = new THREE.MeshBasicMaterial({ map: windowTex(null), color: 0x10181a });
  const faces = [
    { cx: 0, cz: -CT.hd, len: CT.hw * 2, ry: 0 }, { cx: 0, cz: CT.hd, len: CT.hw * 2, ry: Math.PI },
    { cx: -CT.hw, cz: 0, len: CT.hd * 2, ry: Math.PI / 2 }, { cx: CT.hw, cz: 0, len: CT.hd * 2, ry: -Math.PI / 2 },
  ];
  const rr = rng(1978);
  for (const f of faces) {
    const hall = f === faces[1];   // the block you come out of: its ground-floor door is a real one
    const along = (t, y, out = 0) => { const c = Math.cos(f.ry), s2 = Math.sin(f.ry); return [f.cx + t * c + out * s2, y, f.cz - t * s2 + out * c]; };
    if (!hall) {
      const [wx, , wz] = along(0, 0, -0.25);
      bF.add(box(f.ry % Math.PI === 0 ? f.len + 0.6 : 0.5, H, f.ry % Math.PI === 0 ? 0.5 : f.len + 0.6, 3), DM.wall, wx, H / 2, wz);
      const [dx, , dz] = along(0, 0, 0.01); bF.add(plane(f.len, 1.1, 1.2), DM.dado, dx, 0.55, dz, f.ry);
    } else {
      // x runs opposite to t on this face; leave a 1.1 m doorway at t = 0
      const z0 = CT.hd, z1 = CT.hd + 0.5, L = f.len / 2 + 0.3, dw = 0.55, dh = 2.15;
      bF.add(box(L - dw, H, 0.5, 3), DM.wall, -(dw + L) / 2, H / 2, (z0 + z1) / 2); bF.add(box(L - dw, H, 0.5, 3), DM.wall, (dw + L) / 2, H / 2, (z0 + z1) / 2);
      bF.add(box(dw * 2, H - dh, 0.5, 3), DM.wall, 0, (H + dh) / 2, (z0 + z1) / 2);
      for (const sd of [-1, 1]) bF.add(plane(f.len / 2 - dw, 1.1, 1.2), DM.dado, sd * (dw + f.len / 2) / 2, 0.55, z0 - 0.01, Math.PI);
      for (const sd of [-1, 1]) bF.add(box(0.06, dh, 0.56), DM.doorFrame, sd * (dw + 0.03), dh / 2, (z0 + z1) / 2);
      bF.add(box(dw * 2 + 0.12, 0.06, 0.56), DM.doorFrame, 0, dh + 0.03, (z0 + z1) / 2);
      bF.add(plane(0.84, 0.42), lam({ map: sloganTex('中　庭', '晚間活動　21:30 前回寢', '#1d3d8a') }), 0, 2.38, z1 + 0.01, 0);   // above the door, hallway side
    }
    for (let fl = 0; fl < CT.floors; fl++) {
      const y0 = fl * CT.fh;
      if (fl > 0) { const [sx, , sz] = along(0, y0, 0.15); bF.add(box(f.ry % Math.PI === 0 ? f.len : 0.3, 0.18, f.ry % Math.PI === 0 ? 0.3 : f.len), DM.wall, sx, y0, sz); }
      for (let t = -f.len / 2 + 2; t < f.len / 2 - 1; t += 3.2) {
        if (fl === 0 && Math.abs(t) < 2) continue;          // the doorway area on the ground floor
        const [x, y, z] = along(t, y0 + 1.75, 0.02);
        const lit = rr(); bF.add(plane(1.3, 1.25), lit < 0.78 ? ZONE.winDark : ZONE.winMats[lit < 0.88 ? 0 : 1 + ((rr() * 3) | 0)], x, y, z, f.ry);
        if (fl > 0 && rr() < 0.3) {                          // laundry on a bamboo pole under the window, held out on two brackets
          const [lx, ly, lz] = along(t, y0 + 1.05, 0.55); bF.add(cyl(0.022, 0.022, 2.1, 6), bambooMat(), lx, ly, lz, f.ry, 0, Math.PI / 2);
          for (const e of [-0.75, 0.75]) { const [bx, , bz] = along(t + e, 0, 0.28); bF.add(box(0.03, 0.03, 0.56), M.metalDark, bx, y0 + 1.05, bz, f.ry); }
          for (let k = 0; k < 4; k++) { const [cx2, , cz2] = along(t - 0.78 + k * 0.52, 0, 0.55); const kind = randomGarment(rr); hangGarment(bF, kind, (rr() * 9) | 0, cx2, y0 + 1.04, cz2, f.ry, 1.0, kind === 'trousers' ? 0 : [0, 1, 2, 3, 4][(rr() * 5) | 0]); }
        }
      }
    }
    // ground-floor doors
    for (const t of hall ? [-f.len / 2 + 6, f.len / 2 - 6] : [0, -f.len / 2 + 6, f.len / 2 - 6]) { const [x, , z] = along(t, 0, 0.04); bF.add(box(f.ry % Math.PI === 0 ? 1.0 : 0.06, 2.1, f.ry % Math.PI === 0 ? 0.06 : 1.0), DM.door, x, 1.05, z); }
  }
  // hoops (steel post, wooden board, orange rim, net)
  const rimMat = lam({ color: 0xd2561f }), boardMat = lam({ map: textTex(64, 48, (g) => { g.fillStyle = '#e4e0d2'; g.fillRect(0, 0, 64, 48); grain(g, 64, 48, 14); g.strokeStyle = '#1b1b19'; g.lineWidth = 3; g.strokeRect(2, 2, 60, 44); g.strokeRect(22, 22, 20, 16); }) });
  for (const sd of [-1, 1]) {
    const px = sd * 15.2;
    b.add(cyl(0.08, 0.1, 3.4, 8), lam({ color: 0x3f5f8a }), px, 1.7, 0);
    b.add(box(1.3, 0.1, 0.1), lam({ color: 0x3f5f8a }), sd * 14.5, 3.35, 0);
    b.add(box(0.06, 1.05, 1.8), boardMat, sd * 12.8, 3.4, 0);
    b.add(new THREE.TorusGeometry(0.23, 0.018, 5, 14), rimMat, sd * 12.55, 3.05, 0, 0, Math.PI / 2);
    b.add(cyl(0.22, 0.15, 0.42, 10, true), DM.net, sd * 12.55, 2.83, 0);
    col.push([px - 0.15, -0.15, px + 0.15, 0.15]);
  }
  // mercury floodlights on tall poles
  ZONE.lampPos = [[-15.5, -9.2], [15.5, -9.2], [-15.5, 9.2], [15.5, 9.2]];
  const glow = new THREE.SpriteMaterial({ map: glowTex(), blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  ZONE.lamps = [];
  for (const [x, z] of ZONE.lampPos) {
    b.add(cyl(0.07, 0.11, 7.4, 8), M.metalDark, x, 3.7, z);
    b.add(box(0.6, 0.25, 0.4), M.metalDark, x - Math.sign(x) * 0.25, 7.35, z - Math.sign(z) * 0.1);
    const head = new THREE.Mesh(box(0.5, 0.06, 0.3), new THREE.MeshBasicMaterial({ color: 0xe6fff4 })); head.position.set(x - Math.sign(x) * 0.25, 7.2, z - Math.sign(z) * 0.1); sc.add(head);
    const sp = new THREE.Sprite(glow); sp.scale.set(3.2, 3.2, 1); sp.position.copy(head.position); sc.add(sp);
    const l = new THREE.PointLight(0xd0f2e4, 0, 30, 1.25); l.position.set(head.position.x, 6.8, head.position.z); sc.add(l);
    ZONE.lamps.push({ head, sp, l });
    col.push([x - 0.15, z - 0.15, x + 0.15, z + 0.15]);
  }
  // benches along the sides
  for (const [x, z] of [[-6, -9.6], [6, -9.6], [-6, 9.6], [6, 9.6]]) {
    b.add(box(2.4, 0.05, 0.4), DM.wood, x, 0.45, z); for (const dx of [-1.0, 1.0]) b.add(box(0.06, 0.45, 0.36), M.metalDark, x + dx, 0.225, z);
    col.push([x - 1.25, z - 0.25, x + 1.25, z + 0.25]);
  }
  // three pairs of sneakers, lined up neatly in the centre circle
  const shoeCols = ['#b4342c', '#2f4f9a', '#3f7a4c'];
  for (let p2 = 0; p2 < 3; p2++) {
    const mats = sneakerMats(shoeCols[p2], p2);
    for (const side of [-1, 1]) {
      const z = -0.5 + p2 * 0.5 + side * 0.068;
      const shoe = makeSneaker(side, mats);
      shoe.position.set(0.2 + (side > 0 ? 0.004 : 0), 0, z);
      sc.add(shoe); (ZONE.shoes[p2] = ZONE.shoes[p2] || []).push(shoe);
    }
  }
  for (const p of b.build()) ZONE.coreG.add(new THREE.Mesh(p.geo, p.mat));
  for (const p of bF.build()) ZONE.facadeG.add(new THREE.Mesh(p.geo, p.mat));
  ZONE.placedBall = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), DM.ball); ZONE.placedBall.position.set(-0.25, 0.12, 0); ZONE.placedBall.visible = false; sc.add(ZONE.placedBall);
  ZONE.ctHit = (() => { const m = new THREE.Mesh(box(1.4, 0.6, 1.8), M.hit); m.position.set(0, 0.3, 0); m.userData = { type: 'place' }; sc.add(m); return m; })();
  // the door from the 1F hallway (opens into the courtyard)
  ZONE.door = new THREE.Group(); ZONE.door.position.set(0.53, 0, CT.hd + 0.06);
  { const lf = new THREE.Mesh(box(1.06, 2.1, 0.05), DM.door); lf.position.set(-0.53, 1.05, 0); ZONE.door.add(lf);
    const bar = new THREE.Mesh(box(0.7, 0.05, 0.06), M.steel); bar.position.set(-0.5, 1.0, 0.06); ZONE.door.add(bar); }
  sc.add(ZONE.door);
  ZONE.doorHit = (() => { const m = new THREE.Mesh(box(1.1, 2.1, 0.3), M.hit); m.position.set(0, 1.05, CT.hd + 0.35); m.userData = { type: 'courtDoor' }; sc.add(m); return m; })();
  sc.updateMatrixWorld(true);
  // where you can stand: the courtyard, and the doorway once the door is open
  addFlat(COURT_O.x - CT.hw + 0.5, COURT_O.x + CT.hw - 0.5, COURT_O.z - CT.hd + 0.5, COURT_O.z + CT.hd + 0.02, COURT_O.y);
  addFlat(COURT_O.x - 0.55, COURT_O.x + 0.55, COURT_O.z + CT.hd - 0.3, HALL_Z0 + 0.05, COURT_O.y, { need: () => ZONE.doorT > 0.55 });
}


/* ---------- canvas sneakers (1970s white canvas shoes, rubber sole with a coloured stripe) ---------- */
const SHOE_L = 0.27;
const _hwX = [0, 0.03, 0.15, 0.4, 0.66, 0.84, 0.95, 1.0], _hwV = [0.07, 0.11, 0.128, 0.13, 0.168, 0.15, 0.105, 0.05];
function shoeHW(x) {
  x = Math.max(0, Math.min(1, x));
  for (let i = 1; i < _hwX.length; i++) if (x <= _hwX[i]) { const t = (x - _hwX[i - 1]) / (_hwX[i] - _hwX[i - 1]), k = t * t * (3 - 2 * t); return _hwV[i - 1] + (_hwV[i] - _hwV[i - 1]) * k; }
  return _hwV[_hwV.length - 1];
}
const shoeUV = {   // caps keep their (x, y) profile coords; side walls always use x along the shoe and depth across it
  generateTopUV(g, v, a, b, c) { return [new THREE.Vector2(v[a * 3], v[a * 3 + 1]), new THREE.Vector2(v[b * 3], v[b * 3 + 1]), new THREE.Vector2(v[c * 3], v[c * 3 + 1])]; },
  generateSideWallUV(g, v, a, b, c, d) { return [a, b, c, d].map(i => new THREE.Vector2(v[i * 3], 1 - v[i * 3 + 2])); },
};
function smoothNormals(geo) {
  geo.computeVertexNormals();
  const p = geo.attributes.position, n = geo.attributes.normal, acc = new Map(), key = (i) => `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), a = acc.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); acc.set(k, a); }
  for (let i = 0; i < p.count; i++) { const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
}
const SOLE_H = 0.085;
function sneakerGeos(side) {
  // inner side (towards the other shoe) runs straighter; the big toe pushes inward
  const off = (x) => -side * 0.018 * Math.max(0, x - 0.45) * 1.8 + side * 0.008;
  // upper: side profile, extruded across the width and then shaped into a rounded shoe
  const pts = [[0.035, SOLE_H], [0.006, 0.15], [0.004, 0.26], [0.03, 0.335], [0.1, 0.318], [0.22, 0.282], [0.32, 0.286], [0.355, 0.33], [0.395, 0.315],
    [0.5, 0.272], [0.62, 0.228], [0.78, 0.182], [0.9, 0.152], [0.975, 0.124], [0.992, SOLE_H + 0.004]].map(([x, y]) => new THREE.Vector2(x, y));
  const sh = new THREE.Shape(); sh.moveTo(pts[0].x, pts[0].y); sh.splineThru(pts.slice(1)); sh.lineTo(pts[0].x, pts[0].y);
  const up = new THREE.ExtrudeGeometry(sh, { depth: 1, steps: 7, bevelEnabled: false, curveSegments: 3, UVGenerator: shoeUV });
  const P = up.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), u = P.getZ(i) * 2 - 1, h = Math.max(0, Math.min(1, (y - SOLE_H) / 0.25));
    P.setXYZ(i, x, SOLE_H + (y - SOLE_H) * (1 - 0.26 * u * u), u * shoeHW(x) * (1 - 0.38 * h * h) + off(x));
  }
  // sole: the footprint, extruded upwards
  const fp = new THREE.Shape(), N = 22, fpt = [];
  for (let i = 0; i <= N; i++) { const x = -0.012 + 1.024 * i / N; fpt.push(new THREE.Vector2(x, shoeHW(x) + 0.014)); }
  for (let i = N; i >= 0; i--) { const x = -0.012 + 1.024 * i / N; fpt.push(new THREE.Vector2(x, -shoeHW(x) - 0.014)); }
  fp.moveTo(fpt[0].x, fpt[0].y); fp.splineThru(fpt.slice(1));
  const so = new THREE.ExtrudeGeometry(fp, { depth: 1, steps: 1, bevelEnabled: false, curveSegments: 2, UVGenerator: shoeUV });
  so.rotateX(-Math.PI / 2); so.scale(1, SOLE_H + 0.006, 1);
  const Q = so.attributes.position; for (let i = 0; i < Q.count; i++) Q.setZ(i, Q.getZ(i) + off(Q.getX(i)));
  for (const g of [up, so]) { g.translate(-0.5, 0, 0); g.scale(SHOE_L, SHOE_L, SHOE_L); smoothNormals(g); }
  return { up, so };
}
function sneakerMats(col, seed) {
  const rr = rng(300 + seed);
  // side panels (profile coordinates: x 0..1 along the shoe, y 0..0.4 up)
  const side = makeTex(160, 64, (g) => {
    const W = 160, H = 64, X = (x) => x * W, Y = (y) => H - y / 0.4 * H;
    g.fillStyle = '#e9e5d8'; g.fillRect(0, 0, W, H); grain(g, W, H, 16);
    g.strokeStyle = 'rgba(120,115,100,.35)'; g.lineWidth = 1;                                          // canvas weave
    for (let y = 0; y < H; y += 2) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(W, y + .5); g.stroke(); }
    g.fillStyle = '#d9d6cc'; g.beginPath(); g.moveTo(X(0.8), Y(SOLE_H)); g.quadraticCurveTo(X(0.84), Y(0.19), X(1), Y(0.16)); g.lineTo(X(1), Y(SOLE_H)); g.fill();   // rubber toe cap
    g.strokeStyle = 'rgba(90,85,75,.7)'; g.stroke();
    g.setLineDash([2, 2]); g.strokeStyle = 'rgba(90,85,75,.8)';                                         // stitching: quarter panel and collar
    g.beginPath(); g.moveTo(X(0.36), Y(0.3)); g.quadraticCurveTo(X(0.3), Y(0.2), X(0.33), Y(SOLE_H + 0.01)); g.stroke();
    g.beginPath(); g.moveTo(X(0.04), Y(0.31)); g.quadraticCurveTo(X(0.18), Y(0.285), X(0.33), Y(0.265)); g.stroke();
    g.setLineDash([]);
    g.fillStyle = col; g.fillRect(X(0), Y(0.33), X(0.05), Y(SOLE_H + 0.02) - Y(0.33));                // heel tab
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(X(0.012), Y(0.3), 2, Y(0.12) - Y(0.3));
    for (let i = 0; i < 5; i++) {                                                                      // eyelets
      const x = 0.41 + i * 0.05, y = 0.302 - i * 0.02 - 0.03;
      g.fillStyle = '#5b5850'; g.beginPath(); g.arc(X(x), Y(y), 1.6, 0, 7); g.fill(); g.fillStyle = '#b9b3a2'; g.fillRect(X(x) - .5, Y(y) - .5, 1, 1);
    }
    g.fillStyle = '#6a665c'; for (const x of [0.255, 0.285]) { g.beginPath(); g.arc(X(x), Y(0.2), 1.1, 0, 7); g.fill(); }   // vent holes
    blots(g, W, H, 4 + seed, 'rgba(90,80,60,.22)', 4, 14);                                             // a bit of court dust
  });
  side.repeat.set(1, 2.5);
  // top: x along the shoe, v across it — collar opening, tongue and laces
  const top = makeTex(128, 48, (g) => {
    const W = 128, H = 48, X = (x) => x * W, V = (v) => v * H;
    g.fillStyle = '#e9e5d8'; g.fillRect(0, 0, W, H); grain(g, W, H, 14);
    g.fillStyle = '#1f1d1a'; g.beginPath(); g.ellipse(X(0.2), V(0.5), X(0.15), V(0.3), 0, 0, 7); g.fill();      // collar opening
    g.fillStyle = '#4a443a'; g.beginPath(); g.ellipse(X(0.17), V(0.5), X(0.1), V(0.2), 0, 0, 7); g.fill();      // worn insole
    g.fillStyle = '#ddd8ca'; g.fillRect(X(0.33), V(0.32), X(0.3), V(0.36));                                     // tongue
    g.strokeStyle = 'rgba(80,75,65,.5)'; g.strokeRect(X(0.33) + .5, V(0.32) + .5, X(0.3), V(0.36));
    for (let i = 0; i < 5; i++) {                                                                                // laces criss-cross
      const x0 = X(0.4 + i * 0.05);
      g.strokeStyle = '#8d877a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x0, V(0.24)); g.lineTo(x0 + 5, V(0.76)); g.moveTo(x0, V(0.76)); g.lineTo(x0 + 5, V(0.24)); g.stroke();
      g.strokeStyle = '#f5f2e8'; g.lineWidth = 1.4; g.stroke();
      g.fillStyle = '#5b5850'; for (const v of [0.22, 0.78]) { g.beginPath(); g.arc(x0, V(v), 1.4, 0, 7); g.fill(); }
    }
    g.strokeStyle = '#f5f2e8'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X(0.38), V(0.5)); g.quadraticCurveTo(X(0.33), V(0.2), X(0.29), V(0.3)); g.moveTo(X(0.38), V(0.5)); g.quadraticCurveTo(X(0.34), V(0.82), X(0.3), V(0.7)); g.stroke();  // the bow
    g.fillStyle = '#d9d6cc'; g.fillRect(X(0.86), 0, X(0.14), H);                                                 // toe cap rubber
    g.strokeStyle = 'rgba(90,85,75,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(0.86) + .5, 0); g.lineTo(X(0.86) + .5, H); g.stroke();
    blots(g, W, H, 3, 'rgba(90,80,60,.2)', 4, 12);
  });
  // sole wall: canvas top = tread on the ground, bottom = top edge of the sole: dark tread edge, off-white rubber, coloured foxing stripe
  const sole = makeTex(8, 32, (g) => {
    g.fillStyle = '#e3dfd2'; g.fillRect(0, 0, 8, 32);
    g.fillStyle = '#4a4036'; g.fillRect(0, 0, 8, 5);
    g.fillStyle = col; g.fillRect(0, 15, 8, 8);
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, 22, 8, 1);
    g.fillStyle = 'rgba(60,55,45,.35)'; g.fillRect(0, 5, 8, 1); g.fillRect(0, 29, 8, 1);
  });
  sole.wrapS = THREE.RepeatWrapping;
  return {
    up: [lam({ map: side }), lam({ map: top })],
    so: [lam({ color: 0xd8d4c6 }), lam({ map: sole })],
  };
}
function makeSneaker(side, mats) {
  const { up, so } = sneakerGeos(side), g = new THREE.Group();
  g.add(new THREE.Mesh(up, mats.up), new THREE.Mesh(so, mats.so));
  return g;
}
/* ---------- build it all at the start of level 2, so every light is compiled in once ---------- */
function buildLow() {
  if (ZONE.built) return; ZONE.built = true;
  buildStairwell(); buildCourt(); buildPortals();
  ZONE.doorT = 0; ZONE.doorOpen = false; ZONE.lampK = 0; ZONE.camY = EYE;
}
const lerp = (a, b, t) => a + (b - a) * t, clamp01 = (v) => Math.max(0, Math.min(1, v));
const toLocal = (p) => ({ x: p.x - LOW_OFF.x, z: p.z - LOW_OFF.z });

/* ---------- the two portals (the locker opening, seen from each side) ---------- */
const PORTAL_VS = 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const PORTAL_FS = 'uniform sampler2D tMap; uniform vec2 uRes; void main(){ gl_FragColor = texture2D(tMap, gl_FragCoord.xy / uRes); \n#include <colorspace_fragment>\n }';
const _frus = new THREE.Frustum(), _pv = new THREE.Matrix4(), vcam = new THREE.PerspectiveCamera();
const CLIP_DORM = new THREE.Plane(new THREE.Vector3(0, 0, -1), -0.625);              // keep the room side of the locker front
const CLIP_LOW = new THREE.Plane(new THREE.Vector3(0, 0, 1), -(PORTAL_P.z - 0.625));  // keep the stairs side of the far opening
function buildPortals() {
  const sz = new THREE.Vector2(); renderer.getDrawingBufferSize(sz);
  const half = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  ZONE.rt = new THREE.WebGLRenderTarget(sz.x, sz.y, { type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  ZONE.pMat = new THREE.ShaderMaterial({ uniforms: { tMap: { value: ZONE.rt.texture }, uRes: { value: sz.clone() } }, vertexShader: PORTAL_VS, fragmentShader: PORTAL_FS, side: THREE.BackSide, fog: false });
  const none = new THREE.MeshBasicMaterial({ visible: false });
  const w = VEST.x1 - VEST.x0 - 0.01, h = 1.77, xc = (VEST.x0 + VEST.x1) / 2;
  // dorm side: a box filling the inside of your locker, open at the front (-z face)
  ZONE.portalA = new THREE.Mesh(box(w, h, 0.465), [ZONE.pMat, ZONE.pMat, ZONE.pMat, ZONE.pMat, ZONE.pMat, none]);
  ZONE.portalA.position.set(xc, 0.005 + h / 2, -0.615 + 0.465 / 2); ZONE.portalA.visible = false; scene2.add(ZONE.portalA);
  // stairs side: a box out in front of the far opening, open towards the stairs (+z face)
  ZONE.portalB = new THREE.Mesh(box(w, h, 0.36), [ZONE.pMat, ZONE.pMat, ZONE.pMat, ZONE.pMat, none, ZONE.pMat]);
  ZONE.portalB.position.set(xc, 0.005 + h / 2, PORTAL_P.z - 0.625 - 0.18); ZONE.portalB.visible = false; scene2.add(ZONE.portalB);
  for (const p of [ZONE.portalA, ZONE.portalB]) { p.updateMatrixWorld(); p.geometry.computeBoundingSphere(); }
}
function resizePortalRT() {
  if (!ZONE.rt) return; const sz = new THREE.Vector2(); renderer.getDrawingBufferSize(sz);
  if (ZONE.rt.width !== sz.x || ZONE.rt.height !== sz.y) { ZONE.rt.setSize(sz.x, sz.y); ZONE.pMat.uniforms.uRes.value.copy(sz); }
}
// lighting / fog for each "world" (dorm, or the space behind the locker) — applied before each render pass
const WS = ZONE.WS = { dorm: { fog: new THREE.Color(), near: 3, far: 22, amb: 0.3 }, low: { fog: new THREE.Color(), near: 3, far: 22, amb: 0.3, poolK: 1 }, poolPos: [], poolI: [] };
function dormLighting(dt, cx, cz) {
  let lv = 1;
  if (L2.flickT > 0) { L2.flickT -= dt; lv = Math.random() < 0.5 ? 0.12 : 1; }
  else { L2.blipT -= dt; if (L2.blipT <= 0) { L2.blipT = 10 + Math.random() * 14; L2.flickT = 0.25 + Math.random() * 0.3; } }
  L2.lv = lv;
  WS.dorm.amb = 0.05 + 0.2 * lv;
  M.tube.color.copy(TUBE_OFF).lerp(TUBE_ON, lv);
  WS.dorm.fog.copy(D_FOG_OFF).lerp(D_FOG_ON, lv); WS.dorm.near = 2.5; WS.dorm.far = 22;
  const cand = []; for (const f of FIXT2) for (const o of [-MOD, 0, MOD]) cand.push([f[0] + o, f[1]]);
  const near = cand.map(f => [f, Math.hypot(f[0] - cx, f[1] - cz)]).sort((a, b) => a[1] - b[1]);
  L2.pool.forEach((l, i) => {
    const f = near[i]; WS.poolPos[i] = WS.poolPos[i] || new THREE.Vector3();
    if (!f) { WS.poolI[i] = 0; return; }
    // fade a light out as it nears the first fixture that didn't make the pool, so lights never pop when the order changes
    const dOut = near[L2.pool.length] ? near[L2.pool.length][1] : 99, swap = Math.max(0, Math.min(1, (dOut - f[1]) / 1.5));
    WS.poolPos[i].set(f[0][0], H2 - 0.2, f[0][1]); WS.poolI[i] = 1.6 * lv * swap * Math.max(0, Math.min(1, (9 - f[1]) / 3));
  });  // still in the room: what you see through the locker is lit and fogged like the room
  if (L2.zone === 'dorm') { WS.low.fog.copy(WS.dorm.fog); WS.low.near = WS.dorm.near; WS.low.far = WS.dorm.far; WS.low.amb = WS.dorm.amb; WS.low.poolK = 1; }
}
function applyWorld(which) {
  const w = WS[which], off = which === 'low' ? PORTAL_P : null, k = which === 'low' ? WS.low.poolK : 1;
  scene2.fog.color.copy(w.fog); scene2.fog.near = w.near; scene2.fog.far = w.far; scene2.background.copy(w.fog);
  L2.amb.intensity = w.amb;
  // behind the locker only the room's own ceiling light reaches in (not the corridor's)
  L2.pool.forEach((l, i) => { if (!WS.poolPos[i]) return; l.position.copy(WS.poolPos[i]); if (off) l.position.add(off); l.intensity = WS.poolI[i] * (off && WS.poolPos[i].z > -0.1 ? 0 : k); });
}
function renderL2(cam = camera) {
  if (L3.on) return renderL3(cam);
  const remote = L2.zone !== 'dorm';
  if (!ZONE.built || !L2.lockerOpen) {
    if (ZONE.built) { ZONE.portalA.visible = ZONE.portalB.visible = false; }
    applyWorld(remote ? 'low' : 'dorm'); renderer.render(scene2, cam); return;
  }
  const pm = remote ? ZONE.portalB : ZONE.portalA;
  ZONE.portalA.visible = ZONE.portalB.visible = false;
  cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  _frus.setFromProjectionMatrix(_pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  if (_frus.intersectsObject(pm)) {
    resizePortalRT();
    vcam.fov = cam.fov; vcam.aspect = cam.aspect; vcam.near = cam.near; vcam.far = cam.far; vcam.projectionMatrix.copy(cam.projectionMatrix); vcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    cam.getWorldPosition(vcam.position).addScaledVector(PORTAL_P, remote ? -1 : 1); cam.getWorldQuaternion(vcam.quaternion); vcam.updateMatrixWorld();
    applyWorld(remote ? 'dorm' : 'low');
    renderer.clippingPlanes = [remote ? CLIP_DORM : CLIP_LOW];
    renderer.setRenderTarget(ZONE.rt); renderer.clear(); renderer.render(scene2, vcam);
    renderer.setRenderTarget(null); renderer.clippingPlanes = [];
    pm.visible = true;
  }
  applyWorld(remote ? 'low' : 'dorm');
  renderer.render(scene2, cam);
}

/* ---------- stepping through the locker opening (both ways) ---------- */
// only in room 201, right in front of / inside your open locker (not in the corridor on the other side of the wall)
function inLockerMouth() {
  return L2.lockerOpen && L2.lockerT > DOOR_OPEN_T && G.pos.z > -1.05 && G.pos.z < -0.16 && Math.abs(G.pos.x - L2.lockerX) < 0.24;
}
function enterLow() {
  if (canStand(G.pos.x + PORTAL_P.x, G.pos.z + PORTAL_P.z, 0) === null) return;   // never drop the player somewhere they can't stand
  G.pos.add(PORTAL_P); G.y = 0; ZONE.camY = EYE; L2.zone = 'stairs';
  if (L2.audio) { setGain(L2.audio.radio, 0, 0.1); setGain(L2.audio.bus, 0, 0.1); }
  setGain(S.hum, 0, 0.35);   // inside the locker the fluorescent hum is gone
  if (!ZONE.saidDown) { ZONE.saidDown = true; setObjective('往下走'); }
  toastT = 0; ui.toast.style.opacity = 0;
}
function leaveLow() { G.pos.sub(PORTAL_P); G.y = 0; L2.zone = 'dorm'; setGain(S.hum, 0.45, 0.35); }
const startDescent = () => { };   // (kept for old hooks: you simply walk in now)
const goStairs = startDescent;

/* ---------- walking on stairs / landings / courtyard ---------- */
function moveLow(dt, free) {
  if (G.busy || L2.ended) { G.vx = G.vz = G.spd = 0; return; }
  fwd.set(-Math.sin(G.yaw), 0, -Math.cos(G.yaw)); right.set(Math.cos(G.yaw), 0, -Math.sin(G.yaw));
  let mx = 0, mz = 0, sp = (keys.ShiftLeft || keys.ShiftRight) ? 3.6 : 2.3;
  if (keys.KeyW || keys.ArrowUp) { mx += fwd.x; mz += fwd.z; }
  if (keys.KeyS || keys.ArrowDown) { mx -= fwd.x; mz -= fwd.z; }
  if (keys.KeyD || keys.ArrowRight) { mx += right.x; mz += right.z; }
  if (keys.KeyA || keys.ArrowLeft) { mx -= right.x; mz -= right.z; }
  let len = Math.hypot(mx, mz);
  if (len === 0 && joy.m > 0.08) { mx = fwd.x * -joy.y + right.x * joy.x; mz = fwd.z * -joy.y + right.z * joy.x; len = Math.hypot(mx, mz); sp = joy.m > 0.95 ? 3.6 : 2.4 * Math.min(1, joy.m / 0.9); }
  if (L2.zone === 'stairs') sp *= 0.85;
  const tx = len > 0 ? mx / len * sp : 0, tz = len > 0 ? mz / len * sp : 0, ka = 1 - Math.exp(-dt * 9);
  G.vx = (G.vx || 0) + (tx - (G.vx || 0)) * ka; G.vz = (G.vz || 0) + (tz - (G.vz || 0)) * ka;
  const spd = Math.hypot(G.vx, G.vz); G.spd = spd;
  if (spd < 0.02) return;
  const nx = G.pos.x + G.vx * dt, nz = G.pos.z + G.vz * dt;
  let h;
  if (free) { G.pos.x = nx; G.pos.z = nz; h = G.y; }
  else if ((h = canStand(nx, nz, G.y)) !== null) { G.pos.x = nx; G.pos.z = nz; }
  else if ((h = canStand(nx, G.pos.z, G.y)) !== null) { G.pos.x = nx; G.vz *= 0.5; }
  else if ((h = canStand(G.pos.x, nz, G.y)) !== null) { G.pos.z = nz; G.vx *= 0.5; }
  else { G.vx *= 0.3; G.vz *= 0.3; return; }
  const L = toLocal(G.pos);
  if (L.z < HALL_Z0 - 0.4) {   // courtyard: hoops, lamp poles and benches
    const lx = L.x - COURT_O.x, lz = L.z - COURT_O.z;
    for (const b of ZONE.ccol) {
      const cx = Math.max(b[0], Math.min(lx, b[2])), cz = Math.max(b[1], Math.min(lz, b[3]));
      const dx = lx - cx, dz = lz - cz, d2 = dx * dx + dz * dz;
      if (d2 < RADIUS * RADIUS && d2 > 1e-8) { const d = Math.sqrt(d2), push = RADIUS - d; G.pos.x += dx / d * push; G.pos.z += dz / d * push; }
    }
  }
  const dy = Math.abs(h - G.y); G.y = h;
  G.bob += dt * spd * 2.6; G.stepT -= dt * (spd + dy / dt * 0.6);
  if (G.stepT <= 0) {
    G.stepT = 1.5; sfx.step();
    if (L2.zone === 'stairs' && L.z > HALL_Z0) setTimeout(() => { if (S.ctx) noiseHit({ type: 'bandpass', f: 520, peak: 0.05, dec: 0.12 }); }, 170);   // the stairwell answers every step
  }
}

/* ---------- per frame, once you are past the locker opening ---------- */
const rayZ = new THREE.Raycaster(); rayZ.far = 2.4;
function updateZone(dt) {
  G.time += dt; L2.t += dt; preUpdate(dt);
  moveLow(dt);
  const L = toLocal(G.pos);
  if (G.y > -0.3 && L.z < VEST.zF - 0.06 && L.z > VEST.zF - 0.5) { leaveLow(); camera.position.set(G.pos.x, EYE, G.pos.z); return; }   // stepped back out of the locker
  ZONE.camY += (G.y + EYE - ZONE.camY) * (1 - Math.exp(-dt * 16));
  camera.position.set(G.pos.x, ZONE.camY + Math.sin(G.bob) * 0.03 * CFG.bob, G.pos.z);
  camera.rotation.set(G.pitch, G.yaw, 0); camera.updateMatrixWorld();
  if (L2.holding) placeHeldBall(Math.sin(L2.t * 2) * 0.004);
  lowState(dt, L);

  // which part of the space you're in
  const inCourt = L.z < HALL_Z0 - 0.4;
  if (inCourt && L2.zone !== 'court') { L2.zone = 'court'; if (!ZONE.saidCourt) { ZONE.saidCourt = true; setObjective('中庭的籃球場<small>沒有人</small>'); } }
  else if (!inCourt && L2.zone === 'court') L2.zone = 'stairs';
  // the courtyard door
  if (ZONE.doorOpen && ZONE.doorT < 1) { ZONE.doorT = Math.min(1, ZONE.doorT + dt / 1.4); ZONE.door.rotation.y = -1.75 * (1 - Math.pow(1 - ZONE.doorT, 3)); }
  ZONE.lampK += ((ZONE.doorOpen ? 1 : 0) - ZONE.lampK) * (1 - Math.exp(-dt * 1.2));

  // stairwell lamps: the three nearest live ones are lit. Lamps on floors you have left behind go out.
  for (let i = 0; i < ZONE.lampSt.length; i++) if (ZONE.lampOn[i] && ZONE.lampSt[i].y > G.y + 3.4 && i < ST.yE.length + ST.yW.length) {
    ZONE.lampOn[i] = false; ZONE.bulbs[i].material.color.setHex(0x22302c);
    const p = ZONE.lampSt[i]; if (S.ctx) { const sp = spatial(p.x + LOW_OFF.x, p.z + LOW_OFF.z); noiseHit({ type: 'lowpass', f: 300, peak: 0.25 * Math.max(0.3, sp.vol), dec: 0.2 }); }
  }
  {
    const near = ZONE.lampSt.map((p, i) => [p, Math.hypot(p.x - L.x, p.y - ZONE.camY, p.z - L.z), i]).filter(n => ZONE.lampOn[n[2]]).sort((a, b) => a[1] - b[1]);
    ZONE.stL.forEach((l, i) => {
      const n = near[i]; if (!n) { l.intensity = 0; return; }
      l.position.copy(n[0]); const bad = n[2] === 1 || n[2] === 6, fl = bad && Math.random() < 0.06 ? 0.15 : 1;
      const dOut = near[ZONE.stL.length] ? near[ZONE.stL.length][1] : 99;
      l.intensity = 0.75 * fl * clamp01((6 - n[1]) / 2.5) * clamp01((dOut - n[1]) / 1.2);
      ZONE.bulbs[n[2]].material.color.setScalar(fl < 1 ? 0.25 : 1);
    });
  }
  // courtyard floodlights: three of four work; they come on as the door opens
  ZONE.lamps.forEach((lp, i) => { const dead = i === 2, f = ZONE.flash ? 0.05 : (Math.random() < 0.004 ? 0.6 : 1); lp.l.intensity = dead ? 0 : 11 * f * ZONE.lampK; lp.sp.material.opacity = dead ? 0 : f * 0.8; lp.head.material.color.setHex(dead ? 0x1a2220 : 0xe6fff4); });

  // the ball you can hear: below you, then out in the courtyard; it stops when you step onto the court
  const onCourt = Math.abs(L.x - COURT_O.x) < 14 && Math.abs(L.z - COURT_O.z) < 7.5;
  if (!ZONE.placed && S.ctx && !onCourt) {
    L2.dribbleT -= dt;
    if (L2.dribbleT <= 0) {
      L2.dribbleT = 0.62;
      const src = ZONE.doorT > 0.3 ? spatial(COURT_O.x + 12.5 + LOW_OFF.x, COURT_O.z + LOW_OFF.z) : spatial(COURT_O.x + LOW_OFF.x, HALL_Z0 + LOW_OFF.z);
      const deep = clamp01(-G.y / 7.8); src.vol = Math.max(src.vol, 0.04 + 0.16 * deep) * (ZONE.doorT > 0.3 ? 1 : 0.6 + 0.4 * deep); src.bright = Math.max(src.bright, 0.2 + 0.5 * deep);
      sfx2.bounce(src);
    }
  }
  if (onCourt && !ZONE.stepped) { ZONE.stepped = true; setObjective('中圈裡，三雙球鞋<small>排得整整齊齊</small>'); }

  // what you are looking at
  const hitList = [];
  if (!ZONE.doorOpen && G.y < ST.bot + 0.1 && L.z < -4) hitList.push(ZONE.doorHit);
  if (L2.zone === 'court' && !ZONE.placed) hitList.push(ZONE.ctHit);
  let lab = null; ZONE.cur = null;
  if (!G.busy && hitList.length) {
    rayZ.setFromCamera(center, camera); const r = rayZ.intersectObjects(hitList, false);
    if (r.length) { ZONE.cur = r[0].object; lab = ZONE.cur.userData.type === 'courtDoor' ? '推開門（中庭）' : '把籃球放下'; }
  }
  if (lab) { ui.prompt.innerHTML = `<span class="key">${MOBILE ? '互動' : 'E'}</span>${lab}`; ui.prompt.style.opacity = 1; } else ui.prompt.style.opacity = 0;
  if (MOBILE) { tui.act.classList.toggle('ready', !!lab || !!L2.note); tui.act.textContent = L2.note ? '收起' : '互動'; tui.eat.classList.remove('show'); }
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) ui.toast.style.opacity = 0; }
}
// fog / ambient behind the locker: like the room at the top of the stairs, then the stairwell, then the courtyard
const _fogSt = new THREE.Color(0x020404), _fogCt = new THREE.Color(0x000000);
function lowState(dt, L) {
  dormLighting(dt, camera.position.x - PORTAL_P.x, camera.position.z - PORTAL_P.z);   // for the view back through the locker
  const top = clamp01((L.z - VEST.zB) / 1.6), depth = clamp01(-G.y / 1.4) * 0.5 + top * 0.5;
  const k = clamp01((HALL_Z0 + 1.2 - L.z) / 3.2) * ZONE.doorT;
  WS.low.fog.copy(WS.dorm.fog).lerp(_fogSt, depth).lerp(_fogCt, k);
  WS.low.near = lerp(lerp(WS.dorm.near, 0.8, depth), 10, k); WS.low.far = lerp(lerp(WS.dorm.far, 11, depth), 46, k);
  WS.low.amb = lerp(lerp(WS.dorm.amb, 0.07, depth), 0.1, k);
  WS.low.poolK = L.z < VEST.zF - 0.6 ? 0 : 1 - clamp01((L.z - VEST.zF) / 1.3);
}
function interactZone() {
  if (L2.note) { closeNote(); return; }
  if (G.busy || L2.ended || !ZONE.cur) return;
  const t = ZONE.cur.userData.type;
  if (t === 'courtDoor' && !ZONE.doorOpen) { ZONE.doorOpen = true; sfx.creak(); noiseHit({ type: 'lowpass', f: 500, peak: 0.2, dec: 0.25, when: 0.05 }); }
  else if (t === 'place' && !ZONE.placed) placeBall();
}
// checkpoint: straight into the courtyard, door already open
function goCourt() {
  buildLow();
  ZONE.doorOpen = true; ZONE.doorT = 1; ZONE.door.rotation.y = -1.75; ZONE.lampK = 1;
  L2.zone = 'court'; ZONE.saidCourt = true; ZONE.said1F = true; ZONE.saidDown = true;
  setGain(S.hum, 0, 0.1); if (L2.audio) { setGain(L2.audio.radio, 0, 0.1); setGain(L2.audio.bus, 0, 0.1); }
  G.pos.set(COURT_O.x + LOW_OFF.x, 0, COURT_O.z + 16.6 + LOW_OFF.z); G.y = COURT_O.y; ZONE.camY = G.y + EYE; G.yaw = 0; G.pitch = 0.04; G.vx = G.vz = 0;
  for (let i = 0; i < 5; i++) { ZONE.lampOn[i] = false; ZONE.bulbs[i].material.color.setHex(0x22302c); }
  setObjective('中庭的籃球場<small>沒有人</small>');
}
function placeBall() {
  ZONE.placed = true; L2.holding = false; L2.heldBall.visible = false; ZONE.placedBall.visible = true;
  sfx2.bounce({ vol: 0.5, pan: 0, bright: 0.8 });
  setObjective('');
  // every window around the courtyard blinks at once
  setTimeout(() => {
    // every window — the dark ones too — lights up at once, then goes back
    ZONE.flash = true; const keep = ZONE.winDark.color.getHex(); ZONE.winDark.color.setHex(0xc8d4cc); ZONE.winMats.forEach(m => m.color.setHex(0xdde8e2)); sfx.tubeStart();
    setTimeout(() => { ZONE.flash = false; ZONE.winDark.color.setHex(keep); ZONE.winMats.forEach(m => m.color.setHex(0x9aa6a0)); sfx.clunk(); }, 420);
  }, 1400);
  setTimeout(() => finishLevel2(), 3600);
}
