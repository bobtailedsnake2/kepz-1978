'use strict';
/* =========================================================
   SPECIAL LEVEL (birthday build only): on the second pick-up, the courtyard is gone —
   a snowy European Christmas market at night, nobody about, two friends behind a stall.
   Everything personal (faces, names, card texts) comes from window.KEPZ_BDAY, which only
   the birthday build carries; the normal game never reaches this code.
   ========================================================= */
const BD = (typeof window !== 'undefined' && window.KEPZ_BDAY) || null;
const MK = { built: false, t: 0, chars: [], cards: [], targets: [], cur: null, card: null, read: {}, md0: false, waved: false, sawStall: false, snow: null, mus: null };
let sceneM = null;
const MK_LANE = 2.85, MK_ZMIN = -42.5, MK_ZMAX = 3.6, MK_TREE = new THREE.Vector3(0, 0, -45.2);
const MK_SPECIAL = { side: 1, z: -13.8 };   // the stall: right-hand side, the fourth one along

/* ---------- textures ---------- */
function mkTextures() {
  const T = {};
  T.cobble = makeTex(64, 64, (g) => {
    g.fillStyle = '#2a2826'; g.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 8) for (let x = (y / 8) % 2 ? -5 : 0; x < 64; x += 11) {
      const c = 70 + ((x * 7 + y * 13) % 23); g.fillStyle = `rgb(${c},${c - 4},${c - 10})`; g.fillRect(x + 1, y + 1, 9, 6);
    }
    g.fillStyle = 'rgba(235,240,250,.75)'; for (let i = 0; i < 120; i++) { const x = (i * 37) % 64, y = (i * 53 + (i % 7) * 5) % 64; g.fillRect(x, y, 2 + (i % 3), 1 + (i % 2)); }
    grain(g, 64, 64, 10);
  });
  T.snow = makeTex(32, 32, (g) => { g.fillStyle = '#e8edf4'; g.fillRect(0, 0, 32, 32); speckle(g, 32, 32, 60, ['#ffffff', '#d4dbe6'], 0.6, 1.5); });
  T.logs = makeTex(64, 64, (g) => {
    for (let y = 0; y < 64; y += 8) { g.fillStyle = y % 16 ? '#7a4e2a' : '#6c4423'; g.fillRect(0, y, 64, 8); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y + 7, 64, 1); g.fillStyle = 'rgba(255,220,170,.12)'; g.fillRect(0, y + 1, 64, 1); }
    grain(g, 64, 64, 16);
  });
  T.board = makeTex(64, 64, (g) => { g.fillStyle = '#5a3a20'; g.fillRect(0, 0, 64, 64); for (let x = 0; x < 64; x += 16) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x, 0, 1, 64); } grain(g, 64, 64, 14); });
  T.shingle = makeTex(64, 64, (g) => { g.fillStyle = '#3a2a22'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 6) for (let x = (y / 6) % 2 ? 4 : 0; x < 64; x += 8) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y, 1, 6); g.fillRect(x, y + 5, 8, 1); } grain(g, 64, 64, 10); });
  T.glow = makeTex(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,240,200,.9)'); r.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); }, false);
  T.flake = makeTex(16, 16, (g) => { const r = g.createRadialGradient(8, 8, 0, 8, 8, 8); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 16, 16); }, false);
  // half-timbered house fronts; the windows are lit (emissive map)
  T.house = makeTex(128, 128, (g) => {
    g.fillStyle = '#d9cdb2'; g.fillRect(0, 0, 128, 128); grain(g, 128, 128, 14);
    g.fillStyle = '#4a3020'; for (const x of [0, 42, 84, 124]) g.fillRect(x, 0, 4, 128); for (const y of [0, 60, 124]) g.fillRect(0, y, 128, 4);
    g.strokeStyle = '#4a3020'; g.lineWidth = 3; for (const [x, y] of [[4, 64], [46, 64], [88, 64]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 38, y + 58); g.stroke(); }
    g.fillStyle = '#2a2a30'; for (const x of [12, 54, 96]) for (const y of [16, 80]) g.fillRect(x, y, 20, 26);
  });
  T.houseE = makeTex(128, 128, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
    let k = 0; for (const x of [12, 54, 96]) for (const y of [16, 80]) { if ((k++ * 5) % 7 < 4) { g.fillStyle = '#ffb860'; g.fillRect(x + 1, y + 1, 18, 24); g.fillStyle = '#3a2410'; g.fillRect(x + 9, y, 2, 26); g.fillRect(x, y + 12, 20, 2); } }
  });
  T.house2 = makeTex(128, 128, (g) => { g.fillStyle = '#b9897a'; g.fillRect(0, 0, 128, 128); grain(g, 128, 128, 14); g.fillStyle = '#2a2a30'; for (const x of [14, 56, 98]) for (const y of [14, 54, 94]) g.fillRect(x, y, 18, 26); g.fillStyle = '#e8e0d0'; for (const x of [12, 54, 96]) for (const y of [40, 80, 120]) g.fillRect(x, y, 22, 3); });
  T.house2E = makeTex(128, 128, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); let k = 0; for (const x of [14, 56, 98]) for (const y of [14, 54, 94]) { if ((k++ * 3) % 5 < 2) { g.fillStyle = '#ffc070'; g.fillRect(x + 1, y + 1, 16, 24); } } });
  T.heart = makeTex(32, 32, (g) => { g.fillStyle = '#8a4a22'; g.fillRect(0, 0, 32, 32); g.strokeStyle = '#f4eee0'; g.lineWidth = 2; g.beginPath(); for (let a = 0; a < 6.3; a += 0.5) { const x = 16 + Math.cos(a) * 10, y = 15 + Math.sin(a * 2) * 4; a ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.fillStyle = '#d23a3a'; g.fillRect(13, 12, 6, 6); });
  return T;
}
function mkSign(text, sub, accent = '#f2d27a') {
  return textTex(256, 64, (g) => {
    g.fillStyle = '#3e2614'; g.fillRect(0, 0, 256, 64); g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 256, 1);
    g.strokeStyle = accent; g.lineWidth = 3; g.strokeRect(5, 5, 246, 54);
    g.fillStyle = accent; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `bold ${sub ? 24 : 30}px "Noto Serif TC","PingFang TC","Microsoft JhengHei",serif`; g.fillText(text, 128, sub ? 25 : 33);
    if (sub) { g.font = '15px Georgia,serif'; g.fillStyle = '#e9dcc0'; g.fillText(sub, 128, 49); }
  });
}

