'use strict';
/* =========================================================
   LEVEL 2 — 晚間活動時間（女工宿舍二樓）
   ========================================================= */
const scene2 = new THREE.Scene();
const D_FOG_ON = new THREE.Color(0x0b1214), D_FOG_OFF = new THREE.Color(0x020304);
scene2.background = D_FOG_ON.clone();
scene2.fog = new THREE.Fog(D_FOG_ON.clone(), 3, 30);   // long, fading views down the endless corridor
const H2 = 2.9, PITCH = 5, ROOM_Z0 = -5.3, COR_Z1 = 2.6;
const xcOf = (n) => (n - 201) * PITCH;            // room 201 at x = 0
const doorXOf = (n) => xcOf(n) - 1.5;              // door near the left of each room's corridor wall
const L2 = {
  built: false, phase: 'k202', answered202: false, knocked203: false, open: { 201: true, 202: false, 203: false }, doorT: {},
  lastRoom: null, musicRoom: 203, changed202: false, onBunk: null, holding: false, level: 1, flickT: 0, ended: false,
  radioOn: { 202: true, 203: true }, entered203: false, note: null, extension: false, stepT: 0, nextStrum: 0, step: 0,
  dribbleT: 0, doorSlamT: 20, blipT: 14, mod: 0, pickMod: 0, stairMod: 4,
};
const COL2 = [], hits2 = [];
const col2 = (cx, cz, w, d, list = COL2) => list.push([cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2]);
const END_COL = [], DOOR_COL2 = {};

/* ---------- textures & materials ---------- */
function fitText(g, t, x, y, maxW, size, font) {
  let s = size; g.font = `bold ${s}px ${font}`;
  while (g.measureText(t).width > maxW && s > 8) { s -= 1; g.font = `bold ${s}px ${font}`; }
  g.fillText(t, x, y);
}
function sloganTex(l1, l2, fg = '#b01a16') {
  return textTex(256, 128, (g) => {
    paper(g, 256, 128, '#efe6cd');
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
    fitText(g, l1, 128, l2 ? 48 : 64, 236, 52, SERIF);
    if (l2) { g.fillStyle = '#22231f'; fitText(g, l2, 128, 98, 230, 28, SERIF); }
  });
}
const D2T = {
  mattress: makeTex(32, 32, (g) => { g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#5d79a8'; for (let x = 0; x < 32; x += 8) g.fillRect(x, 0, 3, 32); grain(g, 32, 32, 14); }),
  quilt: makeTex(32, 32, (g) => { g.fillStyle = '#e8d6c6'; g.fillRect(0, 0, 32, 32); speckle(g, 32, 32, 70, ['#c8434f', '#e07a8a', '#6f9a5a', '#d9a03a'], 1.5, 3.5); grain(g, 32, 32, 10); }),
  quilt2: makeTex(32, 32, (g) => { g.fillStyle = '#c9d9e2'; g.fillRect(0, 0, 32, 32); speckle(g, 32, 32, 60, ['#3a6fcf', '#e8eef2', '#7aa0c8'], 1.5, 3.5); grain(g, 32, 32, 10); }),
  locker: makeTex(32, 64, (g) => {
    g.fillStyle = '#7d8c86'; g.fillRect(0, 0, 32, 64); g.fillStyle = '#5b6863';
    for (let i = 0; i < 5; i++) { g.fillRect(8, 6 + i * 3, 16, 1); g.fillRect(8, 50 + (i % 3) * 3, 16, 1); }
    g.fillStyle = '#c8cfcc'; g.fillRect(26, 28, 3, 9); g.fillStyle = '#efe6cd'; g.fillRect(9, 22, 14, 6);
    g.strokeStyle = '#3e4844'; g.strokeRect(0.5, 0.5, 31, 63); grain(g, 32, 64, 14);
  }),
  radio: makeTex(64, 32, (g) => {
    g.fillStyle = '#3a3532'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#1c1a19';
    for (let y = 5; y < 28; y += 3) for (let x = 4; x < 30; x += 3) g.fillRect(x, y, 1.5, 1.5);
    g.fillStyle = '#c9b98a'; g.fillRect(36, 6, 24, 8); g.fillStyle = '#7a1d16'; g.fillRect(44, 6, 1, 8);
    g.fillStyle = '#b8b8b0'; g.beginPath(); g.arc(42, 23, 4, 0, 6.3); g.fill(); g.beginPath(); g.arc(54, 23, 4, 0, 6.3); g.fill();
  }),
  falls: textTex(128, 96, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 50); sky.addColorStop(0, '#3a6aa8'); sky.addColorStop(1, '#a9c4dc');
    g.fillStyle = sky; g.fillRect(0, 0, 128, 96);
    g.fillStyle = '#e9eef0'; g.beginPath(); g.ellipse(30, 14, 18, 5, 0, 0, 6.3); g.fill(); g.beginPath(); g.ellipse(92, 22, 22, 6, 0, 0, 6.3); g.fill();
    g.fillStyle = '#2f4a2a'; g.fillRect(0, 44, 128, 52);
    g.fillStyle = '#3f5f34'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(i * 16, 46, 12, 6, 0, 0, 6.3); g.fill(); }
    g.fillStyle = '#e8f0f2'; [[30, 10], [54, 14], [80, 9], [100, 12]].forEach(([x, w]) => g.fillRect(x, 46, w, 34));
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, 80, 128, 16);
    g.strokeStyle = '#efe6cd'; g.lineWidth = 4; g.strokeRect(0, 0, 128, 96); grain(g, 128, 96, 16);
  }),
  ball: makeTex(64, 32, (g) => {
    g.fillStyle = '#c4612a'; g.fillRect(0, 0, 64, 32); speckle(g, 64, 32, 200, ['#a94f1e', '#d6743a'], 0.8, 1.6);
    g.strokeStyle = '#2a1a10'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(0, 16); g.lineTo(64, 16); g.moveTo(16, 0); g.lineTo(16, 32); g.moveTo(48, 0); g.lineTo(48, 32); g.stroke();
    g.beginPath(); g.ellipse(32, 16, 10, 16, 0, 0, 6.3); g.stroke();
  }),
  frosted: makeTex(32, 32, (g) => { g.fillStyle = '#1b2427'; g.fillRect(0, 0, 32, 32); speckle(g, 32, 32, 300, ['#26323a', '#141b1e', '#2e3b42'], 0.6, 1.4); }),
  roll: textTex(128, 160, (g) => {
    paper(g, 128, 160, '#f2eee2');
    g.fillStyle = '#121212'; g.textAlign = 'center'; g.font = `bold 15px ${SERIF}`; g.fillText('晚 間 點 名 表', 64, 20);
    g.textAlign = 'left'; g.font = `9px ${FONT}`;
    const rows = [['201', '秀琴 ✓　春美 ✓'], ['', '玉珠 ✓　0347 未歸'], ['202', '麗卿 ✓　淑芬 ✓'], ['', '月娥 ✓　美心 未歸'], ['203', '碧霞 ✓　素貞 ✓'], ['', '阿蘭 ✓　莉華 未歸']];
    rows.forEach(([a, b], i) => { g.fillText(a, 10, 44 + i * 16); g.fillText(b, 34, 44 + i * 16); });
    g.font = `8px ${FONT}`; g.fillText('22:00 熄燈　舍監 查房', 22, 148);
  }),
};
D2T.numbers = {};
function numberTex(n) {
  return D2T.numbers[n] || (D2T.numbers[n] = textTex(64, 32, (g) => {
    g.fillStyle = '#e9e2c8'; g.fillRect(0, 0, 64, 32); g.strokeStyle = '#2a2a26'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 61, 29);
    g.fillStyle = '#1b1b19'; g.font = `bold 22px "Courier New",monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 32, 17);
  }));
}
const nameTexCache = {}, nameMatCache = {};
const nameMat = (t) => nameMatCache[t] || (nameMatCache[t] = lam({ map: nameTex(t) }));
function nameTex(t) {
  return nameTexCache[t] || (nameTexCache[t] = textTex(64, 16, (g) => {
    g.fillStyle = '#f1ede0'; g.fillRect(0, 0, 64, 16); g.fillStyle = '#1b1b19'; g.font = `bold 11px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 32, 9);
  }));
}
const DM = {
  floor: lam({ map: TEX.terrazzo, color: 0xd8c8b8 }), dado: lam({ color: 0x8fae9c }), wall: M.wall, ceil: M.ceil,
  bunk: lam({ color: 0x6a2c24 }), slat: lam({ color: 0x5a3a26 }), mattress: lam({ map: D2T.mattress }), pillow: lam({ color: 0xeeeae0 }),
  quilt: lam({ map: D2T.quilt }), quilt2: lam({ map: D2T.quilt2 }), wood: lam({ color: 0x7a5032 }), woodDark: lam({ color: 0x4e3424 }),
  locker: lam({ map: D2T.locker }), lockerSide: lam({ color: 0x75837e }), radio: lam({ map: D2T.radio }), radioBody: lam({ color: 0x3a3532 }), falls: lam({ map: D2T.falls }),
  frosted: lam({ map: D2T.frosted }), door: lam({ color: 0x9fb39f }), doorFrame: lam({ color: 0x5c786b }),
  net: new THREE.MeshLambertMaterial({ color: 0xf4f2ea, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }),
  white: lam({ color: 0xe9e6dc }), roll: lam({ map: D2T.roll }), ball: lam({ map: D2T.ball }), cork: M.cork,
  safety: lam({ map: sloganTex('請注意人身安全', '外出結伴　夜歸登記') }), lockSign: lam({ map: sloganTex('寢室無人', '請記得上鎖', '#1d3d8a') }),
  curfew: lam({ map: sloganTex('熄燈時間', '晚間十時　請保持安靜', '#1f5a2a') }), stairSign: lam({ map: sloganTex('樓梯間', '往籃球場　↓', '#1d3d8a') }),
  washSign: lam({ map: sloganTex('盥洗室', null, '#1b1b19') }),
  cloth: [0xd8d2c0, 0x6f8fb8, 0xc85a5a, 0xe0c060, 0x7aa07a, 0xb07ac0, 0xf0f0ea].map(c => lam({ color: c, side: THREE.DoubleSide })),
};

