'use strict';
/* =========================================================
   LEVEL 2 (end) — one continuous space, no cuts:
   your locker → a steep stair under the floor → a stairwell (2F, 2F, 1F) → a 1F hallway → the courtyard court
   Everything lives in scene2, under / beside the home module of the dorm.
   ========================================================= */
function curScene2() { return scene2; }
const ZONE = { built: false };
const ST = { top: -2.05, H: 2.9, E: 1.2, EX: 2.4, W: -1.04, WX: -2.24, zN0: 0.2, zN1: 1.3, zS0: 1.4, zS1: 2.5, ceil: -0.06, lx0: 1.61, lx1: 2.09 };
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
function canStand(x, z, y) {
  const R0 = 0.24;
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
  for (const [x0, x1, y0, y1] of rectsMinus(S2.WX - T, S2.EX + T, yLow, S2.ceil, [[S2.lx0, S2.lx1, S2.yE[0], S2.ceil + 1], [S2.E, S2.EX, S2.bot, S2.bot + 2.6]])) boxXY(x0, x1, y0, y1, S2.zN0 - T, S2.zN0);   // north (two openings)
  boxXY(S2.W, S2.E, yLow, S2.ceil, S2.zN1, S2.zS0);                             // divider between the two flights
  boxXY(S2.WX - T, S2.EX + T, S2.ceil - 0.08, S2.ceil, S2.zN0 - T, S2.zS1 + T, DM.ceil);   // ceiling, right under the corridor floor
  // dado bands on the landing walls
  const band = (x0, x1, z, y, ry) => b.add(plane(x1 - x0, 1.0), dado, (x0 + x1) / 2, y + 0.5, z, ry);
  S2.yE.forEach((y, k) => {
    b.add(plane(S2.zS1 - S2.zN0, 1.0), dado, S2.EX - 0.005, y + 0.5, (S2.zN0 + S2.zS1) / 2, -Math.PI / 2);
    band(S2.E, S2.EX, S2.zS1 - 0.005, y, Math.PI);
    if (k === 1) band(S2.E, S2.EX, S2.zN0 + 0.005, y, 0);
    if (k === 0) { band(S2.E, S2.lx0, S2.zN0 + 0.005, y, 0); band(S2.lx1, S2.EX, S2.zN0 + 0.005, y, 0); }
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
  // --- the steep stair inside your locker ---
  const lx0 = S2.lx0, lx1 = S2.lx1, lzF = -0.62, lzB = -0.14, n = 8, rise = -S2.yE[0] / n, dz = (S2.zN0 - lzF + 0.03) / (n - 1);
  for (let i = 1; i < n; i++) b.add(box(lx1 - lx0 - 0.04, rise + 0.03, dz + 0.01, 0.4), DM.floor, (lx0 + lx1) / 2, -i * rise - (rise + 0.03) / 2, lzF + (i - 0.5) * dz);
  boxXY(lx0, lx1, -0.12, 1.78, lzB - 0.02, lzB, metal);                                                  // cabinet back
  boxXY(lx0 - 0.1, lx0 - 0.02, S2.yE[0], 0, lzF, S2.zN0); boxXY(lx1 + 0.02, lx1 + 0.1, S2.yE[0], 0, lzF, S2.zN0);   // shaft sides under the floor
  boxXY(lx0 - 0.1, lx1 + 0.1, S2.yE[0] - 0.3, 0, lzF - 0.1, lzF);                                       // shaft front under the floor
  boxXY(lx0 - 0.1, lx1 + 0.1, -0.2, -0.12, lzB - 0.02, S2.zN0, DM.ceil);                                // low ceiling where it passes under the wall
  // --- lamps (bulkhead lights on the landing walls) ---
  ZONE.lampSt = [];
  const bulb = new THREE.MeshBasicMaterial({ color: 0xe8f6ee });
  const lamp = (x, y, z, ry) => { b.add(box(0.26, 0.14, 0.1), M.metalDark, x, y, z, ry); b.add(box(0.2, 0.09, 0.02), bulb, x + Math.sin(ry) * 0.06, y, z + Math.cos(ry) * 0.06, ry); ZONE.lampSt.push(new THREE.Vector3(x + Math.sin(ry) * 0.4, y - 0.1, z + Math.cos(ry) * 0.4)); };
  S2.yE.forEach(y => lamp(S2.EX - 0.05, y + 1.75, 1.85, -Math.PI / 2));
  S2.yW.forEach(y => lamp(S2.WX + 0.05, y + 2.05, 0.95, Math.PI / 2));
  for (const z of [-1.8, -5.0]) { b.add(box(0.9, 0.05, 0.12), M.batten, 1.8, hy - 0.03, z); b.add(cyl(0.02, 0.02, 0.8, 6), M.tube, 1.8, hy - 0.08, z, 0, 0, Math.PI / 2); ZONE.lampSt.push(new THREE.Vector3(1.8, hy - 0.3, z)); }
  // --- floor numbers on the east wall, and a sign for the courtyard on 1F ---
  S2.yE.forEach((y, k) => b.add(plane(0.72, 0.48), lam({ map: floorSignTex(FLOOR_LABELS[k]) }), S2.EX - 0.01, y + 1.62, 0.8, -Math.PI / 2));
  b.add(plane(0.84, 0.42), lam({ map: sloganTex('中　庭', '往前直走　晚間活動', '#1d3d8a') }), S2.EX - 0.01, S2.bot + 1.65, 1.95, -Math.PI / 2);
  for (const p of b.build()) scene2.add(new THREE.Mesh(p.geo, p.mat));
  ZONE.stL = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xdcf5ff, 0, 6.5, 1.1); scene2.add(l); return l; });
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
  const sc = ZONE.courtG = new THREE.Group(), b = new Builder(), col = ZONE.ccol = [];
  sc.position.copy(COURT_O); scene2.add(sc);
  const concrete = lam({ map: makeTex(64, 64, (g) => { g.fillStyle = '#5d605f'; g.fillRect(0, 0, 64, 64); grain(g, 64, 64, 18); blots(g, 64, 64, 4, 'rgba(20,20,18,.2)', 4, 18); }) });
  b.add(plane(CT.hw * 2, CT.hd * 2, 4), concrete, 0, -0.002, 0, 0, -Math.PI / 2);
  b.add(plane(29, 16), lam({ map: courtTex() }), 0, 0.003, 0, 0, -Math.PI / 2);
  // the four dorm blocks around the courtyard
  const H = CT.floors * CT.fh + 0.6;
  ZONE.winMats = [windowTex(null), windowTex('#d98a9a'), windowTex('#8fb0d6'), windowTex('#e0d39a')].map(t => new THREE.MeshBasicMaterial({ map: t, color: 0xffffff }));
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
      b.add(box(f.ry % Math.PI === 0 ? f.len + 0.6 : 0.5, H, f.ry % Math.PI === 0 ? 0.5 : f.len + 0.6, 3), DM.wall, wx, H / 2, wz);
      const [dx, , dz] = along(0, 0, 0.01); b.add(plane(f.len, 1.1, 1.2), DM.dado, dx, 0.55, dz, f.ry);
    } else {
      // x runs opposite to t on this face; leave a 1.1 m doorway at t = 0
      const z0 = CT.hd, z1 = CT.hd + 0.5, L = f.len / 2 + 0.3, dw = 0.55, dh = 2.15;
      b.add(box(L - dw, H, 0.5, 3), DM.wall, -(dw + L) / 2, H / 2, (z0 + z1) / 2); b.add(box(L - dw, H, 0.5, 3), DM.wall, (dw + L) / 2, H / 2, (z0 + z1) / 2);
      b.add(box(dw * 2, H - dh, 0.5, 3), DM.wall, 0, (H + dh) / 2, (z0 + z1) / 2);
      for (const sd of [-1, 1]) b.add(plane(f.len / 2 - dw, 1.1, 1.2), DM.dado, sd * (dw + f.len / 2) / 2, 0.55, z0 - 0.01, Math.PI);
      for (const sd of [-1, 1]) b.add(box(0.06, dh, 0.56), DM.doorFrame, sd * (dw + 0.03), dh / 2, (z0 + z1) / 2);
      b.add(box(dw * 2 + 0.12, 0.06, 0.56), DM.doorFrame, 0, dh + 0.03, (z0 + z1) / 2);
      b.add(plane(0.84, 0.42), lam({ map: sloganTex('中　庭', '晚間活動　21:30 前回寢', '#1d3d8a') }), 0, 2.38, z1 + 0.01, 0);   // above the door, hallway side
    }
    for (let fl = 0; fl < CT.floors; fl++) {
      const y0 = fl * CT.fh;
      if (fl > 0) { const [sx, , sz] = along(0, y0, 0.15); b.add(box(f.ry % Math.PI === 0 ? f.len : 0.3, 0.18, f.ry % Math.PI === 0 ? 0.3 : f.len), DM.wall, sx, y0, sz); }
      for (let t = -f.len / 2 + 2; t < f.len / 2 - 1; t += 3.2) {
        if (fl === 0 && Math.abs(t) < 2) continue;          // the doorway area on the ground floor
        const [x, y, z] = along(t, y0 + 1.75, 0.02);
        b.add(plane(1.3, 1.25), ZONE.winMats[rr() < 0.55 ? 0 : 1 + ((rr() * 3) | 0)], x, y, z, f.ry);
        if (fl > 0 && rr() < 0.3) {                          // laundry on a pole under the window
          const [lx, ly, lz] = along(t, y0 + 1.0, 0.5); b.add(cyl(0.015, 0.015, 1.6, 4), M.metalDark, lx, ly, lz, f.ry, 0, Math.PI / 2);
          for (let k = 0; k < 3; k++) { const [cx2, cy2, cz2] = along(t - 0.5 + k * 0.5, y0 + 0.72, 0.5); b.add(plane(0.36, 0.5), DM.cloth[(rr() * 7) | 0], cx2, cy2, cz2, f.ry); }
        }
      }
    }
    // ground-floor doors
    for (const t of hall ? [-f.len / 2 + 6, f.len / 2 - 6] : [0, -f.len / 2 + 6, f.len / 2 - 6]) { const [x, , z] = along(t, 0, 0.04); b.add(box(f.ry % Math.PI === 0 ? 1.0 : 0.06, 2.1, f.ry % Math.PI === 0 ? 0.06 : 1.0), DM.door, x, 1.05, z); }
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
      sc.add(shoe);
    }
  }
  for (const p of b.build()) sc.add(new THREE.Mesh(p.geo, p.mat));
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
  buildStairwell(); buildCourt();
  ZONE.doorT = 0; ZONE.doorOpen = false; ZONE.lampK = 0; ZONE.camY = EYE;
}
const _fogSt = new THREE.Color(0x050808), _fogCt = new THREE.Color(0x000000), _fogTmp = new THREE.Color();
const lerp = (a, b, t) => a + (b - a) * t, clamp01 = (v) => Math.max(0, Math.min(1, v));

