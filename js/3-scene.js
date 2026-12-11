'use strict';
/* =========================================================
   SCENE ASSEMBLY
   ========================================================= */
const scene = new THREE.Scene();
const FOG_ON = new THREE.Color(0x0b1417), FOG_OFF = new THREE.Color(0x010203);
scene.background = FOG_ON.clone();
scene.fog = new THREE.Fog(FOG_ON.clone(), 3.5, 26);

// endless rooms: the 3x3 block of identical rooms around the player; the player's local position wraps,
// while G.cx/G.cz count how far they are from HOME (the one room that connects to the corridor)
const OFFSETS = [];
for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) OFFSETS.push([i * CH, j * CH]);
const BOTTOM = new Set();   // copies in the row south of the player: hidden while in HOME (that's where the corridor is)
function instantiate(parts, group) {
  const meshes = [];
  for (const [ox, oz] of OFFSETS) for (const p of parts) {
    const m = new THREE.Mesh(p.geo, p.mat);
    m.position.set(ox, 0, oz); m.matrixAutoUpdate = false; m.updateMatrix();
    group.add(m); meshes.push(m);
    if (oz > 0) BOTTOM.add(m);
  }
  return meshes;
}
const home = new THREE.Group(); scene.add(home);
for (const part of homeB.build()) home.add(new THREE.Mesh(part.geo, part.mat));
const world = new THREE.Group(); scene.add(world);
instantiate(staticB.build(), world);
const foodGroup = new THREE.Group(); world.add(foodGroup);
instantiate(foodB.build(), foodGroup);
const cardsGroup = new THREE.Group(); cardsGroup.visible = false; world.add(cardsGroup);
instantiate(cardsB.build(), cardsGroup);
const chairGroup = new THREE.Group(); world.add(chairGroup);
let chairMeshes = instantiate(buildChairs('normal'), chairGroup);
const tableItemsGroup = new THREE.Group(); world.add(tableItemsGroup);
instantiate(tableItemsB.build(), tableItemsGroup);
function rebuildChairs(mode) {
  const parts = buildChairs(mode);
  chairMeshes.forEach(m => { chairGroup.remove(m); BOTTOM.delete(m); });
  chairMeshes = instantiate(parts, chairGroup);
}

// fans & clocks (animated)
const fanBlades = [];
const secondHands = [];
function makeFan() {
  const g = new THREE.Group();
  const rod = new THREE.Mesh(cyl(0.015, 0.015, 0.32, 5), M.cream); rod.position.y = -0.16; g.add(rod);
  const motor = new THREE.Mesh(cyl(0.11, 0.09, 0.12, 10), M.cream); motor.position.y = -0.36; g.add(motor);
  const blades = new THREE.Group(); blades.position.y = -0.42; g.add(blades);
  for (let i = 0; i < 3; i++) {
    const bl = new THREE.Mesh(box(0.62, 0.012, 0.12), M.cream);
    const a = i / 3 * Math.PI * 2;
    bl.position.set(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4); bl.rotation.y = -a; bl.rotation.x = 0.12;
    blades.add(bl);
  }
  return { g, blades };
}
function makeClock() {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(cyl(0.22, 0.22, 0.05, 16), M.metalDark); rim.rotation.x = Math.PI / 2; g.add(rim);
  const face = new THREE.Mesh(plane(0.4, 0.4), M.clock); face.position.z = 0.027; g.add(face);
  const mk = (len, w, z) => {
    const piv = new THREE.Group(); piv.position.z = z;
    const h = new THREE.Mesh(box(w, len, 0.004), M.black); h.position.y = len / 2 - 0.02; piv.add(h);
    g.add(piv); return piv;
  };
  const hr = mk(0.11, 0.018, 0.03); hr.rotation.z = -(7 / 12) * Math.PI * 2;
  const mn = mk(0.16, 0.012, 0.032); mn.rotation.z = 0;
  const sc = mk(0.17, 0.005, 0.034); sc.children[0].material = M.red;
  return { g, sc };
}
for (const [ox, oz] of OFFSETS) {
  for (const [x, z] of FANS) {
    const f = makeFan(); f.g.position.set(ox + x, H - 0.4 + 0.02, oz + z);
    f.blades.rotation.y = R() * 6; world.add(f.g); fanBlades.push(f.blades); if (oz > 0) BOTTOM.add(f.g);
  }
  for (const side of ['W', 'E']) {
    const [x, z, ry] = onWall(side, 0, 2.95);
    const c = makeClock(); c.g.position.set(ox + x + (side === 'W' ? 0.02 : -0.02), 2.95, oz + z); c.g.rotation.y = ry;
    world.add(c.g); secondHands.push(c.sc); if (oz > 0) BOTTOM.add(c.g);
  }
}
