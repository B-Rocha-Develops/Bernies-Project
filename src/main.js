import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { normalizeHouse, levelBounds, polygonCentroid, roomAt } from './house-model.js';
import { buildHouse, highlightGeometry, disposeTree } from './house-build.js';
import { buildPiece, newPiece } from './furniture.js';
import { clone } from './design.js';
import { setMaxAnisotropy } from './materials.js';
import { Lighting } from './lighting.js';
import { Walk } from './walk.js';
import { loadProject, saveProject, sampleProject, History, downloadFile } from './store.js';
import { estimate } from './estimate.js';
import { fmt } from './units.js';
import { initUI } from './ui.js';

// ---------------------------------------------------------------- renderer
const viewport = document.getElementById('viewport');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping; // keeps base colors faithful (important for paint)
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
viewport.prepend(renderer.domElement);
setMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
const SKY = new THREE.Color('#dde5ea');
const NIGHT = new THREE.Color('#141a26');
scene.background = SKY;

const persp = new THREE.PerspectiveCamera(45, 1, 2, 60000);
const ortho = new THREE.OrthographicCamera(-100, 100, 100, -100, 1, 60000);
ortho.up.set(0, 0, -1);
const orbit = new OrbitControls(persp, renderer.domElement);
orbit.enableDamping = true;
orbit.maxPolarAngle = Math.PI * 0.495;
orbit.screenSpacePanning = true;
const planCtl = new OrbitControls(ortho, renderer.domElement);
planCtl.enableRotate = false;
planCtl.screenSpacePanning = true;
planCtl.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
planCtl.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN };
planCtl.enabled = false;