/* ---------- walking into the locker: one continuous move, no cut ---------- */
function startDescent() {
  if (L2.zone !== 'dorm') return;
  buildLow();
  L2.zone = 'enter'; ZONE.enT = 0; ZONE.enStep = 0; G.vx = G.vz = G.spd = 0;
  let ty = Math.PI; while (ty - G.yaw > Math.PI) ty -= Math.PI * 2; while (G.yaw - ty > Math.PI) ty += Math.PI * 2;
  ZONE.en0 = { x: G.pos.x, z: G.pos.z, yaw: G.yaw, pitch: G.pitch, ty };
  G.y = 0; ZONE.camY = EYE;
  toastT = 0; ui.toast.style.opacity = 0;
  if (L2.audio) { setGain(L2.audio.radio, 0, 0.6); setGain(L2.audio.bus, 0, 0.3); }
  noiseHit({ type: 'bandpass', f: 900, peak: 0.18, dec: 0.12 });   // your foot on the thin steel floor of the locker
}
const goStairs = startDescent;
function updateEnter(dt) {
  const D = 3.2; ZONE.enT = Math.min(1, ZONE.enT + dt / D);
  const t = ZONE.enT, e = ZONE.en0, sm = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };
  const a = sm(t / 0.22), bb = sm((t - 0.2) / 0.56), c = sm((t - 0.74) / 0.26);
  const yE0 = ST.yE[0];
  G.pos.x = lerp(e.x, L2.lockerX, a);
  G.pos.z = lerp(e.z, -0.44, a) + 0.12 * bb + (0.5 - (-0.32)) * c;
  G.y = lerp(0, yE0 + 0.2, bb) - 0.2 * c;
  G.yaw = lerp(e.yaw, e.ty, sm(t / 0.3));
  G.pitch = lerp(lerp(lerp(e.pitch, -0.55, sm(t / 0.25)), -1.0, sm((t - 0.22) / 0.3)), -0.08, c);
  // a footstep for every tread on the way down
  const stepIdx = Math.floor(-G.y / 0.256);
  if (stepIdx > ZONE.enStep) { ZONE.enStep = stepIdx; sfx.step(); if (stepIdx < 3) noiseHit({ type: 'bandpass', f: 700 + stepIdx * 60, peak: 0.06, dec: 0.08 }); }
  G.bob += dt * 3;
  ZONE.camY = G.y + EYE;
  if (t >= 1) {
    L2.zone = 'stairs'; G.pos.set(L2.lockerX, 0, 0.5); G.y = yE0; G.vx = G.vz = 0;
    setObjective('往下走<small>樓梯間</small>');
  }
}