/* ---------- the market ---------- */
function buildMarket() {
  MK.built = true;
  sceneM = new THREE.Scene(); sceneM.background = new THREE.Color(0x0a0e1a); sceneM.fog = new THREE.Fog(0x0a0e1a, 9, 46);
  const T = mkTextures();
  const Mm = {
    cobble: lam({ map: T.cobble }), snow: lam({ map: T.snow }), logs: lam({ map: T.logs }), board: lam({ map: T.board }), shingle: lam({ map: T.shingle }),
    dark: lam({ color: 0x2a1c12 }), red: lam({ color: 0xa8201c }), white: lam({ color: 0xeeeae2 }), green: lam({ color: 0x1f5a34 }), gold: lam({ color: 0xc9a14a, emissive: 0x3a2808 }),
    brown: lam({ color: 0x6e3f1c }), tan: lam({ color: 0xa8743e }), leather: lam({ color: 0x7a4426 }), leather2: lam({ color: 0x3e2418 }), cream: lam({ color: 0xd9c9a2 }),
    wine: lam({ color: 0x5a0e12 }), steel: lam({ color: 0x6a6e72 }), pot: lam({ color: 0x2e2a28 }), bread: lam({ color: 0xb88440 }), sausage: lam({ color: 0x7a3418 }),
    heart: lam({ map: T.heart }), blue: lam({ color: 0x2a4a9a }), pink: lam({ color: 0xc85a7a }), yellow: lam({ color: 0xd8b840 }), purple: lam({ color: 0x5a3a8a },),
    inner: new THREE.MeshBasicMaterial({ color: 0x6a3c18 }), flame: new THREE.MeshBasicMaterial({ color: 0xffd070 }), bulbM: new THREE.MeshBasicMaterial({ color: 0xffe0a0 }),
    house: lam({ map: T.house, emissiveMap: T.houseE, emissive: 0xffffff, emissiveIntensity: 0.85 }), house2: lam({ map: T.house2, emissiveMap: T.house2E, emissive: 0xffffff, emissiveIntensity: 0.85 }),
    tree: lam({ color: 0x1c4a2a }), tree2: lam({ color: 0x26603a }), star: new THREE.MeshBasicMaterial({ color: 0xffd860 }),
  };
  MK.M = Mm;
  const b = new Builder();
  // ground: cobbles with snow in the cracks; snow banks along the house fronts
  const gp = plane(40, 64, 2.2); b.add(gp, Mm.cobble, 0, 0, -20, 0, -Math.PI / 2);
  for (const sx of [-1, 1]) b.add(box(2.6, 0.12, 60), Mm.snow, sx * 7.4, 0.06, -20);
  const bulbs = [], warm = [], flames = [];
  const stallKinds = {
    '-1': [['熱紅酒', 'Glühwein', 'wine'], ['烤香腸', 'Bratwurst', 'sausage'], ['薑餅', 'Lebkuchen', 'heart'], ['烤栗子', 'Heiße Maroni', 'maroni'], ['手工蠟燭', 'Kerzen', 'candle'], ['熱紅酒', 'Glühwein', 'wine'], ['椒鹽捲餅', 'Brezeln', 'brezel'], ['聖誕飾品', 'Christbaumschmuck', 'bauble'], ['薑餅', 'Lebkuchen', 'heart'], ['烤香腸', 'Bratwurst', 'sausage']],
    '1': [['聖誕飾品', 'Christbaumschmuck', 'bauble'], ['熱可可', 'Heiße Schokolade', 'cocoa'], ['木製玩具', 'Holzspielzeug', 'toys'], ['小水皮行整合', '', 'leather'], ['毛帽手套', 'Strickwaren', 'knit'], ['手工蠟燭', 'Kerzen', 'candle'], ['烤栗子', 'Heiße Maroni', 'maroni'], ['熱可可', 'Heiße Schokolade', 'cocoa'], ['木製玩具', 'Holzspielzeug', 'toys'], ['椒鹽捲餅', 'Brezeln', 'brezel']],
  };
  const signMats = new Map(), breakList = []; MK.stalls = [];
  for (const side of [-1, 1]) {
    stallKinds[side].forEach(([name, de, kind], i) => {
      const z = -3 - i * 3.6, x = side * 4.3, ry = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      const special = side === MK_SPECIAL.side && Math.abs(z - MK_SPECIAL.z) < 0.1;
      const key = name + de; if (!signMats.has(key)) { const tx = mkSign(name, de, special ? '#ffe9a0' : '#f2d27a'); signMats.set(key, lam({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: special ? 0.7 : 0.4 })); }
      const parts = stallParts(Mm, kind, signMats.get(key), special);
      b.addModel(parts.list, x, 0, z, ry);
      const c = Math.cos(ry), s = Math.sin(ry), W = (lx, ly, lz) => new THREE.Vector3(x + lx * c + lz * s, ly, z - lx * s + lz * c);
      for (const p of parts.bulbs) bulbs.push(W(...p));
      for (const p of parts.flames) flames.push(W(...p));
      warm.push(W(0, 2.0, 0.2));
      if (special) MK.stall = { x, z, ry, W, c, s };
      MK.stalls.push({ x, z, c, s, side, boxes: parts.boxes });
      const SM = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1));
      for (const br of parts.breaks) breakList.push({ br, SM, W });
    });
  }
  // the houses behind the stalls, and across both ends of the street
  let k = 0;
  for (const side of [-1, 1]) for (let z = 4; z > -52; z -= 6.2) {
    const h = 7 + ((k * 7) % 4), w = 6, m = (k++ % 3) ? Mm.house : Mm.house2, x = side * 9.6, ry = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    b.add(box(w, h, 3), m, x, h / 2, z, ry);
    const ridge = new THREE.Shape([new THREE.Vector2(-3.1, 0), new THREE.Vector2(3.1, 0), new THREE.Vector2(0, 2.6)]);
    b.add(new THREE.ExtrudeGeometry(ridge, { depth: 3.2, bevelEnabled: false }), Mm.shingle, x, h, z, ry - Math.PI / 2 * 0 + (side < 0 ? 0 : 0), 0, 0);
    b.add(box(0.5, 0.15, 6.2), Mm.snow, x - side * 1.0, h + 1.7, z, 0, 0, side * 0.7);
  }
  for (const zEnd of [7.2, -54]) for (let x = -9; x <= 9; x += 6) { const h = 8 + ((k++ * 5) % 3); b.add(box(6, h, 3), (k % 2) ? Mm.house : Mm.house2, x, h / 2, zEnd, zEnd > 0 ? Math.PI : 0); }
  // the tree at the far end
  const TR = MK_TREE;
  b.add(cyl(0.18, 0.24, 1.2, 6), Mm.brown, TR.x, 0.6, TR.z);
  [[2.2, 2.6, 1.4], [1.8, 2.4, 2.9], [1.35, 2.2, 4.3], [0.9, 2.0, 5.6], [0.5, 1.6, 6.7]].forEach(([r, h, y], i) => b.add(new THREE.ConeGeometry(r, h, 9), i % 2 ? Mm.tree2 : Mm.tree, TR.x, y, TR.z));
  const starS = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.16 : 0.38; i ? starS.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starS.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  b.add(new THREE.ShapeGeometry(starS), Mm.star, TR.x, 7.75, TR.z + 0.05); b.add(new THREE.ShapeGeometry(starS), Mm.star, TR.x, 7.75, TR.z - 0.05, Math.PI);
  for (const [dx, dz, w, h, m] of [[-1.1, 1.3, 0.45, 0.35, Mm.red], [0.9, 1.5, 0.5, 0.4, Mm.green], [0.2, 1.9, 0.35, 0.3, Mm.gold], [-0.4, 1.8, 0.3, 0.25, Mm.blue]]) { b.add(box(w, h, w), m, TR.x + dx, h / 2, TR.z + dz, dx); b.add(box(w + 0.01, h + 0.01, 0.05), Mm.white, TR.x + dx, h / 2, TR.z + dz, dx); }
  const treeBulbs = [];
  for (let i = 0; i < 120; i++) { const t = i / 120, y = 0.9 + t * 6.1, r = (1 - t) * 2.05 + 0.12, a = i * 2.39; treeBulbs.push(new THREE.Vector3(TR.x + Math.cos(a) * r, y, TR.z + Math.sin(a) * r)); }
  for (const part of b.build()) sceneM.add(new THREE.Mesh(part.geo, part.mat));

  // strings of lights zig-zagging over the street
  for (let z = -1.5; z > -42; z -= 3.6) {
    const a = new THREE.Vector3(-3.1, 3.5, z), c = new THREE.Vector3(3.1, 3.5, z - 1.8);
    for (let t = 0; t <= 1.0001; t += 1 / 22) { const p = a.clone().lerp(c, t); p.y -= Math.sin(t * Math.PI) * 0.55; bulbs.push(p); }
  }
  const pts = (list, col, size) => {
    const g = new THREE.BufferGeometry().setFromPoints(list);
    const m = new THREE.PointsMaterial({ map: T.glow, color: col, size, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
    const p = new THREE.Points(g, m); sceneM.add(p); return p;
  };
  pts(bulbs, 0xffd890, 0.13);
  const tb = new THREE.BufferGeometry().setFromPoints(treeBulbs), cols = [];
  treeBulbs.forEach((_, i) => { const c = new THREE.Color([0xff4040, 0xffd060, 0x60a0ff, 0xffffff, 0x60ff90][i % 5]); cols.push(c.r, c.g, c.b); });
  tb.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  MK.treeLights = new THREE.Points(tb, new THREE.PointsMaterial({ map: T.glow, size: 0.3, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sceneM.add(MK.treeLights);
  // the breakable goods: one instanced mesh per kind of thing; a smashed one is just scaled to nothing
  const groups = new Map(); MK.breaks = [];
  for (const { br, SM, W } of breakList) {
    const LM = new THREE.Matrix4().compose(new THREE.Vector3(br.x, br.y, br.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(br.rx, br.ry, br.rz, 'YXZ')), new THREE.Vector3(br.sx, br.sy, br.sz));
    const WM = SM.clone().multiply(LM), key = br.geo.uuid + br.mat.uuid;
    if (!groups.has(key)) groups.set(key, { geo: br.geo, mat: br.mat, items: [] });
    let flameIdx = null, flameP = null; if (br.flame) { flameIdx = flames.length; flameP = W(...br.flame); flames.push(flameP.clone()); }
    const bs = br.geo.boundingSphere, c = bs.center.clone().applyMatrix4(WM), r = Math.max(0.05, bs.radius * Math.max(br.sx, br.sy, br.sz));
    groups.get(key).items.push({ WM, c, r, kind: br.kind, col: br.col != null ? br.col : br.mat.color.getHex(), flameIdx, flameP });
  }
  for (const g of groups.values()) {
    const im = new THREE.InstancedMesh(g.geo, g.mat, g.items.length); im.frustumCulled = false;
    g.items.forEach((it, i) => { im.setMatrixAt(i, it.WM); MK.breaks.push(Object.assign(it, { mesh: im, idx: i, alive: true })); });
    im.instanceMatrix.needsUpdate = true; sceneM.add(im);
  }
  MK.flamePts = pts(flames, 0xffb040, 0.16);
  buildDebris();
  const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xffe090, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); starGlow.scale.set(2.2, 2.2, 1); starGlow.position.set(TR.x, 7.75, TR.z); sceneM.add(starGlow);

  // light: a cold night, warm lamps down the street, one brighter light in their stall
  sceneM.add(new THREE.HemisphereLight(0x2a3a60, 0x2a1a10, 0.75));
  sceneM.add(new THREE.AmbientLight(0x3a2c24, 0.5));
  const moon = new THREE.DirectionalLight(0x8090c0, 0.35); moon.position.set(-6, 12, 4); sceneM.add(moon);
  MK.lamps = [];
  for (const z of [-2, -9.6, -24, -31.5, -39]) { const l = new THREE.PointLight(0xffb468, 1.6, 11, 1.2); l.position.set(0, 3.1, z); sceneM.add(l); MK.lamps.push(l); }
  const st = MK.stall, sl = new THREE.PointLight(0xffd6a0, 2.4, 7, 1.1); sl.position.copy(st.W(0, 2.1, 0.6)); sceneM.add(sl);
  const tl = new THREE.PointLight(0xffb070, 1.8, 12, 1.2); tl.position.set(TR.x, 3.5, TR.z + 2.6); sceneM.add(tl);
  const sl2 = new THREE.PointLight(0xffc888, 1.3, 9, 1.2); sl2.position.copy(st.W(0, 2.6, 2.6)); sceneM.add(sl2);

  buildSnow(T);
  buildFriends();
}

// one stall, in its own frame: front (counter, lane side) towards +z
function stallParts(Mm, kind, signM, special) {
  const L = [], bulbs = [], flames = [];
  const A = (geo, mat, x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => L.push([geo, mat, x, y, z, ry, rx, rz, sx, sy, sz]);
  A(box(3.0, 2.3, 0.1), Mm.logs, 0, 1.15, -1.1);
  for (const sx of [-1, 1]) A(box(0.1, 2.3, 2.2), Mm.logs, sx * 1.5, 1.15, 0);
  A(plane(2.86, 1.5), Mm.inner, 0, 1.55, -1.04);   // the warm light inside
  A(box(3.0, 1.0, 0.45), Mm.logs, 0, 0.5, 0.88); A(box(3.12, 0.06, 0.6), Mm.board, 0, 1.03, 0.85);
  for (const sx of [-1, 1]) A(box(0.13, 2.5, 0.13), Mm.board, sx * 1.48, 1.25, 1.1);
  A(box(3.1, 0.08, 0.9), Mm.board, 0, 2.38, 1.45, 0, -0.32);
  // gabled roof, ridge running front-to-back, snow on top
  for (const sx of [-1, 1]) { A(box(1.85, 0.08, 3.2), Mm.shingle, sx * 0.82, 2.82, 0.25, 0, 0, -sx * 0.55); A(box(1.6, 0.1, 3.1), Mm.snow, sx * 0.78, 2.92, 0.25, 0, 0, -sx * 0.55); }
  const gab = new THREE.Shape([new THREE.Vector2(-1.55, 0), new THREE.Vector2(1.55, 0), new THREE.Vector2(0, 0.95)]);
  A(new THREE.ShapeGeometry(gab), Mm.board, 0, 2.32, 1.12);
  A(plane(special ? 2.5 : 2.1, special ? 0.62 : 0.5), signM, 0, special ? 2.78 : 2.72, 1.93);
  for (const sx of [-1, 1]) A(box(0.02, 0.3, 0.02), Mm.dark, sx * 0.9, 2.62, 1.92);
  // little bulbs along both eaves
  for (let t = 0; t <= 1.0001; t += 1 / 9) for (const sx of [-1, 1]) bulbs.push([sx * (1.62 - t * 1.6), 2.3 + t * 0.95, 1.2]);
  // goods: most of them are separate, breakable pieces (Bk) — the ball can smash them
  const boxes = [[0, 1.15, -1.1, 1.5, 1.15, 0.05], [-1.5, 1.15, 0, 0.05, 1.15, 1.1], [1.5, 1.15, 0, 0.05, 1.15, 1.1], [0, 0.53, 0.855, 1.56, 0.53, 0.3], [0, 2.68, 0.25, 1.65, 0.3, 1.6], [0, 2.38, 1.45, 1.55, 0.05, 0.45]];
  const BR = [];
  const Bk = (key, gf, mat, x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1, kind = 'glass', col = null, flame = null) => BR.push({ geo: memoGeo(key, gf), mat, x, y, z, ry, rx, rz, sx, sy, sz, kind, col, flame });
  const onCounter = (fn, n, x0 = -1.2, x1 = 1.2) => { for (let i = 0; i < n; i++) fn(x0 + (x1 - x0) * (n > 1 ? i / (n - 1) : 0.5), i); };
  const shelf = () => { A(box(2.7, 0.05, 0.35), Mm.board, 0, 1.45, -0.85); A(box(2.7, 0.05, 0.35), Mm.board, 0, 1.95, -0.85); boxes.push([0, 1.45, -0.85, 1.35, 0.025, 0.175], [0, 1.95, -0.85, 1.35, 0.025, 0.175]); };
  const cols = [Mm.red, Mm.gold, Mm.green, Mm.blue, Mm.white, Mm.pink, Mm.purple];
  if (kind === 'wine' || kind === 'cocoa') {
    const liquid = kind === 'wine' ? Mm.wine : Mm.brown;
    A(cyl(0.26, 0.23, 0.38, 10), Mm.pot, -0.75, 1.25, 0.6); A(cyl(0.24, 0.24, 0.02, 10), liquid, -0.75, 1.44, 0.6); boxes.push([-0.75, 1.25, 0.6, 0.26, 0.19, 0.26]);
    onCounter((x, i) => Bk('mug', () => cyl(0.045, 0.04, 0.1, 7), i % 2 ? Mm.white : Mm.red, x, 1.11, 0.98), 7, -0.25, 1.25);
    shelf(); onCounter((x) => Bk('bottle', () => cyl(0.035, 0.035, 0.28, 6), kind === 'wine' ? Mm.wine : Mm.cream, x, 1.61, -0.85), 9);
  } else if (kind === 'sausage') {
    A(box(1.5, 0.14, 0.5), Mm.pot, -0.2, 1.12, 0.75); A(box(1.4, 0.02, 0.42), Mm.steel, -0.2, 1.2, 0.75); boxes.push([-0.2, 1.13, 0.75, 0.75, 0.08, 0.25]);
    for (let r = 0; r < 3; r++) onCounter((x) => Bk('saus', () => cyl(0.028, 0.028, 0.2, 6), Mm.sausage, x, 1.23, 0.62 + r * 0.12, 0, 0, Math.PI / 2, 1, 1, 1, 'soft'), 6, -0.85, 0.45);
    onCounter((x) => Bk('roll', () => box(0.16, 0.07, 0.08), Mm.bread, x, 1.09, 1.0, 0, 0, 0, 1, 1, 1, 'soft'), 5, 0.75, 1.3);
  } else if (kind === 'heart') {
    A(box(2.8, 0.04, 0.04), Mm.board, 0, 2.15, 1.05);
    for (let i = 0; i < 9; i++) { const x = -1.2 + i * 0.3, y = 1.55 + (i % 2) * 0.16; A(cyl(0.004, 0.004, 2.15 - y - 0.12, 3), Mm.white, x, (2.15 + y + 0.12) / 2, 1.05); Bk('heart', heartGeo, Mm.heart, x, y, 1.06, 0, 0, 0, 0.26, 0.26, 1, 'soft', 0x8a4a22); }
    onCounter((x) => Bk('heart', heartGeo, Mm.heart, x, 1.07, 0.85, 0, -Math.PI / 2, 0, 0.18, 0.18, 1, 'soft', 0x8a4a22), 6);
  } else if (kind === 'maroni') {
    A(cyl(0.3, 0.3, 0.8, 10), Mm.pot, -0.4, 1.35, 0.6, 0, 0, Math.PI / 2); A(cyl(0.05, 0.05, 0.9, 6), Mm.pot, -0.4, 1.9, 0.4); boxes.push([-0.4, 1.35, 0.6, 0.4, 0.3, 0.3]);
    onCounter((x) => Bk('cone', () => new THREE.ConeGeometry(0.06, 0.18, 7), Mm.cream, x, 1.15, 0.98, 0, Math.PI, 0, 1, 1, 1, 'soft'), 5, 0.3, 1.25);
  } else if (kind === 'candle') {
    shelf();
    for (const [y, z] of [[1.06, 0.88], [1.48, -0.85], [1.98, -0.85]]) onCounter((x, i) => { const h = 0.12 + (i * 37 % 5) * 0.04; Bk('candle', () => cyl(0.04, 0.04, 1, 7), [Mm.red, Mm.white, Mm.cream, Mm.green][i % 4], x, y + h / 2, z, 0, 0, 0, 1, h, 1, 'soft', null, [x, y + h + 0.04, z]); }, 8);
  } else if (kind === 'bauble' || kind === 'toys' || kind === 'knit') {
    A(box(2.8, 0.04, 0.04), Mm.board, 0, 2.15, 1.05);
    for (let i = 0; i < 11; i++) {
      const x = -1.3 + i * 0.26, y = 1.5 + ((i * 3) % 4) * 0.1;
      A(cyl(0.004, 0.004, 2.15 - y, 3), Mm.white, x, (2.15 + y) / 2, 1.05);
      if (kind === 'bauble') Bk('bauble', () => new THREE.SphereGeometry(0.07, 8, 6), cols[i % cols.length], x, y - 0.06, 1.05);
      else if (kind === 'toys') Bk('toy', () => box(0.12, 0.14, 0.04), [Mm.red, Mm.tan, Mm.green][i % 3], x, y - 0.08, 1.05, 0, 0, Math.PI / 4, 1, 1, 1, 'wood');
      else Bk('hat', () => new THREE.SphereGeometry(0.09, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), cols[i % cols.length], x, y - 0.1, 1.05, 0, Math.PI, 0, 1, 1, 1, 'soft');
    }
    shelf();
    if (kind === 'toys') onCounter((x, i) => { Bk('toyh', () => box(0.16, 0.14, 0.14), [Mm.tan, Mm.red, Mm.green][i % 3], x, 1.13, 0.85, 0, 0, 0, 1, 1, 1, 'wood'); Bk('toyr', () => new THREE.ConeGeometry(0.12, 0.12, 4), Mm.red, x, 1.26, 0.85, Math.PI / 4, 0, 0, 1, 1, 1, 'wood'); }, 6);
    else onCounter((x, i) => Bk('ball6', () => new THREE.SphereGeometry(0.06, 8, 6), cols[(i + 2) % cols.length], x, 1.1, 0.9), 9);
    onCounter((x, i) => Bk('gift', () => box(0.18, 0.18, 0.18), cols[i % cols.length], x, 1.57, -0.85, 0, 0, 0, 1, 1, 1, 'soft'), 7);
  } else if (kind === 'brezel') {
    A(cyl(0.02, 0.02, 1.2, 5), Mm.board, -0.9, 1.6, 0.85);
    for (let i = 0; i < 5; i++) Bk('brezel', () => new THREE.TorusGeometry(0.08, 0.025, 5, 10), Mm.bread, -0.9 + (i % 2 ? 0.07 : -0.07), 1.3 + i * 0.15, 0.85, Math.PI / 2 * (i % 2), 0, 0, 1, 1, 1, 'soft');
    onCounter((x) => Bk('brezel', () => new THREE.TorusGeometry(0.08, 0.025, 5, 10), Mm.bread, x, 1.08, 0.88, 0, Math.PI / 2, 0, 1, 1, 1, 'soft'), 6, -0.4, 1.25);
  } else if (kind === 'leather') {   // 小水皮行: bags, wallets and belts — and a gap in the middle of the counter for the cards
    shelf();
    onCounter((x, i) => { const w = 0.3 + (i % 2) * 0.08; Bk('bag', () => box(1, 0.24, 0.1), [Mm.leather, Mm.tan, Mm.leather2][i % 3], x, 1.6, -0.85, 0, 0, 0, w, 1, 1, 'soft'); Bk('handle', () => new THREE.TorusGeometry(0.07, 0.012, 4, 10, Math.PI), Mm.leather2, x, 1.72, -0.85, 0, 0, 0, 1, 1, 1, 'soft'); }, 6);
    onCounter((x, i) => Bk('wallet', () => box(0.14, 0.03, 0.1), [Mm.leather2, Mm.tan, Mm.leather][i % 3], x, 2.0, -0.85, 0, 0, 0, 1, 1, 1, 'soft'), 9);
    for (const x0 of [-1.25, 1.25]) for (let i = 0; i < 3; i++) Bk('wallet2', () => box(0.13, 0.025, 0.09), [Mm.tan, Mm.leather2, Mm.leather][i], x0 + (i - 1) * 0.15 * (x0 < 0 ? 1 : -1), 1.075, 0.82, 0, 0, 0, 1, 1, 1, 'soft');
    A(box(2.8, 0.04, 0.04), Mm.board, 0, 2.15, 1.05);
    for (let i = 0; i < 7; i++) { const x = -1.2 + i * 0.4; Bk('belt', () => box(0.035, 0.5, 0.01), [Mm.leather, Mm.leather2, Mm.tan][i % 3], x, 1.88, 1.05, 0, 0, 0, 1, 1, 1, 'soft'); A(box(0.05, 0.04, 0.012), Mm.gold, x, 1.64, 1.05); }
  }
  return { list: L, bulbs, flames, boxes, breaks: BR };
}
const _mkGeo = new Map();
function memoGeo(k, f) { if (!_mkGeo.has(k)) { const g = f(); g.computeBoundingSphere(); _mkGeo.set(k, g); } return _mkGeo.get(k); }
let _heartG = null;
function heartGeo() {
  if (_heartG) return _heartG;
  const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(0.6, 0, 0.55, 0.55, 0, 0.3); s.bezierCurveTo(-0.55, 0.55, -0.6, 0, 0, -0.5);
  _heartG = new THREE.ShapeGeometry(s, 6); const uv = _heartG.attributes.uv, p = _heartG.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) + 0.5, p.getY(i) + 0.5);
  return _heartG;
}

/* ---------- snow ---------- */
function buildSnow(T) {
  const N = 1400, pos = new Float32Array(N * 3), ph = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 26; pos[i * 3 + 1] = Math.random() * 12; pos[i * 3 + 2] = (Math.random() - 0.5) * 26; ph[i] = Math.random() * 6.28; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: T.flake, color: 0xf4f6ff, size: 0.07, sizeAttenuation: true, transparent: true, depthWrite: false, fog: true }));
  p.frustumCulled = false; sceneM.add(p); MK.snow = { p, pos, ph, N };
}
function stepSnow(dt) {
  const S_ = MK.snow, cx = G.pos.x, cz = G.pos.z, t = MK.t;
  for (let i = 0; i < S_.N; i++) {
    const k = i * 3; let x = S_.pos[k], y = S_.pos[k + 1], z = S_.pos[k + 2];
    y -= (0.55 + (i % 5) * 0.1) * dt; x += Math.sin(t * 0.7 + S_.ph[i]) * 0.25 * dt; z += Math.cos(t * 0.5 + S_.ph[i]) * 0.12 * dt;
    if (y < 0) y += 12;
    if (x - cx > 13) x -= 26; else if (x - cx < -13) x += 26;
    if (z - cz > 13) z -= 26; else if (z - cz < -13) z += 26;
    S_.pos[k] = x; S_.pos[k + 1] = y; S_.pos[k + 2] = z;
  }
  S_.p.geometry.attributes.position.needsUpdate = true;
}

