'use strict';
/* =========================================================
   加工區 1978 — 第一關：食堂
   ========================================================= */

const CH = 28, HALF = 14, H = 3.4, WT = 0.3;
const DOOR = 1.3, DOORH = 2.5, TILE_H = 1.4;
const EYE = 1.58, RADIUS = 0.28;
const EAT_TIME = 72;                 // seconds of holding to finish
const BLACKOUTS = [0.15, 0.38, 0.62, 0.85];

// ---------- seeded random ----------
function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const R = rng(1978);

/* =========================================================
   TEXTURES (all procedural, low-res)
   ========================================================= */
const FONT = '"Noto Sans TC","Noto Sans CJK TC","PingFang TC","Microsoft JhengHei","Heiti TC",sans-serif';
const SERIF = '"Noto Serif TC","Noto Serif CJK TC","Songti TC","PMingLiU","MingLiU",serif';

function makeTex(w, h, draw, rep = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
function grain(g, w, h, amt) {
  const d = g.getImageData(0, 0, w, h);
  for (let i = 0; i < d.data.length; i += 4) {
    const n = (R() - 0.5) * amt;
    d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n;
  }
  g.putImageData(d, 0, 0);
}
function blots(g, w, h, n, color, rmin, rmax) {
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = R() * h, r = rmin + R() * (rmax - rmin);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}
function speckle(g, w, h, n, colors, smin = 1, smax = 2) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[(R() * colors.length) | 0];
    const s = smin + R() * (smax - smin);
    g.fillRect(R() * w, R() * h, s, s);
  }
}

const TEX = {};
TEX.tile = makeTex(64, 64, (g) => {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const s = 220 + R() * 16;
    g.fillStyle = `rgb(${s},${s + 3},${s - 3})`; g.fillRect(i * 16, j * 16, 16, 16);
  }
  g.fillStyle = '#8c958f';
  for (let k = 0; k < 4; k++) { g.fillRect(k * 16, 0, 1, 64); g.fillRect(0, k * 16, 64, 1); }
  grain(g, 64, 64, 10);
  blots(g, 64, 64, 3, 'rgba(110,100,70,0.12)', 4, 12);
});
TEX.cement = makeTex(128, 128, (g) => {
  g.fillStyle = '#d4d6cd'; g.fillRect(0, 0, 128, 128);
  grain(g, 128, 128, 14);
  blots(g, 128, 128, 9, 'rgba(90,92,70,0.10)', 10, 40);
  for (let i = 0; i < 7; i++) {
    const x = R() * 128, wdt = 1 + R() * 4, len = 30 + R() * 90;
    const gr = g.createLinearGradient(0, 0, 0, len);
    gr.addColorStop(0, 'rgba(80,80,60,0.10)'); gr.addColorStop(1, 'rgba(80,80,60,0)');
    g.fillStyle = gr; g.fillRect(x, 0, wdt, len);
  }
});
TEX.terrazzo = makeTex(128, 128, (g) => {
  g.fillStyle = '#404445'; g.fillRect(0, 0, 128, 128);
  grain(g, 128, 128, 10);
  speckle(g, 128, 128, 1500, ['#9a9b94', '#26282a', '#6b7070', '#848580', '#323d3d', '#55544c'], 0.6, 2.0);
  blots(g, 128, 128, 4, 'rgba(0,0,0,0.12)', 10, 30);
});
TEX.ceiling = makeTex(128, 128, (g) => {
  g.fillStyle = '#c9ccc4'; g.fillRect(0, 0, 128, 128);
  grain(g, 128, 128, 12);
  blots(g, 128, 128, 6, 'rgba(150,128,78,0.16)', 8, 34);
});
TEX.formica = makeTex(64, 64, (g) => {
  g.fillStyle = '#b6c4ba'; g.fillRect(0, 0, 64, 64);
  speckle(g, 64, 64, 260, ['#9fb0a5', '#c9d4cc', '#8a9a90'], 0.5, 1.2);
  grain(g, 64, 64, 6);
});
TEX.steel = makeTex(64, 64, (g) => {
  g.fillStyle = '#a9b0b2'; g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)';
    g.fillRect(0, R() * 64, 64, 1);
  }
  blots(g, 64, 64, 3, 'rgba(60,60,50,0.12)', 4, 14);
});
TEX.rice = makeTex(32, 32, (g) => {
  g.fillStyle = '#eeeae0'; g.fillRect(0, 0, 32, 32);
  speckle(g, 32, 32, 160, ['#ffffff', '#d8d3c4', '#c9c3b2'], 0.6, 1.6);
});
function foodTex(base, spots) {
  return makeTex(32, 32, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 32, 32);
    speckle(g, 32, 32, 180, spots, 0.8, 3.2);
    grain(g, 32, 32, 18);
  });
}