/* ---------- geometry builders ---------- */
const d2B = new Builder(), var202A = new Builder(), var202B = new Builder();
const FIXT2 = [];   // ceiling light positions
function wallBox(b, x0, z0, x1, z1, y0 = 0, y1 = H2, colList = COL2) {
  const w = Math.max(Math.abs(x1 - x0), 0.2), d = Math.max(Math.abs(z1 - z0), 0.2), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = y1 - y0;
  b.add(box(w, h, d, 2), DM.wall, cx, y0 + h / 2, cz);
  if (y0 < 1.1) { const dh = Math.min(1.1, y1) - y0; b.add(box(w + 0.014, dh, d + 0.014, 1.2), DM.dado, cx, y0 + dh / 2, cz); }
  if (y0 < 1.1 && y1 > 1.1) b.add(box(w + 0.03, 0.03, d + 0.03), DM.doorFrame, cx, 1.1, cz);
  if (y0 === 0 && colList) col2(cx, cz, w, d, colList);
}
function fixture(b, x, z) {
  b.add(box(1.25, 0.05, 0.14), M.batten, x, H2 - 0.04, z);
  b.add(cyl(0.02, 0.02, 1.15, 6), M.tube, x, H2 - 0.09, z, 0, 0, Math.PI / 2);
  FIXT2.push([x, z]);
}
// one steel bunk bed (lower + upper), ladder at the foot end facing the room
function bunkBed(b, bx, bz, names, quilts, net = false) {
  const len = 1.96, wid = 0.94, ys = [0.4, 1.48];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(cyl(0.022, 0.022, 1.98, 6), DM.bunk, bx + sx * wid / 2, 0.99, bz + sz * len / 2);
  ys.forEach((y, k) => {
    for (const sx of [-1, 1]) b.add(box(0.03, 0.05, len), DM.bunk, bx + sx * wid / 2, y, bz);
    for (const sz of [-1, 1]) b.add(box(wid, 0.05, 0.03), DM.bunk, bx, y, bz + sz * len / 2);
    for (let i = 0; i < 9; i++) b.add(box(wid - 0.04, 0.015, 0.06), DM.slat, bx, y + 0.02, bz - len / 2 + 0.1 + i * 0.22);
    b.add(box(wid - 0.06, 0.09, len - 0.06), DM.mattress, bx, y + 0.07, bz);
    b.add(box(0.5, 0.09, 0.3), DM.pillow, bx, y + 0.16, bz - len / 2 + 0.22);
    b.add(box(0.72, 0.12, 0.42), quilts[k] ? DM.quilt : DM.quilt2, bx, y + 0.17, bz + len / 2 - 0.3);
    // head and foot boards (tubes)
    for (const sz of [-1, 1]) for (const hy of [0.22, 0.42]) b.add(box(wid, 0.025, 0.025), DM.bunk, bx, y + hy, bz + sz * len / 2);
    // name strip on the rail facing the room
    b.add(plane(0.2, 0.05), nameMat(names[k]), bx, y + 0.02, bz + len / 2 + 0.02, 0);
  });
  // upper guard rail
  b.add(box(0.025, 0.025, len * 0.7), DM.bunk, bx + wid / 2, ys[1] + 0.3, bz - len * 0.15);
  b.add(box(0.025, 0.025, len * 0.7), DM.bunk, bx - wid / 2, ys[1] + 0.3, bz - len * 0.15);
  // ladder at the foot end
  const lz = bz + len / 2 + 0.04;
  for (const sx of [-0.18, 0.18]) b.add(cyl(0.016, 0.016, 1.85, 5), DM.bunk, bx + sx, 0.925, lz);
  for (let y = 0.3; y < 1.8; y += 0.3) b.add(cyl(0.013, 0.013, 0.36, 5), DM.bunk, bx, y, lz, 0, 0, Math.PI / 2);
  if (net) b.add(box(wid + 0.04, 0.85, len + 0.04), DM.net, bx, ys[0] + 0.55, bz);
  col2(bx, bz + 0.04, wid + 0.06, len + 0.12);
}
function chair(b, x, z, ry) {
  b.addModel([
    [box(0.4, 0.03, 0.38), DM.wood, 0, 0.45, 0], [box(0.4, 0.3, 0.025), DM.wood, 0, 0.78, -0.18, 0, -0.08],
    ...[[-0.18, -0.16], [0.18, -0.16], [-0.18, 0.16], [0.18, 0.16]].map(([a, c]) => [box(0.03, 0.45, 0.03), DM.woodDark, a, 0.225, c]),
    [box(0.03, 0.45, 0.03), DM.woodDark, -0.18, 0.67, -0.18], [box(0.03, 0.45, 0.03), DM.woodDark, 0.18, 0.67, -0.18],
  ], x, 0, z, ry);
}
/* ---------- hanging clothes: real garment outlines (blouse, trousers, towel, track jacket), painted details ---------- */
const GARM = {
  blouse: [[-0.06, 0], [-0.17, -0.025], [-0.3, -0.11], [-0.26, -0.235], [-0.185, -0.2], [-0.2, -0.6], [0.2, -0.6], [0.185, -0.2], [0.26, -0.235], [0.3, -0.11], [0.17, -0.025], [0.06, 0], [0, -0.07]],
  trousers: [[-0.17, 0], [0.17, 0], [0.195, -0.82], [0.035, -0.82], [0.0, -0.26], [-0.035, -0.82], [-0.195, -0.82]],
  towel: (() => { const p = [[-0.17, 0], [0.17, 0], [0.17, -0.56]]; for (let i = 0; i <= 12; i++) p.push([0.17 - i * 0.34 / 12, -0.56 - (i % 2 ? 0.035 : 0)]); return p; })(),
  jacket: [[-0.075, 0], [-0.2, -0.03], [-0.29, -0.1], [-0.325, -0.6], [-0.245, -0.62], [-0.232, -0.21], [-0.212, -0.23], [-0.212, -0.64], [0.212, -0.64], [0.212, -0.23], [0.232, -0.21], [0.245, -0.62], [0.325, -0.6], [0.29, -0.1], [0.2, -0.03], [0.075, 0], [0, -0.09]],
};
const _garmGeo = {}, _garmMat = new Map();
let BAMBOO_M = null; const bambooMat = () => BAMBOO_M || (BAMBOO_M = lam({ map: makeTex(8, 32, (g) => { g.fillStyle = '#b89a5a'; g.fillRect(0, 0, 8, 32); g.fillStyle = 'rgba(80,60,20,.5)'; g.fillRect(0, 15, 8, 2); g.fillStyle = 'rgba(255,240,200,.25)'; g.fillRect(2, 0, 1, 32); }) }));
function garmentGeo(kind) {
  if (_garmGeo[kind]) return _garmGeo[kind];
  const pts = GARM[kind], sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  const g = new THREE.ShapeGeometry(sh), p = g.attributes.position, uv = g.attributes.uv;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x0) / (x1 - x0), (p.getY(i) - y0) / (y1 - y0));
  return (_garmGeo[kind] = g);
}
const GARM_COLS = ['#d8d2c0', '#6f8fb8', '#c85a5a', '#e0c060', '#7aa07a', '#b07ac0', '#f0f0ea', '#2f3f66', '#5a5a52', '#9fb4c4', '#b9ad8a'];
// pat: 0 plain, 1 stripes, 2 plaid, 3 small flowers, 4 polka dots — bold enough to read from across the courtyard
function garmentMat(kind, ci, pat = 0) {
  const key = kind + ci + '/' + pat; if (_garmMat.has(key)) return _garmMat.get(key);
  const col = GARM_COLS[ci % GARM_COLS.length], W = 64, H = 80;
  const tex = makeTex(W, H, (g) => {
    g.fillStyle = col; g.fillRect(0, 0, W, H); grain(g, W, H, 10);
    // bold, few-element patterns: they have to survive being 15 m away and a few pixels tall
    if (pat === 1) { g.fillStyle = 'rgba(250,248,240,.85)'; for (let y = 4; y < H; y += 16) g.fillRect(0, y, W, 6); }
    else if (pat === 2) { g.fillStyle = 'rgba(20,20,35,.4)'; for (let i = 0; i < W; i += 20) g.fillRect(i, 0, 8, H); for (let j = 0; j < H; j += 20) g.fillRect(0, j, W, 8); g.fillStyle = 'rgba(255,250,235,.45)'; for (let i = 12; i < W; i += 20) g.fillRect(i, 0, 2, H); for (let j = 12; j < H; j += 20) g.fillRect(0, j, W, 2); }
    else if (pat === 3) { for (let k = 0; k < 14; k++) { const x = (k * 37 + 7) % W, y = (k * 29 + 5) % H; g.fillStyle = ['#fffaf0', '#f5cf4e', '#e5788e'][k % 3]; for (let q = 0; q < 5; q++) { const an = q * 1.2566; g.beginPath(); g.arc(x + Math.cos(an) * 3.2, y + Math.sin(an) * 3.2, 2.6, 0, 7); g.fill(); } g.fillStyle = '#7a4a10'; g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); } }
    else if (pat === 4) { g.fillStyle = 'rgba(250,248,240,.92)'; for (let y = 6, r = 0; y < H; y += 14, r++) for (let x = (r % 2 ? 7 : 0) + 4; x < W; x += 14) { g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); } }
    const shade = (x, w, a) => { const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, 0, w, H); };
    if (kind === 'blouse') {
      for (const [x, a] of [[12, 0.12], [26, 0.08], [38, 0.1], [48, 0.12]]) shade(x, 7, a);              // soft folds
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(22, 0); g.lineTo(32, 10); g.lineTo(42, 0); g.lineTo(38, 0); g.lineTo(32, 6); g.lineTo(26, 0); g.fill();   // collar
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(31, 9, 2, H - 12);                                        // placket
      g.fillStyle = 'rgba(240,240,230,.9)'; for (let i = 0; i < 5; i++) g.fillRect(31, 16 + i * 12, 2, 2);   // buttons
      g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, 28, 9, 2); g.fillRect(W - 9, 28, 9, 2); g.fillRect(9, H - 3, W - 18, 2);   // sleeve and bottom hems
      g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(40, 22, 9, 9);                                             // breast pocket
    } else if (kind === 'trousers') {
      g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 0, W, 6);                                               // waistband
      g.fillStyle = 'rgba(0,0,0,.12)'; for (const x of [8, 22, 40, 54]) g.fillRect(x, 6, 1, 4);              // belt loops
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(16, 8, 1, H - 8); g.fillRect(47, 8, 1, H - 8);       // creases
      g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(31, 6, 2, 18);                                              // fly
      shade(2, 10, 0.12); shade(52, 10, 0.12); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, H - 3, W, 3);
    } else if (kind === 'towel') {
      g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(0, 10, W, 3); g.fillRect(0, H - 18, W, 3);
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 14, W, 4); g.fillRect(0, H - 22, W, 4);               // woven bands
      for (let y = 0; y < H; y += 2) { g.fillStyle = `rgba(0,0,0,${0.03 + (y % 4 ? 0.02 : 0)})`; g.fillRect(0, y, W, 1); }   // terry texture
      g.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 1; x < W; x += 3) g.fillRect(x, H - 5, 1, 5);          // fringe
      shade(20, 12, 0.1);
    } else if (kind === 'jacket') {
      shade(14, 8, 0.12); shade(42, 8, 0.12);
      g.fillStyle = 'rgba(245,245,240,.92)'; for (const x of [3, 6, W - 8, W - 5]) g.fillRect(x, 8, 2, H - 14);   // two white stripes down each sleeve
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, H - 5, 12, 5); g.fillRect(W - 12, H - 5, 12, 5); g.fillRect(12, H - 4, W - 24, 4);   // ribbed cuffs and hem
      g.fillStyle = '#9a9a92'; g.fillRect(31, 8, 2, H - 12);                                                  // zipper
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(24, 0); g.lineTo(32, 9); g.lineTo(40, 0); g.fill();   // collar
    }
  });
  { // a darker rim and a damp, heavier hem so the outline reads against the wall
    const c2 = tex.image.getContext('2d'), gr = c2.createRadialGradient(W / 2, H * 0.45, W * 0.22, W / 2, H * 0.45, W * 0.75);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.38)'); c2.fillStyle = gr; c2.fillRect(0, 0, W, H);
    const gh = c2.createLinearGradient(0, H * 0.7, 0, H); gh.addColorStop(0, 'rgba(0,0,0,0)'); gh.addColorStop(1, 'rgba(0,0,0,.22)'); c2.fillStyle = gh; c2.fillRect(0, 0, W, H);
  }
  tex.anisotropy = 8;   // they are mostly seen steeply from below; keeps the patterns from smearing into a flat colour
  const m = lam({ map: tex, side: THREE.DoubleSide }); _garmMat.set(key, m); return m;
}
// one garment hanging from a line/pole at (x, top, z): wire hanger for tops, two pegs for the rest
function hangGarment(b, kind, ci, x, top, z, ry = 0, s = 1, pat = 0) {
  b.add(garmentGeo(kind), garmentMat(kind, ci, pat), x, top - (kind === 'blouse' || kind === 'jacket' ? 0.045 : 0.005) * s, z, ry, 0, 0, s, s, 1);
  const c = Math.cos(ry), sn = Math.sin(ry), at = (dx) => [x + dx * c, z - dx * sn];
  if (kind === 'blouse' || kind === 'jacket') {
    const [ax, az] = at(0); b.add(cyl(0.004, 0.004, 0.06, 3), M.steel, ax, top - 0.01, az);
    for (const sd of [-1, 1]) { const [hx, hz] = at(sd * 0.1 * s); b.add(cyl(0.004, 0.004, 0.23 * s, 3), M.steel, hx, top - 0.04, hz, ry, 0, sd * 1.25); }
  } else for (const sd of [-1, 1]) { const [px, pz] = at(sd * 0.12 * s); b.add(box(0.016, 0.05, 0.02), DM.wood, px, top - 0.005, pz, ry); }
}
function randomGarment(rr) { const r = rr(); return r < 0.4 ? 'blouse' : r < 0.6 ? 'trousers' : r < 0.9 ? 'towel' : 'jacket'; }
function foldedClothes(b, x, z, rr, n = 3) { for (let i = 0; i < n; i++) b.add(box(0.28, 0.035, 0.22), DM.cloth[(rr() * DM.cloth.length) | 0], x + (rr() - 0.5) * 0.02, 0.8 + i * 0.037, z, (rr() - 0.5) * 0.2); }
function spreadClothes(b, x, z, rr) { for (let i = 0; i < 3; i++) b.add(plane(0.5, 0.36), DM.cloth[(rr() * DM.cloth.length) | 0], x + (rr() - 0.5) * 0.6, 0.79 + i * 0.002, z + (rr() - 0.5) * 0.15, rr() * 3, -Math.PI / 2); }