/* ---------- walking on stairs / landings / courtyard ---------- */
function moveLow(dt) {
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
  if ((h = canStand(nx, nz, G.y)) !== null) { G.pos.x = nx; G.pos.z = nz; }
  else if ((h = canStand(nx, G.pos.z, G.y)) !== null) { G.pos.x = nx; G.vz *= 0.5; }
  else if ((h = canStand(G.pos.x, nz, G.y)) !== null) { G.pos.z = nz; G.vx *= 0.5; }
  else { G.vx *= 0.3; G.vz *= 0.3; return; }
  // courtyard: hoops, lamp poles and benches
  if (G.pos.z < HALL_Z0 - 0.4) {
    const lx = G.pos.x - COURT_O.x, lz = G.pos.z - COURT_O.z;
    for (const b of ZONE.ccol) {
      const cx = Math.max(b[0], Math.min(lx, b[2])), cz = Math.max(b[1], Math.min(lz, b[3]));
      const dx = lx - cx, dz = lz - cz, d2 = dx * dx + dz * dz;
      if (d2 < RADIUS * RADIUS && d2 > 1e-8) { const d = Math.sqrt(d2), push = RADIUS - d; G.pos.x += dx / d * push; G.pos.z += dz / d * push; }
    }
  }
  const dy = Math.abs(h - G.y); G.y = h;
  G.bob += dt * spd * 2.6; G.stepT -= dt * (spd + dy / dt * 0.6); if (G.stepT <= 0) { G.stepT = 1.5; sfx.step(); }
}