function textTex(w, h, draw) { return makeTex(w, h, draw, false); }
function paper(g, w, h, col = '#efe6cd') {
  g.fillStyle = col; g.fillRect(0, 0, w, h);
  grain(g, w, h, 12);
  blots(g, w, h, 3, 'rgba(140,110,60,0.14)', 6, 30);
}
function posterTex(l1, l2, opts = {}) {
  const vertical = !!opts.vertical;
  const w = vertical ? 64 : 256, h = vertical ? 192 : 128;
  return textTex(w, h, (g) => {
    paper(g, w, h, opts.bg || '#efe6cd');
    g.fillStyle = opts.fg || '#b01a16';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (vertical) {
      g.font = `bold 34px ${SERIF}`;
      const chars = [...l1];
      chars.forEach((c, i) => g.fillText(c, w / 2, 26 + i * (150 / Math.max(chars.length - 1, 1)) * (chars.length > 1 ? 1 : 0)));
    } else {
      g.font = `bold 54px ${SERIF}`; g.fillText(l1, w / 2, l2 ? 46 : 64);
      if (l2) { g.font = `bold 30px ${SERIF}`; g.fillStyle = opts.fg2 || '#22231f'; g.fillText(l2, w / 2, 98); }
    }
  });
}
TEX.posters = [
  posterTex('節約用電', '人走燈熄　隨手關燈'),
  posterTex('愛惜糧食', '粒粒皆辛苦'),
  posterTex('品質第一', '效率至上　準時交貨'),
  posterTex('用餐肅靜', '吃飯時請勿喧嘩', { fg: '#1d3d8a' }),
  posterTex('安全第一', '下班前　請關閉電源', { fg: '#1f5a2a' }),
];
TEX.vposters = [
  posterTex('勤儉建國', null, { vertical: true }),
  posterTex('惜物愛人', null, { vertical: true }),
  posterTex('準時上工', null, { vertical: true, fg: '#1d3d8a' }),
  posterTex('節約用電', null, { vertical: true }),
];
TEX.posterAllSame = posterTex('節約用電', '隨手關燈　隨手關燈　隨手');
TEX.vposterAllSame = posterTex('隨手關燈', null, { vertical: true });