const ground = new THREE.Mesh(new THREE.PlaneGeometry(20000, 20000), new THREE.MeshStandardMaterial({ color: '#a9b29a', roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.6;
ground.receiveShadow = true;
scene.add(ground);

const lighting = new Lighting(scene);
const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 48);
const furnitureRoot = new THREE.Group();
scene.add(furnitureRoot);
const helpers = new THREE.Group();
scene.add(helpers);
const hlMat = new THREE.MeshBasicMaterial({ color: '#ffc531', transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

// ---------------------------------------------------------------- app state
const listeners = {};
const history = new History();
let lastCoalesce = { key: null, t: 0 };

const app = {
  project: loadProject(),
  house: null,
  houseError: null,
  mode: 'dollhouse',
  levelId: null,
  cutaway: false,
  selection: null,
  stats: null,
  get design() { return this.project.designs[this.project.active]; },
  on(ev, fn) { (listeners[ev] ||= []).push(fn); },
  emit(ev, data) { (listeners[ev] || []).forEach((fn) => fn(data)); },

  /** Mutate the project through fn(project, design). Records undo, saves, rebuilds. */
  commit(fn, opts = {}) {
    const now = performance.now();
    const coalesce = opts.coalesce && lastCoalesce.key === opts.coalesce && now - lastCoalesce.t < 1500;
    if (!coalesce) history.push(JSON.stringify(this.project));
    lastCoalesce = { key: opts.coalesce || null, t: now };
    fn(this.project, this.design);
    afterProjectChange(opts);
  },
  undo() {
    if (!history.undo.length) return;
    history.redo.push(JSON.stringify(this.project));
    this.project = JSON.parse(history.undo.pop());
    lastCoalesce = { key: null, t: 0 };
    afterProjectChange({ houseChanged: true });
  },
  redo() {
    if (!history.redo.length) return;
    history.undo.push(JSON.stringify(this.project));
    this.project = JSON.parse(history.redo.pop());
    afterProjectChange({ houseChanged: true });
  },
  canUndo: () => history.undo.length > 0,
  canRedo: () => history.redo.length > 0,

  setHouse(raw) {
    const norm = normalizeHouse(raw); // throws with a list of problems
    this.commit((p) => { p.house = raw; }, { houseChanged: true });
    return norm;
  },
  resetToSample() {
    history.push(JSON.stringify(this.project));
    this.project = sampleProject();
    afterProjectChange({ houseChanged: true });
  },
  replaceProject(p) {
    normalizeHouse(p.house);
    history.push(JSON.stringify(this.project));
    this.project = p;
    afterProjectChange({ houseChanged: true });
  },

  setMode(m) { setMode(m); this.emit('view'); },
  setLevel(id) { this.levelId = id; applyVisibility(); frame(); if (this.mode === 'walk') startWalk(); this.emit('view'); },
  setCutaway(b) { this.cutaway = b; applyVisibility(); this.emit('view'); },
  select(sel) { this.selection = sel; updateHighlight(); this.emit('select'); },
  level() { return this.house?.levels.find((l) => l.id === this.levelId); },
  room(id) { for (const L of this.house.levels) { const r = L.rooms.find((x) => x.id === id); if (r) return r; } return null; },

  addFurniture(type) {
    const L = this.level(); if (!L) return;
    let x, y;
    const sel = this.selection;
    const selRoom = sel?.roomId && sel.levelId === L.id ? this.room(sel.roomId) : null;
    if (selRoom) [x, y] = polygonCentroid(selRoom.points);
    else {
      const t = this.mode === 'plan' ? planCtl.target : orbit.target;
      const r = roomAt(L, t.x, t.z);
      if (r) [x, y] = polygonCentroid(r.points);
      else { const b = levelBounds(L); x = (b.minX + b.maxX) / 2; y = (b.minY + b.maxY) / 2; }
    }
    const piece = newPiece(type, Math.round(x), Math.round(y), L.id);
    this.commit((p, d) => d.furniture.push(piece));
    this.select({ kind: 'furniture', id: piece.id });
  },
  furniture(id) { return this.design.furniture.find((f) => f.id === id); },
  screenshot() {
    renderer.render(scene, activeCamera());
    renderer.domElement.toBlob((b) => downloadFile(`${this.design.name.replace(/[^\w-]+/g, '_')}-${this.levelId}-${this.mode}.png`, b));
  },
  estimate() { return this.stats ? estimate(this.stats) : null; },
  viewDir() { return activeCamera().getWorldDirection(new THREE.Vector3()); },
};
window.app = app; // handy for debugging from the console
app._pick = (x, y) => pick({ clientX: x, clientY: y });
app._toScreen = (x, y, z) => { // plan coords (x, y) + height z -> client pixels (for testing)
  const r = renderer.domElement.getBoundingClientRect();
  const p = new THREE.Vector3(x, z, y).project(activeCamera());
  return [r.left + ((p.x + 1) / 2) * r.width, r.top + ((1 - p.y) / 2) * r.height];
};

function afterProjectChange(opts = {}) {
  saveProject(app.project);
  if (opts.houseChanged || !app.house) loadHouse();
  rebuild();
  // drop selection if it no longer exists
  const s = app.selection;
  if (s?.kind === 'furniture' && !app.furniture(s.id)) app.selection = null;
  if (s?.roomId && app.house && !app.room(s.roomId)) app.selection = null;
  updateHighlight();
  app.emit('change', opts);
}

function loadHouse() {
  try {
    app.house = normalizeHouse(app.project.house);
    app.houseError = null;
  } catch (e) {
    app.houseError = e.message;
    console.error(e);
    if (!app.house) app.house = normalizeHouse(sampleProject().house);
  }
  if (!app.house.levels.find((l) => l.id === app.levelId)) {
    app.levelId = (app.house.levels.find((l) => l.elevation === 0) || app.house.levels[0]).id;
  }
}

// ---------------------------------------------------------------- building
let built = null;
let furnitureObjs = new Map();

function rebuild() {
  if (built) { scene.remove(built.root); disposeTree(built.root); }
  built = buildHouse(app.house, app.design);
  scene.add(built.root);
  app.stats = built.stats;
  rebuildFurniture();
  applyVisibility();
}

function rebuildFurniture() {
  furnitureRoot.clear();
  furnitureObjs = new Map();
  for (const item of app.design.furniture) {
    const L = app.house.levels.find((l) => l.id === item.level);
    if (!L) continue;
    const obj = buildPiece(item);
    obj.position.set(item.x, L.elevation + (item.elev || 0), item.y);
    obj.rotation.y = THREE.MathUtils.degToRad(item.rot || 0);
    obj.userData.level = item.level;
    furnitureRoot.add(obj);
    furnitureObjs.set(item.id, obj);
  }
}

function visibleLevelIds() {
  const cur = app.level();
  if (!cur) return [];
  if (app.mode === 'walk') return app.house.levels.map((l) => l.id);
  if (app.mode === 'plan') return [cur.id];
  return app.house.levels.filter((l) => l.elevation <= cur.elevation).map((l) => l.id);
}

function applyVisibility() {
  if (!built) return;
  const vis = visibleLevelIds();
  const cur = app.level();
  for (const L of built.levels) {
    L.group.visible = vis.includes(L.id);
    L.ceilGroup.visible = app.mode === 'walk';
  }
  const cutNow = app.mode === 'plan' || (app.mode === 'dollhouse' && app.cutaway);
  const cutY = (cur?.elevation || 0) + (app.mode === 'plan' ? 54 : 40);
  for (const L of built.levels) {
    L.capGroup.visible = cutNow && L.id === cur?.id;
    L.capGroup.position.y = cutY - 0.05;
  }
  for (const obj of furnitureRoot.children) obj.visible = vis.includes(obj.userData.level);
  ground.visible = app.mode !== 'plan' && !(app.mode !== 'walk' && cur && cur.elevation < 0);
  const cut = app.mode === 'plan' || (app.mode === 'dollhouse' && app.cutaway);
  clipPlane.constant = (cur?.elevation || 0) + (app.mode === 'plan' ? 54 : 40);
  renderer.clippingPlanes = cut ? [clipPlane] : [];
  lighting.setHouse(app.house, app.mode === 'walk' ? [cur.id] : vis.filter((id) => id === cur.id));
  lighting.apply(app.project.lighting);
  renderer.toneMappingExposure = app.project.lighting.exposure ?? 1;
  // sky outside the windows follows daylight (dark blue at night)
  const day = Math.min(1, Math.max(0, (app.project.lighting.sky + app.project.lighting.sun * 0.3) / 1.6));
  scene.background = NIGHT.clone().lerp(SKY, day);
  updateHighlight();
}

// ---------------------------------------------------------------- selection highlight + clearances
const measure = { group: new THREE.Group(), labels: [] };
helpers.add(measure.group);
const labelLayer = document.getElementById('labels');

function updateHighlight() {
  for (const c of [...helpers.children]) if (c !== measure.group) { helpers.remove(c); c.geometry?.dispose?.(); }
  const s = app.selection;
  if (!s || !built) { clearMeasures(); return; }
  if (s.kind === 'furniture') {
    const obj = furnitureObjs.get(s.id);
    if (obj) { const bh = new THREE.BoxHelper(obj, '#ffb300'); helpers.add(bh); }
    updateMeasures();
    return;
  }
  clearMeasures();
  const pred = s.kind === 'wall' ? (s.scope === 'room' || !s.key ? (m) => m.kind === 'wall' && m.roomId === s.roomId : (m) => m.key === s.key)
    : s.kind === 'floor' ? (m) => m.kind === 'floor' && m.roomId === s.roomId
      : s.kind === 'ceiling' ? (m) => m.kind === 'ceiling' && m.roomId === s.roomId
        : null;
  if (!pred) return;
  const L = built.levels.find((l) => l.id === s.levelId);
  if (!L) return;
  const geo = highlightGeometry(L.pickables, pred);
  if (geo) helpers.add(new THREE.Mesh(geo, hlMat));
}

function clearMeasures() {
  measure.group.clear();
  measure.labels.forEach((l) => l.el.remove());
  measure.labels = [];
}

const mray = new THREE.Raycaster();
function updateMeasures() {
  clearMeasures();
  const s = app.selection;
  if (s?.kind !== 'furniture' || app.mode === 'walk') return;
  const item = app.furniture(s.id);
  const obj = furnitureObjs.get(s.id);
  const L = built.levels.find((l) => l.id === item?.level);
  if (!item || !obj || !L) return;
  const r = THREE.MathUtils.degToRad(item.rot || 0);
  const front = new THREE.Vector3(Math.sin(r), 0, Math.cos(r));
  const right = new THREE.Vector3(Math.cos(r), 0, -Math.sin(r));
  const y = L.level.elevation + 10;
  const others = [...furnitureObjs.values()].filter((o) => o !== obj && o.visible && !o.userData.noCollide && o.userData.level === item.level);
  const targets = [...L.colliders, ...others];
  const lineMat = new THREE.LineDashedMaterial({ color: '#d9480f', dashSize: 3, gapSize: 2, depthTest: false });
  for (const [dir, half] of [[front, item.d / 2], [front.clone().negate(), item.d / 2], [right, item.w / 2], [right.clone().negate(), item.w / 2]]) {
    const start = new THREE.Vector3(item.x, y, item.y).addScaledVector(dir, half);
    mray.set(start.clone().addScaledVector(dir, -0.5), dir);
    mray.far = 800;
    const hit = mray.intersectObjects(targets, true)[0];
    if (!hit || hit.distance > 120.5) continue; // only nearby clearances (≤ 10')
    const dist = Math.max(0, hit.distance - 0.5);
    const end = start.clone().addScaledVector(dir, dist);
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const line = new THREE.Line(geo, lineMat);
    line.computeLineDistances();
    line.renderOrder = 10;
    measure.group.add(line);
    const el = document.createElement('div');
    el.className = 'mlabel' + (dist < 30 ? ' tight' : '');
    el.textContent = fmt(dist);
    labelLayer.appendChild(el);
    measure.labels.push({ el, pos: start.clone().lerp(end, 0.5) });
  }
}

function positionLabels() {
  if (!measure.labels.length) return;
  const cam = activeCamera();
  const w = viewport.clientWidth, h = viewport.clientHeight;
  for (const l of measure.labels) {
    const p = l.pos.clone().project(cam);
    const hidden = p.z > 1 || p.z < -1;
    l.el.style.display = hidden ? 'none' : '';
    l.el.style.transform = `translate(${((p.x + 1) / 2) * w}px, ${((1 - p.y) / 2) * h}px) translate(-50%, -50%)`;
  }
}

// ---------------------------------------------------------------- modes & framing
const walk = new Walk(persp, renderer.domElement, () => {
  const lv = built.levels.find((l) => l.id === app.levelId);
  return [...(lv ? lv.colliders : []), ...[...furnitureObjs.values()].filter((o) => o.visible && !o.userData.noCollide)];
});

function activeCamera() { return app.mode === 'plan' ? ortho : persp; }

function setMode(m) {
  app.mode = m;
  orbit.enabled = m === 'dollhouse';
  planCtl.enabled = m === 'plan';
  if (m === 'walk') startWalk();
  else { walk.stop(); persp.fov = 45; persp.updateProjectionMatrix(); frame(); }
  document.body.dataset.mode = m;
  applyVisibility();
}

function startWalk() {
  const L = app.level(); if (!L) return;
  const sel = app.selection;
  let room = sel?.roomId && sel.levelId === L.id ? L.rooms.find((r) => r.id === sel.roomId) : null;
  if (!room) {
    const t = orbit.target;
    room = roomAt(L, t.x, t.z) || [...L.rooms].sort((a, b) => b.area - a.area)[0];
  }
  let [x, z] = room ? polygonCentroid(room.points) : [0, 0];
  let yaw = walk.enabled ? walk.yaw : 0;
  if (room && !walk.enabled) {
    // stand near one wall, looking across the room's longest dimension
    const b = levelBounds({ walls: [], rooms: [room] });
    const alongY = b.maxY - b.minY >= b.maxX - b.minX;
    if (alongY) { yaw = 0; z = b.maxY - Math.min(30, (b.maxY - b.minY) * 0.2); }
    else { yaw = Math.PI / 2; x = b.maxX - Math.min(30, (b.maxX - b.minX) * 0.2); }
    if (!roomAt(L, x, z)) [x, z] = polygonCentroid(room.points);
  }
  walk.start(x, z, L.elevation, yaw);
}

function frame() {
  const L = app.level(); if (!L) return;
  const b = levelBounds(L);
  const cx = (b.minX + b.maxX) / 2, cz = (b.minY + b.maxY) / 2;
  const span = Math.max(b.maxX - b.minX, b.maxY - b.minY);
  const aspect = viewport.clientWidth / Math.max(1, viewport.clientHeight);
  if (app.mode === 'plan') {
    planCtl.target.set(cx, L.elevation, cz);
    ortho.position.set(cx, L.elevation + 2000, cz);
    const half = span * 0.62;
    ortho.left = -half * aspect; ortho.right = half * aspect; ortho.top = half; ortho.bottom = -half;
    ortho.zoom = 1;
    ortho.updateProjectionMatrix();
    planCtl.update();
  } else {
    orbit.target.set(cx, L.elevation, cz);
    const dist = span * (aspect < 1 ? 2.3 : 1.45);
    // look from the front-left of the house (plan: north = up = -z)
    const f = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }[app.house.front] || [0, -1];
    const side = [f[1], -f[0]];
    persp.position.set(cx + (f[0] * 0.75 + side[0] * 0.45) * dist, L.elevation + dist * 0.85, cz + (f[1] * 0.75 + side[1] * 0.45) * dist);
    orbit.update();
  }
}

function resize() {
  const w = viewport.clientWidth, h = viewport.clientHeight;
  renderer.setSize(w, h, false);
  persp.aspect = w / Math.max(1, h); persp.updateProjectionMatrix();
  const half = (ortho.top - ortho.bottom) / 2;
  ortho.left = -half * persp.aspect; ortho.right = half * persp.aspect; ortho.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(viewport);

// ---------------------------------------------------------------- picking & dragging
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function setNDC(e) {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
}
function visibleChain(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }

function pick(e) {
  setNDC(e);
  ray.setFromCamera(ndc, activeCamera());
  const targets = [];
  for (const L of built.levels) if (L.group.visible) targets.push(...L.pickables);
  targets.push(...furnitureRoot.children.filter((o) => o.visible));
  const clipY = renderer.clippingPlanes.length ? clipPlane.constant : Infinity;
  const hits = ray.intersectObjects(targets, true).filter((h) => visibleChain(h.object) && h.point.y <= clipY + 0.01 && !h.object.userData.noPick);
  for (const h of hits) {
    if (h.object.userData.furnitureId) return { kind: 'furniture', id: h.object.userData.furnitureId, point: h.point };
    const meta = h.object.userData.metas?.[h.faceIndex];
    if (!meta) continue;
    if (meta.kind === 'wall-top') continue;
    return { ...meta, point: h.point };
  }
  return null;
}

let down = null;
let drag = null;
const dragPlane = new THREE.Plane();

viewport.addEventListener('pointerdown', (e) => {
  if (e.target !== renderer.domElement || !built) return;
  down = { x: e.clientX, y: e.clientY, button: e.button };
  if (app.mode === 'walk') { walk.pointerDown(e); return; }
  if (e.button !== 0) return;
  const hit = pick(e);
  if (hit?.kind === 'furniture') {
    const item = app.furniture(hit.id);
    const L = app.house.levels.find((l) => l.id === item.level);
    dragPlane.set(new THREE.Vector3(0, 1, 0), -(L.elevation + (item.elev || 0)));
    const p = new THREE.Vector3();
    ray.ray.intersectPlane(dragPlane, p);
    drag = { id: hit.id, ox: item.x - p.x, oz: item.y - p.z, moved: false, start: [item.x, item.y] };
    if (app.selection?.id !== hit.id) app.select({ kind: 'furniture', id: hit.id });
    e.stopPropagation();
    viewport.setPointerCapture(e.pointerId);
  }
}, { capture: true });

viewport.addEventListener('pointermove', (e) => {
  if (app.mode === 'walk') { walk.pointerMove(e); return; }
  if (!drag) return;
  e.stopPropagation();
  setNDC(e);
  ray.setFromCamera(ndc, activeCamera());
  const p = new THREE.Vector3();
  if (!ray.ray.intersectPlane(dragPlane, p)) return;
  const snap = e.altKey ? 0.25 : 1;
  const x = Math.round((p.x + drag.ox) / snap) * snap, z = Math.round((p.z + drag.oz) / snap) * snap;
  const obj = furnitureObjs.get(drag.id);
  if (obj) { obj.position.x = x; obj.position.z = z; }
  drag.pos = [x, z];
  drag.moved = true;
  const item = app.furniture(drag.id);
  item.x = x; item.y = z; // live (committed properly on pointerup)
  updateHighlight();
}, { capture: true });

viewport.addEventListener('pointerup', (e) => {
  if (drag) {
    e.stopPropagation();
    const d = drag; drag = null;
    if (d.moved) {
      const item = app.furniture(d.id);
      const [x, z] = d.pos;
      item.x = d.start[0]; item.y = d.start[1];
      app.commit((p, des) => { const it = des.furniture.find((f) => f.id === d.id); it.x = x; it.y = z; });
    }
    down = null;
    return;
  }
  if (!down) return;
  const moved = Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y);
  if (app.mode === 'walk') walk.pointerUp();
  if (moved < 6 && down.button === 0) {
    const hit = pick(e);
    if (hit) { delete hit.point; app.select(hit); } else app.select(null);
  }
  down = null;
}, { capture: true });

// ---------------------------------------------------------------- keyboard
window.addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea, select, [contenteditable]')) return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? app.redo() : app.undo(); return; }
  if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); app.redo(); return; }
  if (e.key === 'Escape') { app.select(null); return; }
  if (app.mode === 'walk' && /^(Key[WASDQE]|Arrow)/.test(e.code)) return;
  const s = app.selection;
  if (s?.kind === 'furniture') {
    const rotBy = (deg) => app.commit((p, d) => { const it = d.furniture.find((f) => f.id === s.id); it.rot = (((it.rot || 0) + deg) % 360 + 360) % 360; }, { coalesce: 'rot' + s.id });
    if (e.key === 'r' || e.key === 'R') { rotBy(e.shiftKey ? -90 : 90); return; }
    if (e.key === ']') { rotBy(15); return; }
    if (e.key === '[') { rotBy(-15); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { app.commit((p, d) => { d.furniture = d.furniture.filter((f) => f.id !== s.id); }); app.select(null); return; }
    const nudge = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (nudge && app.mode !== 'walk') {
      e.preventDefault();
      const k = e.shiftKey ? 6 : 1;
      app.commit((p, d) => { const it = d.furniture.find((f) => f.id === s.id); it.x += nudge[0] * k; it.y += nudge[1] * k; }, { coalesce: 'nudge' + s.id });
      return;
    }
  }
  if (e.key === '1') app.setMode('dollhouse');
  if (e.key === '2') app.setMode('plan');
  if (e.key === '3') app.setMode('walk');
});

// walk pad (touch)
document.querySelectorAll('[data-pad]').forEach((b) => {
  const [axis, val] = b.dataset.pad.split(':');
  const set = (v) => { walk.pad[axis] = v; };
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); set(Number(val)); b.setPointerCapture(e.pointerId); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => set(0));
});

// ---------------------------------------------------------------- loop
const clock = new THREE.Clock();
function loop() {
  const dt = Math.min(0.05, clock.getDelta());
  if (app.mode === 'walk') walk.update(dt);
  else if (app.mode === 'plan') planCtl.update();
  else orbit.update();
  renderer.render(scene, activeCamera());
  positionLabels();
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------- boot
loadHouse();
rebuild();
resize();
setMode('dollhouse');
initUI(app, { lighting, renderer, clone });
app.on('change', () => { if (app.selection?.kind === 'furniture') updateMeasures(); });
loop();
document.body.classList.add('ready');