// one four-person room. opts: { n, names[4], seed, variant: b for the swappable 202 items }
function room(b, n, names, seed, opts = {}) {
  const xc = xcOf(n), rr = rng(seed), colList = opts.colList || COL2;
  b.add(plane(4.8, -ROOM_Z0, 1.4), DM.floor, xc, 0.001, ROOM_Z0 / 2, 0, -Math.PI / 2);
  b.add(plane(4.8, -ROOM_Z0, 3), DM.ceil, xc, H2, ROOM_Z0 / 2, 0, Math.PI / 2);
  // back wall with a frosted, barred window above the desk
  wallBox(b, xc - 2.6, ROOM_Z0 - 0.1, xc - 0.7, ROOM_Z0 + 0.1, 0, H2, colList);
  wallBox(b, xc + 0.7, ROOM_Z0 - 0.1, xc + 2.6, ROOM_Z0 + 0.1, 0, H2, colList);
  wallBox(b, xc - 0.7, ROOM_Z0 - 0.1, xc + 0.7, ROOM_Z0 + 0.1, 0, 1.25, colList);
  wallBox(b, xc - 0.7, ROOM_Z0 - 0.1, xc + 0.7, ROOM_Z0 + 0.1, 2.35, H2, null);
  b.add(plane(1.4, 1.1), DM.frosted, xc, 1.8, ROOM_Z0 + 0.02);
  for (let i = 1; i < 10; i++) b.add(box(0.016, 1.1, 0.016), M.metalDark, xc - 0.7 + i * 0.14, 1.8, ROOM_Z0 + 0.08);
  b.add(box(1.44, 0.04, 0.05), DM.doorFrame, xc, 1.8, ROOM_Z0 + 0.06); b.add(box(0.04, 1.1, 0.05), DM.doorFrame, xc, 1.8, ROOM_Z0 + 0.06);
  // partition wall to the right (the left one belongs to the previous room, or is built for the first room)
  wallBox(b, xc + 2.5 - 0.1, ROOM_Z0, xc + 2.5 + 0.1, -0.1, 0, H2, colList);
  if (opts.leftWall) wallBox(b, xc - 2.5 - 0.1, ROOM_Z0, xc - 2.5 + 0.1, -0.1, 0, H2, colList);
  // two bunk beds against the side walls
  bunkBed(b, xc - 1.9, -4.25, [names[0], names[1]], [rr() < 0.5, rr() < 0.5], rr() < 0.3);
  bunkBed(b, xc + 1.9, -4.25, [names[2], names[3]], [rr() < 0.5, rr() < 0.5], rr() < 0.4);
  // desk at the centre of the back wall
  b.add(box(1.3, 0.04, 0.6), DM.wood, xc, 0.76, ROOM_Z0 + 0.42);
  for (const [a, c] of [[-0.6, -0.26], [0.6, -0.26], [-0.6, 0.26], [0.6, 0.26]]) b.add(box(0.04, 0.74, 0.04), DM.woodDark, xc + a, 0.37, ROOM_Z0 + 0.42 + c);
  b.add(box(0.5, 0.14, 0.5), DM.woodDark, xc + 0.35, 0.64, ROOM_Z0 + 0.42);
  col2(xc, ROOM_Z0 + 0.42, 1.34, 0.64, colList);
  // things on the desk
  b.add(box(0.32, 0.17, 0.12), DM.radioBody, xc - 0.38, 0.865, ROOM_Z0 + 0.3);
  b.add(plane(0.3, 0.15), DM.radio, xc - 0.38, 0.865, ROOM_Z0 + 0.362);
  b.add(cyl(0.008, 0.008, 0.36, 4), M.metalDark, xc - 0.38, 1.05, ROOM_Z0 + 0.3, 0, 0, 0.3);
  b.add(cyl(0.06, 0.06, 0.32, 10), M.red, xc + 0.5, 0.94, ROOM_Z0 + 0.25);
  b.add(cyl(0.065, 0.065, 0.04, 10), M.cream, xc + 0.5, 1.12, ROOM_Z0 + 0.25);
  for (let i = 0; i < 4; i++) b.add(box(0.2, 0.03, 0.27), DM.cloth[(rr() * 7) | 0], xc + 0.1, 0.795 + i * 0.03, ROOM_Z0 + 0.32, rr() * 0.3);
  b.add(box(0.12, 0.17, 0.02), M.metalDark, xc - 0.05, 0.86, ROOM_Z0 + 0.2, 0, -0.2);   // mirror stand
  // lockers by the door wall
  for (let i = 0; i < 4; i++) {
    const lx = xc + 0.35 + i * 0.5;
    if (opts.lockerHole && i === 3) { for (const sx of [-0.23, 0.23]) b.add(box(0.02, 1.8, 0.48), DM.lockerSide, lx + sx, 0.9, -0.38); b.add(box(0.48, 0.02, 0.48), DM.lockerSide, lx, 1.79, -0.38); continue; }
    b.add(box(0.48, 1.8, 0.48), DM.locker, lx, 0.9, -0.38);
  }
  col2(xc + 1.1, -0.38, 2.0, 0.5, colList);
  // clothes line with towels and shirts
  b.add(cyl(0.004, 0.004, 2.8, 3), M.metalDark, xc, 2.25, -2.9, 0, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++) { const k = randomGarment(rr); hangGarment(b, k === 'trousers' ? 'towel' : k, (rr() * 9) | 0, xc - 1.1 + i * 0.55, 2.25, -2.9, (rr() - 0.5) * 0.15, 0.85, [0, 1, 2, 3, 4][(rr() * 5) | 0]); }
  // basins under the lower bunks
  for (const s of [-1, 1]) b.add(cyl(0.22, 0.17, 0.1, 12, true), s < 0 ? M.red : M.blue, xc + s * 1.9, 0.05, -3.0);
  // poster above the left bunk, calendar by the door, clock above the lockers
  b.add(plane(0.8, 0.6), DM.falls, xc - 2.39, 2.35, -4.2, Math.PI / 2);
  b.add(plane(0.26, 0.34), M.calendar, xc - 0.7, 1.55, -0.105, Math.PI);
  b.add(cyl(0.16, 0.16, 0.04, 14), M.metalDark, xc + 1.1, 2.45, -0.12, 0, Math.PI / 2);
  b.add(plane(0.3, 0.3), M.clock, xc + 1.1, 2.45, -0.142, Math.PI);
  // chairs pulled out from the desk
  const cv = opts.chairs || [[xc - 0.35, ROOM_Z0 + 1.05, 0.5 + rr() * 0.6], [xc + 0.45, ROOM_Z0 + 1.1, -0.4 - rr() * 0.5]];
  if (!opts.noChairs) cv.forEach(([x, z, r]) => chair(opts.chairB || b, x, z, r));
  if (!opts.noClothes) foldedClothes(opts.clothB || b, xc - 0.05, ROOM_Z0 + 0.62, rr, 3);
  fixture(b, xc, -2.6);
  return xc;
}