TEX.menu = textTex(256, 112, (g) => {
  g.fillStyle = '#1e2a24'; g.fillRect(0, 0, 256, 112);
  g.fillStyle = '#efe6cd'; g.fillRect(4, 4, 248, 104);
  g.fillStyle = '#b01a16'; g.textAlign = 'center';
  g.font = `bold 28px ${SERIF}`; g.fillText('今日菜色', 128, 32);
  g.fillStyle = '#22231f'; g.font = `18px ${FONT}`;
  g.fillText('四菜一湯　三素一葷', 128, 60);
  g.font = `15px ${FONT}`;
  g.fillText('每餐新臺幣十二元　由薪資扣除', 128, 88);
});
TEX.menuBlank = textTex(256, 112, (g) => {
  g.fillStyle = '#1e2a24'; g.fillRect(0, 0, 256, 112);
  g.fillStyle = '#efe6cd'; g.fillRect(4, 4, 248, 104);
  g.fillStyle = '#b01a16'; g.textAlign = 'center';
  g.font = `bold 28px ${SERIF}`; g.fillText('今日菜色', 128, 32);
  g.fillStyle = '#22231f'; g.font = `18px ${FONT}`;
  g.fillText('0347　請回到座位', 128, 72);
});
TEX.clock = textTex(128, 128, (g) => {
  g.fillStyle = '#00000000'; g.clearRect(0, 0, 128, 128);
  g.fillStyle = '#ecebe3'; g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#2a2a28'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#1b1b19'; g.font = `bold 15px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) {
    const a = i / 12 * Math.PI * 2;
    g.fillText(String(i), 64 + Math.sin(a) * 48, 64 - Math.cos(a) * 48);
  }
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * Math.PI * 2, r0 = i % 5 ? 57 : 54;
    g.fillRect(64 + Math.sin(a) * r0 - 0.5, 64 - Math.cos(a) * r0 - 0.5, 1.5, 1.5);
  }
  g.font = `9px ${FONT}`; g.fillText('電　鐘', 64, 86);
});
TEX.calendar = textTex(96, 128, (g) => {
  paper(g, 96, 128, '#f1ede2');
  g.fillStyle = '#b01a16'; g.fillRect(0, 0, 96, 26);
  g.fillStyle = '#fff'; g.font = `bold 11px ${FONT}`; g.textAlign = 'center';
  g.fillText('中華民國六十七年', 48, 17);
  g.fillStyle = '#1b1b19'; g.font = `13px ${FONT}`; g.fillText('十二月', 48, 42);
  g.font = `bold 52px ${SERIF}`; g.fillText('11', 48, 94);
  g.fillStyle = '#b01a16'; g.font = `12px ${FONT}`; g.fillText('星期一', 48, 116);
});
TEX.nameCard = textTex(128, 64, (g) => {
  g.fillStyle = '#f3f0e6'; g.fillRect(0, 0, 128, 64);
  g.fillStyle = '#b01a16'; g.fillRect(0, 0, 128, 12);
  g.fillStyle = '#fff'; g.font = `bold 9px ${FONT}`; g.textAlign = 'center'; g.fillText('第三廠　夜班', 64, 9);
  g.fillStyle = '#121212'; g.font = `bold 34px "Courier New",monospace`; g.fillText('0347', 64, 50);
});
TEX.notice = textTex(128, 160, (g) => {
  paper(g, 128, 160, '#f4f1e8');
  g.fillStyle = '#121212'; g.textAlign = 'center';
  g.font = `bold 16px ${SERIF}`; g.fillText('加 班 通 知', 64, 24);
  g.font = `10px ${FONT}`; g.textAlign = 'left';
  const lines = ['因應外銷訂單趕貨，', '本週起夜班延長。', '', '晚班　19:30 ～ 03:30', '用餐　19:00 ～ 19:30', '', '請各組組長', '轉知所屬同仁。', '', '　　　　　廠務課 啟'];
  lines.forEach((l, i) => g.fillText(l, 12, 46 + i * 12));
});
TEX.cork = makeTex(64, 64, (g) => {
  g.fillStyle = '#8f6236'; g.fillRect(0, 0, 64, 64);
  speckle(g, 64, 64, 600, ['#6e4826', '#a8794a', '#5a3a1e'], 0.6, 1.6);
});
TEX.tea = textTex(32, 48, (g) => {
  g.fillStyle = '#c4231c'; g.fillRect(0, 0, 32, 48);
  g.fillStyle = '#f5e7b0'; g.font = `bold 22px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('茶', 16, 24);
});
TEX.panelLabel = textTex(64, 24, (g) => {
  g.fillStyle = '#f0ece0'; g.fillRect(0, 0, 64, 24);
  g.fillStyle = '#121212'; g.font = `bold 13px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('電 燈', 32, 12);
});