/* ---------- the two of them: early-2000s low-poly, faces from their photos ---------- */
const FRIEND_DEFS = [
  { key: 'bo', name: '小波', lx: -0.62, height: 1.78, hairCap: [1.1, 1.06, 1.1], hairTheta: 1.75, glasses: 0x3a3a3e, droop: 1, coat: 0xae1f1c },
  { key: 'cpc', name: 'CPC', lx: 0.62, height: 1.72, hairCap: [1.05, 1.03, 1.06], hairTheta: 1.6, glasses: 0xcdb47c, droop: -1, coat: 0xb8231e, spikes: true },
];
function buildFriends() {
  const st = MK.stall;
  const defs = FRIEND_DEFS;
  void [
    { key: 'bo', name: '小波', lx: -0.62, height: 1.78, hairCap: [1.1, 1.06, 1.1], hairTheta: 1.75, glasses: 0x3a3a3e, droop: 1, coat: 0xae1f1c },
    { key: 'cpc', name: 'CPC', lx: 0.62, height: 1.72, hairCap: [1.05, 1.03, 1.06], hairTheta: 1.6, glasses: 0xcdb47c, droop: -1, coat: 0xb8231e, spikes: true },
  ];
  for (const d of defs) {
    const C = makeFriend(d); C.def = d;
    C.g.position.copy(st.W(d.lx, 0, 0.28)); C.g.rotation.y = st.ry; sceneM.add(C.g); C.home = C.g.position.clone(); C.homeRy = st.ry; C.mode = 'home';
    // their card: on the counter in front of them, hidden until they put it down
    const card = new THREE.Mesh(box(0.17, 0.006, 0.23), [MK.M.white, MK.M.white, cardTex(d), MK.M.white, MK.M.white, MK.M.white]);
    card.position.copy(st.W(d.lx * 0.85, 1.066, 0.82)); card.rotation.y = st.ry + (d.lx < 0 ? 0.15 : -0.12); card.visible = false; sceneM.add(card);
    C.card = card; MK.chars.push(C);
  }
}
function cardTex(d) {
  const t = textTex(68, 92, (g) => {
    g.fillStyle = d.key === 'bo' ? '#1f5a34' : '#a8201c'; g.fillRect(0, 0, 68, 92);
    g.strokeStyle = '#e8c870'; g.lineWidth = 2; g.strokeRect(4, 4, 60, 84);
    g.fillStyle = '#f4ecd8'; g.textAlign = 'center'; g.font = 'bold 10px Georgia,serif'; g.fillText('Happy', 34, 34); g.fillText('Birthday', 34, 47);
    g.font = 'bold 12px "Noto Serif TC","PingFang TC",serif'; g.fillStyle = '#ffe9a0'; g.fillText((BD && BD.name) || '', 34, 68);
  });
  return lam({ map: t, emissive: 0x222222 });
}
function makeFriend(d) {
  const g = new THREE.Group(), S = d.height / 1.75;
  const skin = lam({ color: (BD && BD.skin && BD.skin[d.key]) || 0xc19a7e }), coat = lam({ color: d.coat }), fur = lam({ color: 0xf2efe8 }), black = lam({ color: 0x18181a }), hairM = lam({ color: (BD && BD.hair && BD.hair[d.key]) || 0x151515 });
  const body = new THREE.Group(); body.scale.setScalar(S); g.add(body);
  // legs and boots
  for (const sx of [-1, 1]) { const l = new THREE.Mesh(cyl(0.075, 0.065, 0.78, 6), coat); l.position.set(sx * 0.09, 0.47, 0); body.add(l); const bt = new THREE.Mesh(box(0.13, 0.12, 0.24), black); bt.position.set(sx * 0.09, 0.06, 0.03); body.add(bt); }
  // Santa coat: red, white fur hem and placket, black belt, gold buckle
  const torso = new THREE.Mesh(cyl(0.16, 0.185, 0.62, 8), coat); torso.position.y = 1.12; body.add(torso);
  const hem = new THREE.Mesh(cyl(0.2, 0.2, 0.09, 8), fur); hem.position.y = 0.83; body.add(hem);
  const belt = new THREE.Mesh(cyl(0.19, 0.19, 0.07, 8), black); belt.position.y = 1.0; body.add(belt);
  const buckle = new THREE.Mesh(box(0.08, 0.06, 0.02), MK.M.gold); buckle.position.set(0, 1.0, 0.19); body.add(buckle);
  const plack = new THREE.Mesh(box(0.06, 0.56, 0.02), fur); plack.position.set(0, 1.12, 0.175); plack.rotation.x = -0.04; body.add(plack);
  const collar = new THREE.Mesh(cyl(0.11, 0.16, 0.07, 8), fur); collar.position.y = 1.44; body.add(collar);
  for (const sx of [-1, 1]) { const sh = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), coat); sh.position.set(sx * 0.185, 1.38, 0); body.add(sh); }
  const neck = new THREE.Mesh(cyl(0.05, 0.052, 0.07, 6), skin); neck.position.y = 1.49; body.add(neck);
  // arms: shoulder pivot → elbow pivot
  const arms = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(sx * 0.205, 1.38, 0); body.add(sh);
    const up = new THREE.Mesh(cyl(0.058, 0.052, 0.3, 6), coat); up.position.y = -0.15; sh.add(up);
    const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
    const lo = new THREE.Mesh(cyl(0.052, 0.046, 0.26, 6), coat); lo.position.y = -0.13; el.add(lo);
    const cuff = new THREE.Mesh(cyl(0.058, 0.058, 0.05, 6), fur); cuff.position.y = -0.25; el.add(cuff);
    const hand = new THREE.Mesh(box(0.06, 0.09, 0.035), skin); hand.position.y = -0.31; el.add(hand);
    sh.rotation.z = sx * 0.1; arms.push({ sh, el, sx });
  }
  // head: an egg-shaped ball with their photo wrapped round the front (UV centre = facing +z)
  const head = new THREE.Group(); head.position.y = 1.6; head.scale.setScalar(1.12); body.add(head);
  const tex = {};
  for (const v of ['open', 'blink', 'squeeze']) {
    const t = new THREE.TextureLoader().load((BD && BD.faces && BD.faces[d.key + (v === 'open' ? '' : '_' + v)]) || '');
    t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; tex[v] = t;
  }
  const skull = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), lam({ map: tex.open })); skull.scale.set(0.08, 0.118, 0.097); head.add(skull);
  for (const sx of [-1, 1]) { const ear = new THREE.Mesh(box(0.02, 0.05, 0.035), skin); ear.position.set(sx * 0.08, -0.005, -0.005); head.add(ear); }
  const capG = new THREE.SphereGeometry(1, 12, 8, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, d.hairTheta);
  const cap = new THREE.Mesh(capG, hairM); cap.scale.set(0.08 * d.hairCap[0], 0.118 * d.hairCap[1], 0.097 * d.hairCap[2]); cap.position.y = 0.006; head.add(cap);
  if (d.spikes) for (let i = 0; i < 7; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.05, 4), hairM); const a = -1.2 + i * 0.4; sp.position.set(Math.sin(a) * 0.05, 0.1, Math.cos(a) * 0.03 + 0.01); sp.rotation.set(0.5 * Math.cos(a), 0, -0.6 * Math.sin(a)); head.add(sp); }
  // glasses: two round rims and a bridge, sitting where the photo's lenses are
  const gm = lam({ color: d.glasses }), ey = d.key === 'bo' ? -0.008 : 0.004;
  for (const sx of [-1, 1]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0019, 4, 16), gm); rim.position.set(sx * 0.036, ey, 0.093); rim.rotation.y = sx * 0.18; head.add(rim); const arm = new THREE.Mesh(box(0.003, 0.003, 0.09), gm); arm.position.set(sx * 0.074, ey, 0.05); head.add(arm); }
  const br = new THREE.Mesh(box(0.022, 0.003, 0.003), gm); br.position.set(0, ey + 0.006, 0.098); head.add(br);
  // Santa hat: fur band, red cone drooping to one side, white bobble
  const hat = new THREE.Group(); hat.position.set(0, 0.078, -0.008); hat.rotation.x = -0.18; head.add(hat);
  const band = new THREE.Mesh(cyl(0.098, 0.1, 0.04, 10), fur); hat.add(band);
  const lowC = new THREE.Mesh(cyl(0.055, 0.092, 0.12, 9), coat); lowC.position.y = 0.075; hat.add(lowC);
  const tipG = new THREE.Group(); tipG.position.y = 0.13; tipG.rotation.z = -d.droop * 1.1; hat.add(tipG);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.15, 9), coat); tip.position.y = 0.07; tipG.add(tip);
  const bob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 5), fur); bob.position.y = 0.15; tipG.add(bob);
  return { g, body, torso, head, arms, skull, tex, faceNow: 'open', phase: Math.random() * 6, wave: 0, give: 0, given: false, talk: 0, wx: 0, wz: 0, wvx: 0, wvz: 0, hx: 0, hz: 0, hvx: 0, hvz: 0, squeeze: 0, hitCD: 0, blinkT: 2 + Math.random() * 3, giveTilt: 0 };
}

