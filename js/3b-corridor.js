'use strict';
/* =========================================================
   CORRIDOR (start point) — vertex-baked lighting, PS2 style
   ========================================================= */
const CZ0 = HALF + WT / 2 + 0.03, CZ1 = CZ0 + 3.0, CC_H = 2.8, CXL = 72;
const CZM = (CZ0 + CZ1) / 2;
const basic = (o) => new THREE.MeshBasicMaterial({ vertexColors: true, ...o });
const CM = {
  floor: basic({ map: TEX.terrazzo, color: 0xb8bcbc }), tile: basic({ map: TEX.tile }), wall: basic({ map: TEX.cement }),
  ceil: basic({ map: TEX.ceiling }), frame: basic({ color: 0x5c786b }), door: basic({ color: 0x4d6a5c }),
  dark: basic({ color: 0x0a0f11 }), metal: basic({ color: 0x2a2d2e }), red: basic({ color: 0xb5221a }), blue: basic({ color: 0x1f57ad }),
  wood: basic({ map: TEX.cork, color: 0xc8a070 }), cream: basic({ color: 0xd7d1bb }), steel: basic({ map: TEX.steel }),
  white: basic({ color: 0xece8dc }), enamel: basic({ color: 0xe9e6dc }), beige: basic({ color: 0xcbbf9c }),
};
// tube layout along the corridor: a few working near you, dimmer/dead ones fading into the distance
const CTUBES = [];
for (let x = -68; x <= 68; x += 4) {
  const ax = Math.abs(x);
  let I = ax === 4 ? 0.95 : x === 0 ? 0.5 : ax === 8 ? (x < 0 ? 0.35 : 0) : (R() < 0.35 ? 0 : (0.18 + R() * 0.5) * Math.max(0.35, 1 - ax / 90));
  CTUBES.push({ x, y: CC_H - 0.12, z: CZM, I });
}
function bake(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
    let L = 0.035;
    for (const t of CTUBES) {
      if (!t.I) continue;
      const dx = t.x - vx; if (dx > 13 || dx < -13) continue;
      const dy = t.y - vy, dz = t.z - vz, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1;
      const lam = Math.max(0, (nx * dx + ny * dy + nz * dz) / d);
      L += t.I * (0.25 + 0.75 * lam) * 1.1 / (1 + d2 / 3.5);
    }
    L = Math.min(1.25, L);
    c[i * 3] = L * 0.86; c[i * 3 + 1] = L * 0.98; c[i * 3 + 2] = L;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
}
function planeS(w, h, uvs, du = 0.5) {
  const g = new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / du)), Math.max(1, Math.round(h / du)));
  const uv = g.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / uvs, uv.getY(k) * h / uvs);
  return g;
}
TEX.punchFace = textTex(128, 160, (g) => {
  g.fillStyle = '#d8ceb0'; g.fillRect(0, 0, 128, 160);
  g.fillStyle = '#ecebe3'; g.beginPath(); g.arc(64, 58, 46, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#2a2a28'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#1b1b19'; g.font = `bold 11px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; g.fillText(String(i), 64 + Math.sin(a) * 36, 58 - Math.cos(a) * 36); }
  g.strokeStyle = '#111'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(64, 58); g.lineTo(64 + Math.sin(7 / 12 * 6.283) * 22, 58 - Math.cos(7 / 12 * 6.283) * 22); g.stroke();
  g.lineWidth = 2; g.beginPath(); g.moveTo(64, 58); g.lineTo(64, 24); g.stroke();
  g.fillStyle = '#2a2a26'; g.font = `bold 12px ${SERIF}`; g.fillText('時 間 記 錄 器', 64, 118);
  g.fillStyle = '#111'; g.fillRect(28, 134, 72, 8);
  g.fillStyle = '#7a1d16'; g.font = `9px ${FONT}`; g.fillText('卡片插入 ▼', 64, 152);
});
TEX.signCanteen = textTex(192, 48, (g) => {
  g.fillStyle = '#efe6cd'; g.fillRect(0, 0, 192, 48); g.strokeStyle = '#1e2a24'; g.lineWidth = 4; g.strokeRect(2, 2, 188, 44);
  g.fillStyle = '#1e2a24'; g.font = `bold 26px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('員 工 餐 廳', 96, 25);
});
const DOOR_SIGNS = ['第一廠', '第二廠', '倉　庫', '醫務室', '更衣室', '第四廠', '機修室', '第五廠', '包裝課', '品管課', '第六廠', '鍋爐間', '第七廠', '資材課', '第八廠', '廠務課'];
TEX.doorSigns = DOOR_SIGNS.map(t => textTex(96, 32, (g) => {
  g.fillStyle = '#e8e2cc'; g.fillRect(0, 0, 96, 32); g.fillStyle = '#7a1d16'; g.fillRect(0, 0, 6, 32);
  g.fillStyle = '#1b1b19'; g.font = `bold 18px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 52, 17);
}));
TEX.rackIn = textTex(64, 20, (g) => { g.fillStyle = '#1f3d8a'; g.fillRect(0, 0, 64, 20); g.fillStyle = '#fff'; g.font = `bold 13px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('上　班', 32, 11); });
TEX.rackOut = textTex(64, 20, (g) => { g.fillStyle = '#7a1d16'; g.fillRect(0, 0, 64, 20); g.fillStyle = '#fff'; g.font = `bold 13px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('下　班', 32, 11); });
TEX.corrPoster = posterTex('準時上工', '打卡請勿代打　違者記過');
const CMT = {   // textured corridor props (baked too)
  punch: basic({ map: TEX.punchFace }), sign: basic({ map: TEX.signCanteen }), rackIn: basic({ map: TEX.rackIn }), rackOut: basic({ map: TEX.rackOut }),
  poster: basic({ map: TEX.corrPoster }), doorSigns: TEX.doorSigns.map(t => basic({ map: t })),
};
const corrB = new Builder(), tubeB = new Builder();
// floor & ceiling
corrB.add(planeS(CXL * 2, CZ1 - CZ0, 1.4, 0.5), CM.floor, 0, 0, CZM, 0, -Math.PI / 2);
corrB.add(planeS(CXL * 2, CZ1 - CZ0, 3, 0.5), CM.ceil, 0, CC_H, CZM, 0, Math.PI / 2);
// wall faces: north (with the canteen door hole) and south
function cwall(x0, x1, z, ry) {
  const w = x1 - x0, cx = (x0 + x1) / 2;
  corrB.add(planeS(w, TILE_H, 0.6, 0.5), CM.tile, cx, TILE_H / 2, z, ry);
  corrB.add(planeS(w, CC_H - TILE_H, 2, 0.5), CM.wall, cx, TILE_H + (CC_H - TILE_H) / 2, z, ry);
  corrB.add(box(w, 0.035, 0.03), CM.frame, cx, TILE_H, z);
}
cwall(-CXL, -DOOR, CZ0, 0); cwall(DOOR, CXL, CZ0, 0);
corrB.add(planeS(DOOR * 2, CC_H - DOORH, 2, 0.3), CM.wall, 0, DOORH + (CC_H - DOORH) / 2, CZ0, 0);
cwall(-CXL, CXL, CZ1, Math.PI);
// tubes
for (const t of CTUBES) {
  corrB.add(box(1.32, 0.05, 0.15), CM.cream, t.x, CC_H - 0.05, CZM);
  const mat = t.I > 0.6 ? M.ctubeOn || (M.ctubeOn = new THREE.MeshBasicMaterial({ color: 0xdff4ff })) :
    t.I > 0 ? M.ctubeDim || (M.ctubeDim = new THREE.MeshBasicMaterial({ color: 0x8fa3a8 })) :
      M.ctubeDead || (M.ctubeDead = new THREE.MeshBasicMaterial({ color: 0x2a3133 }));
  tubeB.add(cyl(0.022, 0.022, 1.22, 6), mat, t.x, CC_H - 0.11, CZM, 0, 0, Math.PI / 2);
}
// factory doors along the corridor (all shut)
let si = 0;
for (let x = -64; x <= 64; x += 8) {
  if (Math.abs(x) < 6) continue;
  for (const side of [CZ1, CZ0]) {
    if (side === CZ0 && Math.abs(x) < 16) continue;
    const ry = side === CZ1 ? Math.PI : 0, off = side === CZ1 ? -0.02 : 0.02;
    corrB.add(box(1.0, 2.1, 0.04), CM.door, x, 1.05, side + off);
    corrB.add(box(1.12, 0.07, 0.06), CM.frame, x, 2.13, side + off);
    corrB.add(box(0.07, 2.1, 0.06), CM.frame, x - 0.53, 1.05, side + off);
    corrB.add(box(0.07, 2.1, 0.06), CM.frame, x + 0.53, 1.05, side + off);
    corrB.add(box(0.03, 0.05, 0.08), CM.steel, x + 0.38, 1.0, side + off * 2);
    corrB.add(plane(0.42, 0.14), CMT.doorSigns[si++ % CMT.doorSigns.length], x, 2.36, side + off * 1.5, ry);
  }
}
// canteen sign above the door
corrB.add(plane(0.96, 0.24), CMT.sign, 0, 2.66, CZ0 + 0.012, 0);
// punch clock + card racks (right of the door)
const PUNCH = { x: 2.55, z: CZ0 };
corrB.add(box(0.36, 0.5, 0.24), CM.beige, PUNCH.x, 1.3, CZ0 + 0.12);
corrB.add(plane(0.3, 0.375), CMT.punch, PUNCH.x, 1.32, CZ0 + 0.241, 0);
corrB.add(box(0.38, 0.04, 0.26), CM.metal, PUNCH.x, 1.56, CZ0 + 0.13);
corrB.add(box(0.2, 0.03, 0.06), CM.metal, PUNCH.x, 1.03, CZ0 + 0.27);
for (const [rx, lab] of [[1.95, CMT.rackIn], [3.15, CMT.rackOut]]) {
  corrB.add(box(0.44, 0.78, 0.05), CM.wood, rx, 1.38, CZ0 + 0.025);
  corrB.add(plane(0.3, 0.09), lab, rx, 1.84, CZ0 + 0.052, 0);
  for (let r = 0; r < 6; r++) for (let c2 = 0; c2 < 2; c2++) {
    corrB.add(box(0.17, 0.012, 0.05), CM.metal, rx - 0.1 + c2 * 0.2, 1.06 + r * 0.12, CZ0 + 0.06);
    if (R() < 0.82) corrB.add(box(0.13, 0.16, 0.004), CM.white, rx - 0.1 + c2 * 0.2 + (R() - 0.5) * 0.02, 1.12 + r * 0.12, CZ0 + 0.065, 0, -0.08);
  }
}
// fire extinguisher, poster, bench, spittoon, bin
corrB.add(cyl(0.08, 0.08, 0.5, 10), CM.red, -2.55, 0.75, CZ0 + 0.1);
corrB.add(cyl(0.03, 0.05, 0.1, 8), CM.metal, -2.55, 1.05, CZ0 + 0.1);
corrB.add(box(0.2, 0.04, 0.12), CM.metal, -2.55, 0.48, CZ0 + 0.08);
corrB.add(plane(0.84, 0.42), CMT.poster, -0.2, 1.75, CZ1 - 0.012, Math.PI);
corrB.add(box(2.2, 0.05, 0.36), CM.wood, 0, 0.45, CZ1 - 0.24);
for (const bx of [-1.0, 1.0]) corrB.add(box(0.05, 0.45, 0.3), CM.metal, bx, 0.225, CZ1 - 0.24);
corrB.add(cyl(0.14, 0.11, 0.16, 12), CM.enamel, -2.0, 0.08, CZ1 - 0.35);
corrB.add(cyl(0.16, 0.16, 0.025, 12), CM.blue, -2.0, 0.17, CZ1 - 0.35);
corrB.add(cyl(0.2, 0.18, 0.55, 10), CM.blue, 3.1, 0.275, CZ1 - 0.32);
const corrGroup = new THREE.Group(); home.add(corrGroup);
for (const part of corrB.build()) { bake(part.geo); corrGroup.add(new THREE.Mesh(part.geo, part.mat)); }
for (const part of tubeB.build()) corrGroup.add(new THREE.Mesh(part.geo, part.mat));
const CORR_MATS = [...Object.values(CM), ...Object.values(CMT).flat()];
CORR_MATS.forEach(m => { m.userData.base = m.color.clone(); });
[M.ctubeOn, M.ctubeDim].forEach(m => { m.userData.base = m.color.clone(); });
// corridor collision: air walls left & right, south wall, props
const CORR_COL = [[-3.9, CZ0 - 0.2, -3.55, CZ1 + 0.3], [3.55, CZ0 - 0.2, 3.9, CZ1 + 0.3], [-4, CZ1, 4, CZ1 + 0.4]];
for (const [cx, cz, w, d] of [[0, CZ1 - 0.24, 2.25, 0.4], [PUNCH.x, CZ0 + 0.13, 0.4, 0.28], [3.1, CZ1 - 0.32, 0.42, 0.42], [-2.0, CZ1 - 0.35, 0.34, 0.34]]) CORR_COL.push([cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2]);

