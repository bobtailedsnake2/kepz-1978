'use strict';
/* =========================================================
   LEVEL 2 (end) — the stairs inside your locker, and the courtyard court at night
   ========================================================= */
const sceneSt = new THREE.Scene(), sceneCt = new THREE.Scene();
sceneSt.background = new THREE.Color(0x020303); sceneSt.fog = new THREE.Fog(0x020303, 1.5, 9);
sceneCt.background = new THREE.Color(0x000000); sceneCt.fog = new THREE.Fog(0x000000, 18, 62);
function curScene2() { return !L2.zone || L2.zone === 'dorm' ? scene2 : L2.zone === 'stairs' ? sceneSt : sceneCt; }
const ZONE = { col: [], hits: [], built: false, floor: 0, signs: [] };

/* ---------- stairwell landing (reused for every floor) ---------- */
const FLOOR_LABELS = ['2F', '2F', '1F'];
function floorSignTex(t) {
  return textTex(96, 64, (g) => {
    g.fillStyle = '#c9cbc2'; g.fillRect(0, 0, 96, 64); grain(g, 96, 64, 14);
    g.fillStyle = '#7a1d16'; g.font = `bold 44px "Courier New",monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 48, 34);
    blots(g, 96, 64, 3, 'rgba(60,50,30,0.25)', 6, 20);
  });
}
function buildStairs() {
  const b = new Builder(), sc = sceneSt, W = 3.0, cz0 = -2.2, cz1 = 1.0, HH = 2.7;
  b.add(plane(W, cz1 - cz0, 1.4), DM.floor, 0, 0, (cz0 + cz1) / 2, 0, -Math.PI / 2);
  b.add(plane(W, 6, 3), M.ceil, 0, HH, 0.8, 0, Math.PI / 2);
  const col = ZONE.col;
  wallBox(b, -W / 2 - 0.1, cz0, -W / 2 + 0.1, 4.6, 0, HH, null); wallBox(b, W / 2 - 0.1, cz0, W / 2 + 0.1, 4.6, 0, HH, null);
  wallBox(b, -W / 2, cz0 - 0.1, W / 2, cz0 + 0.1, 0, HH, null);
  col.push([-W / 2 - 0.2, cz0 - 0.2, -W / 2 + 0.1, 5], [W / 2 - 0.1, cz0 - 0.2, W / 2 + 0.2, 5], [-W, cz0 - 0.3, W, cz0 + 0.1]);
  // stairs going down (left half) and up (right half)
  for (let i = 0; i < 10; i++) {
    b.add(box(1.35, 0.04, 0.3), DM.floor, -0.72, -0.17 * (i + 1) + 0.02, cz1 + 0.15 + i * 0.28);
    b.add(box(1.35, 0.17, 0.02), DM.dado, -0.72, -0.17 * (i + 1) + 0.085, cz1 + i * 0.28 + 0.01);
    b.add(box(1.35, 0.04, 0.3), DM.floor, 0.72, 0.17 * (i + 1) + 0.02, cz1 + 0.15 + i * 0.28);
    b.add(box(1.35, 0.17, 0.02), DM.dado, 0.72, 0.17 * i + 0.085, cz1 + i * 0.28 + 0.01);
  }
  b.add(box(0.06, HH, 3.2), DM.wall, 0, HH / 2, cz1 + 1.6);    // dividing wall between down and up flights
  col.push([-0.05, cz1, 0.05, 5]);
  col.push([0.03, cz1 + 0.05, W / 2, 5]);                        // can't go up
  // handrail
  b.add(cyl(0.022, 0.022, 3.2, 6), DM.bunk, -1.34, 0.9 - 0.17 * (1.4 / 0.28), cz1 + 1.4, 0, Math.PI / 2 + 0.545, 0);
  for (let i = 0; i < 4; i++) { const zz = 0.2 + i * 0.8; b.add(cyl(0.013, 0.013, 0.9, 5), DM.bunk, -1.34, 0.45 - 0.17 * (zz / 0.28), cz1 + zz); }
  b.add(plane(0.84, 0.42), DM.safety, 0.9, 1.7, cz0 + 0.11, 0);
  fixtureSt(b, 0, -0.6, HH);
  for (const p of b.build()) sc.add(new THREE.Mesh(p.geo, p.mat));
  // the floor number painted on the wall
  ZONE.sign = new THREE.Mesh(plane(0.72, 0.48), new THREE.MeshLambertMaterial({ map: floorSignTex('2F') }));
  ZONE.sign.position.set(-1.39, 1.65, -0.6); ZONE.sign.rotation.y = Math.PI / 2; sc.add(ZONE.sign);
  // 1F: the way further down is bricked up and there is a door to the courtyard
  ZONE.door1F = new THREE.Group();
  { const wl = new Builder(); wallBox(wl, -W / 2, cz1 + 0.05, -0.05, cz1 + 0.25, 0, HH, null);
    wl.add(box(1.0, 2.1, 0.05), DM.door, -0.75, 1.05, cz1 + 0.02); wl.add(box(0.05, 0.3, 0.06), M.steel, -0.42, 1.0, cz1 - 0.02);
    wl.add(plane(0.84, 0.42), lam({ map: sloganTex('中　庭', '晚間活動　21:30 前回寢', '#1d3d8a') }), -0.75, 2.38, cz1 - 0.01, Math.PI);
    for (const p of wl.build()) ZONE.door1F.add(new THREE.Mesh(p.geo, p.mat)); }
  ZONE.door1F.visible = false; sc.add(ZONE.door1F);
  sc.add(new THREE.AmbientLight(0x9cc3cc, 0.3));
  ZONE.stLight = new THREE.PointLight(0xdcf5ff, 4.5, 9, 1.1); ZONE.stLight.position.set(0, HH - 0.3, -0.6); sc.add(ZONE.stLight);
  const low = new THREE.PointLight(0xbfe4ea, 2.6, 5, 1.2); low.position.set(-0.7, 0.4, cz1 + 1.6); sc.add(low);
  ZONE.stHit = (() => { const m = new THREE.Mesh(box(1.0, 2.1, 0.3), M.hit); m.position.set(-0.75, 1.05, cz1 - 0.1); m.userData = { type: 'courtDoor' }; sc.add(m); m.updateMatrixWorld(); return m; })();
  ZONE.stCz1 = cz1;
}
function fixtureSt(b, x, z, h) { b.add(box(1.0, 0.05, 0.12), M.batten, x, h - 0.04, z); b.add(cyl(0.02, 0.02, 0.9, 6), M.tube, x, h - 0.09, z, 0, 0, Math.PI / 2); }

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
  const sc = sceneCt, b = new Builder(), col = ZONE.ccol = [];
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
    const along = (t, y, out = 0) => { const c = Math.cos(f.ry), s2 = Math.sin(f.ry); return [f.cx + t * c + out * s2, y, f.cz - t * s2 + out * c]; };
    const [wx, , wz] = along(0, 0, -0.25);
    b.add(box(f.ry % Math.PI === 0 ? f.len + 0.6 : 0.5, H, f.ry % Math.PI === 0 ? 0.5 : f.len + 0.6, 3), DM.wall, wx, H / 2, wz);
    // ground-floor dado
    { const [dx, , dz] = along(0, 0, 0.01); b.add(plane(f.len, 1.1, 1.2), DM.dado, dx, 0.55, dz, f.ry); }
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
    for (const t of [0, -f.len / 2 + 6, f.len / 2 - 6]) { const [x, , z] = along(t, 0, 0.04); b.add(box(f.ry % Math.PI === 0 ? 1.0 : 0.06, 2.1, f.ry % Math.PI === 0 ? 0.06 : 1.0), DM.door, x, 1.05, z); }
  }
  col.push([-CT.hw - 1, -CT.hd - 1, CT.hw + 1, -CT.hd + 0.4], [-CT.hw - 1, CT.hd - 0.4, CT.hw + 1, CT.hd + 1], [-CT.hw - 1, -CT.hd, -CT.hw + 0.4, CT.hd], [CT.hw - 0.4, -CT.hd, CT.hw + 1, CT.hd]);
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
    const l = new THREE.PointLight(0xd0f2e4, 26, 30, 1.25); l.position.set(head.position.x, 6.8, head.position.z); sc.add(l);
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
  sc.add(new THREE.AmbientLight(0x8fa9b0, 0.22));
  ZONE.placedBall = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), DM.ball); ZONE.placedBall.position.set(-0.25, 0.12, 0); ZONE.placedBall.visible = false; sc.add(ZONE.placedBall);
  ZONE.ctHit = (() => { const m = new THREE.Mesh(box(1.4, 0.6, 1.8), M.hit); m.position.set(0, 0.3, 0); m.userData = { type: 'place' }; sc.add(m); m.updateMatrixWorld(); return m; })();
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
/* ---------- moving between zones ---------- */
function quickFade(cb, hold = 350) {
  ui.fade.style.transition = 'opacity .35s'; ui.fade.style.opacity = 1; G.busy = true;
  setTimeout(() => { cb(); setTimeout(() => { ui.fade.style.opacity = 0; G.busy = false; setTimeout(() => { ui.fade.style.transition = ''; }, 400); }, hold); }, 380);
}
function goStairs() {
  if (!ZONE.stBuilt) { buildStairs(); ZONE.stBuilt = true; }
  quickFade(() => {
    L2.zone = 'stairs'; ZONE.floor = 0; setFloor(0);
    sceneSt.add(camera); G.pos.set(-0.6, 0, -1.4); G.yaw = Math.PI; G.pitch = -0.12; G.vx = G.vz = 0;
    if (L2.audio) { setGain(L2.audio.radio, 0, 0.05); setGain(L2.audio.bus, 0, 0.05); }
    toastT = 0; ui.toast.style.opacity = 0;
    setObjective('往下走<small>樓梯間</small>');
  });
  for (let i = 0; i < 4; i++) noiseHit({ type: 'lowpass', f: 800, peak: 0.25, dec: 0.06, when: 0.1 + i * 0.18 });
}
function setFloor(i) {
  ZONE.floor = i; const t = FLOOR_LABELS[i];
  ZONE.sign.material.map = floorSignTex(t); ZONE.sign.material.needsUpdate = true;
  ZONE.door1F.visible = t === '1F' && i === FLOOR_LABELS.length - 1;
}
function descend() {
  // a flight down — but the landing looks the same, and the wall still says 2F
  for (let i = 0; i < 10; i++) sfx.step && setTimeout(() => sfx.step(), i * 140);
  quickFade(() => { setFloor(Math.min(ZONE.floor + 1, FLOOR_LABELS.length - 1)); G.pos.set(-0.6, 0, -1.4); G.yaw = Math.PI; G.vx = G.vz = 0; }, 900);
}
function goCourt(silent) {
  if (!ZONE.ctBuilt) { buildCourt(); ZONE.ctBuilt = true; }
  const doit = () => {
    toastT = 0; ui.toast.style.opacity = 0;
    L2.zone = 'court'; sceneCt.add(camera); G.pos.set(-CT.hw + 1.4, 0, 1.0); G.yaw = -Math.PI / 2 - 0.1; G.pitch = 0.04; G.vx = G.vz = 0;
    setObjective('中庭的籃球場<small>沒有人</small>'); ZONE.courtT = 0;
  };
  if (silent) doit(); else { sfx.creak(); quickFade(doit, 600); }
}

/* ---------- per-frame for the stairs and the court ---------- */
const rayZ = new THREE.Raycaster(); rayZ.far = 2.4;
function walkZone(dt, cols) {
  if (G.busy || L2.ended) { G.vx = G.vz = G.spd = 0; return; }
  fwd.set(-Math.sin(G.yaw), 0, -Math.cos(G.yaw)); right.set(Math.cos(G.yaw), 0, -Math.sin(G.yaw));
  let mx = 0, mz = 0, sp = (keys.ShiftLeft || keys.ShiftRight) ? 3.6 : 2.3;
  if (keys.KeyW || keys.ArrowUp) { mx += fwd.x; mz += fwd.z; }
  if (keys.KeyS || keys.ArrowDown) { mx -= fwd.x; mz -= fwd.z; }
  if (keys.KeyD || keys.ArrowRight) { mx += right.x; mz += right.z; }
  if (keys.KeyA || keys.ArrowLeft) { mx -= right.x; mz -= right.z; }
  let len = Math.hypot(mx, mz);
  if (len === 0 && joy.m > 0.08) { mx = fwd.x * -joy.y + right.x * joy.x; mz = fwd.z * -joy.y + right.z * joy.x; len = Math.hypot(mx, mz); sp = joy.m > 0.95 ? 3.6 : 2.4 * Math.min(1, joy.m / 0.9); }
  const tx = len > 0 ? mx / len * sp : 0, tz = len > 0 ? mz / len * sp : 0, ka = 1 - Math.exp(-dt * 9);
  G.vx = (G.vx || 0) + (tx - (G.vx || 0)) * ka; G.vz = (G.vz || 0) + (tz - (G.vz || 0)) * ka;
  const spd = Math.hypot(G.vx, G.vz); G.spd = spd;
  if (spd > 0.02) { G.pos.x += G.vx * dt; G.pos.z += G.vz * dt; G.bob += dt * spd * 2.6; G.stepT -= dt * spd; if (G.stepT <= 0) { G.stepT = 1.5; sfx.step(); } }
  for (let it = 0; it < 2; it++) for (const b of cols) {
    const cx = Math.max(b[0], Math.min(G.pos.x, b[2])), cz = Math.max(b[1], Math.min(G.pos.z, b[3]));
    const dx = G.pos.x - cx, dz = G.pos.z - cz, d2 = dx * dx + dz * dz;
    if (d2 < RADIUS * RADIUS && d2 > 1e-8) { const d = Math.sqrt(d2), push = RADIUS - d; G.pos.x += dx / d * push; G.pos.z += dz / d * push; }
  }
}
function updateZone(dt) {
  G.time += dt; L2.t += dt; preUpdate(dt);
  const st = L2.zone === 'stairs';
  walkZone(dt, st ? ZONE.col : ZONE.ccol);
  camera.position.set(G.pos.x, EYE + Math.sin(G.bob) * 0.03 * CFG.bob, G.pos.z);
  camera.rotation.set(G.pitch, G.yaw, 0); camera.updateMatrixWorld();
  if (L2.holding) L2.heldBall.position.y = -0.2 + Math.sin(L2.t * 2) * 0.005;
  let hitList = [];
  if (st) {
    // walking onto the stairs takes you down a floor (until 1F, where the stairs end at a door)
    const last = ZONE.floor === FLOOR_LABELS.length - 1;
    if (!last && !G.busy && G.pos.x < -0.1 && G.pos.z > ZONE.stCz1 + 0.25) descend();
    if (last && G.pos.z > ZONE.stCz1 - 0.15) G.pos.z = ZONE.stCz1 - 0.15;
    if (last) hitList = [ZONE.stHit];
    ZONE.stLight.intensity = 4.5 * (Math.random() < 0.015 ? 0.3 : 1);
    if (S.ctx && L2.audio) {   // the ball keeps bouncing somewhere below
      L2.dribbleT -= dt; if (L2.dribbleT <= 0) { L2.dribbleT = 0.62; sfx2.bounce({ vol: 0.12 + ZONE.floor * 0.07, pan: -0.2, bright: 0.35 + ZONE.floor * 0.15 }); }
    }
  } else {
    ZONE.courtT += dt;
    hitList = ZONE.placed ? [] : [ZONE.ctHit];
    for (const lp of ZONE.lamps) { const f = ZONE.flash ? 0.05 : (Math.random() < 0.004 ? 0.6 : 1); lp.l.intensity = 26 * f; lp.sp.material.opacity = f; }
    // the bouncing stops the moment you step onto the court
    const onCourt = Math.abs(G.pos.x) < 14 && Math.abs(G.pos.z) < 7.5;
    if (!onCourt && !ZONE.placed && S.ctx) { L2.dribbleT -= dt; if (L2.dribbleT <= 0) { L2.dribbleT = 0.62; sfx2.bounce(spatial(12.5, 0)); } }
    if (onCourt && !ZONE.stepped) { ZONE.stepped = true; setObjective('中圈裡，三雙球鞋<small>排得整整齊齊</small>'); }
  }
  // prompt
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
  if (t === 'courtDoor') goCourt(false);
  else if (t === 'place' && !ZONE.placed) placeBall();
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