/* ---------- entering ---------- */
function enterMarket(fromScare) {
  if (!MK.built) buildMarket();
  L3.market = true; MK.t = 0; MK.sawStall = false; MK.waved = false; MK.balls = MK.balls || []; MK.grow = 1; MK.charge = 0; MK.charging = false; MK.block = true;
  sceneM.add(camera);
  G.pos.set(0, 0, 1.6); G.y = 0; ZONE.camY = EYE; G.yaw = 0; G.vx = G.vz = 0;
  camera.position.set(0, EYE, 1.6); camera.rotation.set(G.pitch, 0, 0); camera.updateMatrixWorld();
  L3.charging = false; L3.charge = 0; tui.eat.classList.remove('show');
  stopMusic3(); setGain(S.hum, 0, 0.04);
  if (S.ctx) { tone({ f: 1568, peak: 0.08, dec: 1.6 }); tone({ f: 2093, peak: 0.05, dec: 1.9, when: 0.12 }); }
  startMarketAudio();
  if (fromScare) { L3.pick = null; G.pitch = -0.05; camera.rotation.set(G.pitch, 0, 0); camera.updateMatrixWorld(); friendsGreet(); placeMarketDog(); } else if (MK.dog) MK.dog.g.visible = false;
  setObjective('……？');
  setTimeout(() => { if (L3.market) toast(MOBILE ? '按住「丟球」蓄力，放開丟出去　·　球丟不完' : '按住滑鼠左鍵蓄力，放開把球丟出去　·　球丟不完', 5); }, 4000);
}
function resetMarket() {
  L3.market = false; MK.card = null; MK.read = {}; closeCard(true);
  for (const C of MK.chars) { C.mode = 'home'; if (C.home) { C.g.position.copy(C.home); C.g.rotation.y = C.homeRy; } C.lean = 0; C.given = false; C.give = 0; C.wave = 0; C.card.visible = false; C.wx = C.wz = C.wvx = C.wvz = C.hx = C.hz = C.hvx = C.hvz = 0; C.squeeze = 0; }
  for (const B of MK.balls || []) B.m.removeFromParent(); MK.balls = [];
  for (const it of MK.breaks || []) if (!it.alive) { it.alive = true; it.mesh.setMatrixAt(it.idx, it.WM); it.mesh.instanceMatrix.needsUpdate = true; if (it.flameIdx != null) { const a = MK.flamePts.geometry.attributes.position; a.setXYZ(it.flameIdx, it.flameP.x, it.flameP.y, it.flameP.z); a.needsUpdate = true; } }
  if (MK.debris) for (const D of MK.debris.list) { D.on = false; MK.debris.mesh.setMatrixAt(D.i, _dm.makeScale(0, 0, 0)); }
  if (L2.heldBall) L2.heldBall.scale.setScalar(1);
  if (MK.wind) { setGain(MK.wind, 0, 0.1); }
  MK.musOn = false; MK.warm = false; if (MK.dog) MK.dog.g.visible = false;
}

/* ---------- per frame ---------- */
const _mkv = new THREE.Vector3(), _mkf = new THREE.Vector3();
function updateMarket(dt) {
  MK.t += dt;
  if (!L3.pick && !G.busy && !MK.card) moveMarket(dt);
  ZONE.camY += (G.y + EYE - ZONE.camY) * (1 - Math.exp(-dt * 16));
  const dip = L3.pick ? L3.pick.dip : 0;
  camera.position.set(G.pos.x, ZONE.camY - dip + Math.sin(G.bob) * 0.03 * CFG.bob, G.pos.z);
  camera.rotation.set(G.pitch, G.yaw, 0); camera.updateMatrixWorld();
  stepSnow(dt);
  MK.lamps.forEach((l, i) => { l.intensity = 1.6 + Math.sin(MK.t * 2.1 + i) * 0.05; });
  MK.treeLights.material.size = 0.28 + Math.sin(MK.t * 3) * 0.03;
  const st = MK.stall, sd = Math.hypot(G.pos.x - st.x, G.pos.z - st.z);
  if (!MK.sawStall && sd < 12) { MK.sawStall = true; setObjective('小水皮行整合'); }
  if (!MK.waved && sd < 8 && MK.chars.every(C => C.mode === 'home')) { MK.waved = true; for (const C of MK.chars) C.wave = 2.2; }
  animFriends(dt);
  scheduleWarmMusic(); animMarketDog(dt);
  // what you're looking at
  MK.cur = null; let best = 0.9, lab = null;
  camera.getWorldDirection(_mkf);
  for (const C of MK.chars) {
    if (C.mode && C.mode !== 'home') continue;
    const tgt = [];
    if (!C.given || C.give > 0) tgt.push(['char', C, C.head.getWorldPosition(_mkv).clone(), 3.4]);
    else tgt.push(['char', C, C.head.getWorldPosition(_mkv).clone(), 3.4]);
    if (C.card.visible) tgt.push(['card', C, C.card.position.clone(), 2.6]);
    for (const [type, CC, p, maxD] of tgt) {
      const v = p.sub(camera.position), d = v.length(); if (d > maxD) continue;
      const dot = v.dot(_mkf) / d - (type === 'card' ? 0 : 0.03); if (dot > best) { best = dot; MK.cur = { type, C: CC }; }
    }
  }
  if (MK.card) lab = null;
  else if (MK.cur) lab = MK.cur.type === 'card' ? `讀${MK.cur.C.def.name}的卡片` : `和${MK.cur.C.def.name}說話`;
  if (lab) { ui.prompt.innerHTML = `<span class="key">${MOBILE ? '互動' : 'E'}</span>${lab}`; ui.prompt.style.opacity = 1; } else ui.prompt.style.opacity = 0;
  if (MOBILE) { tui.act.classList.toggle('ready', !!lab || !!MK.card); tui.act.textContent = MK.card ? '收起' : '互動'; }
  // a click closes an open card too (and doesn't count as a throw)
  if (MK.card && mouseDown && !MK.md0) { closeCard(); MK.block = true; }
  if (!mouseDown) MK.block = false;
  MK.md0 = mouseDown;
  // throwing: hold to wind up, let go to throw; a new ball grows back at once
  if (!MK.card && !L3.pick && !MK.block) {
    if (mouseDown) { MK.charging = true; MK.charge = Math.min(1, (MK.charge || 0) + dt / 0.9); }
    else if (MK.charging) { throwMarketBall(MK.charge); MK.charging = false; MK.charge = 0; }
  } else { MK.charging = false; MK.charge = 0; }
  if (powerEl) { powerEl.style.opacity = MK.charging ? 1 : 0; powerEl.firstChild.style.width = ((MK.charge || 0) * 100).toFixed(0) + '%'; }
  if (MK.grow < 1) { MK.grow = Math.min(1, MK.grow + dt / 0.3); const e = 1 - Math.pow(1 - MK.grow, 3); L2.heldBall.scale.setScalar(0.05 + 0.95 * e); if (MK.grow >= 1 && S.ctx) tone({ f: 660, peak: 0.02, dec: 0.08 }); }
  L2.heldBall.visible = !MK.card; placeHeldBall(MK.charging ? MK.charge * 0.05 : 0);
  if (MOBILE) { tui.eat.classList.toggle('show', !MK.card); if (tui.eat.textContent !== '丟球') tui.eat.textContent = '丟球'; }
  stepBalls(dt); stepDebris(dt);
}
function moveMarket(dt) {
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
  const spd = Math.hypot(G.vx, G.vz); G.spd = spd; if (spd < 0.02) return;
  G.pos.x = Math.max(-MK_LANE, Math.min(MK_LANE, G.pos.x + G.vx * dt)); G.pos.z = Math.max(MK_ZMIN, Math.min(MK_ZMAX, G.pos.z + G.vz * dt));
  const dx = G.pos.x - MK_TREE.x, dz = G.pos.z - MK_TREE.z, d = Math.hypot(dx, dz), rr = 2.6 + RADIUS;
  if (d < rr) { G.pos.x = MK_TREE.x + dx / d * rr; G.pos.z = MK_TREE.z + dz / d * rr; }
  G.bob += dt * spd * 2.6; G.stepT -= dt * spd;
  if (G.stepT <= 0) { G.stepT = 1.5; if (S.ctx) noiseHit({ type: 'lowpass', f: 900, q: 0.7, peak: 0.07, dec: 0.12 }); }   // soft steps in the snow
}
function animFriends(dt) {
  for (const C of MK.chars) {
    stepFriendMode(C, dt);
    const t = MK.t + C.phase;
    C.torso.scale.y = 1 + Math.sin(t * 1.6) * 0.012; C.body.position.y = Math.sin(t * 1.6) * 0.003;
    // rocking after a hit: a damped spring about the feet, and a looser one for the head
    C.hitCD -= dt;
    C.wvx += (-38 * C.wx - 4.2 * C.wvx) * dt; C.wvz += (-38 * C.wz - 4.2 * C.wvz) * dt; C.wx += C.wvx * dt; C.wz += C.wvz * dt;
    C.hvx += (-55 * C.hx - 5 * C.hvx) * dt; C.hvz += (-55 * C.hz - 5 * C.hvz) * dt; C.hx += C.hvx * dt; C.hz += C.hvz * dt;
    const lim = (v, l) => Math.max(-l, Math.min(l, v));
    if (Math.abs(C.wx) > 0.4) { C.wx = lim(C.wx, 0.4); C.wvx = 0; } if (Math.abs(C.wz) > 0.4) { C.wz = lim(C.wz, 0.4); C.wvz = 0; }
    if (Math.abs(C.hx) > 0.55) { C.hx = lim(C.hx, 0.55); C.hvx = 0; } if (Math.abs(C.hz) > 0.55) { C.hz = lim(C.hz, 0.55); C.hvz = 0; }
    C.body.rotation.z = Math.sin(t * 0.9) * 0.015 + C.wz;
    // eyes: squeezed shut when hit, otherwise an ordinary blink now and then
    if (C.squeeze > 0) { C.squeeze -= dt; setFace(C, 'squeeze'); }
    else { C.blinkT -= dt; if (C.blinkT < 0) { setFace(C, 'blink'); if (C.blinkT < -0.13) { C.blinkT = 2.5 + Math.random() * 3.5; setFace(C, 'open'); } } else setFace(C, 'open'); }
    // the head follows you
    _mkv.copy(camera.position); C.g.worldToLocal(_mkv);
    const yaw = Math.max(-0.75, Math.min(0.75, Math.atan2(_mkv.x, _mkv.z))), pit = Math.max(-0.3, Math.min(0.35, -Math.atan2(_mkv.y - 1.6, Math.hypot(_mkv.x, _mkv.z))));
    C.hy = (C.hy || 0) + (yaw - (C.hy || 0)) * (1 - Math.exp(-dt * 4)); C.hp = (C.hp || 0) + (pit - (C.hp || 0)) * (1 - Math.exp(-dt * 4));
    C.head.rotation.set(C.hp + C.hx, C.hy, C.hz);
    const [aL, aR] = C.arms;   // aL: sx = -1 (their right hand), aR: sx = +1
    // wave hello with the outer arm
    const wa = C.def.lx < 0 ? aL : aR;
    if (C.wave > 0) {
      C.wave -= dt; const k = Math.min(1, C.wave / 0.3, (2.2 - C.wave) / 0.3);
      wa.sh.rotation.z = wa.sx * (0.1 + 2.5 * k); wa.el.rotation.z = wa.sx * (0.5 * k + Math.sin(MK.t * 9) * 0.45 * k);
    } else { wa.sh.rotation.z += (wa.sx * 0.1 - wa.sh.rotation.z) * 0.1; wa.el.rotation.z *= 0.9; }
    // hand the card over: reach forward and down to the counter
    const ga = C.def.lx < 0 ? aR : aL;
    if (C.give > 0) {
      C.give -= dt; const u = 1 - C.give / 1.4, k = Math.sin(Math.min(1, u) * Math.PI);
      ga.sh.rotation.x = -1.05 * k; ga.el.rotation.x = -0.5 * k; C.giveTilt = 0.12 * k;
      if (u > 0.5 && !C.card.visible) { C.card.visible = true; if (S.ctx) noiseHit({ type: 'highpass', f: 2400, peak: 0.05, dec: 0.06 }); }
    } else { ga.sh.rotation.x *= 0.9; ga.el.rotation.x *= 0.9; C.giveTilt *= 0.9; }
    C.body.rotation.x = C.giveTilt + C.wx + (C.lean || 0);
    // knocked arms swing a little too
    for (const a of C.arms) a.sh.rotation.x += (-C.wvx * 0.06 - a.sh.rotation.x * 0) * dt;
  }
}

