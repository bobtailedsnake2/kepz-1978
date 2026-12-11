'use strict';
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
  build() {
    const out = [];
    for (const [mat, geos] of this.buckets) out.push({ mat, geo: mergeGeometries(geos, false) });
    return out;
  }
}

/* =========================================================
   LAYOUT (chunk-local coordinates, x/z in [-14,14])
   ========================================================= */
const TABLES = [];
for (const x of [-10.5, -5.5, 5.5, 10.5]) for (const z of [-10.6, -7.0, -3.4, 3.4, 7.0, 10.6]) TABLES.push({ x, z });
const CHAIRS = [];
TABLES.forEach((t, ti) => {
  for (const s of [-1, 1]) for (const dx of [-0.6, 0, 0.6]) {
    CHAIRS.push({ x: t.x + dx, z: t.z + s * 0.62, ry: s < 0 ? 0 : Math.PI, table: ti });
  }
});
const SEAT = { x: -4.9, z: 6.38, tableZ: 7.0 };
const SEAT_CHAIR = CHAIRS.findIndex(c => Math.abs(c.x - SEAT.x) < 0.01 && Math.abs(c.z - SEAT.z) < 0.05);
const COLUMNS = [[-7, -7], [7, -7], [-7, 7], [7, 7]];
const FIXTURES = [];
for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) FIXTURES.push([-10.5 + 7 * i, -10.5 + 7 * j]);
const FANS = [[0, -7], [0, 7], [-7, 0], [7, 0]];
// switch panels: wall, position, facing yaw
const PANELS = [
  { x: -2.2, z: HALF - WT / 2 - 0.01, ry: Math.PI, name: '入口旁' },   // S wall, beside south door
  { x: -HALF + WT / 2 + 0.01, z: -9, ry: Math.PI / 2, name: '西側牆' },
  { x: HALF - WT / 2 - 0.01, z: 9, ry: -Math.PI / 2, name: '東側牆' },
  { x: 2.2, z: -HALF + WT / 2 + 0.01, ry: 0, name: '北門旁' },
];
const PAN_X = [-2.75, -1.65, -0.55, 0.55, 1.65, 2.75];
const PANS = [];
PAN_X.forEach((x, i) => { PANS.push({ x, z: -0.33, food: i * 2 }); PANS.push({ x, z: 0.33, food: i * 2 + 1 }); });
const SLOP = { x: 5.05, z: 0.15 };

/* collision boxes [minx,minz,maxx,maxz] */
const COL = [];
function colBox(cx, cz, w, d) { COL.push([cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2]); }

/* =========================================================
   BUILD CHUNK
   ========================================================= */
const staticB = new Builder();
const foodB = new Builder();      // buffet food (can be emptied)
const cardsB = new Builder();     // name cards on every table (event)