// the corridor is one module (rooms 201–203, 15 m) repeated forever in both directions;
// the player's x wraps inside one module while L2.mod counts modules walked
const MOD = 15, MOD_X0 = -2.5, COPIES = [-3, -2, -1, 0, 1, 2, 3], STAIR_LOCAL = -1.0;
function buildLevel2() {
  // same textured surface built twice (wall pieces meeting, floors, ceilings): share world-space UVs so overlaps don't shimmer
  M.wall.userData.worldUV = 2; M.ceil.userData.worldUV = 3; DM.floor.userData.worldUV = 1.4;
  if (L2.built) return; L2.built = true;
  const X0 = MOD_X0, X1 = MOD_X0 + MOD;
  d2B.add(plane(MOD, COR_Z1, 1.4), DM.floor, (X0 + X1) / 2, 0.001, COR_Z1 / 2, 0, -Math.PI / 2);
  d2B.add(plane(MOD, COR_Z1, 3), DM.ceil, (X0 + X1) / 2, H2, COR_Z1 / 2, 0, Math.PI / 2);
  wallBox(d2B, X0, COR_Z1 - 0.1, X1, COR_Z1 + 0.1);                                      // south wall
  let x = X0;
  for (const n of [201, 202, 203]) {
    const dx = doorXOf(n);
    wallBox(d2B, x, -0.1, dx - 0.45, 0.1); wallBox(d2B, dx - 0.45, -0.1, dx + 0.45, 0.1, 2.1, H2, null);
    for (const s2 of [-1, 1]) d2B.add(box(0.06, 2.1, 0.24), DM.doorFrame, dx + s2 * 0.48, 1.05, 0);
    d2B.add(box(0.8, 0.5, 0.3), DM.wood, dx + 1.0, 0.25, 0.27);                              // shoe rack
    const rr = rng(n);
    for (let i = 0; i < 6; i++) { if (n === 202 && i === 4) continue; d2B.add(box(0.11, 0.07, 0.24), DM.cloth[(rr() * 7) | 0], dx + 0.7 + (i % 3) * 0.22, 0.12 + Math.floor(i / 3) * 0.25 + 0.04, 0.27); }
    col2(dx + 1.0, 0.27, 0.84, 0.34);
    d2B.add(plane(0.34, 0.17), DM.lockSign, dx + 1.0, 1.55, 0.11);
    x = dx + 0.45;
  }
  wallBox(d2B, x, -0.1, X1, 0.1);
  // corridor dressing (repeats with every module)
  d2B.add(box(1.3, 0.9, 0.03), DM.doorFrame, 1.2, 1.6, COR_Z1 - 0.12);
  d2B.add(plane(1.2, 0.8, 0.5), DM.cork, 1.2, 1.6, COR_Z1 - 0.14, Math.PI);
  d2B.add(plane(0.36, 0.45), DM.roll, 1.4, 1.62, COR_Z1 - 0.145, Math.PI);
  d2B.add(plane(0.3, 0.38), M.notice, 0.9, 1.6, COR_Z1 - 0.145, Math.PI);
  d2B.add(plane(0.84, 0.42), DM.safety, 4.6, 1.75, COR_Z1 - 0.12, Math.PI);
  d2B.add(plane(0.84, 0.42), DM.curfew, 9.4, 1.75, COR_Z1 - 0.12, Math.PI);
  d2B.add(plane(0.84, 0.42), DM.safety, 11.7, 1.75, COR_Z1 - 0.12, Math.PI);
  d2B.add(cyl(0.08, 0.08, 0.5, 10), M.red, 7.0, 0.75, COR_Z1 - 0.2);
  for (const fx of [0, 5, 10]) fixture(d2B, fx, COR_Z1 / 2);
  // rooms
  room(d2B, 201, ['秀琴', '0347', '春美', '玉珠'], 201, { lockerHole: true });
  room(d2B, 202, ['美心', '麗卿', '淑芬', '月娥'], 202, { chairB: var202A, clothB: var202A });
  room(d2B, 203, ['莉華', '碧霞', '素貞', '阿蘭'], 202, {});      // same seed: 203 is laid out exactly like 202
  { const xc = xcOf(202), rr = rng(9); chair(var202B, xc - 0.4, ROOM_Z0 + 1.2, Math.atan2(doorXOf(202) - (xc - 0.4), 0 - (ROOM_Z0 + 1.2))); chair(var202B, xc + 0.5, ROOM_Z0 + 1.25, Math.atan2(doorXOf(202) - (xc + 0.5), 0 - (ROOM_Z0 + 1.25))); spreadClothes(var202B, xc - 0.05, ROOM_Z0 + 0.42, rr); }
  d2B.add(box(0.2, 0.32, 0.2), DM.net, xcOf(202) - 1.42, 1.2, -3.2);                           // empty ball net
  L2.cup203 = new THREE.Vector3(xcOf(203) + 0.25, 0.83, ROOM_Z0 + 0.45);
  const cup202 = new THREE.Vector3(xcOf(202) + 0.25, 0.83, ROOM_Z0 + 0.45);
  for (const c of [cup202, L2.cup203]) d2B.add(cyl(0.04, 0.035, 0.09, 10), DM.white, c.x, c.y, c.z);
  // collision repeats too
  const base = COL2.slice(); COL2.push(...base.map(b => [b[0] - MOD, b[1], b[2] - MOD, b[3]]), ...base.map(b => [b[0] + MOD, b[1], b[2] + MOD, b[3]]));
  // build every copy of the module
  const xB = new Builder(); buildExtras201(xB);
  L2.lockerX = xcOf(201) + 1.85;
  L2.voidMat = new THREE.MeshBasicMaterial({ map: textTex(32, 64, (g) => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#000'); gr.addColorStop(0.7, '#020404'); gr.addColorStop(1, '#0c1a18'); g.fillStyle = gr; g.fillRect(0, 0, 32, 64); g.fillStyle = 'rgba(120,140,130,.25)'; for (let i = 0; i < 5; i++) g.fillRect(6, 40 + i * 5, 20, 1); }), fog: false });
  const parts = d2B.build(), pA = var202A.build(), pB = var202B.build(), pX = xB.build();
  const ballGeo = new THREE.SphereGeometry(0.12, 12, 8), leafGeo = box(0.86, 2.06, 0.04), knobGeo = box(0.05, 0.05, 0.08), noteGeo = plane(0.2, 0.14);
  L2.ballPos = new THREE.Vector3(xcOf(201) - 1.75, 1.72, -4.8);
  L2.notePos = new THREE.Vector3(L2.cup203.x + 0.06, 0.783, L2.cup203.z + 0.05);   // under 美心's warm cup
  L2.copies = COPIES.map(k => {
    const off = k * MOD, c = { k, plates: {}, doors: {} };
    for (const p of parts) { const m = new THREE.Mesh(p.geo, p.mat); m.position.x = off; m.matrixAutoUpdate = false; m.updateMatrix(); scene2.add(m); }
    c.varA = new THREE.Group(); c.varB = new THREE.Group(); c.varB.visible = false; c.varA.position.x = c.varB.position.x = off;
    for (const p of pA) c.varA.add(new THREE.Mesh(p.geo, p.mat)); for (const p of pB) c.varB.add(new THREE.Mesh(p.geo, p.mat));
    scene2.add(c.varA, c.varB);
    for (const n of [201, 202, 203]) {
      const pl = new THREE.Mesh(plane(0.34, 0.17), lam({ map: numberTex(n) })); pl.userData.n = n; pl.position.set(doorXOf(n) + off, 2.32, 0.105); scene2.add(pl); c.plates[n] = pl;
      const g = new THREE.Group(), leaf = new THREE.Mesh(leafGeo, DM.door); leaf.position.set(0.43, 1.03, 0); g.add(leaf);
      const knob = new THREE.Mesh(knobGeo, M.steel); knob.position.set(0.76, 1.0, 0.03); g.add(knob);
      g.position.set(doorXOf(n) - 0.43 + off, 0, 0); scene2.add(g); c.doors[n] = g;
    }
    c.ball = new THREE.Mesh(ballGeo, DM.ball); c.ball.position.copy(L2.ballPos); c.ball.position.x += off; scene2.add(c.ball);
    // your locker (right-most in 201): hinged door + a dark way down behind it
    c.lockerDoor = new THREE.Group(); c.lockerDoor.position.set(L2.lockerX + 0.235 + off, 0, -0.636);
    { const lf = new THREE.Mesh(box(0.47, 1.78, 0.02), DM.locker); lf.position.set(-0.235, 0.9, 0); c.lockerDoor.add(lf); }
    scene2.add(c.lockerDoor);
    if (k !== 0) { const v = new THREE.Mesh(plane(0.46, 1.78), L2.voidMat); v.position.set(L2.lockerX + off, 0.9, -0.624); v.rotation.y = Math.PI; scene2.add(v); }   // (the home module has the real stairs)
    c.extras = new THREE.Group(); c.extras.position.x = off; c.extras.visible = false; for (const p of pX) c.extras.add(new THREE.Mesh(p.geo, p.mat)); scene2.add(c.extras);
    c.note = new THREE.Mesh(noteGeo, DM.white); c.note.position.copy(L2.notePos); c.note.position.x += off; c.note.rotation.set(-Math.PI / 2, 0, 0.5); c.note.visible = false; scene2.add(c.note);
    return c;
  });
  for (const n of [201, 202, 203]) { L2.doorT[n] = L2.open[n] ? 1 : 0; DOOR_COL2[n] = [doorXOf(n) - 0.45, -0.1, doorXOf(n) + 0.45, 0.1]; }
  L2.heldBall = new THREE.Mesh(ballGeo, DM.ball); L2.heldBall.position.set(0.22, -0.2, -0.5); L2.heldBall.visible = false; camera.add(L2.heldBall);
  // the stairwell door (appears once you have the ball, a few modules further east)
  L2.stairG = new THREE.Group();
  { const d = new THREE.Mesh(box(1.1, 2.2, 0.05), DM.door); d.position.set(0, 1.1, COR_Z1 - 0.15); L2.stairG.add(d);
    const h = new THREE.Mesh(box(0.05, 0.3, 0.07), M.steel); h.position.set(0.38, 1.05, COR_Z1 - 0.19); L2.stairG.add(h);
    for (const s2 of [-1, 1]) { const f = new THREE.Mesh(box(0.07, 2.25, 0.12), DM.doorFrame); f.position.set(s2 * 0.6, 1.12, COR_Z1 - 0.14); L2.stairG.add(f); }
    const sg = new THREE.Mesh(plane(0.84, 0.42), DM.stairSign); sg.position.set(0, 2.5, COR_Z1 - 0.12); sg.rotation.y = Math.PI; L2.stairG.add(sg); }
  L2.stairG.visible = false; scene2.add(L2.stairG);
  // steam over 美心's cup in 203
  L2.steam = [];
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xeeeeee, transparent: true, opacity: 0.18, depthWrite: false });
  for (let i = 0; i < 3; i++) { const sm = new THREE.Mesh(plane(0.07, 0.12), steamMat.clone()); sm.userData.t = i / 3; scene2.add(sm); L2.steam.push(sm); }
  // lights
  L2.amb = new THREE.AmbientLight(0x9cc3cc, 0.45); scene2.add(L2.amb);
  L2.pool = []; for (let i = 0; i < 7; i++) { const l = new THREE.PointLight(0xdcf5ff, 0, 7.5, 1.2); scene2.add(l); L2.pool.push(l); }
  // interactables (only in the module you are in — every module is the same, so progress is shared)
  const hit = (type, hx, y, z, w, h, d, data = {}) => { const m = new THREE.Mesh(box(w, h, d), M.hit); m.position.set(hx, y, z); m.userData = { type, ...data }; scene2.add(m); hits2.push(m); return m; };
  for (const n of [202, 203]) hit('door', doorXOf(n), 1.05, 0.1, 0.9, 2.1, 0.3, { n });
  hit('roll', 1.2, 1.6, COR_Z1 - 0.2, 1.2, 0.8, 0.2);
  for (const n of [201, 202, 203]) {
    const xc = xcOf(n);
    for (const s2 of [-1, 1]) hit('ladder', xc + s2 * 1.9, 0.9, -3.2, 0.5, 1.8, 0.3, { n, bx: xc + s2 * 1.9 });
    hit('radio', xc - 0.38, 0.86, ROOM_Z0 + 0.32, 0.36, 0.22, 0.2, { n });
    hit('locker', xc + 0.35, 0.9, -0.62, 0.5, 1.8, 0.1, { n });
  }
  hit('cup', cup202.x, 0.86, cup202.z, 0.2, 0.2, 0.2, { n: 202 });
  hit('cup', L2.cup203.x, 0.86, L2.cup203.z, 0.2, 0.2, 0.2, { n: 203 });
  hit('net', xcOf(202) - 1.42, 1.2, -3.2, 0.3, 0.4, 0.3);
  hit('letter', xcOf(201) + 0.1, 0.82, ROOM_Z0 + 0.32, 0.3, 0.12, 0.3);
  L2.ballHit = hit('ball', L2.ballPos.x, L2.ballPos.y, L2.ballPos.z, 0.34, 0.34, 0.34);
  L2.stairHit = hit('stairs', 0, -50, COR_Z1 - 0.2, 1.1, 2.2, 0.3);
  L2.lockerHit = hit('lockerDown', L2.lockerX, 0.9, -0.75, 0.5, 1.8, 0.3); L2.lockerHit.position.y = -50;
  buildLow();
  settleDepth();
}
// Everything that sits on a wall / floor / ceiling (trim, dado, signs, windows, furniture) wins a depth tie against it;
// floors lose ties against walls. Stops the flicker where two surfaces share a plane.
function settleDepth() {
  const base = new Set([M.wall, DM.wall, DM.lockerSide, ZONE.concrete]), back = new Set([DM.floor, M.floor, M.ceil, DM.ceil]), front = new Set([DM.doorFrame, M.cork]);
  const seen = new Set();
  scene2.traverse(o => {
    if (!o.isMesh && !o.isSprite) return;
    for (const mt of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!mt || seen.has(mt) || mt === M.hit || mt.isShaderMaterial) continue; seen.add(mt);
      if (base.has(mt)) continue;
      mt.polygonOffset = true;
      if (back.has(mt)) { mt.polygonOffsetFactor = 1; mt.polygonOffsetUnits = 2; } else if (front.has(mt)) { mt.polygonOffsetFactor = -2; mt.polygonOffsetUnits = -8; } else { mt.polygonOffsetFactor = -1; mt.polygonOffsetUnits = -4; }
    }
  });
}
// after the note in 203: things that weren't in 201 before (three pairs of sneakers, two steaming cups, two jackets)
function buildExtras201(b) {
  const xc = xcOf(201), rr = rng(77);
  for (const dx of [0.42, 0.56]) b.add(cyl(0.04, 0.035, 0.09, 10), DM.white, xc + dx, 0.83, ROOM_Z0 + 0.55);
  b.add(garmentGeo('jacket'), garmentMat('jacket', 2), xc + 0.6, 1.5, -0.64, Math.PI, 0, 0, 0.78, 0.78, 1);   // red track jacket on a locker door
  b.add(garmentGeo('jacket'), garmentMat('jacket', 1), xc + 1.1, 1.52, -0.64, Math.PI, 0, 0, 0.78, 0.78, 1);   // blue one next to it
  for (const hx of [0.6, 1.1]) b.add(box(0.03, 0.03, 0.04), M.steel, xc + hx, 1.52, -0.635);
  for (const dx of [0.6, 1.1]) b.add(box(0.06, 0.03, 0.06), M.metalDark, xc + dx, 1.47, -0.64);
}
function enterG201() {
  L2.phase = 'g201'; setObjective('回 201<small>球在妳床上……？</small>');
  for (const c of L2.copies) c.extras.visible = true;
}
function setVar202(changed) { for (const c of L2.copies) { c.varA.visible = !changed; c.varB.visible = changed; } }
function updateBall(dt) {
  const B = L2.ballSim, p = B.p, v = B.v, xc = xcOf(201), r = 0.12;
  if (B.rest) return;
  v.y -= 9.8 * dt; p.addScaledVector(v, dt);
  if (p.y < r) {
    p.y = r;
    if (v.y < -0.7) { const sp = spatial(p.x, p.z); sfx2.bounce({ ...sp, vol: Math.min(1, sp.vol * 1.6) * Math.min(1, -v.y / 4) }); v.y = -v.y * 0.5; }
    else { v.y = 0; B.floor = true; }
  }
  if (p.y <= r + 0.001) { const f = Math.exp(-0.45 * dt); v.x *= f; v.z *= f; }
  const xl = p.z > -3.15 ? xc - 2.25 : xc - 1.32, xr = p.z > -3.15 ? xc + 2.25 : xc + 1.32;
  if (p.x < xl) { p.x = xl; v.x = Math.abs(v.x) * 0.6; } if (p.x > xr) { p.x = xr; v.x = -Math.abs(v.x) * 0.6; }
  if (p.z < -4.5) { p.z = -4.5; v.z = Math.abs(v.z) * 0.6; } if (p.z > -0.8) { p.z = -0.8; v.z = -Math.abs(v.z) * 0.6; }
  const hs = Math.hypot(v.x, v.z);
  for (const c of L2.copies) { c.ball.position.set(p.x + c.k * MOD, p.y, p.z); c.ball.rotation.x += v.z * dt / r; c.ball.rotation.z -= v.x * dt / r; }
  L2.ballHit.position.copy(p); L2.ballHit.updateMatrixWorld();
  // rolling rumble on the terrazzo
  if (S.ctx) {
    if (!L2.roll) {
      const ctx = S.ctx, src = ctx.createBufferSource(); src.buffer = S.brown; src.loop = true; src.start();
      const lp = ctx.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = 260; lp.Q.value = 0.8;
      const g = ctx.createGain(); g.gain.value = 0; const pn = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
      src.connect(lp).connect(g).connect(pn).connect(S.master); L2.roll = { g, pn };
    }
    const sp = spatial(p.x, p.z), on = p.y <= r + 0.001;
    setGain(L2.roll.g, on ? Math.min(0.5, hs * 0.35) * Math.min(1, sp.vol * 1.8) : 0, 0.05);
    if (L2.roll.pn.pan) L2.roll.pn.pan.setTargetAtTime(sp.pan, S.ctx.currentTime, 0.05);
  }
  if (B.floor && hs < 0.04 && p.y <= r + 0.001) { B.rest = true; if (L2.roll) setGain(L2.roll.g, 0, 0.1); }
}
function setDoorRot(n, r) { for (const c of L2.copies) c.doors[n].rotation.y = r; }
// room numbers: 201–203 everywhere… until you take the ball, then they keep counting
function updatePlates() {
  for (const c of L2.copies) for (const [i, n0] of [201, 202, 203].entries()) {
    const n = L2.phase === 'stairs' ? 201 + 3 * (L2.mod - (L2.pickMod || 0) + c.k) + i : n0, pl = c.plates[n0];
    if (pl.userData.n !== n) { pl.userData.n = n; pl.material.map = numberTex(Math.max(1, n)); pl.material.needsUpdate = true; }
  }
}