/* ---------- interacting ---------- */
function interactMarket() {
  if (MK.card) { closeCard(); return; }
  if (!MK.cur || L3.pick) return;
  const C = MK.cur.C, L = (BD && BD.lines && BD.lines[C.def.key]) || [];
  if (MK.cur.type === 'char') {
    if (!C.given) { C.given = true; C.give = 1.4; sayLine(`${C.def.name}：${L[0] || '生日快樂！'}`, 4); }
    else { C.wave = 1.4; sayLine(`${C.def.name}：${L[1 + ((C.talk++) % Math.max(1, L.length - 1))] || '卡片在桌上喔。'}`, 3.2); }
  } else openCard(C);
}
function cardUI() {
  let el = document.getElementById('bdCard'); if (el) return el;
  const st = document.createElement('style'); st.textContent = `
#bdCard{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(4,6,14,.62);z-index:60;opacity:0;transition:opacity .35s}
#bdCard.show{display:flex;opacity:1}
#bdCard .c{width:min(86vw,460px);max-height:82vh;overflow:auto;background:#f6eedb;color:#3a2a1a;border:6px solid #a8201c;outline:3px solid #e8c870;outline-offset:-12px;padding:34px 30px 22px;box-shadow:0 16px 40px rgba(0,0,0,.6);font-family:"Noto Serif TC","PingFang TC","Songti TC",serif;transform:scale(.92) rotate(-1deg);transition:transform .35s}
#bdCard.show .c{transform:scale(1) rotate(-1deg)}
#bdCard.bo .c{border-color:#1f5a34}
#bdCard h2{margin:0 0 4px;font-size:22px;letter-spacing:.08em;color:#a8201c}
#bdCard.bo h2{color:#1f5a34}
#bdCard .to{font-size:13px;color:#8a6a40;margin-bottom:16px;letter-spacing:.2em}
#bdCard .b{white-space:pre-wrap;font-size:16px;line-height:1.85}
#bdCard .f{text-align:right;margin-top:18px;font-size:15px}
#bdCard .h{text-align:center;margin-top:18px;font-size:12px;color:#9a8a70;font-family:system-ui,sans-serif}`;
  document.head.appendChild(st);
  el = document.createElement('div'); el.id = 'bdCard'; el.innerHTML = '<div class="c"><h2></h2><div class="to"></div><div class="b"></div><div class="f"></div><div class="h"></div></div>';
  el.addEventListener('click', () => closeCard()); document.body.appendChild(el); return el;
}
function openCard(C) {
  const el = cardUI(), k = C.def.key;
  el.className = 'show ' + k;
  el.querySelector('h2').textContent = 'Happy Birthday';
  el.querySelector('.to').textContent = `給 ${(BD && BD.name) || ''}`;
  el.querySelector('.b').textContent = (BD && BD.cards && BD.cards[k]) || '（卡片內容待補）';
  el.querySelector('.f').textContent = `— ${C.def.name}`;
  el.querySelector('.h').textContent = MOBILE ? '點一下收起卡片' : '按 E 或點一下收起卡片';
  MK.card = C; MK.md0 = true; G.vx = G.vz = 0; ui.prompt.style.opacity = 0;
  if (S.ctx) noiseHit({ type: 'bandpass', f: 3200, q: 0.8, peak: 0.06, dec: 0.18 });   // paper
}
function closeCard(silent) {
  const el = document.getElementById('bdCard'); if (el) el.className = '';
  const C = MK.card; MK.card = null; if (!C || silent) return;
  MK.read[C.def.key] = true;
  if (MK.read.bo && MK.read.cpc && !MK.allRead) { MK.allRead = true; setTimeout(() => { setObjective(`生日快樂，${(BD && BD.name) || ''}`); }, 600); }
}

/* ---------- sound: wind, and a music box somewhere in their stall ---------- */
function startMarketAudio() {
  if (!S.ctx) return;
  const ctx = S.ctx;
  if (!MK.wind) {
    const src = ctx.createBufferSource(); src.buffer = S.white; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; const g = ctx.createGain(); g.gain.value = 0;
    src.connect(lp).connect(g).connect(S.master); src.start(); MK.wind = g;
  }
  setGain(MK.wind, 0.05, 1.5);
  MK.musOn = false; startWarmMusic();   // the stall's lone music box is replaced by the warm background music
}
// Happy Birthday (traditional), as a music box: [semitones above C5, beats]
const MK_TUNE = [[7, .75], [7, .25], [9, 1], [7, 1], [12, 1], [11, 2], [7, .75], [7, .25], [9, 1], [7, 1], [14, 1], [12, 2], [7, .75], [7, .25], [19, 1], [16, 1], [12, 1], [11, 1], [9, 2], [17, .75], [17, .25], [16, 1], [12, 1], [14, 1], [12, 3], [null, 4]];
function scheduleMarketMusic() {
  const ctx = S.ctx; if (!ctx || !MK.musOn) return;
  const beat = 60 / 96, st = MK.stall, sp = spatial(st.x, st.z);
  const vol = Math.min(0.5, 0.12 + sp.vol * 0.9);
  while (MK.musNext < ctx.currentTime + 0.3) {
    const [n, b] = MK_TUNE[MK.musIdx]; MK.musIdx = (MK.musIdx + 1) % MK_TUNE.length;
    if (n !== null) musicBox(523.25 * Math.pow(2, n / 12), MK.musNext, vol, sp.pan);
    MK.musNext += b * beat;
  }
}
function musicBox(f, when, vol, pan) {
  const ctx = S.ctx, g = ctx.createGain(), dest = farVerb();
  g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(vol, when + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, when + 1.6);
  for (const [m, a] of [[1, 1], [2.0, 0.22], [4.1, 0.1], [6.3, 0.04]]) {
    const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * m; og.gain.value = a * 0.18;
    o.connect(og).connect(g); o.start(when); o.stop(when + 1.7);
  }
  const out = outNode(pan || 0.0001); g.connect(out);
  const send = ctx.createGain(); send.gain.value = 0.35; g.connect(send).connect(dest);
}