function wall(axis, fixed, openings, decoSide) {
  // axis 'z' : wall runs along z at x = fixed. axis 'x': runs along x at z = fixed
  const b = staticB;
  const put = (geo, mat, a, y, along, ry = 0) => {
    if (axis === 'z') b.add(geo, mat, a, y, along, ry); else b.add(geo, mat, along, y, a, ry);
  };
  const solid = (a0, a1, y0, y1) => {
    const len = a1 - a0, h = y1 - y0, c = (a0 + a1) / 2;
    const g = axis === 'z' ? box(WT, h, len, 2) : box(len, h, WT, 2);
    put(g, M.wall, fixed, y0 + h / 2, c);
    // tile on both faces
    const th = Math.min(TILE_H, y1) - y0;
    if (th > 0.01 && y0 < TILE_H) {
      for (const s of [-1, 1]) {
        const pg = plane(len, th, 0.6);
        const ry = axis === 'z' ? (s > 0 ? Math.PI / 2 : -Math.PI / 2) : (s > 0 ? 0 : Math.PI);
        put(pg, M.tile, fixed + s * (WT / 2 + 0.004), y0 + th / 2, c, ry);
      }
      // dado line
      if (y1 >= TILE_H) {
        const dg = axis === 'z' ? box(WT + 0.03, 0.035, len) : box(len, 0.035, WT + 0.03);
        put(dg, M.frame, fixed, TILE_H, c);
      }
    }
    if (axis === 'z') colBox(fixed, c, WT, len); else colBox(c, fixed, len, WT);
  };
  openings.sort((p, q) => p.a - q.a);
  let cur = -HALF;
  for (const o of openings) {
    if (o.a > cur) solid(cur, o.a, 0, H);
    const w = o.b - o.a, c = (o.a + o.b) / 2;
    if (o.y0 > 0) solid(o.a, o.b, 0, o.y0);
    // above opening
    {
      const h = H - o.y1;
      const g = axis === 'z' ? box(WT, h, w, 2) : box(w, h, WT, 2);
      put(g, M.wall, fixed, o.y1 + h / 2, c);
    }
    // frames
    const ft = WT + 0.05, fw = 0.07;
    const jamb = axis === 'z' ? box(ft, o.y1 - o.y0, fw) : box(fw, o.y1 - o.y0, ft);
    put(jamb, M.frame, fixed, (o.y0 + o.y1) / 2, o.a + fw / 2);
    put(jamb, M.frame, fixed, (o.y0 + o.y1) / 2, o.b - fw / 2);
    const head = axis === 'z' ? box(ft, fw, w) : box(w, fw, ft);
    put(head, M.frame, fixed, o.y1 - fw / 2, c);
    if (o.y0 > 0) {
      put(head, M.frame, fixed, o.y0 + fw / 2, c);
      // black glass
      const gg = plane(w - 0.1, o.y1 - o.y0 - 0.1);
      put(gg, M.glass, fixed, (o.y0 + o.y1) / 2, c, axis === 'z' ? Math.PI / 2 : 0);
      // mullion + transom
      put(axis === 'z' ? box(0.05, o.y1 - o.y0, 0.04) : box(0.04, o.y1 - o.y0, 0.05), M.frame, fixed, (o.y0 + o.y1) / 2, c);
      put(axis === 'z' ? box(0.05, 0.04, w) : box(w, 0.04, 0.05), M.frame, fixed, o.y0 + (o.y1 - o.y0) * 0.62, c);
      // iron bars on both faces
      const n = Math.floor(w / 0.13);
      for (const s of [-1, 1]) {
        for (let i = 1; i < n; i++) {
          const bar = axis === 'z' ? box(0.018, o.y1 - o.y0, 0.018) : box(0.018, o.y1 - o.y0, 0.018);
          put(bar, M.metalDark, fixed + s * (WT / 2 - 0.03), (o.y0 + o.y1) / 2, o.a + i * (w / n));
        }
        const rail = axis === 'z' ? box(0.02, 0.025, w) : box(w, 0.025, 0.02);
        put(rail, M.metalDark, fixed + s * (WT / 2 - 0.03), o.y0 + 0.25, c);
        put(rail, M.metalDark, fixed + s * (WT / 2 - 0.03), o.y1 - 0.25, c);
      }
      // half-lowered venetian blind on one face of some windows
      if (o.blind) {
        const s = o.blind;
        const slat = axis === 'z' ? box(0.03, 0.012, w - 0.12) : box(w - 0.12, 0.012, 0.03);
        const top = o.y1 - 0.08, cnt = o.blindN || 14;
        for (let i = 0; i < cnt; i++) put(slat, M.cream, fixed + s * (WT / 2 - 0.07), top - i * 0.045, c);
      }
    }
    cur = o.b;
  }
  if (cur < HALF) solid(cur, HALF, 0, H);
}