/* ---------- notes (pixelated handwriting on paper) ---------- */
function showNote(lines, sign, after) {
  const cv = $('noteCanvas'), g = cv.getContext('2d'), W = cv.width, H = cv.height, r = rng(lines.join('').length);
  g.fillStyle = '#e3d6b0'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 6; i++) { const x = r() * W, y = r() * H, rr = 8 + r() * 26, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(130,95,40,0.14)'); gr.addColorStop(1, 'rgba(130,95,40,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  g.strokeStyle = 'rgba(70,100,150,0.35)'; for (let y = 22; y < H; y += 16) { g.beginPath(); g.moveTo(8, y + 0.5); g.lineTo(W - 8, y + 0.5); g.stroke(); }
  g.fillStyle = 'rgba(160,40,30,0.4)'; g.fillRect(22, 0, 1, H);
  g.fillStyle = 'rgba(28,34,72,0.9)'; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  lines.forEach((l, i) => { g.font = `11px ${SERIF}`; g.save(); g.translate(30, 19 + i * 16); g.rotate(-0.015 + r() * 0.02); g.fillText(l, 0, 0); g.restore(); });
  if (sign) { g.textAlign = 'right'; g.font = `11px ${SERIF}`; g.fillText(sign, W - 14, 19 + lines.length * 16 + 4); }
  const d = g.getImageData(0, 0, W, H); for (let i = 0; i < d.data.length; i += 4) { const n = (r() - 0.5) * 18; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n * 0.8; } g.putImageData(d, 0, 0);
  $('note').classList.add('show'); G.busy = true; L2.note = after || (() => { });
  noiseHit({ type: 'highpass', f: 2500, peak: 0.08, a: 0.02, dec: 0.15 });
}
function closeNote() {
  if (!L2.note) return;
  $('note').classList.remove('show'); G.busy = false; const f = L2.note; L2.note = null; f();
}
$('note').addEventListener('pointerdown', (e) => { e.preventDefault(); if (LEVEL === 2) closeNote(); });
function sayLine(text, dur = 2.6) { ui.sub.textContent = text; ui.sub.style.opacity = 1; clearTimeout(sayLine.t); sayLine.t = setTimeout(() => { ui.sub.style.opacity = 0; }, dur * 1000); }

/* ---------- sounds: guitar & clapping in a neighbouring room, radio, ball, drips ---------- */
const GUITAR = { G: [98, 123.47, 146.83, 196, 246.94, 392], C: [130.81, 164.81, 196, 261.63, 329.63], D: [146.83, 220, 293.66, 369.99], Em: [82.41, 123.47, 164.81, 196, 246.94, 329.63] };
const SONG = ['G', 'C', 'D', 'G', 'Em', 'C', 'D', 'G'];
const HUM = [392, 440, 493.88, 587.33, 493.88, 440, 392, 329.63, 392, 440, 392, 329.63, 293.66, 329.63, 392, 392];
function buildStrums() {
  const ctx = S.ctx, sr = ctx.sampleRate, out = {};
  for (const [name, fs] of Object.entries(GUITAR)) {
    const len = Math.floor(sr * 1.4), buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
    fs.forEach((f, si) => {   // Karplus–Strong plucked strings, strummed 14 ms apart
      const N = Math.round(sr / f), y = new Float32Array(len), off = Math.floor(si * 0.014 * sr);
      for (let i = 0; i < N; i++) y[i] = Math.random() * 2 - 1;
      for (let i = N; i < len; i++) y[i] = 0.4985 * (y[i - N] + (i > N ? y[i - N - 1] : 0));   // (reading y[-1] gave NaN and silenced the whole mix)
      for (let i = 0; i + off < len; i++) d[i + off] += y[i] * 0.16;
    });
    out[name] = buf;
  }
  return out;
}
function initL2Audio() {
  if (!S.ctx || L2.audio) return;
  const ctx = S.ctx, A = L2.audio = {};
  loadLockerSound(); loadBallSounds();
  A.strums = buildStrums();
  // music bus: muffled through walls, panned toward the room it comes from
  A.bus = ctx.createGain(); A.bus.gain.value = 0;
  A.lp = ctx.createBiquadFilter(); A.lp.type = 'lowpass'; A.lp.frequency.value = 800;
  A.pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
  A.bus.connect(A.lp).connect(A.pan).connect(S.master);
  // radio: AM hiss + a faint far-away tune
  A.radio = ctx.createGain(); A.radio.gain.value = 0;
  const rb = ctx.createBiquadFilter(); rb.type = 'bandpass'; rb.frequency.value = 1700; rb.Q.value = 0.9;
  const rs = ctx.createBufferSource(); rs.buffer = S.white; rs.loop = true; rs.start();
  const rsg = ctx.createGain(); rsg.gain.value = 0.25; rs.connect(rb).connect(rsg).connect(A.radio);
  A.radioTone = ctx.createGain(); A.radioTone.gain.value = 0.05; A.radioTone.connect(rb);
  A.radio.connect(S.master);
  L2.nextStrum = ctx.currentTime + 0.3; L2.step = 0;
}
function scheduleMusic() {
  const A = L2.audio, ctx = S.ctx; if (!A) return;
  const eighth = 60 / 84 / 2;
  while (L2.nextStrum < ctx.currentTime + 0.3) {
    const t = L2.nextStrum, st = L2.step, bar = Math.floor(st / 8) % SONG.length, pos = st % 8;
    const pattern = [1, 0, 1, 0.55, 0, 0.55, 1, 0.55];
    if (pattern[pos]) {
      const s = ctx.createBufferSource(); s.buffer = A.strums[SONG[bar]]; s.playbackRate.value = 1 + (Math.random() - 0.5) * 0.004;
      const g = ctx.createGain(); g.gain.value = pattern[pos] * 0.9; s.connect(g).connect(A.bus); s.start(t);
    }
    if (pos === 2 || pos === 6) {   // hand claps on 2 and 4, a few people slightly out of time
      for (let k = 0; k < 3; k++) {
        const src = ctx.createBufferSource(); src.buffer = S.white; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100 + k * 400; f.Q.value = 1.2;
        const g = ctx.createGain(); const tt = t + k * 0.012 + Math.random() * 0.01; g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(0.35, tt + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.07);
        src.connect(f).connect(g).connect(A.bus); src.start(tt, Math.random()); src.stop(tt + 0.1);
      }
    }
    if (pos % 2 === 0) {   // a hummed tune (several voices, no words)
      const note = HUM[(Math.floor(st / 2)) % HUM.length];
      for (const det of [1, 1.004, 0.997]) {
        const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = note * det;
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 1.5;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.06); g.gain.setValueAtTime(0.05, t + eighth * 1.6); g.gain.exponentialRampToValueAtTime(0.0001, t + eighth * 2);
        o.connect(f).connect(g).connect(A.bus); o.start(t); o.stop(t + eighth * 2 + 0.05);
      }
      // the radio plays the same tune, thin and distant
      const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = note;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.3, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + eighth * 1.8);
      o.connect(g).connect(A.radioTone); o.start(t); o.stop(t + eighth * 2);
    }
    L2.nextStrum += eighth; L2.step++;
  }
}
function synthBounce(sp) { sfx2.bounceSynth(sp); }
const sfx2 = {
  knock() { for (let i = 0; i < 3; i++) { noiseHit({ type: 'lowpass', f: 520, peak: 0.55, dec: 0.07, when: i * 0.24 }); tone({ f: 130, peak: 0.2, dec: 0.09, when: i * 0.24 }); } },
  murmur() { noiseHit({ f: 380, f2: 520, q: 3, peak: 0.12, a: 0.08, dec: 0.5 }); noiseHit({ f: 600, f2: 420, q: 3, peak: 0.06, a: 0.05, dec: 0.4, when: 0.35 }); },
  bounce(sp) { playBounce(sp, 'floor'); },
  bounceSynth(sp) { if (!S.ctx) return; const dest = spatialDest(sp); tone({ f: 72, peak: 0.5 * sp.vol, dec: 0.12, f2: 52, dest }); noiseHit({ type: 'lowpass', f: 380, peak: 0.35 * sp.vol, dec: 0.06, dest }); noiseHit({ type: 'lowpass', f: 300, peak: 0.12 * sp.vol, dec: 0.08, when: 0.13, dest }); },
  drip(sp) { if (!S.ctx) return; const dest = spatialDest(sp); tone({ f: 1400 + Math.random() * 500, f2: 700, peak: 0.08 * sp.vol, dec: 0.12, dest }); },
  slam(sp) { if (!S.ctx) return; const dest = spatialDest(sp); noiseHit({ type: 'lowpass', f: 260, peak: 0.6 * sp.vol, dec: 0.25, dest }); tone({ f: 60, peak: 0.25 * sp.vol, dec: 0.3, dest }); },
};