/* ---------- throwing: the ball in your hands never runs out ---------- */
const MK_MAXB = 28, _bq = new THREE.Vector3(), _bn = new THREE.Vector3();
function throwMarketBall(c) {
  if (!MK.ballGeo) MK.ballGeo = L3.ball2.geometry;
  let B = null;
  if (MK.balls.length >= MK_MAXB) { B = MK.balls.shift(); }
  else { B = { m: new THREE.Mesh(MK.ballGeo, DM.ball), p: new THREE.Vector3(), v: new THREE.Vector3(), sndT: 0 }; sceneM.add(B.m); }
  const dir = _bq.set(-Math.sin(G.yaw) * Math.cos(G.pitch), Math.sin(G.pitch), -Math.cos(G.yaw) * Math.cos(G.pitch));
  B.p.copy(camera.position).addScaledVector(dir, 0.45); B.p.y -= 0.16;
  dir.y += 0.12; dir.normalize();
  B.v.copy(dir).multiplyScalar(5.5 + c * 10.5); B.sleep = false; B.sndT = 0; B.m.visible = true; B.m.position.copy(B.p);
  MK.balls.push(B);
  MK.grow = 0; L2.heldBall.scale.setScalar(0.05);   // a new one grows back in your hands
  if (S.ctx) noiseHit({ type: 'bandpass', f: 700, peak: 0.05, dec: 0.08 });
}
function ballSound(p, speed, kind) {
  if (speed < 0.9) return;
  const sp = spatial(p.x, p.z); sp.vol = Math.min(1, sp.vol * (0.35 + Math.min(1, speed / 7)));
  if (kind === 'body') { sp.bright = 0.3; sp.vol *= 0.8; }
  playBounce(sp, kind === 'floor' ? 'floor' : 'board');
}
// sphere against axis-aligned boxes in a stall's own frame
function collideStall(B, st, R) {
  const dx = B.p.x - st.x, dz = B.p.z - st.z;
  let lx = st.c * dx - st.s * dz, lz = st.s * dx + st.c * dz, ly = B.p.y;
  let vx = st.c * B.v.x - st.s * B.v.z, vz = st.s * B.v.x + st.c * B.v.z, vy = B.v.y, hit = 0, moved = false;
  for (const [cx, cy, cz, hx, hy, hz] of st.boxes) {
    const qx = Math.max(cx - hx, Math.min(lx, cx + hx)), qy = Math.max(cy - hy, Math.min(ly, cy + hy)), qz = Math.max(cz - hz, Math.min(lz, cz + hz));
    let nx = lx - qx, ny = ly - qy, nz = lz - qz, d2 = nx * nx + ny * ny + nz * nz;
    if (d2 >= R * R) continue;
    moved = true; let d = Math.sqrt(d2);
    if (d < 1e-5) {   // centre inside the box: out along the shallowest side
      const px = hx - Math.abs(lx - cx), py = hy - Math.abs(ly - cy), pz = hz - Math.abs(lz - cz);
      nx = ny = nz = 0; if (px < py && px < pz) nx = Math.sign(lx - cx) || 1; else if (py < pz) ny = Math.sign(ly - cy) || 1; else nz = Math.sign(lz - cz) || 1;
      d = 0; lx += nx * (Math.min(px, py, pz) + R); ly += ny * (Math.min(px, py, pz) + R); lz += nz * (Math.min(px, py, pz) + R);
    } else { nx /= d; ny /= d; nz /= d; const pen = R - d; lx += nx * pen; ly += ny * pen; lz += nz * pen; }
    const vn = vx * nx + vy * ny + vz * nz;
    if (vn < 0) { hit = Math.max(hit, -vn); vx -= 1.55 * vn * nx; vy -= 1.55 * vn * ny; vz -= 1.55 * vn * nz; vx *= 0.85; vz *= 0.85; }
  }
  if (!moved) return 0;
  B.p.x = st.x + st.c * lx + st.s * lz; B.p.z = st.z - st.s * lx + st.c * lz; B.p.y = ly;
  B.v.x = st.c * vx + st.s * vz; B.v.z = -st.s * vx + st.c * vz; B.v.y = vy;
  return hit;
}
function stepBalls(dt) {
  const R = BALL_R, N = 4, h = dt / N;
  for (const B of MK.balls) {
    if (B.sleep) continue;
    B.sndT -= dt;
    for (let k = 0; k < N; k++) {
      B.v.y -= G3 * h; B.p.addScaledVector(B.v, h);
      let snd = 0, sk = 'board';
      // ground
      if (B.p.y < R) { B.p.y = R; if (B.v.y < -0.6) { snd = -B.v.y; sk = 'floor'; B.v.y *= -0.62; B.v.x *= 0.86; B.v.z *= 0.86; } else { B.v.y = 0; const f = Math.exp(-1.6 * h); B.v.x *= f; B.v.z *= f; } }
      // the house fronts and both ends of the street
      for (const sx of [-1, 1]) if (B.p.x * sx > 8.1 - R && B.p.y < 7.5) { B.p.x = sx * (8.1 - R); if (B.v.x * sx > 0) { snd = Math.max(snd, Math.abs(B.v.x)); B.v.x *= -0.55; } }
      if (B.p.z > 5.7 - R) { B.p.z = 5.7 - R; if (B.v.z > 0) { snd = Math.max(snd, B.v.z); B.v.z *= -0.55; } }
      if (B.p.z < -52.5 + R) { B.p.z = -52.5 + R; if (B.v.z < 0) { snd = Math.max(snd, -B.v.z); B.v.z *= -0.55; } }
      // the tree: a cone
      const ty = B.p.y; if (ty < 7.6) { const tr = Math.max(0.2, 2.3 * (1 - (ty - 0.3) / 7.4)) + R, tx = B.p.x - MK_TREE.x, tz = B.p.z - MK_TREE.z, td = Math.hypot(tx, tz); if (td < tr && td > 1e-4) { B.p.x = MK_TREE.x + tx / td * tr; B.p.z = MK_TREE.z + tz / td * tr; const vn = (B.v.x * tx + B.v.z * tz) / td; if (vn < 0) { B.v.x -= 1.3 * vn * tx / td; B.v.z -= 1.3 * vn * tz / td; B.v.multiplyScalar(0.6); snd = 0; if (S.ctx && B.sndT <= 0) { noiseHit({ type: 'lowpass', f: 1400, peak: 0.08, dec: 0.2 }); B.sndT = 0.2; } } } }
      // goods first (so a ball skimming the counter edge still takes out what's standing on it), then the stalls themselves
      const sp = B.v.length();
      if (sp > 1.4 && Math.abs(B.p.x) > 2.6) for (const it of MK.breaks) {
        if (!it.alive) continue;
        const dx = B.p.x - it.c.x, dy = B.p.y - it.c.y, dz = B.p.z - it.c.z, rr = R + it.r + 0.04;
        if (dx * dx + dy * dy + dz * dz < rr * rr) { smash(it, B.v); B.v.multiplyScalar(0.85); }
      }
      // the stalls on that side
      if (Math.abs(B.p.x) > 2.6) {
        const side = B.p.x < 0 ? -1 : 1, i0 = Math.round((-3 - B.p.z) / 3.6);
        for (const st of MK.stalls) if (st.side === side && Math.abs(st.z - B.p.z) < 2.6) { const hv = collideStall(B, st, R); if (hv > snd) { snd = hv; sk = 'board'; } }
      }
      // the two of them
      for (const C of MK.chars) { const hv = hitFriend(B, C, R); if (hv) { snd = 0; if (B.sndT <= 0) { ballSound(B.p, hv, 'body'); B.sndT = 0.08; } } }
      if (snd > 0 && B.sndT <= 0) { ballSound(B.p, snd, sk); B.sndT = 0.06; }
    }
    B.m.position.copy(B.p);
    B.m.rotation.x += B.v.z * dt / R; B.m.rotation.z -= B.v.x * dt / R;
    if (B.p.y <= R + 1e-3 && B.v.lengthSq() < 0.0025) { B.v.set(0, 0, 0); B.sleep = true; }
  }
}

/* ---------- the friends: hit them and they rock, and screw their eyes shut ---------- */
const _fl = new THREE.Vector3();
function hitFriend(B, C, R) {
  if (C.hitCD > 0) return 0;
  const S_ = C.def.height / 1.75, g = C.g.position;
  // head first (a sphere), then the body (a vertical capsule above the counter)
  C.head.getWorldPosition(_fl);
  let nx = B.p.x - _fl.x, ny = B.p.y - _fl.y, nz = B.p.z - _fl.z, d = Math.hypot(nx, ny, nz), part = 'head', rr = R + 0.14;
  if (d >= rr) {
    const y = Math.max(0.95 * S_, Math.min(1.45 * S_, B.p.y)); nx = B.p.x - g.x; ny = B.p.y - y; nz = B.p.z - g.z; d = Math.hypot(nx, ny, nz); rr = R + 0.21 * S_; part = 'body';
    if (d >= rr) return 0;
  }
  nx /= d || 1; ny /= d || 1; nz /= d || 1;
  B.p.x += nx * (rr - d); B.p.y += ny * (rr - d); B.p.z += nz * (rr - d);
  const vn = B.v.x * nx + B.v.y * ny + B.v.z * nz; if (vn >= 0) return 0;
  const speed = B.v.length();
  // push the person along the ball's path, in their own frame
  const c = Math.cos(C.g.rotation.y), s = Math.sin(C.g.rotation.y), lx = c * B.v.x - s * B.v.z, lz = s * B.v.x + c * B.v.z;
  const k = Math.min(1.4, speed / 7) * (part === 'head' ? 1.2 : 0.8);
  C.wvx += lz * k * 0.13; C.wvz -= lx * k * 0.13;
  if (part === 'head') { C.hvx += lz * k * 0.24; C.hvz -= lx * k * 0.24; }
  B.v.x -= 1.45 * vn * nx; B.v.y -= 1.45 * vn * ny; B.v.z -= 1.45 * vn * nz; B.v.multiplyScalar(0.7);
  C.squeeze = part === 'head' ? 0.9 : 0.6; C.hitCD = 0.15;
  return -vn;
}
function setFace(C, which) { if (C.faceNow === which) return; C.faceNow = which; C.skull.material.map = C.tex[which] || C.tex.open; C.skull.material.needsUpdate = true; }

/* ---------- smashing things ---------- */
const _dm = new THREE.Matrix4(), _dq = new THREE.Quaternion(), _de = new THREE.Euler(), _dz = new THREE.Vector3(0, 0, 0), _dp = new THREE.Vector3(), _ds = new THREE.Vector3(), _dc = new THREE.Color();
function smash(it, v) {
  it.alive = false;
  it.mesh.setMatrixAt(it.idx, _dm.makeScale(0, 0, 0)); it.mesh.instanceMatrix.needsUpdate = true;
  if (it.flameIdx != null) { const a = MK.flamePts.geometry.attributes.position; a.setY(it.flameIdx, -50); a.needsUpdate = true; }
  const n = it.kind === 'glass' ? 14 : 10, sz = Math.min(1.6, it.r / 0.08);
  for (let i = 0; i < n; i++) {
    const D = MK.debris.list[MK.debris.next]; MK.debris.next = (MK.debris.next + 1) % MK.debris.list.length;
    D.p.copy(it.c).add(_dp.set((Math.random() - 0.5) * it.r, (Math.random() - 0.5) * it.r, (Math.random() - 0.5) * it.r));
    D.v.set((Math.random() - 0.5) * 3, Math.random() * 2.6 + 0.6, (Math.random() - 0.5) * 3).addScaledVector(v, 0.25);
    D.w.set((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20); D.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    D.s = (0.5 + Math.random() * 0.8) * sz; D.life = 3 + Math.random() * 1.5; D.on = true;
    MK.debris.mesh.setColorAt(D.i, _dc.setHex(it.col).offsetHSL(0, 0, (Math.random() - 0.5) * 0.12));
  }
  MK.debris.mesh.instanceColor.needsUpdate = true;
  breakSound(it);
}
// placeholder smash sounds (no recordings yet): glass tinkles, or a dull, papery thud
function breakSound(it) {
  if (!S.ctx) return;
  const sp = spatial(it.c.x, it.c.z), vol = Math.min(1, 0.25 + sp.vol * 1.4);
  if (it.kind === 'glass') {
    noiseHit({ type: 'highpass', f: 2600, peak: 0.22 * vol, dec: 0.16, pan: sp.pan });
    for (let i = 0; i < 6; i++) tone({ f: 2600 + Math.random() * 3600, peak: 0.035 * vol, dec: 0.05 + Math.random() * 0.12, when: 0.01 + Math.random() * 0.18, pan: sp.pan });
  } else if (it.kind === 'wood') { noiseHit({ type: 'bandpass', f: 900, q: 1.2, peak: 0.2 * vol, dec: 0.09, pan: sp.pan }); tone({ f: 220, peak: 0.06 * vol, dec: 0.08, pan: sp.pan }); }
  else noiseHit({ type: 'lowpass', f: 1100, peak: 0.2 * vol, dec: 0.12, pan: sp.pan });
}
function buildDebris() {
  const N = 360, mesh = new THREE.InstancedMesh(box(0.045, 0.03, 0.04), lam({ color: 0xffffff }), N);
  mesh.frustumCulled = false; const list = [];
  for (let i = 0; i < N; i++) { mesh.setMatrixAt(i, _dm.makeScale(0, 0, 0)); mesh.setColorAt(i, _dc.setHex(0xffffff)); list.push({ i, p: new THREE.Vector3(), v: new THREE.Vector3(), w: new THREE.Vector3(), r: new THREE.Vector3(), s: 1, life: 0, on: false }); }
  sceneM.add(mesh); MK.debris = { mesh, list, next: 0 };
}
function stepDebris(dt) {
  const D_ = MK.debris; let any = false;
  for (const D of D_.list) {
    if (!D.on) continue; any = true;
    D.life -= dt; D.v.y -= 9.8 * dt; D.p.addScaledVector(D.v, dt); D.r.addScaledVector(D.w, dt);
    // land on the ground, or on a counter top
    let floor = 0.015;
    if (Math.abs(D.p.x) > 3.05 && Math.abs(D.p.x) < 5.5) { const st = MK.stalls.find(t => t.side === Math.sign(D.p.x) && Math.abs(t.z - D.p.z) < 1.6); if (st) { const dx = D.p.x - st.x, dz = D.p.z - st.z, lz = st.s * dx + st.c * dz, lx = st.c * dx - st.s * dz; if (Math.abs(lx) < 1.55 && lz > 0.55 && lz < 1.15 && D.p.y > 0.9) floor = 1.075; } }
    if (D.p.y < floor) { D.p.y = floor; D.v.y *= -0.3; D.v.x *= 0.6; D.v.z *= 0.6; D.w.multiplyScalar(0.5); }
    const k = D.life < 0.6 ? Math.max(0, D.life / 0.6) : 1;
    if (D.life <= 0) { D.on = false; D_.mesh.setMatrixAt(D.i, _dm.makeScale(0, 0, 0)); continue; }
    _de.set(D.r.x, D.r.y, D.r.z); _dq.setFromEuler(_de); _ds.setScalar(D.s * k);
    D_.mesh.setMatrixAt(D.i, _dm.compose(D.p, _dq, _ds));
  }
  if (any || D_.dirty) { D_.mesh.instanceMatrix.needsUpdate = true; D_.dirty = any; }
}

/* =========================================================
   BIRTHDAY BUILD — the prank: after the second throw, a light switch on a lone wall in the court.
   Flip it: the door bursts open and a little dog in a Santa coat scuttles at you, all wrong, and
   jumps at your face — and you're standing in the Christmas market.
   ========================================================= */
function makeDog(M_) {
  const g = new THREE.Group(), fur = lam({ color: 0xe9dcc2 }), fur2 = lam({ color: 0xcdb894 }), red = lam({ color: 0xb01e1a }), white = lam({ color: 0xf2eee6 }), black = new THREE.MeshBasicMaterial({ color: 0x050505 }), mouth = lam({ color: 0x5a1012 }), shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const body = new THREE.Group(); body.position.y = 0.24; g.add(body);
  const torso = new THREE.Mesh(box(0.2, 0.17, 0.42), fur); body.add(torso);
  const coat = new THREE.Mesh(box(0.225, 0.11, 0.34), red); coat.position.set(0, 0.05, -0.01); body.add(coat);
  for (const z of [-0.18, 0.16]) { const t = new THREE.Mesh(box(0.235, 0.12, 0.035), white); t.position.set(0, 0.05, z); body.add(t); }
  const head = new THREE.Group(); head.position.set(0, 0.11, 0.24); body.add(head);
  head.add(new THREE.Mesh(box(0.17, 0.16, 0.17), fur));
  const snout = new THREE.Mesh(box(0.09, 0.06, 0.1), fur2); snout.position.set(0, -0.03, 0.12); head.add(snout);
  const nose = new THREE.Mesh(box(0.04, 0.03, 0.02), black); nose.position.set(0, -0.01, 0.175); head.add(nose);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.06, 0.07); head.add(jaw);
  const jm = new THREE.Mesh(box(0.08, 0.025, 0.1), fur2); jm.position.set(0, -0.01, 0.05); jaw.add(jm);
  const mo = new THREE.Mesh(box(0.07, 0.01, 0.09), mouth); mo.position.set(0, 0.006, 0.05); jaw.add(mo);
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(box(0.035, 0.035, 0.01), black); e.position.set(sx * 0.045, 0.03, 0.087); head.add(e);
    const s = new THREE.Mesh(box(0.01, 0.01, 0.005), shine); s.position.set(sx * 0.045 + 0.008, 0.038, 0.093); head.add(s);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 4), fur2); ear.position.set(sx * 0.07, 0.02, -0.02); ear.rotation.z = sx * 2.5; head.add(ear);
  }
  const hat = new THREE.Group(); hat.position.set(0.02, 0.09, -0.01); hat.rotation.z = -0.25; head.add(hat);
  hat.add(new THREE.Mesh(cyl(0.075, 0.08, 0.03, 8), white));
  const hc = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.15, 8), red); hc.position.set(0.02, 0.08, 0); hc.rotation.z = -0.5; hat.add(hc);
  const bob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), white); bob.position.set(0.075, 0.13, 0); hat.add(bob);
  const legs = [];
  for (const [x, z] of [[-0.07, 0.15], [0.07, 0.15], [-0.07, -0.15], [0.07, -0.15]]) {
    const L = new THREE.Group(); L.position.set(x, -0.06, z); body.add(L);
    const m = new THREE.Mesh(cyl(0.03, 0.025, 0.2, 5), fur); m.position.y = -0.1; L.add(m);
    const paw = new THREE.Mesh(box(0.05, 0.03, 0.06), white); paw.position.set(0, -0.2, 0.01); L.add(paw);
    legs.push(L);
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.04, -0.21); body.add(tail);
  const tm = new THREE.Mesh(cyl(0.018, 0.012, 0.13, 5), fur); tm.position.y = 0.06; tail.add(tm); tail.rotation.x = -0.6;
  return { g, body, head, jaw, legs, tail };
}