/* =========================================================
   MATERIALS
   ========================================================= */
const lam = (o) => new THREE.MeshLambertMaterial(o);
const M = {
  wall: lam({ map: TEX.cement }),
  tile: lam({ map: TEX.tile }),
  floor: lam({ map: TEX.terrazzo }),
  ceil: lam({ map: TEX.ceiling }),
  formica: lam({ map: TEX.formica }),
  steel: lam({ map: TEX.steel }),
  alum: lam({ map: TEX.steel, color: 0xd8dde0 }),
  metalDark: lam({ color: 0x2a2d2e }),
  frame: lam({ color: 0x5c786b }),
  orange: lam({ color: 0xd2561f }),
  red: lam({ color: 0xb5221a }),
  blue: lam({ color: 0x1f57ad }),
  yellow: lam({ color: 0xd6aa2a }),
  pink: lam({ color: 0xd9739a }),
  cream: lam({ color: 0xd7d1bb }),
  batten: lam({ color: 0xd4d8d2 }),
  wood: lam({ color: 0x7a4e2c }),
  straw: lam({ color: 0xc2a05a }),
  grey: lam({ color: 0x8b8f8c }),
  black: lam({ color: 0x18191a }),
  speaker: lam({ color: 0x3b3228 }),
  panel: lam({ color: 0x8e9692 }),
  cork: lam({ map: TEX.cork }),
  glass: new THREE.MeshBasicMaterial({ color: 0x071013, side: THREE.DoubleSide }),
  tube: new THREE.MeshBasicMaterial({ color: 0xeafcff }),
  hit: new THREE.MeshBasicMaterial({ visible: false }),
  rice: lam({ map: TEX.rice }),
  menu: lam({ map: TEX.menu }),
  clock: lam({ map: TEX.clock, transparent: true, alphaTest: 0.5 }),
  calendar: lam({ map: TEX.calendar }),
  nameCard: lam({ map: TEX.nameCard }),
  notice: lam({ map: TEX.notice }),
  tea: lam({ map: TEX.tea }),
  panelLabel: lam({ map: TEX.panelLabel }),
  streamers: [0xc8303a, 0xd87aa0, 0x3a6fcf, 0xdcbc3c, 0x48a06a].map(c => lam({ color: c, side: THREE.DoubleSide })),
  posters: TEX.posters.map(t => lam({ map: t })),
  vposters: TEX.vposters.map(t => lam({ map: t })),
};
const TUBE_ON = new THREE.Color(0xeafcff), TUBE_OFF = new THREE.Color(0x141a1c);

/* ---------- food ---------- */
const FOODS = [
  { name: '滷肉', base: '#5a2e17', spots: ['#3a1a0c', '#7a4a24', '#c99a5a'] },
  { name: '炒高麗菜', base: '#b9c98c', spots: ['#e2e6c4', '#8ea25e', '#f0f0dc'] },
  { name: '番茄炒蛋', base: '#d9662a', spots: ['#f2c440', '#b8301c', '#f6dc78'] },
  { name: '滷蛋', base: '#6b4122', spots: ['#8a5a30', '#4a2a12', '#a87a48'] },
  { name: '炸魚', base: '#b9843c', spots: ['#8a5a24', '#d6a85a', '#5a3a18'] },
  { name: '炒空心菜', base: '#3f6a2a', spots: ['#5d8a3a', '#2a4a1c', '#8ab05a'] },
  { name: '滷豆干', base: '#7a5230', spots: ['#5a3a1e', '#9a7244', '#3e2812'] },
  { name: '菜脯蛋', base: '#e0b43a', spots: ['#f2d070', '#b88a22', '#7a5a1a'] },
  { name: '炒豆芽', base: '#e6e0c4', spots: ['#f6f2e0', '#c8c09a', '#a8b070'] },
  { name: '炸排骨', base: '#9a6430', spots: ['#c48a4a', '#6a3e1a', '#e0b070'] },
  { name: '滷海帶', base: '#2a3220', spots: ['#3a4a2a', '#1a2012', '#56603a'] },
  { name: '紅燒豆腐', base: '#c8874a', spots: ['#e8c890', '#9a5228', '#f0dcb0'] },
];
FOODS.forEach(f => { f.mat = lam({ map: foodTex(f.base, f.spots) }); });