/* ---------- start / checkpoints ---------- */
// the ball in your hands: half of it showing at the bottom edge of the view
function placeHeldBall(down = 0) {
  const d = 0.55, fy = camera.fov * Math.PI / 360;
  L2.heldBall.position.set(0.03, -d * Math.tan(fy) + 0.01 - down, -d);
}
function startLevel2(cp) {
  buildLevel2();
  LEVEL = 2; G.ended = false; G.busy = false; G.seated = false; L2.ended = false;
  scene2.add(camera);
  if (tray.parent === camera) camera.remove(tray);
  ui.eat.style.display = 'none';
  setGain(S.hum, 0.45, 0.3); setGain(S.crowd, 0, 0.1);   // the same fluorescent hum as the canteen
  initL2Audio();
  G.pos.set(xcOf(201) - 1.5 + 0.6, 0, 1.3); G.yaw = -Math.PI / 2; G.pitch = 0; G.vx = G.vz = 0;
  L2.phase = 'k202'; setObjective('去 202 找美心<small>她們說好吃完飯一起去打籃球</small>');
  L2.zone = 'dorm'; G.y = 0; scene2.fog.near = 3; scene2.fog.far = 30;
  if (cp === 'l2-203' || cp === 'l2-stairs' || cp === 'l2-201' || cp === 'l2-court') {
    L2.answered202 = true; L2.open[202] = true; L2.doorT[202] = 1; L2.phase = 'k203';
    setObjective('去 203 找莉華<small>美心的紙條說她們先去 203</small>');
    G.pos.set(doorXOf(202) + 1.2, 0, 1.3);
  }
  if (cp === 'l2-201') {
    L2.open[203] = true; L2.doorT[203] = 1; L2.entered203 = true; L2.changed202 = true; setVar202(true);
    G.pos.set(doorXOf(203) + 0.4, 0, 1.2); G.yaw = Math.PI / 2;
    enterG201();
  }
  if (cp === 'l2-stairs' || cp === 'l2-court') {
    L2.open[203] = true; L2.doorT[203] = 1; L2.entered203 = true; L2.changed202 = true; setVar202(true);
    G.pos.set(doorXOf(201) + 0.3, 0, 1.0);
    takeBall(true);
    if (cp === 'l2-court') goCourt();
  }
  for (const n of [201, 202, 203]) setDoorRot(n, L2.doorT[n] * 1.6);
  updatePlates();
  for (const n of [202, 203]) if (L2.open[n]) { const i = hits2.findIndex(h => h.userData.type === 'door' && h.userData.n === n); if (i >= 0) hits2.splice(i, 1); }
  setTimeout(() => toast('看著東西按 E（手機按「互動」）。梯子可以爬上上舖。', 4), 1200);
}
// the locker door sound: a recorded iron door ('open the iron door', freesound_community via Pixabay).
// The door's motion below is keyed to that recording: latch click 0.225 s, slow creep, the loud swing from 1.94 s,
// a metal clank 3.41 s (the door jerks), slow creak, then it hits its stop at 5.225 s and bounces back a little.
const DOOR_KEYS = [[0, 0], [0.22, 0], [0.26, -0.035], [0.6, -0.045], [1.3, -0.12], [1.94, -0.3], [2.5, -0.82], [3.1, -1.28], [3.4, -1.4], [3.44, -1.425], [3.6, -1.44], [4.4, -1.64], [5.0, -1.8], [5.225, -1.86], [5.36, -1.78], [5.6, -1.84], [6.0, -1.83]];
function doorAngle(t) {
  const K = DOOR_KEYS; if (t <= 0) return 0; if (t >= K[K.length - 1][0]) return K[K.length - 1][1];
  let i = 0; while (K[i + 1][0] < t) i++;
  const [t1, p1] = K[i], [t2, p2] = K[i + 1], p0 = (K[i - 1] || K[i])[1], p3 = (K[i + 2] || K[i + 1])[1];
  const u = (t - t1) / (t2 - t1), u2 = u * u, u3 = u2 * u;   // Catmull-Rom through the keys
  return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
}
const DOOR_OPEN_T = 3.1;   // from here on the opening is wide enough to walk into
function loadLockerSound() {
  if (!S.ctx || S.lockerBuf || S.lockerLoading) return;
  S.lockerLoading = true;
  fetch(SOUNDS.lockerDoor).then(r => r.arrayBuffer()).then(ab => S.ctx.decodeAudioData(ab)).then(buf => { S.lockerBuf = buf; }).catch(() => { S.lockerLoading = false; });
}
// recorded basketball ('ball basketball drop', freesound_community via Pixabay): three single bounces, and a ball dropping in
const BOUNCE_CLIP = { starts: [0, 0.333, 0.666], dur: 0.283 };
function loadBallSounds() {
  if (!S.ctx || S.ballLoading) return; S.ballLoading = true;
  const dec = (url) => fetch(url).then(r => r.arrayBuffer()).then(ab => S.ctx.decodeAudioData(ab));
  dec(SOUNDS.bounces).then(b => { S.bounceBuf = b; }).catch(() => { });
  dec(SOUNDS.swish).then(b => { S.swishBuf = b; }).catch(() => { });
  dec(SOUNDS.claps).then(b => { S.clapBuf = b; }).catch(() => { });
  dec(SOUNDS.ballIn).then(b => {
    // find the first impact in the decoded clip (decoders may pad the start differently)
    const d = b.getChannelData(0), n = Math.min(d.length, Math.floor(b.sampleRate * 0.4)); let mx = 0; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(d[i]));
    let i0 = 0; while (i0 < n && Math.abs(d[i0]) < mx * 0.4) i0++;
    S.ballInBuf = b; S.ballInOff = i0 / b.sampleRate;
  }).catch(() => { });
}
// net swish ('basketball net swish sound', freesound_community via Pixabay): s = clip start, d = length, on = where the net sound begins
const SWISH_CLIPS = [{"s": 0.0, "d": 0.33, "on": 0.0282, "k": "clean"}, {"s": 0.38, "d": 0.32, "on": 0.0349, "k": "clean"}, {"s": 0.75, "d": 0.34, "on": 0.0126, "k": "clean"}, {"s": 1.14, "d": 0.3, "on": 0.0735, "k": "clean"}, {"s": 1.49, "d": 0.45, "on": 0.0066, "k": "dirty"}, {"s": 1.99, "d": 0.48, "on": 0.0186, "k": "dirty"}];
function playSwish(sp, rattled) {
  if (L3.log) L3.log.push([L3.t, 'swish', sp.vol]);
  if (!S.ctx || !S.swishBuf) return;
  const pool = SWISH_CLIPS.filter(c => c.k === (rattled ? 'dirty' : 'clean')), c = pool[(Math.random() * pool.length) | 0];
  const lead = 0.02, skip = Math.max(0, c.on - lead);   // the net starts sounding a moment before the ball's centre passes the rim
  const src = S.ctx.createBufferSource(); src.buffer = S.swishBuf;
  const g = S.ctx.createGain(); g.gain.value = Math.min(1.2, 0.35 + sp.vol * 1.2);
  src.connect(g).connect(spatialDest(sp)); src.start(S.ctx.currentTime, c.s + skip, c.d - skip);
}
// a crowd clapping ('claps', freesound_community via Pixabay) — and nobody anywhere.
// far: from the dark dorm windows, muffled, echoing between the blocks. near: all around you, dry, and it stops dead.
function playClaps(kind) {
  if (L3.log) L3.log.push([L3.t, 'claps-' + kind, 1]);
  if (!S.ctx || !S.clapBuf) return;
  const ctx = S.ctx, now = ctx.currentTime, src = ctx.createBufferSource(); src.buffer = S.clapBuf;
  const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
  g.gain.setValueAtTime(0.0001, now);
  if (kind === 'far') {
    lp.frequency.value = 1700; g.gain.setValueCurveAtTime(new Float32Array(24).map((_, i) => 0.75 * Math.pow(Math.sin(i / 23 * Math.PI / 2), 2) + 0.0001), now, 0.9);
    const dl = ctx.createDelay(1); dl.delayTime.value = 0.31; const fb = ctx.createGain(); fb.gain.value = 0.42; const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 1100;
    src.connect(lp).connect(g); g.connect(S.master); g.connect(dl); dl.connect(dlp).connect(fb).connect(dl); dlp.connect(S.master);
    src.start(now);
  } else {
    lp.frequency.value = 9000; g.gain.setValueCurveAtTime(new Float32Array(16).map((_, i) => 0.95 * Math.pow(Math.sin(i / 15 * Math.PI / 2), 2) + 0.0001), now, 0.3);   // swells in over 0.3 s
    const cut = now + 2.6; g.gain.setValueAtTime(0.95, cut); g.gain.linearRampToValueAtTime(0, cut + 0.012);   // as if every hand stopped at once
    src.connect(lp).connect(g).connect(S.master); src.start(now, 0.6); src.stop(cut + 0.05);
  }
}
function playBounce(sp, kind = 'floor') {
  if (L3.on && L3.log) L3.log.push([L3.t, kind, sp.vol]);
  if (!S.ctx) return;
  if (!S.bounceBuf) return synthBounce(sp);
  const ctx = S.ctx, src = ctx.createBufferSource(); src.buffer = S.bounceBuf;
  const rate = kind === 'board' ? 0.8 : kind === 'rim' ? 1.45 : 0.95 + Math.random() * 0.1; src.playbackRate.value = rate;
  const g = ctx.createGain(); g.gain.value = Math.min(1.2, sp.vol * (kind === 'rim' ? 0.75 : 1.1));
  src.connect(g).connect(spatialDest(sp));
  src.start(ctx.currentTime, BOUNCE_CLIP.starts[(Math.random() * 3) | 0], BOUNCE_CLIP.dur / rate);
}
function lockerSound() {
  if (!S.ctx || !S.lockerBuf) return false;
  const sp = spatial(L2.lockerX, -0.5); sp.bright = Math.max(0.85, sp.bright);
  const src = S.ctx.createBufferSource(); src.buffer = S.lockerBuf;
  const g = S.ctx.createGain(); g.gain.value = 0.95 * Math.max(0.6, Math.min(1, sp.vol * 2.2));
  src.connect(g).connect(spatialDest(sp)); src.start();
  return true;
}
function openLocker(silent) {
  if (L2.lockerOpen) return; L2.lockerOpen = true; L2.lockerT = silent ? 99 : 0; L2.lockerT0 = S.ctx ? S.ctx.currentTime : null;
  if (L2.audio) { setGain(L2.audio.bus, 0, 0.05); setGain(L2.audio.radio, 0, 0.15); }
  if (!silent) { if (!lockerSound()) L2.lockerT0 = null; setTimeout(() => sayLine('（身後）嘰——　鐵櫃的門，自己開了。', 5.0), 300); }
  setObjective('往下走');
}
function takeBall(silent) {
  L2.phase = 'stairs'; L2.holding = true;
  for (const c of L2.copies) c.ball.visible = false; L2.heldBall.visible = true;
  if (L2.roll) setGain(L2.roll.g, 0, 0.05); if (L2.ballSim) L2.ballSim.rest = true;
  { const i = hits2.indexOf(L2.ballHit); if (i >= 0) hits2.splice(i, 1); }
  L2.extension = true; L2.pickMod = L2.mod; L2.stairMod = 1e9; updatePlates();
  if (L2.audio) setGain(L2.audio.bus, 0, 0.02);
  if (!silent) { L2.flickT = 1.8; noiseHit({ type: 'lowpass', f: 300, peak: 0.4, dec: 0.3 }); }
  L2.ballT = 0;
  if (silent) openLocker(true);
  else setObjective('往下走');
}