// main door: two leaves hinged at the jambs, swing into the canteen when opened
const doorL = new THREE.Group(), doorR = new THREE.Group();
function leafMesh(sx) {
  const g = new THREE.Group();
  for (const p of doorLeafParts(sx)) { const m = new THREE.Mesh(p[0], p[1]); m.position.set(p[2], p[3], p[4]); g.add(m); }
  return g;
}
{ const l = leafMesh(1); l.position.x = 0.61; doorL.add(l); const r = leafMesh(-1); r.position.x = -0.61; doorR.add(r); }
doorL.position.set(-DOOR + 0.07, 0, HALF); doorR.position.set(DOOR - 0.07, 0, HALF);
home.add(doorL, doorR);
const DOOR_ST = { open: false, t: 0 };
const DOOR_OPEN_COL = [[-DOOR - 0.3, HALF - 1.3, -DOOR + 0.12, HALF], [DOOR - 0.12, HALF - 1.3, DOOR + 0.3, HALF]];   // open leaves

/* ---------- lights ---------- */
const amb = new THREE.AmbientLight(0x9cc3cc, 1.0); scene.add(amb);
const POOL = [];
for (let i = 0; i < 9; i++) { const l = new THREE.PointLight(0xdcf5ff, 0, 11, 1.1); scene.add(l); POOL.push(l); }
const AMB_ON = 1.1, AMB_OFF = 0.09, PL_ON = 6.0;
const pilot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff2a1a }));
scene.add(pilot); pilot.visible = false;   // synced: every room has the same live switch
const pilotLight = new THREE.PointLight(0xff3020, 0, 6, 1.2); scene.add(pilotLight);