// --- walls: only West and North per chunk (tiling supplies East/South) ---
wall('z', -HALF, [{ a: -DOOR, b: DOOR, y0: 0, y1: DOORH }]);
wall('x', -HALF, [
  { a: -DOOR, b: DOOR, y0: 0, y1: DOORH },
  { a: -11.5, b: -9.5, y0: TILE_H, y1: 2.75, blind: 1, blindN: 12 },
  { a: -6.5, b: -4.5, y0: TILE_H, y1: 2.75 },
  { a: 4.5, b: 6.5, y0: TILE_H, y1: 2.75, blind: -1, blindN: 20 },
  { a: 9.5, b: 11.5, y0: TILE_H, y1: 2.75, blind: 1, blindN: 6 },
]);
// collision for east/south (neighbour's walls)
COL.push(...COL.map(b => b.slice()).filter(b => b[0] < -HALF + 0.5 && b[2] < -HALF + 0.5).map(b => [b[0] + CH, b[1], b[2] + CH, b[3]]));
COL.push(...COL.map(b => b.slice()).filter(b => b[1] < -HALF + 0.5 && b[3] < -HALF + 0.5).map(b => [b[0], b[1] + CH, b[2], b[3] + CH]));

// floor & ceiling
staticB.add(plane(CH, CH, 1.4), M.floor, 0, 0, 0, 0, -Math.PI / 2);
staticB.add(plane(CH, CH, 3), M.ceil, 0, H, 0, 0, Math.PI / 2);
// beams
for (const v of [-7, 7]) {
  staticB.add(box(CH, 0.4, 0.35, 2), M.wall, 0, H - 0.2, v);
  staticB.add(box(0.35, 0.4, CH, 2), M.wall, v, H - 0.2, 0);
}
// columns
for (const [x, z] of COLUMNS) {
  staticB.add(box(0.6, H, 0.6, 2), M.wall, x, H / 2, z);
  staticB.add(box(0.64, TILE_H, 0.64, 0.6), M.tile, x, TILE_H / 2, z);
  staticB.add(box(0.66, 0.035, 0.66), M.frame, x, TILE_H, z);
  colBox(x, z, 0.66, 0.66);
}
// speakers on columns
staticB.add(box(0.34, 0.42, 0.2), M.speaker, -7, 2.55, -7 + 0.42, 0.25);
staticB.add(box(0.34, 0.42, 0.2), M.speaker, 7, 2.55, 7 - 0.42, Math.PI + 0.25);
staticB.add(box(0.26, 0.3, 0.02), M.black, -7, 2.55, -7 + 0.53, 0.25);
staticB.add(box(0.26, 0.3, 0.02), M.black, 7, 2.55, 7 - 0.53, Math.PI + 0.25);

// fluorescent fixtures
for (const [x, z] of FIXTURES) {
  staticB.add(box(1.42, 0.06, 0.17), M.batten, x, H - 0.1, z);
  for (const dz of [-0.045, 0.045]) staticB.add(cyl(0.022, 0.022, 1.3, 6), M.tube, x, H - 0.16, z + dz, 0, 0, Math.PI / 2);
  for (const dx of [-0.55, 0.55]) staticB.add(box(0.02, 0.06, 0.02), M.metalDark, x + dx, H - 0.04, z);
}

// streamers (crepe paper)
for (let i = 0; i < 34; i++) {
  const x = -13 + R() * 26, z = -13 + R() * 26, len = 0.35 + R() * 0.75;
  const mat = M.streamers[(R() * M.streamers.length) | 0];
  staticB.add(plane(0.07, len), mat, x, H - len / 2 - 0.01, z, R() * Math.PI, 0, (R() - 0.5) * 0.12);
}