/* ---------- interaction ---------- */
function roomOf(x, z) { if (z > -0.1) return null; const n = 201 + Math.round(x / PITCH); return n; }
function label2(h) {
  const u = h.userData, n = u.n;
  switch (u.type) {
    case 'door':
      if (L2.open[n]) return null;
      if (n === 202) return L2.answered202 ? '開門' : '敲門（202）';
      if (n === 203) return L2.phase === 'k202' || L2.phase === 's202' ? '203（莉華的寢室）' : (L2.knocked203 ? '開門（門沒鎖）' : '敲門（203）');
      return null;
    case 'roll': return '晚間點名表';
    case 'ladder': return L2.onBunk ? null : '爬上上舖';
    case 'radio': return L2.radioOn[n] ? '關掉收音機' : '收音機';
    case 'locker': return n === 201 ? '妳的鐵櫃' : n === 202 ? '美心的鐵櫃' : '莉華的鐵櫃';
    case 'cup': return n === 202 ? (L2.phase === 's202' ? '美心的茶杯（下面壓著紙）' : '美心的茶杯') : (L2.phase === 's203' ? '美心的茶杯？（下面壓著紙）' : '美心的茶杯');
    case 'net': return '掛籃球的網袋';
    case 'letter': return '家裡寄來的信';
    case 'ball': return L2.phase === 'g201' ? '拿起籃球' : '籃球';
    case 'stairs': return null;
    case 'lockerDown': return L2.lockerOpen ? '往下走' : null;
  }
  return null;
}
function interact2() {
  if (L2.zone && L2.zone !== 'dorm') return L3.on ? interactL3() : interactZone();
  if (L2.note) { closeNote(); return; }
  if (G.busy || L2.ended) return;
  const h = L2.curHit;
  // up on a bunk: use what you are looking at, otherwise climb down
  if (L2.onBunk && !(h && label2(h) && h.userData.type !== 'ladder')) { climbDown(); return; }
  if (!h) return;
  const u = h.userData, n = u.n;
  if (u.type === 'door' && !L2.open[n]) {
    if (n === 202) {
      if (!L2.answered202) {
        sfx2.knock(); G.busy = true;
        setTimeout(() => { sfx2.murmur(); sayLine('（202 房內）……請進。', 2.8); L2.answered202 = true; G.busy = false; }, 1500);
      } else { openDoor2(202); L2.phase = 's202'; setObjective('美心不在……<small>看看房間裡</small>'); }
    } else if (n === 203) {
      if (L2.phase === 'k202' || L2.phase === 's202') { toast('先去 202 找美心。', 2); return; }
      if (!L2.knocked203) { sfx2.knock(); G.busy = true; setTimeout(() => { toast('沒有人回應。', 2.5); L2.knocked203 = true; G.busy = false; }, 1800); }
      else { openDoor2(203); L2.phase = 's203'; L2.hintT = 0; for (const c of L2.copies) c.note.visible = true; setObjective('莉華也不在<small>桌上有個杯子還在冒煙</small>'); }
    }
  } else if (u.type === 'roll') {
    showNote(['晚間點名表', '201　秀琴 ✓　春美 ✓　玉珠 ✓　0347 未歸', '202　麗卿 ✓　淑芬 ✓　月娥 ✓　美心 未歸', '203　碧霞 ✓　素貞 ✓　阿蘭 ✓　莉華 未歸', '', '　　　　22:00 熄燈　舍監查房'], null);
  } else if (u.type === 'ladder') { climbUp(u.bx, n); }
  else if (u.type === 'radio') {
    L2.radioOn[n] = !L2.radioOn[n]; sfx.click(); toast(L2.radioOn[n] ? '收音機打開了。' : '收音機關掉了。', 1.8);
  } else if (u.type === 'locker') {
    sfx.rattle();
    toast(n === 201 ? '妳的鐵櫃。運動服不在裡面——妳已經穿在身上了。' : n === 202 ? '美心的鐵櫃。運動服和球鞋都不在。' : '莉華的鐵櫃。運動服也不在。', 3.5);
  } else if (u.type === 'cup') {
    if (n === 202 && L2.phase === 's202') {
      sfx.clink(0, 0.5);
      showNote(['我們先去 203 叫莉華。', '妳換好衣服就過來。'], '——美心', () => { L2.phase = 'k203'; setObjective('去 203 找莉華<small>美心的紙條說她們先去 203</small>'); });
    } else if (n === 203 && L2.phase === 's203') {
      sfx.clink(0, 0.5); toast('美心的杯子。……還是溫的。', 2.5);
      for (const c of L2.copies) c.note.visible = false;
      showNote(['球在妳床上。'], null, () => { setTimeout(() => toast('……這筆跡，好像是妳自己的。', 3.5), 400); enterG201(); });
    } else if (n === 203) toast('美心的杯子。……還是溫的。', 3);
    else toast('茶已經涼了。', 2);
  } else if (u.type === 'net') toast('掛籃球的網袋，空的。', 2.5);
  else if (u.type === 'letter') {
    showNote(['阿女：', '天冷了，衫褲著穿較燒咧。', '工廠若是傷辛苦就轉來，', '厝內攏好，免煩惱。'], '阿母　十一月廿日');
  } else if (u.type === 'ball') {
    if (L2.phase === 'g201') takeBall(false); else toast('一顆籃球。', 1.5);
  } else if (u.type === 'lockerDown' && L2.lockerOpen) startDescent();
}
function openDoor2(n) {
  L2.open[n] = true; sfx.creak();
  const i = hits2.findIndex(h => h.userData.type === 'door' && h.userData.n === n); if (i >= 0) hits2.splice(i, 1);
}
function climbUp(bx, n) {
  L2.onBunk = { bx, n, from: G.pos.clone() }; L2.climbT = 0;
  for (let i = 0; i < 3; i++) noiseHit({ type: 'lowpass', f: 900, peak: 0.2, dec: 0.05, when: i * 0.2 });
  G.yaw = 0; G.pitch = -0.35;
}
function climbDown() {
  const o = L2.onBunk; L2.onBunk = null; G.pos.set(o.bx, 0, -2.75); G.yaw = Math.PI; G.pitch = 0;
  for (let i = 0; i < 3; i++) noiseHit({ type: 'lowpass', f: 900, peak: 0.2, dec: 0.05, when: i * 0.2 });
}
function finishLevel2() {
  L2.ended = true; G.busy = true;
  if (L2.audio) setGain(L2.audio.radio, 0, 0.1);
  setTimeout(() => { ui.fade.style.opacity = 1; }, 600);
  setTimeout(() => {
    setGain(S.hum, 0, 0.2); document.exitPointerLock?.();
    $('endEyebrow').textContent = 'LEVEL 02 · DORMITORY';
    $('endTitle').textContent = '第二關　完成';
    $('endText').textContent = '中圈的三雙球鞋，排得整整齊齊。';
    $('stats').textContent = '點名表上，三個人都還是「未歸」';
    $('nextBtn').style.display = '';
    ui.end.style.display = 'flex'; ui.hud.style.display = 'none'; G.ended = true;
  }, 3600);
}