/* ---------- interactables (center chunk only) ---------- */
const hits = [];
// parent = scene: synced into every room (same relative spot); parent = home: only in the HOME room
function hitBox(type, x, y, z, w, h, d, data = {}, parent = scene) {
  const m = new THREE.Mesh(box(w, h, d), M.hit); m.position.set(x, y, z); m.userData = { type, ...data };
  parent.add(m); hits.push(m); return m;
}
hitBox('trays', -3.78, 1.0, 0, 0.55, 0.35, 0.45);
PANS.forEach(p => hitBox('food', p.x, 0.97, p.z, 1.0, 0.16, 0.6, { food: p.food }));
hitBox('rice', 3.82, 1.15, 0, 0.62, 0.5, 0.62);
hitBox('seat', SEAT.x, 0.6, SEAT.z + 0.2, 0.7, 0.9, 0.9);
PANELS.forEach((p, i) => hitBox('switch', p.x + Math.sin(p.ry) * 0.05, 1.4, p.z + Math.cos(p.ry) * 0.05, 0.45, 0.6, 0.45, { idx: i }));
hitBox('slop', SLOP.x, 0.4, SLOP.z, 0.75, 0.8, 0.75);
hitBox('punch', PUNCH.x, 1.3, CZ0 + 0.16, 0.5, 0.65, 0.4, {}, home);
const doorHit = hitBox('door', 0, 1.25, HALF + 0.05, DOOR * 2, DOORH, 0.4, {}, home);