const SC = { on: false };
function startScare() {
  if (!MK.built) buildMarket();   // (the friends' models use its materials)
  const sc = ZONE.courtG;
  if (!SC.g) {
    SC.g = new THREE.Group(); sc.add(SC.g);
    const wallM = lam({ map: makeTex(32, 32, (g) => { g.fillStyle = '#8e8c84'; g.fillRect(0, 0, 32, 32); grain(g, 32, 32, 18); }) });
    for (const [x, w] of [[-1.05, 1.1], [1.05, 1.1]]) { const m = new THREE.Mesh(box(w, 2.7, 0.2), wallM); m.position.set(x, 1.35, 0); SC.g.add(m); }
    const lin = new THREE.Mesh(box(1.0, 0.6, 0.2), wallM); lin.position.set(0, 2.4, 0); SC.g.add(lin);
    const voidM = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }); const vd = new THREE.Mesh(box(1.0, 2.1, 0.5), voidM); vd.position.set(0, 1.05, -0.3); SC.g.add(vd);
    SC.leaf = new THREE.Group(); SC.leaf.position.set(-0.5, 0, 0.06); SC.g.add(SC.leaf);
    const lf = new THREE.Mesh(box(1.0, 2.1, 0.05), lam({ color: 0x3e5446 })); lf.position.set(0.5, 1.05, 0); SC.leaf.add(lf);
    const kn = new THREE.Mesh(box(0.06, 0.06, 0.06), lam({ color: 0x9a9a90 })); kn.position.set(0.88, 1.0, 0.04); SC.leaf.add(kn);
    // the switch: an old bakelite plate, lonely on the wall, a tiny red pilot light so you notice it
    SC.sw = new THREE.Group(); SC.sw.position.set(0.82, 1.25, 0.106); SC.g.add(SC.sw);
    SC.sw.add(new THREE.Mesh(box(0.09, 0.13, 0.014), lam({ color: 0xe6dcc6 })));
    SC.tog = new THREE.Mesh(box(0.022, 0.045, 0.024), lam({ color: 0x2a2620 })); SC.tog.position.z = 0.012; SC.tog.rotation.x = 0.45; SC.sw.add(SC.tog);
    SC.pilot = new THREE.Mesh(box(0.014, 0.014, 0.01), new THREE.MeshBasicMaterial({ color: 0xff2a1a })); SC.pilot.position.set(0, -0.045, 0.01); SC.sw.add(SC.pilot);
    SC.pop = FRIEND_DEFS.map(d => { const F = makeFriend(d); F.def = d; F.g.visible = false; ZONE.courtG.parent.add(F.g); return F; });
  }
  // six metres ahead of where you were looking, kept inside the court, facing you
  const me = meLocal(); let fx = -Math.sin(G.yaw), fz = -Math.cos(G.yaw);
  let ax = me.x + fx * 6, az = me.z + fz * 6;
  ax = Math.max(-11, Math.min(11, ax)); az = Math.max(-6, Math.min(6, az));
  if (Math.hypot(ax - me.x, az - me.z) < 3.5) { const dx = -me.x, dz = -me.z, d = Math.hypot(dx, dz) || 1; ax = me.x + dx / d * 6; az = me.z + dz / d * 6; }
  SC.g.position.set(ax, 0, az); SC.g.rotation.y = Math.atan2(me.x - ax, me.z - az); SC.g.visible = true; SC.g.updateMatrixWorld(true);
  SC.leaf.rotation.y = 0; SC.tog.rotation.x = 0.45; SC.pilot.visible = true;
  SC.on = true; SC.stage = 'wait'; SC.t = 0; SC.snarl2 = false;
  L3.scare = true;
  setTimeout(() => { if (SC.on && SC.stage === 'wait') sayLine('……前面好像有個奇怪的東西。', 4); }, 700);
  setObjective('走過去看看');
}
const _sv = new THREE.Vector3(), _sf = new THREE.Vector3();
function scareTarget() {   // are you looking at the switch, close enough?
  if (!SC.on || SC.stage !== 'wait') return false;
  SC.sw.getWorldPosition(_sv); const v = _sv.sub(camera.position), d = v.length();
  camera.getWorldDirection(_sf); return d < 2.4 && v.dot(_sf) / d > 0.86;
}
function flipSwitch() {
  SC.stage = 'click'; SC.t = 0; SC.tog.rotation.x = -0.45; SC.pilot.visible = false;
  G.vx = G.vz = 0; L3.charging = false; L3.charge = 0;
  if (S.ctx) { noiseHit({ type: 'highpass', f: 3200, peak: 0.3, dec: 0.025 }); tone({ f: 1900, peak: 0.05, dec: 0.03 }); }
  stopMusic3(); L3.blink = 0.12;
  setObjective(''); clearTimeout(sayLine.t); ui.sub.style.opacity = 0;
}
function scareSounds(kind) {
  if (!S.ctx) return;
  if (kind === 'bang') {   // the door slams open
    noiseHit({ type: 'lowpass', f: 380, peak: 0.9, dec: 0.45 }); tone({ f: 52, peak: 0.55, dec: 0.4 }); noiseHit({ type: 'bandpass', f: 1500, q: 0.8, peak: 0.25, dec: 0.12 });
  } else if (kind === 'claw') {
    noiseHit({ type: 'highpass', f: 4200, peak: 0.13, dec: 0.012, pan: (Math.random() - 0.5) * 0.4 });
  } else if (kind === 'snarl') {   // a wet, stuttering growl that climbs
    const ctx = S.ctx, t = ctx.currentTime, o = ctx.createOscillator(), am = ctx.createOscillator(), amg = ctx.createGain(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(85, t); o.frequency.exponentialRampToValueAtTime(240, t + 1.1);
    am.frequency.value = 28; amg.gain.value = 0.5; am.connect(amg).connect(g.gain);
    bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 1.2;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.32, t + 0.15); g.gain.setValueAtTime(0.32, t + 1.0); g.gain.linearRampToValueAtTime(0, t + 1.15);
    o.connect(bp).connect(g).connect(S.master); o.start(t); am.start(t); o.stop(t + 1.2); am.stop(t + 1.2);
  } else if (kind === 'sting') {
    noiseHit({ type: 'highpass', f: 1800, peak: 0.55, dec: 0.6 });
    for (const f of [146.8, 155.6, 311.1, 329.6, 622.3]) tone({ f, type: 'sawtooth', peak: 0.1, dec: 0.9 });
    tone({ f: 48, peak: 0.6, dec: 0.7 });
  }
}
// per frame while the prank is on
function updateScare(dt) {
  if (!SC.on) return;
  SC.t += dt;
  SC.pilot.material.color.setHex(Math.sin(L3.t * 6) > 0 ? 0xff2a1a : 0x5a0a06);
  // the wall is solid
  const me = meLocal(), c = Math.cos(SC.g.rotation.y), s = Math.sin(SC.g.rotation.y), dx = me.x - SC.g.position.x, dz = me.z - SC.g.position.z;
  let lx = c * dx - s * dz, lz = s * dx + c * dz;
  if (Math.abs(lx) < 1.7 && Math.abs(lz) < 0.1 + RADIUS) { lz = lz < 0 ? -(0.1 + RADIUS) : 0.1 + RADIUS; const wx = c * lx + s * lz, wz = -s * lx + c * lz; G.pos.x += (wx - dx); G.pos.z += (wz - dz); }
  if (SC.stage === 'wait') return;
  // from the click on you're frozen, eyes on the door
  if (SC.stage === 'click' && SC.t > 0.6) { SC.stage = 'open'; SC.t = 0; scareSounds('bang'); L3.blink = 0.08; }
  if (SC.stage === 'open') {
    SC.leaf.rotation.y = -Math.min(1.95, SC.t / 0.12 * 1.95);   // flung open
    if (SC.t > 0.06) { SC.stage = 'pop'; SC.t = 0; scareSounds('sting'); for (const F of SC.pop) F.g.visible = true; }
  }
  if (SC.stage === 'pop') {
    // 小波 and CPC, right in your face, leaning in
    const fw = _sf.set(-Math.sin(G.yaw) * Math.cos(G.pitch), Math.sin(G.pitch), -Math.cos(G.yaw) * Math.cos(G.pitch)), rt = new THREE.Vector3(Math.cos(G.yaw), 0, -Math.sin(G.yaw));
    const k = Math.min(1, SC.t / 0.07);
    SC.pop.forEach((F, i) => {
      const S_ = F.def.height / 1.75, side = i ? 1 : -1;
      F.g.position.copy(camera.position).addScaledVector(fw, 0.62 - 0.12 * k).addScaledVector(rt, side * 0.17); F.g.position.y -= 1.63 * S_ * 1.0;
      F.g.position.x += (Math.random() - 0.5) * 0.01; F.g.position.y += (Math.random() - 0.5) * 0.01;
      F.g.rotation.set(0, Math.atan2(-fw.x, -fw.z) - side * 0.18, 0); F.g.scale.setScalar(0.4 + 0.6 * k);
      F.body.rotation.x = 0.08; F.head.rotation.set(-0.1, -side * 0.15, side * 0.12);
      setFace(F, 'open');
    });
    if (SC.t > 0.5) { SC.stage = 'done'; SC.on = false; SC.g.visible = false; for (const F of SC.pop) F.g.visible = false; L3.scare = false; enterMarket(true); return; }
    return;
  }
  const look = SC.g.getWorldPosition(_sv).add(_sf.set(0, 1.2, 0));
  const v = look.sub(camera.position), ty = Math.atan2(-v.x, -v.z), tp = Math.atan2(v.y, Math.hypot(v.x, v.z));
  let dy = ty - G.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  const kk = 1 - Math.exp(-dt * 7); G.yaw += dy * kk; G.pitch += (tp - G.pitch) * kk;
}