/* ---------- per frame, once you are past the locker door ---------- */
const rayZ = new THREE.Raycaster(); rayZ.far = 2.4;
function updateZone(dt) {
  G.time += dt; L2.t += dt; preUpdate(dt);
  if (L2.zone === 'enter') updateEnter(dt); else moveLow(dt);
  ZONE.camY += (G.y + EYE - ZONE.camY) * (L2.zone === 'enter' ? 1 : 1 - Math.exp(-dt * 16));
  camera.position.set(G.pos.x, ZONE.camY + Math.sin(G.bob) * 0.03 * CFG.bob, G.pos.z);
  camera.rotation.set(G.pitch, G.yaw, 0); camera.updateMatrixWorld();
  if (L2.holding) L2.heldBall.position.y = -0.2 + Math.sin(L2.t * 2) * 0.005;

  // which part of the space you're in
  if (L2.zone !== 'enter') {
    const inCourt = G.pos.z < HALL_Z0 - 0.4;
    if (inCourt && L2.zone !== 'court') { L2.zone = 'court'; if (!ZONE.saidCourt) { ZONE.saidCourt = true; setObjective('中庭的籃球場<small>沒有人</small>'); } }
    else if (!inCourt && L2.zone === 'court') L2.zone = 'stairs';
    if (!ZONE.said1F && G.y < ST.bot + 0.05 && G.pos.z < ST.zN0 + 1.5) { ZONE.said1F = true; setObjective('1F<small>走廊的盡頭是中庭</small>'); }
  }
  // the courtyard door
  if (ZONE.doorOpen && ZONE.doorT < 1) { ZONE.doorT = Math.min(1, ZONE.doorT + dt / 1.4); ZONE.door.rotation.y = -1.75 * (1 - Math.pow(1 - ZONE.doorT, 3)); }
  ZONE.lampK += ((ZONE.doorOpen ? 1 : 0) - ZONE.lampK) * (1 - Math.exp(-dt * 1.5));

  // atmosphere: dorm → stairwell → courtyard, blended by where you are
  const depth = clamp01(-G.y / 1.6), k = clamp01((HALL_Z0 + 1.2 - G.pos.z) / 3.2) * ZONE.doorT;
  scene2.fog.near = lerp(lerp(3, 1.8, depth), 18, k); scene2.fog.far = lerp(lerp(30, 15, depth), 62, k);
  _fogTmp.copy(D_FOG_ON).lerp(_fogSt, depth).lerp(_fogCt, k); scene2.fog.color.copy(_fogTmp); scene2.background.copy(_fogTmp);
  L2.amb.intensity = lerp(lerp(0.45, 0.2, depth), 0.22, k);
  M.tube.color.copy(TUBE_ON);
  // the dorm's ceiling lights fade out as you go under the floor
  {
    const cx = camera.position.x, cz = camera.position.z, pk = 1 - depth;
    const cand = []; for (const f of FIXT2) for (const o of [-MOD, 0, MOD]) cand.push([f[0] + o, f[1]]);
    const near = cand.map(f => [f, Math.hypot(f[0] - cx, f[1] - cz)]).sort((a, b) => a[1] - b[1]);
    L2.pool.forEach((l, i) => { const f = near[i]; if (!f || pk <= 0) { l.intensity = 0; return; } l.position.set(f[0][0], H2 - 0.2, f[0][1]); l.intensity = 2.5 * pk * Math.max(0, Math.min(1, (9 - f[1]) / 3)); });
  }
  // stairwell lamps: the three nearest ones are lit
  {
    const cp = camera.position, near = ZONE.lampSt.map((p, i) => [p, p.distanceTo(cp), i]).sort((a, b) => a[1] - b[1]);
    ZONE.stL.forEach((l, i) => { const n = near[i]; l.position.copy(n[0]); const fl = (n[2] === 1 && Math.random() < 0.04) ? 0.25 : 1; l.intensity = 1.7 * fl * clamp01(depth * 1.5) * (1 - 0.7 * k) * clamp01((7 - n[1]) / 2.5); });
  }
  // courtyard floodlights (switched on as the door opens; they flicker now and then)
  for (const lp of ZONE.lamps) { const f = ZONE.flash ? 0.05 : (Math.random() < 0.004 ? 0.6 : 1); lp.l.intensity = 26 * f * ZONE.lampK; lp.sp.material.opacity = f; }

  // the ball you can hear: somewhere below you, then out in the courtyard; it stops when you step onto the court
  const onCourt = Math.abs(G.pos.x - COURT_O.x) < 14 && Math.abs(G.pos.z - COURT_O.z) < 7.5;
  if (!ZONE.placed && S.ctx && !onCourt) {
    L2.dribbleT -= dt;
    if (L2.dribbleT <= 0) {
      L2.dribbleT = 0.62;
      const src = ZONE.doorT > 0.3 ? spatial(COURT_O.x + 12.5, COURT_O.z) : spatial(COURT_O.x, HALL_Z0);
      const deep = clamp01(-G.y / 7.8); src.vol = Math.max(src.vol, 0.05 + 0.18 * deep) * (ZONE.doorT > 0.3 ? 1 : 0.7 + 0.3 * deep); src.bright = Math.max(src.bright, 0.25 + 0.5 * deep);
      sfx2.bounce(src);
    }
  }
  if (onCourt && !ZONE.stepped) { ZONE.stepped = true; setObjective('中圈裡，三雙球鞋<small>排得整整齊齊</small>'); }

  // what you are looking at
  const hitList = [];
  if (L2.zone !== 'enter' && !ZONE.doorOpen && G.y < ST.bot + 0.1 && G.pos.z < -4) hitList.push(ZONE.doorHit);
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
  L2.zone = 'court'; ZONE.saidCourt = true; ZONE.said1F = true;
  G.pos.set(COURT_O.x, 0, COURT_O.z + 16.6); G.y = COURT_O.y; ZONE.camY = G.y + EYE; G.yaw = 0; G.pitch = 0.04; G.vx = G.vz = 0;
  setObjective('中庭的籃球場<small>沒有人</small>');
}
function placeBall() {
  ZONE.placed = true; L2.holding = false; L2.heldBall.visible = false; ZONE.placedBall.visible = true;
  sfx2.bounce({ vol: 0.5, pan: 0, bright: 0.8 });
  setObjective('');
  // every window around the courtyard blinks at once
  setTimeout(() => {
    ZONE.flash = true; ZONE.winMats.forEach(m => m.color.setScalar(0.04)); sfx.clunk();
    setTimeout(() => { ZONE.flash = false; ZONE.winMats.forEach(m => m.color.setScalar(1)); sfx.tubeStart(); }, 380);
  }, 1400);
  setTimeout(() => finishLevel2(), 3600);
}