// --- buffet counter ---
staticB.add(box(8.4, 0.86, 1.4, 0.6), M.steel, 0, 0.43, 0);
staticB.add(box(8.3, 0.08, 1.3), M.black, 0, 0.04, 0);
staticB.add(box(8.5, 0.04, 1.5, 0.6), M.steel, 0, 0.88, 0);
colBox(0, 0, 8.5, 1.5);
for (const p of PANS) {
  // pan rim
  staticB.add(box(1.0, 0.07, 0.6, 0.6), M.alum, p.x, 0.92, p.z);
}
// buffet food heaps
const heapGeo = new THREE.SphereGeometry(1, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2);
const eggGeo = new THREE.SphereGeometry(0.05, 7, 5);
for (const p of PANS) {
  const f = FOODS[p.food];
  const kind = f.name;
  if (kind === '滷蛋') {
    for (let i = 0; i < 9; i++) foodB.add(eggGeo, f.mat, p.x - 0.32 + (i % 5) * 0.16, 0.99, p.z - 0.1 + Math.floor(i / 5) * 0.2, R() * 6, 0, 0, 1, 1.25, 1);
  } else if (kind === '炸魚' || kind === '炸排骨' || kind === '滷豆干' || kind === '菜脯蛋' || kind === '紅燒豆腐') {
    const flat = kind === '菜脯蛋';
    for (let i = 0; i < 8; i++) {
      const g = kind === '滷豆干' || kind === '紅燒豆腐' ? box(0.08, 0.05, 0.08) : flat ? cyl(0.11, 0.11, 0.025, 9) : box(0.24, 0.035, 0.11);
      foodB.add(g, f.mat, p.x - 0.33 + (i % 4) * 0.22 + (R() - 0.5) * 0.05, 0.975 + R() * 0.02, p.z - 0.12 + Math.floor(i / 4) * 0.24, R() * 3, (R() - 0.5) * 0.3, (R() - 0.5) * 0.3);
    }
    foodB.add(heapGeo, f.mat, p.x, 0.955, p.z, 0, 0, 0, 0.42, 0.03, 0.22);
  } else {
    foodB.add(heapGeo, f.mat, p.x, 0.95, p.z, R() * 3, 0, 0, 0.44, 0.09, 0.24);
  }
}
// tray stack
for (let i = 0; i < 14; i++) staticB.add(box(0.46, 0.016, 0.33), M.steel, -3.78 + (R() - 0.5) * 0.02, 0.91 + i * 0.019, (R() - 0.5) * 0.02, (R() - 0.5) * 0.06);
// chopsticks holder (bamboo cup)
staticB.add(cyl(0.05, 0.05, 0.16, 8), M.straw, -3.78, 0.97, 0.45);
for (let i = 0; i < 10; i++) staticB.add(box(0.007, 0.24, 0.007), M.wood, -3.78 + (R() - 0.5) * 0.06, 1.05, 0.45 + (R() - 0.5) * 0.06, 0, (R() - 0.5) * 0.25, (R() - 0.5) * 0.25);
// rice pot
staticB.add(cyl(0.29, 0.27, 0.42, 12), M.alum, 3.82, 1.11, 0);
staticB.add(cyl(0.27, 0.27, 0.01, 12), M.rice, 3.82, 1.3, 0);
foodB.add(heapGeo, M.rice, 3.82, 1.3, 0, 0, 0, 0, 0.26, 0.06, 0.26);
staticB.add(box(0.04, 0.02, 0.36), M.wood, 3.86, 1.34, 0.12, 0.6, 0.3);
// soup bucket on stool
staticB.add(cyl(0.2, 0.2, 0.45, 8), M.red, 4.75, 0.225, -1.05);
staticB.add(cyl(0.24, 0.22, 0.42, 12), M.alum, 4.75, 0.66, -1.05);
staticB.add(cyl(0.22, 0.22, 0.01, 12), lam({ color: 0x8a6a3a }), 4.75, 0.84, -1.05);
colBox(4.75, -1.05, 0.5, 0.5);
// slop bucket (餿水桶)
staticB.add(cyl(0.33, 0.28, 0.62, 12, false), M.red, SLOP.x, 0.31, SLOP.z);
staticB.add(cyl(0.345, 0.345, 0.04, 12), M.red, SLOP.x, 0.62, SLOP.z);
staticB.add(cyl(0.3, 0.3, 0.01, 12), lam({ color: 0x4a3a22 }), SLOP.x, 0.58, SLOP.z);
staticB.add(box(0.36, 0.02, 0.5), M.blue, SLOP.x + 0.42, 0.3, SLOP.z, 0, 0, 1.35); // lid leaning
colBox(SLOP.x, SLOP.z, 0.75, 0.75);
// tray return table
staticB.add(box(0.9, 0.04, 0.6, 0.6), M.steel, 5.1, 0.8, 1.25);
for (const [dx, dz] of [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]]) staticB.add(box(0.03, 0.8, 0.03), M.metalDark, 5.1 + dx, 0.4, 1.25 + dz);
for (let i = 0; i < 6; i++) staticB.add(box(0.46, 0.016, 0.33), M.steel, 5.1 + (R() - 0.5) * 0.05, 0.83 + i * 0.019, 1.25 + (R() - 0.5) * 0.05, (R() - 0.5) * 0.3);
colBox(5.1, 1.25, 0.95, 0.65);
// hanging menu sign
staticB.add(box(2.0, 0.72, 0.03), M.frame, 0, 2.45, 0);
const menuMeshes = [];
const menuGeo = plane(1.9, 0.66);
for (const ry of [0, Math.PI]) staticB.add(menuGeo, M.menu, 0, 2.45, ry === 0 ? 0.017 : -0.017, ry);
for (const dx of [-0.8, 0.8]) staticB.add(cyl(0.006, 0.006, H - 2.81, 4), M.metalDark, dx, (H + 2.81) / 2, 0);