/* ---------- in the market, after the prank: the two of them, laughing, then running back to their stall ---------- */
function friendsGreet() {
  MK.chars.forEach((C, i) => {
    const side = i ? 1 : -1;
    C.mode = 'greet'; C.modeT = 0; C.g.position.set(side * 0.38, 0, 0.75); C.g.rotation.y = 0; C.body.position.y = 0; C.lean = 0;
  });
  setTimeout(() => { if (L3.market) sayLine('小波、CPC：哈哈，嚇到你了吧！', 3); }, 450);
}
const _rv = new THREE.Vector3();
function stepFriendMode(C, dt) {
  if (!C.mode || C.mode === 'home') return;
  C.modeT += dt;
  const st = MK.stall, home = C.home;
  if (C.mode === 'greet') {   // a little bouncing with laughter
    C.body.position.y = Math.abs(Math.sin(C.modeT * 11)) * 0.03;
    if (C.modeT > 2.4 + (C.def.lx > 0 ? 0.15 : 0)) { C.mode = 'run'; C.modeT = 0; C.front = new THREE.Vector3(Math.sign(st.x) * 2.35, 0, home.z); }
    return;
  }
  if (C.mode === 'run') {   // back along the street to the front of their stall
    _rv.copy(C.front).sub(C.g.position); _rv.y = 0; const d = _rv.length(), sp = 3.4;
    if (d < 0.08) { C.mode = 'hop'; C.modeT = 0; C.hop0 = C.g.position.clone(); return; }
    C.g.position.addScaledVector(_rv, Math.min(1, sp * dt / d));
    const yaw = Math.atan2(_rv.x, _rv.z); let dy = yaw - C.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); C.g.rotation.y += dy * Math.min(1, dt * 12);
    C.body.position.y = Math.abs(Math.sin(C.modeT * 13)) * 0.06; C.lean = 0.2;
    C.arms.forEach((a, j) => { a.sh.rotation.x = Math.sin(C.modeT * 13 + j * Math.PI) * 0.8; });
    return;
  }
  if (C.mode === 'hop') {   // over the counter and back to their place
    const u = Math.min(1, C.modeT / 0.6);
    C.g.position.lerpVectors(C.hop0, home, u); C.g.position.y = Math.sin(u * Math.PI) * 1.05;
    let dy = C.homeRy - C.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); C.g.rotation.y += dy * Math.min(1, dt * 10);
    C.lean = 0.1 * (1 - u); C.arms.forEach((a) => { a.sh.rotation.x = -1.2 * Math.sin(u * Math.PI); });
    if (u >= 1) { C.mode = 'home'; C.g.position.copy(home); C.g.rotation.y = C.homeRy; C.lean = 0; C.body.position.y = 0; C.arms.forEach((a) => { a.sh.rotation.x = 0; }); }
  }
}

/* ---------- 妞妞: the dog, in the market — follows you everywhere and barks at you ---------- */
function placeMarketDog() {
  if (!MK.dog) { MK.dog = makeDog(); sceneM.add(MK.dog.g); }
  const D = MK.dog; D.g.visible = true; D.g.position.set(-1.6, 0, -1.2); D.g.rotation.set(0, 0, 0);
  MK.dogT = 0; MK.barkT = 3.2; MK.dogSit = 0; MK.dogSaid = false; MK.dogSide = 1;
}
function bark(D) {
  D.barkA = 0.25;
  if (!S.ctx) return;
  const sp = spatial(D.g.position.x, D.g.position.z), v = Math.min(1, 0.35 + sp.vol);
  for (const w of [0, 0.17]) {   // "wuf-wuf" (placeholder, no recording yet)
    noiseHit({ type: 'bandpass', f: 850, q: 1.6, peak: 0.24 * v, dec: 0.07, when: w, pan: sp.pan });
    tone({ f: 560, f2: 270, type: 'square', peak: 0.05 * v, dec: 0.09, when: w, pan: sp.pan });
  }
  if (!MK.dogSaid && !(ui.sub.style.opacity > 0)) { MK.dogSaid = true; sayLine('妞妞：汪！汪汪！', 2); }
}
function animMarketDog(dt) {
  const D = MK.dog; if (!D || !D.g.visible) return;
  MK.dogT += dt;
  // where it wants to be: a little ahead of you, off to one side, so it's always there when you look
  const fx = -Math.sin(G.yaw), fz = -Math.cos(G.yaw);
  if (Math.random() < dt * 0.15) MK.dogSide *= -1;
  let tx = G.pos.x + fx * 2.3 + fz * -0.7 * MK.dogSide, tz = G.pos.z + fz * 2.3 + fx * 0.7 * MK.dogSide;
  tx = Math.max(-2.7, Math.min(2.7, tx)); tz = Math.max(MK_ZMIN, Math.min(MK_ZMAX, tz));
  const p = D.g.position, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
  const moving = d > (MK.dogMove ? 0.15 : 0.6); MK.dogMove = moving;
  if (moving) {
    const sp = Math.min(4.2, 1.2 + d * 2.2); p.x += dx / d * Math.min(d, sp * dt); p.z += dz / d * Math.min(d, sp * dt);
    const yaw = Math.atan2(dx, dz); let dy = yaw - D.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); D.g.rotation.y += dy * Math.min(1, dt * 10);
    const ph = MK.dogT * 16; D.legs.forEach((L, i) => { L.rotation.x = Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.7; L.rotation.z = 0; });
    D.body.rotation.x = 0; D.body.position.y = 0.24 + Math.abs(Math.sin(ph)) * 0.03; D.head.rotation.set(-0.1, 0, 0);
    MK.dogSit = Math.max(0, MK.dogSit - dt * 4);
  } else {
    // sit, face you, tail going
    MK.dogSit = Math.min(1, MK.dogSit + dt * 4); const k = MK.dogSit;
    const ty = Math.atan2(camera.position.x - p.x, camera.position.z - p.z); let dy = ty - D.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); D.g.rotation.y += dy * Math.min(1, dt * 6);
    D.body.rotation.x = -0.55 * k; D.body.position.y = 0.24 + 0.02 * k;
    D.legs.forEach((L, i) => { L.rotation.x = (i < 2 ? 0.55 : -1.0) * k; L.rotation.z = 0; });
    D.head.rotation.set(0.4 * k + (D.barkA > 0 ? -0.35 : 0), 0, 0.22 + Math.sin(MK.dogT * 1.3) * 0.1);
  }
  // tree
  const ex = p.x - MK_TREE.x, ez = p.z - MK_TREE.z, ed = Math.hypot(ex, ez); if (ed < 2.6) { p.x = MK_TREE.x + ex / ed * 2.6; p.z = MK_TREE.z + ez / ed * 2.6; }
  D.tail.rotation.z = Math.sin(MK.dogT * 18) * 0.7;
  D.barkA = Math.max(0, (D.barkA || 0) - dt);
  D.jaw.rotation.x = D.barkA > 0 ? 0.6 * Math.abs(Math.sin(D.barkA * 25)) : 0.1 + Math.abs(Math.sin(MK.dogT * 9)) * 0.12;
  // barking at you, now and then (more when it has just caught up)
  MK.barkT -= dt; if (MK.barkT <= 0 && !MK.card) { bark(D); MK.barkT = (moving ? 2.8 : 1.8) + Math.random() * 2.2; }
}

/* ---------- warm music for the market: a music box, soft chords, a little sleigh bell ---------- */
// [semitones above C5 (or null for a rest), beats]; chords: one per bar of 3 beats, root as semitones above C3, 'M' / 'm' / '7'
const SONGS = [
  { pick: 1, mel: [[-5, 1], [0, 1], [0, .5], [2, .5], [0, .5], [-1, .5], [-3, 1], [-3, 1], [-3, 1], [2, 1], [2, .5], [4, .5], [2, .5], [0, .5], [-1, 1], [-5, 1], [-5, 1], [4, 1], [4, .5], [5, .5], [4, .5], [2, .5], [0, 1], [-3, 1], [-5, .5], [-5, .5], [-3, 1], [2, 1], [-1, 1], [0, 3]],
    ch: [[0, 'M'], [5, 'M'], [2, '7'], [7, 'M'], [4, '7'], [9, 'm'], [2, '7'], [0, 'M']] },   // We Wish You a Merry Christmas (traditional)
  { pick: 1, mel: [[-5, .75], [-5, .25], [-3, 1], [-5, 1], [0, 1], [-1, 2], [-5, .75], [-5, .25], [-3, 1], [-5, 1], [2, 1], [0, 2], [-5, .75], [-5, .25], [7, 1], [4, 1], [0, 1], [-1, 1], [-3, 2], [5, .75], [5, .25], [4, 1], [0, 1], [2, 1], [0, 3]],
    ch: [[0, 'M'], [7, '7'], [7, '7'], [0, 'M'], [5, 'M'], [0, 'M'], [7, '7'], [0, 'M']] },   // Happy Birthday to You (traditional)
];
function startWarmMusic() {
  if (!S.ctx) return;
  MK.song = 0; MK.ev = buildSongEvents(SONGS[0]); MK.evI = 0; MK.songT0 = S.ctx.currentTime + 0.35; MK.warm = true;
}
function buildSongEvents(song) {
  const ev = [], beat = 60 / 104; let t = 0;
  for (const [n, b] of song.mel) { if (n !== null) ev.push({ t: t * beat, kind: 'mel', n, d: b * beat }); t += b; }
  const bars = song.ch.length;
  song.ch.forEach(([r, q], i) => {
    const t0 = (song.pick + i * 3) * beat, notes = q === 'm' ? [0, 3, 7] : q === '7' ? [0, 4, 10] : [0, 4, 7];
    ev.push({ t: t0, kind: 'bass', n: r - 24, d: 3 * beat });
    for (const k of notes) ev.push({ t: t0, kind: 'pad', n: r + k - 12, d: 2.9 * beat });
    for (const bb of [1, 2]) ev.push({ t: t0 + bb * beat, kind: 'bell', d: 0 });
  });
  ev.sort((a, b) => a.t - b.t); ev.len = (song.pick + bars * 3 + 3) * beat; return ev;
}
function scheduleWarmMusic() {
  const ctx = S.ctx; if (!ctx || !MK.warm) return;
  while (true) {
    if (MK.evI >= MK.ev.length) { MK.songT0 += MK.ev.len; MK.song = (MK.song + 1) % SONGS.length; MK.ev = buildSongEvents(SONGS[MK.song]); MK.evI = 0; }
    const e = MK.ev[MK.evI], when = MK.songT0 + e.t; if (when > ctx.currentTime + 0.3) break;
    MK.evI++; if (when < ctx.currentTime - 0.05) continue;
    const f = 523.25 * Math.pow(2, (e.n || 0) / 12), rv = farVerb();
    if (e.kind === 'mel') musicBox(f, when, 0.34, 0.0001);
    else if (e.kind === 'pad') { const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 1100; g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(0.035, when + 0.25); g.gain.setValueAtTime(0.035, when + e.d - 0.3); g.gain.linearRampToValueAtTime(0.0001, when + e.d); o.connect(lp).connect(g); g.connect(S.master); const sd = ctx.createGain(); sd.gain.value = 0.5; g.connect(sd).connect(rv); o.start(when); o.stop(when + e.d + 0.05); }
    else if (e.kind === 'bass') { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(0.16, when + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, when + e.d); o.connect(g).connect(S.master); o.start(when); o.stop(when + e.d + 0.05); }
    else if (e.kind === 'bell') noiseHit({ type: 'highpass', f: 6500, peak: 0.03, dec: 0.07, when: Math.max(0, when - ctx.currentTime) });
  }
}

window.__kepz.sc = SC; window.__kepz.mk = { MK, enter: () => enterMarket(), im: () => interactMarket(), throw: (c) => throwMarketBall(c), get scene() { return sceneM; } };

/* the birthday build's start window: the courtyard court behind it, the camera slowly looking across */
function bdPreview(dt, now) {
  const O = ZONE.courtG.position;
  G.pos.set(O.x + 3.5, 0, O.z + 3.2); G.vx = G.vz = 0;   // at the free-throw end, the basket and the lamps in view
  G.yaw = Math.atan2(-(12.55 - 3.5), -(-3.2)) + Math.sin(now / 9000) * 0.35; G.pitch = 0.16;
  updateL3(dt);
}
if (BD) { try { startLevel3('l3', true); L3.preview = true; } catch (e) { console.error(e); } }