/* ---------- per-frame ---------- */
const ray2 = new THREE.Raycaster(); ray2.far = 2.3;
function collide2(p) {
  const lists = [COL2, END_COL];
  const dl = []; for (const n of [201, 202, 203]) if (!L2.open[n]) dl.push(DOOR_COL2[n]);
  lists.push(dl);
  for (let it = 0; it < 2; it++) for (const list of lists) for (const b of list) {
    const cx = Math.max(b[0], Math.min(p.x, b[2])), cz = Math.max(b[1], Math.min(p.z, b[3]));
    const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 < RADIUS * RADIUS && d2 > 1e-8) { const d = Math.sqrt(d2), push = RADIUS - d; p.x += dx / d * push; p.z += dz / d * push; }
  }
}
function update2(dt) {
  if (L2.zone && L2.zone !== 'dorm') return L3.on ? updateL3(dt) : updateZone(dt);
  G.time += dt; L2.t += dt;
  preUpdate(dt);
  // --- walking (same feel as level 1) ---
  if (!L2.onBunk && !G.busy && !L2.ended) {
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
    // the open locker is something you can walk into
    if (inLockerMouth()) G.pos.x = Math.max(L2.lockerX - 0.2, Math.min(L2.lockerX + 0.2, G.pos.x));
    else collide2(G.pos);
    if (G.pos.x >= MOD_X0 + MOD) { G.pos.x -= MOD; L2.mod++; updatePlates(); }
    else if (G.pos.x < MOD_X0) { G.pos.x += MOD; L2.mod--; updatePlates(); }
    camera.position.set(G.pos.x, EYE + Math.sin(G.bob) * 0.03 * CFG.bob, G.pos.z);
  } else { G.vx = G.vz = G.spd = 0; }
  if (L2.onBunk) {
    L2.climbT = Math.min(1, L2.climbT + dt * 2.2); const t = L2.climbT * L2.climbT * (3 - 2 * L2.climbT), o = L2.onBunk;
    camera.position.set(o.from.x + (o.bx - o.from.x) * t, EYE + (2.02 - EYE) * t, o.from.z + (-3.95 - o.from.z) * t);
  }
  camera.rotation.set(G.pitch, G.yaw, 0);
  // --- doors ---
  for (const n of [201, 202, 203]) {
    const tgt = L2.open[n] ? 1 : 0;
    if (L2.doorT[n] !== tgt) { L2.doorT[n] += Math.sign(tgt - L2.doorT[n]) * dt / 1.4; L2.doorT[n] = Math.max(0, Math.min(1, L2.doorT[n])); const e = 1 - Math.pow(1 - L2.doorT[n], 3); setDoorRot(n, e * 1.6); }
  }
  // --- where the player is: story triggers ---
  const rNow = roomOf(camera.position.x, camera.position.z);
  if (rNow !== L2.curRoom) { if (L2.curRoom) L2.lastRoom = L2.curRoom; L2.curRoom = rNow; }
  if (rNow === 203 && L2.phase === 's203' && !L2.entered203) { L2.entered203 = true; }
  if (L2.entered203 && !L2.changed202 && rNow !== 202) { L2.changed202 = true; setVar202(true); L2.radioOn[202] = true; }
  // stairwell door: fixed at an absolute module, shown when it is within sight
  if (L2.extension) { const dm = L2.stairMod - L2.mod, sx = STAIR_LOCAL + dm * MOD; L2.stairX = sx; L2.stairG.visible = Math.abs(dm) <= 3; L2.stairG.position.x = sx; L2.stairHit.position.set(sx, Math.abs(dm) <= 1 ? 1.1 : -50, COR_Z1 - 0.2); L2.stairHit.updateMatrixWorld(); }
  // the singing is always in the room next to you (or the one you just left)
  if (!L2.extension) {
    let mr = 203;
    if (rNow === 203) mr = 202; else if (rNow === 202) mr = L2.entered203 ? 201 : 203; else if (rNow === 201) mr = 202;
    else if (L2.lastRoom === 203) mr = 202; else if (L2.lastRoom === 202) mr = L2.entered203 ? 201 : 203;
    L2.musicRoom = mr;
  }
  // --- lights: the nearest fixtures, with flicker ---
  // --- lights: the nearest fixtures, with flicker ---
  dormLighting(dt, camera.position.x, camera.position.z);
  // --- steam over 美心's warm cup in 203 ---
  for (const s of L2.steam) {
    s.userData.t = (s.userData.t + dt * 0.35) % 1; const t = s.userData.t;
    s.position.set(L2.cup203.x + Math.sin(t * 6 + s.id) * 0.02, L2.cup203.y + 0.06 + t * 0.3, L2.cup203.z); s.lookAt(camera.position);
    s.material.opacity = 0.2 * Math.sin(t * Math.PI); s.visible = L2.phase !== 'k202' && L2.phase !== 's202';
  }
  if (L2.holding) placeHeldBall(Math.sin(L2.t * 2) * 0.004);
  if (L2.phase === 'stairs' && !L2.lockerOpen) {
    L2.ballT = (L2.ballT || 0) + dt;
    const fx = -Math.sin(G.yaw), fz = -Math.cos(G.yaw), lx = L2.lockerX - camera.position.x, lz = -0.6 - camera.position.z, ll = Math.hypot(lx, lz) || 1;
    const looking = (fx * lx + fz * lz) / ll > 0.35;
    if (L2.ballT > 1.2 && (!looking || L2.ballT > 9)) openLocker(false);
  }
  // the door follows the recording's clock, so picture and sound stay together
  if (L2.lockerOpen && L2.lockerT < 99) L2.lockerT = L2.lockerT0 != null && S.ctx ? S.ctx.currentTime - L2.lockerT0 : L2.lockerT + dt;
  if (L2.copies) { const a = L2.lockerOpen ? doorAngle(L2.lockerT) : 0; for (const c of L2.copies) c.lockerDoor.rotation.y = a; }
  // walk into the open locker: past its front you are on the far side (see renderL2)
  if (inLockerMouth() && G.pos.z > -0.48) enterLow();
  // back in 201 after the note: the ball drops off your bunk and rolls across the floor
  if (L2.phase === 'g201' && !L2.ballSim && rNow === 201) {
    L2.ballSim = { p: new THREE.Vector3(xcOf(201) - 1.4, 1.72, -4.7), v: new THREE.Vector3(1.0, 1.1, 0.75), floor: false };
  }
  if (L2.ballSim && !L2.holding) updateBall(dt);
  // a nudge if you can't find the note in 203
  if (L2.phase === 's203' && rNow === 203) { L2.hintT = (L2.hintT || 0) + dt; if (L2.hintT > 22 && !L2.hinted) { L2.hinted = true; toast('桌上那個杯子，還在冒煙……', 3.5); } }
  // --- audio ---
  if (S.ctx && L2.audio) {
    const A = L2.audio;
    if (!L2.extension && !L2.lockerOpen) {
      scheduleMusic();
      const mx = xcOf(L2.musicRoom), mz = -2.6, sp = spatial(mx, mz), inside = rNow === L2.musicRoom;
      A.lp.frequency.setTargetAtTime(inside ? 4000 : 700, S.ctx.currentTime, 0.1);
      if (A.pan.pan) A.pan.pan.setTargetAtTime(sp.pan * 0.8, S.ctx.currentTime, 0.1);
      setGain(A.bus, Math.min(0.9, 0.12 + sp.vol * 1.1), 0.25);
    } else setGain(A.bus, 0, 0.05);
    // radios in 202 / 203: loud in the room, faint through the open door
    let rad = 0;
    for (const n of [202, 203]) if (L2.radioOn[n] && (L2.open[n] || rNow === n)) { const sp = spatial(xcOf(n) - 0.38, ROOM_Z0 + 0.3); rad = Math.max(rad, (rNow === n ? 0.55 : 0.18) * Math.min(1, sp.vol * 2.2)); }
    if (L2.lockerOpen) rad = 0;   // once your locker is open, no more music or radio
    setGain(A.radio, rad, L2.lockerOpen ? 0.15 : 0.2);
    // ball bouncing somewhere past the stairwell door
    if (L2.extension && !L2.ended) {
      L2.dribbleT -= dt;
      if (L2.dribbleT <= 0) { L2.dribbleT = 0.62 + (Math.random() < 0.15 ? 0.6 : 0); const sp = spatial(L2.lockerX, -0.3); sp.vol = Math.max(sp.vol, 0.06) * (L2.lockerOpen ? 1 : 0.55); sp.bright *= L2.lockerOpen ? 1 : 0.5; sfx2.bounce(sp); }
      L2.doorSlamT -= dt; if (L2.doorSlamT <= 0) { L2.doorSlamT = 18 + Math.random() * 20; sfx2.slam(spatial(camera.position.x + (Math.random() < 0.5 ? -1 : 1) * (12 + Math.random() * 10), -1)); }
    }
    // wall clocks tick (the one in the room you're in, or the nearest door)
    G.sec += dt; const si = Math.floor(G.sec);
    if (si !== G.lastSec) { G.lastSec = si; const n = rNow || (201 + Math.max(0, Math.min(2, Math.round(camera.position.x / PITCH)))); const sp = spatial(xcOf(n) + 1.1, -0.15); sfx.tick((si & 1) === 0, 0.25 + sp.vol * (rNow ? 1.6 : 0.6), sp.pan, rNow ? 0.9 : 0.3); }
  }
  // --- interaction prompt ---
  L2.curHit = null; let lab = null;
  if (!G.busy) {
    camera.updateMatrixWorld();
    ray2.setFromCamera(center, camera);
    const r = ray2.intersectObjects(hits2, false);
    if (r.length) { L2.curHit = r[0].object; lab = label2(L2.curHit); }
    if (L2.onBunk) lab = lab ? lab : null;
  }
  if (L2.onBunk && !lab) { ui.prompt.innerHTML = `<span class="key">${MOBILE ? '互動' : 'E'}</span>下來`; ui.prompt.style.opacity = 1; }
  else if (lab) { ui.prompt.innerHTML = `<span class="key">${MOBILE ? '互動' : 'E'}</span>${lab}`; ui.prompt.style.opacity = 1; }
  else ui.prompt.style.opacity = 0;
  if (MOBILE) { tui.act.classList.toggle('ready', !!lab || !!L2.onBunk || !!L2.note); tui.act.textContent = L2.note ? '收起' : (L2.onBunk && !lab ? '下來' : '互動'); tui.eat.classList.remove('show'); }
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) ui.toast.style.opacity = 0; }
}
window.__kepz.l2 = { dumpTris(box) {
    const out = [], v = new THREE.Vector3(); let id = 0; const matIds = new Map();
    scene2.updateMatrixWorld(true);
    scene2.traverse(o => {
      if (!o.isMesh || !o.visible || o.material === M.hit) return; let vis = true; for (let p = o.parent; p; p = p.parent) if (!p.visible) vis = false; if (!vis) return;
      const g = o.geometry, pos = g.attributes.position, idx = g.index, n = idx ? idx.count : pos.count; id++;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const matOf = (i) => { if (!Array.isArray(o.material)) return o.material; for (const gr of g.groups) if (i >= gr.start && i < gr.start + gr.count) return o.material[gr.materialIndex]; return o.material[0]; };
      for (let i = 0; i < n; i += 3) {
        const mt = matOf(i); if (!mt || mt.visible === false) continue; if (!matIds.has(mt)) { matIds.set(mt, matIds.size); let nm = ''; for (const [k, v] of Object.entries(DM)) if (v === mt || (Array.isArray(v) && v.includes(mt))) nm = 'DM.' + k; for (const [k, v] of Object.entries(M)) if (v === mt) nm = 'M.' + k; mt.userData.dbgName = nm || (mt.map ? 'tex' : 'col' + (mt.color ? mt.color.getHexString() : '')); }
        const tri = [];
        for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k).applyMatrix4(o.matrixWorld); tri.push(+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)); }
        if (box && (tri[0] < box[0] || tri[0] > box[1] || tri[2] < box[2] || tri[2] > box[3])) continue;
        out.push([id, matIds.get(mt) + ':' + mt.userData.dbgName, (mt.side === THREE.DoubleSide ? 2 : mt.side === THREE.BackSide ? 1 : 0)].concat(tri));
      }
    });
    return out;
  }, lockerSnd: () => lockerSound(), creak: () => sfx.creak(), L2, Z: () => ZONE, goStairs: () => startDescent(), goCourt: () => goCourt(), ground: (x, z, y) => groundAt(x, z, y), stand: (x, z, y) => canStand(x, z, y), uz: (n, dt) => { for (let i = 0; i < n; i++) updateZone(dt); }, iz: () => interactZone(), start: startLevel2, hit(type, key, val) { L2.curHit = hits2.find(h => h.userData.type === type && (key ? h.userData[key] === val : true)); interact2(); }, step(n, dt) { for (let i = 0; i < n; i++) update2(dt); }, pose(x, z, yaw, pitch = 0) { G.pos.set(x, 0, z); G.yaw = yaw; G.pitch = pitch; camera.position.set(x, EYE, z); camera.rotation.set(pitch, yaw, 0); } };