// --- tables (static) ---
const tableParts = [
  [box(1.8, 0.035, 0.8, 0.8), M.formica, 0, 0.74, 0],
  [box(1.82, 0.03, 0.82), M.metalDark, 0, 0.715, 0],
  ...[[-0.84, -0.36], [0.84, -0.36], [-0.84, 0.36], [0.84, 0.36]].map(([x, z]) => [box(0.035, 0.72, 0.035), M.metalDark, x, 0.36, z]),
  [box(1.68, 0.03, 0.03), M.metalDark, 0, 0.12, 0],
];
TABLES.forEach(t => { staticB.addModel(tableParts, t.x, 0, t.z); colBox(t.x, t.z, 1.82, 0.82); });
// condiment: soy sauce bottle on some tables
const soyMat = lam({ color: 0x2a140a });
TABLES.forEach((t, i) => {
  if (i % 3 === 0) staticB.add(cyl(0.025, 0.03, 0.14, 6), soyMat, t.x + 0.75, 0.83, t.z);
});
// name cards on all tables (event)
TABLES.forEach(t => { cardsB.add(box(0.16, 0.08, 0.01), M.nameCard, t.x - 0.6 + (R() - 0.5) * 0.2, 0.8, t.z + (R() - 0.5) * 0.3, (R() - 0.5) * 0.6); });

// --- chairs (rebuildable) ---
const chairParts = [
  [box(0.42, 0.035, 0.4), M.orange, 0, 0.46, 0.02],
  [box(0.42, 0.26, 0.03), M.orange, 0, 0.75, -0.2, 0, -0.12],
  ...[[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.19], [0.19, 0.19]].map(([x, z]) => [box(0.022, 0.45, 0.022), M.metalDark, x, 0.225, z]),
  [box(0.022, 0.5, 0.022), M.metalDark, -0.19, 0.68, -0.2],
  [box(0.022, 0.5, 0.022), M.metalDark, 0.19, 0.68, -0.2],
];
function buildChairs(faceSeat) {
  const b = new Builder();
  CHAIRS.forEach((c, i) => {
    let ry = c.ry, x = c.x, z = c.z;
    if (faceSeat && i !== SEAT_CHAIR) {
      ry = Math.atan2(SEAT.x - c.x, SEAT.z - c.z);
    }
    b.addModel(chairParts, x, 0, z, ry);
  });
  return b.build();
}
CHAIRS.forEach((c, i) => { if (i !== SEAT_CHAIR) colBox(c.x, c.z, 0.42, 0.42); });