/* ---------- tray model ---------- */
const SLOTS = [
  { x: -0.075, z: 0.075, w: 0.27, d: 0.13 },   // rice
  { x: -0.145, z: -0.075, w: 0.12, d: 0.12 },
  { x: 0, z: -0.075, w: 0.12, d: 0.12 },
  { x: 0.145, z: -0.075, w: 0.12, d: 0.12 },
  { x: 0.145, z: 0.075, w: 0.12, d: 0.13 },
];
function makeTray() {
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  add(box(0.46, 0.008, 0.32), M.steel, 0, 0.004, 0);
  const rh = 0.026, ry = rh / 2;
  add(box(0.46, rh, 0.008), M.steel, 0, ry, -0.16); add(box(0.46, rh, 0.008), M.steel, 0, ry, 0.16);
  add(box(0.008, rh, 0.32), M.steel, -0.23, ry, 0); add(box(0.008, rh, 0.32), M.steel, 0.23, ry, 0);
  add(box(0.46, rh * 0.8, 0.006), M.steel, 0, ry * 0.8, 0);
  add(box(0.006, rh * 0.8, 0.16), M.steel, -0.072, ry * 0.8, -0.08);
  add(box(0.006, rh * 0.8, 0.16), M.steel, 0.072, ry * 0.8, -0.08);
  add(box(0.006, rh * 0.8, 0.16), M.steel, 0.075, ry * 0.8, 0.08);
  return g;
}
function addHeap(tray, slot, mat, amount = 1) {
  const s = SLOTS[slot];
  const m = new THREE.Mesh(heapGeo, mat);
  m.position.set(s.x, 0.008, s.z);
  m.scale.set(s.w * 0.44 * (0.6 + 0.4 * amount), 0.045 * amount, s.d * 0.44 * (0.6 + 0.4 * amount));
  m.userData.base = m.scale.clone();
  tray.add(m); return m;
}
const tray = makeTray();
const trayHeaps = [];
const camera = new THREE.PerspectiveCamera(68, 16 / 9, 0.07, 80);   // near plane not too close: keeps depth precise on phones
camera.rotation.order = 'YXZ';
scene.add(camera);
const HELD_POS = new THREE.Vector3(0.0, -0.27, -0.47);
function holdTray() { camera.add(tray); tray.position.copy(HELD_POS); tray.rotation.set(0.55, 0, 0); tray.visible = true; }
function putTrayOnTable() { scene.add(tray); tray.position.set(SEAT.x, 0.76, SEAT.tableZ - 0.18); tray.rotation.set(0, Math.PI, 0); }
tray.visible = false; scene.add(tray);

// ghost tray across (event 3)
const ghostTray = makeTray();
addHeap(ghostTray, 0, M.rice, 0.45); addHeap(ghostTray, 1, FOODS[0].mat, 0.3); addHeap(ghostTray, 3, FOODS[5].mat, 0.5); addHeap(ghostTray, 4, FOODS[3].mat, 0.6);
for (const dx of [-0.02, 0.02]) { const c = new THREE.Mesh(box(0.006, 0.006, 0.24), M.wood); c.position.set(0.25 + dx, 0.03, 0); ghostTray.add(c); }
ghostTray.position.set(SEAT.x, 0.76, SEAT.tableZ + 0.2); ghostTray.rotation.y = 0.08;
ghostTray.visible = false; scene.add(ghostTray);
// own name card
const myCard = new THREE.Mesh(box(0.16, 0.08, 0.01), M.nameCard);
myCard.position.set(SEAT.x + 0.3, 0.8, SEAT.tableZ - 0.02); myCard.rotation.y = Math.PI; scene.add(myCard);