/* =========================================================
   GEOMETRY HELPERS
   ========================================================= */
function box(w, h, d, uvs = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (uvs) {
    const uv = g.attributes.uv;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, uv.getX(k) * dims[f][0] / uvs, uv.getY(k) * dims[f][1] / uvs);
    }
  }
  return g;
}
function plane(w, h, uvs = 0) {
  const g = new THREE.PlaneGeometry(w, h);
  if (uvs) {
    const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / uvs, uv.getY(k) * h / uvs);
  }
  return g;
}
const cyl = (rt, rb, h, seg = 8, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
class Builder {
  constructor() { this.buckets = new Map(); }
  add(geo, mat, x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e);
    _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(_m);
    if (!this.buckets.has(mat)) this.buckets.set(mat, []);
    this.buckets.get(mat).push(g);
  }
  // add a sub-model with its own local transform (array of [geo,mat,x,y,z,ry,rx,rz,sx,sy,sz])
  addModel(parts, x, y, z, ry = 0) {
    const c = Math.cos(ry), s = Math.sin(ry);
    for (const p of parts) {
      const [geo, mat, px = 0, py = 0, pz = 0, pry = 0, prx = 0, prz = 0, sx = 1, sy = 1, sz = 1] = p;
      this.add(geo, mat, x + px * c + pz * s, y + py, z - px * s + pz * c, ry + pry, prx, prz, sx, sy, sz);
    }
  }
  // add a sub-model with a full model matrix (allows flipping upside down)
  addModelM(parts, mm) {
    for (const p of parts) {
      const [geo, mat, px = 0, py = 0, pz = 0, pry = 0, prx = 0, prz = 0, sx = 1, sy = 1, sz = 1] = p;
      _e.set(prx, pry, prz, 'YXZ'); _q.setFromEuler(_e);
      _m.compose(_p.set(px, py, pz), _q, _s.set(sx, sy, sz));
      const full = mm.clone().multiply(_m);
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      g.applyMatrix4(full);
      if (!this.buckets.has(mat)) this.buckets.set(mat, []);
      this.buckets.get(mat).push(g);
    }
  }
  build() {
    const out = [];
    for (const [mat, geos] of this.buckets) {
      if (mat.userData.worldUV) for (const g of geos) worldUV(g, mat.userData.worldUV);
      out.push({ mat, geo: mergeGeometries(geos, false) });
    }
    return out;
  }
}

// Texture coordinates taken from world position (per face direction), so two overlapping pieces of the same
// textured wall/floor/ceiling look identical where they touch — no shimmering seams when they share a plane.
const _wa = new THREE.Vector3(), _wb = new THREE.Vector3(), _wc = new THREE.Vector3();
function worldUV(g, s) {
  const p = g.attributes.position, uv = g.attributes.uv; if (!uv || g.index) return;
  for (let i = 0; i < p.count; i += 3) {
    _wa.fromBufferAttribute(p, i); _wb.fromBufferAttribute(p, i + 1).sub(_wa); _wc.fromBufferAttribute(p, i + 2).sub(_wa); _wb.cross(_wc);
    const ax = Math.abs(_wb.x), ay = Math.abs(_wb.y), az = Math.abs(_wb.z);
    for (let k = 0; k < 3; k++) {
      const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k);
      if (ay >= ax && ay >= az) uv.setXY(i + k, x / s, z / s); else if (ax >= az) uv.setXY(i + k, z / s, y / s); else uv.setXY(i + k, x / s, y / s);
    }
  }
}