// --- ceiling fans (animated, separate objects) ---
// --- wall decorations ---
function onWall(side, along, y) {
  // returns [x, z, ry] for an object on the inner face of a wall of the room
  const off = HALF - WT / 2 - 0.012;
  if (side === 'W') return [-off, along, Math.PI / 2];
  if (side === 'E') return [off, along, -Math.PI / 2];
  if (side === 'N') return [along, -off, 0];
  return [along, off, Math.PI];
}
const posterGeo = plane(0.84, 0.42), vposterGeo = plane(0.3, 0.9);
const posterSlots = [
  ['W', -11.2, 1.75, 0], ['W', -5.8, 1.75, 1], ['W', 6.4, 1.75, 2],
  ['E', -11.2, 1.75, 3], ['E', 3.6, 1.75, 4], ['E', 6.4, 1.75, 0],
];
posterSlots.forEach(([s, a, y, i]) => { const [x, z, ry] = onWall(s, a, y); staticB.add(posterGeo, M.posters[i], x, y, z, ry); });
const vSlots = [['N', -8, 1.95, 0], ['N', 8, 1.95, 1], ['S', -8, 1.95, 2], ['S', 8, 1.95, 3]];
vSlots.forEach(([s, a, y, i]) => { const [x, z, ry] = onWall(s, a, y); staticB.add(vposterGeo, M.vposters[i], x, y, z, ry); });
// calendar
{ const [x, z, ry] = onWall('W', 3.2, 1.7); staticB.add(plane(0.3, 0.4), M.calendar, x, 1.7, z, ry); }
// notice board
{
  const [x, z, ry] = onWall('E', -5.6, 1.6);
  staticB.add(box(1.5, 1.0, 0.03), M.frame, x - Math.sin(ry) * 0.01, 1.6, z - Math.cos(ry) * 0.01, ry);
  staticB.add(plane(1.4, 0.9, 0.5), M.cork, x + Math.sin(ry) * 0.006, 1.6, z + Math.cos(ry) * 0.006, ry);
  staticB.add(plane(0.36, 0.45), M.notice, x + Math.sin(ry) * 0.01, 1.66, z + Math.cos(ry) * 0.01, ry);
  for (let i = 0; i < 3; i++) {
    const a = -0.45 + i * 0.42; if (i === 1) continue;
    staticB.add(plane(0.3, 0.38), M.cream, x + Math.sin(ry) * 0.01 + Math.cos(ry) * a, 1.62 + (R() - 0.5) * 0.1, z + Math.cos(ry) * 0.01 - Math.sin(ry) * a, ry, 0, (R() - 0.5) * 0.1);
  }
}
// switch panels (static part)
const panelParts = [
  [box(0.34, 0.46, 0.07), M.panel, 0, 0, 0.035],
  [box(0.3, 0.42, 0.01), lam({ color: 0xa3aba6 }), 0, 0, 0.072],
  ...[-0.09, -0.03, 0.03, 0.09].map(x => [box(0.035, 0.06, 0.04), M.black, x, -0.05, 0.09]),
  [plane(0.18, 0.06), M.panelLabel, 0, 0.12, 0.078],
  [cyl(0.012, 0.012, 1.85, 5), M.metalDark, 0.12, 1.14, 0.02],   // conduit up to ceiling
];
PANELS.forEach(p => { staticB.addModel(panelParts, p.x, 1.4, p.z, p.ry); });
// tea urn (奉茶)
{
  const [x, z] = [-HALF + WT / 2 + 0.35, 8.6];
  staticB.add(box(0.5, 0.72, 0.5), M.metalDark, x, 0.36, z);
  staticB.add(cyl(0.22, 0.22, 0.62, 12), M.alum, x, 1.03, z);
  staticB.add(cyl(0.2, 0.23, 0.05, 12), M.alum, x, 1.36, z);
  staticB.add(box(0.05, 0.05, 0.1), M.black, x + 0.22, 0.82, z);
  staticB.add(plane(0.14, 0.2), M.tea, x + 0.222, 1.08, z, Math.PI / 2);
  for (let i = 0; i < 3; i++) staticB.add(cyl(0.04, 0.035, 0.09, 8), i % 2 ? M.blue : M.red, x + 0.05, 0.765, z - 0.15 + i * 0.1);
  colBox(x, z, 0.55, 0.55);
}
// stacked plastic stools
{
  const x = HALF - 0.55, z = 11.6;
  for (let i = 0; i < 5; i++) staticB.add(cyl(0.16, 0.19, 0.42, 8, true), i % 2 ? M.blue : M.red, x, 0.21 + i * 0.07, z);
  staticB.add(cyl(0.16, 0.16, 0.02, 8), M.red, x, 0.71, z);
  colBox(x, z, 0.45, 0.45);
  for (let i = 0; i < 3; i++) staticB.add(cyl(0.16, 0.19, 0.42, 8, true), M.red, x - 0.5, 0.21 + i * 0.07, z + 0.3);
}
// mop bucket + mops + brooms
function mop(x, z, lean, ry, headMat, stickMat) {
  staticB.add(cyl(0.012, 0.012, 1.35, 5), stickMat, x, 0.72, z, ry, 0, lean);
  staticB.add(box(0.22, 0.12, 0.07), headMat, x + Math.sin(lean) * 0.62 * Math.cos(ry), 0.08, z - Math.sin(lean) * 0.62 * Math.sin(ry), ry);
}
{
  const x = HALF - 0.45, z = -9.6;
  staticB.add(cyl(0.2, 0.17, 0.32, 10), M.blue, x, 0.16, z);
  staticB.add(cyl(0.012, 0.012, 1.3, 5), M.red, x, 0.8, z, 0, 0.15, 0.1);
  staticB.add(box(0.06, 0.22, 0.06), M.grey, x, 0.25, z);
  staticB.add(cyl(0.012, 0.012, 1.35, 5), M.yellow, x + 0.02, 0.66, z - 0.55, 0, 0.0, 0.18);
  staticB.add(box(0.07, 0.2, 0.28), M.straw, x - 0.1, 0.1, z - 0.55, 0, 0, 0.18);
  colBox(x, z - 0.2, 0.5, 0.9);
}
{
  const x = -HALF + 0.42, z = 12.3;
  staticB.add(cyl(0.012, 0.012, 1.35, 5), M.blue, x, 0.66, z, 0, 0, -0.18);
  staticB.add(box(0.07, 0.2, 0.28), M.straw, x + 0.1, 0.1, z, 0, 0, -0.18);
  staticB.add(cyl(0.012, 0.012, 1.35, 5), M.pink, x, 0.66, z + 0.35, 0, 0, -0.16);
  staticB.add(box(0.06, 0.25, 0.18), M.grey, x + 0.1, 0.12, z + 0.35, 0, 0, -0.16);
  staticB.add(cyl(0.2, 0.17, 0.32, 10), M.red, x + 0.3, 0.16, z - 0.5);
  colBox(x + 0.2, z, 0.6, 1.3);
}
// stacked wash basins
{
  const x = -HALF + 0.5, z = -12.6;
  for (let i = 0; i < 5; i++) staticB.add(cyl(0.32, 0.25, 0.12, 12, true), [M.red, M.blue, M.pink, M.red, M.yellow][i], x + 0.1, 0.06 + i * 0.04, z);
  colBox(x + 0.1, z, 0.7, 0.7);
}
// trash bins near columns
for (const [x, z, m] of [[7.75, 6.3, M.blue], [-7.75, -6.3, M.blue], [-7.0, 7.95, M.red]]) {
  staticB.add(cyl(0.27, 0.24, 0.72, 10), m, x, 0.36, z);
  staticB.add(cyl(0.29, 0.29, 0.05, 10), m, x, 0.74, z);
  staticB.add(box(0.14, 0.04, 0.05), m, x, 0.78, z);
  colBox(x, z, 0.58, 0.58);
}
