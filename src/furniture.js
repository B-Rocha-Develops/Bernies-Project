// Parametric furniture. Every piece is built from simple shapes scaled to
// its real width (x), depth (z) and height (y) in inches, with its origin at
// the center of its footprint on the floor and its FRONT facing +z.

import * as THREE from 'three';

const mats = new Map();
function M(color, rough = 0.7, metal = 0) {
  const k = `${color}|${rough}|${metal}`;
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
  return mats.get(k);
}
const WOOD = '#5a4030', METAL = '#2b2b2d', CHROME = '#b9bcc0', WHITE = '#f3f2ee';
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 24);
const sphGeo = new THREE.SphereGeometry(0.5, 20, 14);

function box(g, w, h, d, x, y, z, mat) {
  const m = new THREE.Mesh(boxGeo, mat);
  m.scale.set(Math.max(0.05, w), Math.max(0.05, h), Math.max(0.05, d));
  m.position.set(x, y + h / 2, z);
  m.castShadow = m.receiveShadow = true;
  g.add(m); return m;
}
function cyl(g, r, h, x, y, z, mat, axis = 'y') {
  const m = new THREE.Mesh(cylGeo, mat);
  m.scale.set(r * 2, h, r * 2);
  if (axis === 'z') { m.rotation.x = Math.PI / 2; m.position.set(x, y, z); }
  else if (axis === 'x') { m.rotation.z = Math.PI / 2; m.position.set(x, y, z); }
  else m.position.set(x, y + h / 2, z);
  m.castShadow = m.receiveShadow = true;
  g.add(m); return m;
}
function sph(g, rx, ry, rz, x, y, z, mat) {
  const m = new THREE.Mesh(sphGeo, mat);
  m.scale.set(rx * 2, ry * 2, rz * 2); m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  g.add(m); return m;
}
function legs(g, w, d, h, inset, size, mat) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, size, h, size, sx * (w / 2 - inset - size / 2), 0, sz * (d / 2 - inset - size / 2), mat);
}

const B = {
  sofa(g, { w, d, h, color }) {
    const c = M(color, 0.95), dark = M(WOOD, 0.6);
    const legH = Math.min(5, h * 0.15), arm = Math.min(8, w * 0.12);
    legs(g, w, d, legH, 2, 2, dark);
    box(g, w, h * 0.3, d, 0, legH, 0, c); // base
    box(g, w, h - legH, d * 0.25, 0, legH, -d / 2 + d * 0.125, c); // back
    box(g, arm, h * 0.62 - legH, d, -w / 2 + arm / 2, legH, 0, c);
    box(g, arm, h * 0.62 - legH, d, w / 2 - arm / 2, legH, 0, c);
    const n = w > 70 ? 3 : w > 40 ? 2 : 1;
    const cw = (w - arm * 2) / n;
    for (let i = 0; i < n; i++) box(g, cw - 0.6, h * 0.14, d * 0.72, -w / 2 + arm + cw * (i + 0.5), legH + h * 0.3, d * 0.12, c);
  },
  chair(g, { w, d, h, color }) {
    const c = M(color, 0.6), seatH = Math.min(18, h * 0.5);
    legs(g, w, d, seatH - 1.5, 1, 1.5, c);
    box(g, w, 1.5, d, 0, seatH - 1.5, 0, c);
    box(g, w, h - seatH, 1.5, 0, seatH, -d / 2 + 0.75, c);
  },
  table(g, { w, d, h, color }) {
    const c = M(color, 0.55), top = Math.min(1.5, h * 0.1);
    box(g, w, top, d, 0, h - top, 0, c);
    legs(g, w, d, h - top, Math.min(3, w * 0.06), Math.min(2.5, w * 0.08), c);
  },
  cabinetBox(g, { w, d, h, color }) {
    const c = M(color, 0.6), line = M('#2b2724', 0.6);
    box(g, w, h - 3, d, 0, 3, 0, c);
    box(g, w - 2, 3, d - 2, 0, 0, 0, M(WOOD, 0.6));
    const drawers = Math.max(1, Math.round((h - 3) / 10));
    for (let i = 1; i < drawers; i++) box(g, w - 1, 0.3, 0.1, 0, 3 + ((h - 3) * i) / drawers, d / 2 + 0.05, line);
    for (let i = 0; i < drawers; i++) box(g, Math.min(6, w * 0.2), 0.6, 0.6, 0, 3 + ((h - 3) * (i + 0.5)) / drawers, d / 2 + 0.3, M(CHROME, 0.3, 0.8));
  },
  bed(g, { w, d, h, color }) {
    const frame = M(WOOD, 0.6), linen = M(color, 0.95), white = M(WHITE, 0.9);
    box(g, w, 12, d, 0, 0, 0, frame);
    box(g, w - 2, 10, d - 4, 0, 12, 1, white);
    box(g, w - 1, 2, d * 0.7, 0, 21, d * 0.15 + 1, linen); // duvet
    box(g, w, h, 3, 0, 0, -d / 2 + 1.5, frame); // headboard
    const pw = Math.min(26, (w - 6) / 2);
    box(g, pw, 5, 16, -pw / 2 - 1.5, 22, -d / 2 + 12, white);
    box(g, pw, 5, 16, pw / 2 + 1.5, 22, -d / 2 + 12, white);
  },
  shelf(g, { w, d, h, color, cubes }) {
    const c = M(color, 0.6), t = 1;
    box(g, t, h, d, -w / 2 + t / 2, 0, 0, c); box(g, t, h, d, w / 2 - t / 2, 0, 0, c);
    box(g, w, t, d, 0, 0, 0, c); box(g, w, t, d, 0, h - t, 0, c);
    box(g, w, h, 0.3, 0, 0, -d / 2 + 0.15, c);
    const rows = Math.max(2, Math.round(h / 14));
    for (let i = 1; i < rows; i++) box(g, w, t, d, 0, (h * i) / rows - t / 2, 0, c);
    if (cubes) {
      const colsN = Math.max(1, Math.round(w / 14));
      for (let i = 1; i < colsN; i++) box(g, t, h, d, -w / 2 + (w * i) / colsN, 0, 0, c);
      // records
      const rec = M('#1a1a1a', 0.5);
      for (let r = 0; r < rows; r++) for (let k = 0; k < colsN; k++) if ((r + k) % 2 === 0)
        box(g, w / colsN - 4, h / rows - 3, d - 3, -w / 2 + (w / colsN) * (k + 0.5), (h * r) / rows + 1, 0.5, rec);
    }
  },
  rug(g, { w, d, color }) {
    box(g, w, 0.4, d, 0, 0, 0, M(color, 1));
    box(g, w - 6, 0.45, d - 6, 0, 0, 0, M(new THREE.Color(color).offsetHSL(0, 0, 0.08).getStyle(), 1));
  },
  lamp(g, { w, h, color }) {
    const metal = M(METAL, 0.4, 0.6);
    cyl(g, w * 0.35, 1, 0, 0, 0, metal);
    cyl(g, 0.5, h - 12, 0, 0, 0, metal);
    const shade = cyl(g, w / 2, 12, 0, h - 12, 0, new THREE.MeshStandardMaterial({ color, roughness: 0.9, emissive: color, emissiveIntensity: 0.25 }));
    shade.castShadow = false;
  },
  plant(g, { w, h, color }) {
    cyl(g, w * 0.3, h * 0.3, 0, 0, 0, M('#b36a4a', 0.8));
    sph(g, w / 2, h * 0.38, w / 2, 0, h * 0.62, 0, M(color, 0.9));
  },
  tv(g, { w, d, h }) {
    box(g, w, h, Math.max(1, d), 0, 0, 0, M('#111', 0.3));
    box(g, w - 1, h - 1, 0.1, 0, 0.5, Math.max(1, d) / 2 + 0.05, M('#1d2633', 0.15));
  },
  rack(g, { w, d, h, color }) {
    const c = M(color, 0.5, 0.4), steel = M(CHROME, 0.25, 0.9);
    const p = 3;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, p, h, p, sx * (w / 2 - p / 2), 0, sz * (d / 2 - p / 2), c);
    for (const sz of [-1, 1]) box(g, w, p, p, 0, h - p, sz * (d / 2 - p / 2), c);
    for (const sx of [-1, 1]) { box(g, p, p, d, sx * (w / 2 - p / 2), h - p, 0, c); box(g, p, 2, d, sx * (w / 2 - p / 2), 0, 0, c); }
    cyl(g, 0.6, 86, 0, 48, d / 2 - 4, steel, 'x');
    for (const sx of [-1, 1]) cyl(g, 8.8, 3, sx * 36, 48, d / 2 - 4, M('#1b1b1b', 0.6), 'x');
  },
  bench(g, { w, d, h, color }) {
    box(g, w, 3, d, 0, h - 3, 0, M(color, 0.8));
    const m = M(METAL, 0.4, 0.6);
    box(g, 3, h - 3, d * 0.6, -w / 2 + 6, 0, 0, m); box(g, 3, h - 3, d * 0.6, w / 2 - 6, 0, 0, m);
    box(g, w - 8, 2, 3, 0, 1, 0, m);
  },
  drums(g, { w, d, h, color }) {
    const shell = M(color, 0.35, 0.2), head = M(WHITE, 0.6), metal = M(CHROME, 0.25, 0.9), brass = M('#c9a24a', 0.3, 0.8);
    cyl(g, 11, 16, 0, 11, d / 2 - 14, shell, 'z'); // kick
    cyl(g, 10.8, 16.2, 0, 11, d / 2 - 14, head, 'z').scale.set(21.6, 0.2, 21.6);
    cyl(g, 7, 5.5, -14, 24, 2, shell); cyl(g, 7, 0.2, -14, 29.6, 2, head); // snare
    cyl(g, 5, 8, -6, 30, -4, shell); cyl(g, 6, 9, 7, 30, -4, shell); // toms
    cyl(g, 8, 16, 18, 0, 4, shell); // floor tom
    for (const [x, z, hh] of [[-w / 2 + 6, -d / 2 + 8, h - 4], [w / 2 - 6, -d / 2 + 8, h], [-w / 2 + 4, d / 2 - 10, 34]]) {
      cyl(g, 0.4, hh, x, 0, z, metal);
      cyl(g, 8, 0.3, x, hh, z, brass);
    }
    cyl(g, 7, 16, -4, 0, -d / 2 + 10, M('#222', 0.7)); // throne
  },
  keyboard(g, { w, d, h, color }) {
    const m = M(METAL, 0.4, 0.6);
    box(g, 2, h - 4, 2, -w / 2 + 6, 0, 0, m); box(g, 2, h - 4, 2, w / 2 - 6, 0, 0, m);
    box(g, w * 0.8, 2, 2, 0, h - 8, 0, m);
    box(g, w, 4, d, 0, h - 4, 0, M(color, 0.4));
    box(g, w - 4, 0.6, d * 0.4, 0, h, d * 0.2, M(WHITE, 0.4));
  },
  amp(g, { w, d, h, color }) {
    box(g, w, h, d, 0, 0, 0, M(color, 0.7));
    box(g, w - 2, h * 0.65, 0.1, 0, 1, d / 2 + 0.05, M('#c9b99a', 0.95));
    box(g, w - 2, h * 0.2, 0.1, 0, h * 0.75, d / 2 + 0.05, M('#d9d2c2', 0.4));
  },
  baseCabinet(g, { w, d, h, color }) {
    box(g, w - 0.2, h - 1.5 - 4, d - 1, 0, 4, -0.5, M(color, 0.5));
    box(g, w - 3, 4, d - 3, 0, 0, -1.5, M('#222', 0.8));
    box(g, w, 1.5, d + 1, 0, h - 1.5, 0, M('#e9e6df', 0.25));
    box(g, Math.min(6, w * 0.25), 0.6, 0.6, 0, h - 6, d / 2 - 0.2, M(CHROME, 0.3, 0.8));
  },
  upperCabinet(g, { w, d, h, color }) {
    box(g, w - 0.2, h, d, 0, 0, 0, M(color, 0.5));
    box(g, 0.6, Math.min(6, h * 0.25), 0.6, w / 4, 2, d / 2 + 0.3, M(CHROME, 0.3, 0.8));
  },
  appliance(g, { w, d, h, color, kind }) {
    const body = M(color, 0.3, 0.5);
    box(g, w, h, d, 0, 0, 0, body);
    if (kind === 'range') { box(g, w, 1, d - 2, 0, h, 1, M('#111', 0.2)); box(g, w, 5, 2, 0, h, -d / 2 + 1, body); }
    if (kind === 'fridge') { box(g, 0.1, h * 0.92, 0.2, 0, h * 0.04, d / 2 + 0.1, M('#555', 0.5)); }
    if (kind === 'washer') cyl(g, w * 0.3, 0.5, 0, h * 0.5, d / 2 + 0.2, M('#334', 0.1), 'z');
  },
  toilet(g, { w, d, h }) {
    const p = M(WHITE, 0.2);
    box(g, w, h, 8, 0, 0, -d / 2 + 4, p);
    sph(g, w / 2 - 1, 8, d / 2 - 5, 0, 8, 3, p);
    box(g, w * 0.55, 8, d * 0.4, 0, 0, 3, p);
  },
  vanity(g, { w, d, h, color }) {
    box(g, w, h - 2, d, 0, 0, 0, M(color, 0.5));
    box(g, w + 1, 1.5, d + 1, 0, h - 2, 0, M('#ecebe6', 0.2));
    sph(g, Math.min(8, w / 4), 0.6, 6, 0, h - 0.6, 1, M(WHITE, 0.1));
  },
  tub(g, { w, d, h }) {
    const p = M(WHITE, 0.2);
    box(g, w, h, d, 0, 0, 0, p);
    box(g, w - 6, 0.5, d - 6, 0, h, 0, M('#d9e4ea', 0.1));
  },
  stairs(g, { w, d, h, color }) {
    const c = M(color, 0.6);
    const n = Math.max(2, Math.round(h / 7.5));
    const run = d / n, rise = h / n;
    for (let i = 0; i < n; i++) box(g, w, rise * (i + 1), run, 0, 0, d / 2 - run * (i + 0.5), c);
  },
  block(g, { w, d, h, color }) { box(g, w, h, d, 0, 0, 0, M(color, 0.7)); },
};

export const CATALOG = [
  // Living
  { type: 'sofa', name: 'Sofa', cat: 'Living', w: 84, d: 36, h: 34, color: '#7d8a8f', build: 'sofa' },
  { type: 'loveseat', name: 'Loveseat', cat: 'Living', w: 60, d: 36, h: 34, color: '#7d8a8f', build: 'sofa' },
  { type: 'armchair', name: 'Armchair', cat: 'Living', w: 33, d: 34, h: 33, color: '#b0784e', build: 'sofa' },
  { type: 'coffee-table', name: 'Coffee table', cat: 'Living', w: 48, d: 24, h: 18, color: '#6b4a33', build: 'table' },
  { type: 'end-table', name: 'End table', cat: 'Living', w: 22, d: 22, h: 24, color: '#6b4a33', build: 'table' },
  { type: 'tv-stand', name: 'TV stand', cat: 'Living', w: 60, d: 18, h: 22, color: '#3b3330', build: 'cabinetBox' },
  { type: 'tv', name: 'TV 65"', cat: 'Living', w: 57, d: 2, h: 33, elev: 26, color: '#111111', build: 'tv' },
  { type: 'bookshelf', name: 'Bookshelf', cat: 'Living', w: 36, d: 12, h: 72, color: '#6b4a33', build: 'shelf' },
  { type: 'record-shelf', name: 'Cube shelf 4×4 (vinyl)', cat: 'Living', w: 58, d: 15.5, h: 58, color: '#f0eee9', build: 'shelf', cubes: true },
  { type: 'rug-5x8', name: "Rug 5'×8'", cat: 'Living', w: 96, d: 60, h: 0.5, color: '#9c7f6a', build: 'rug', noCollide: true },
  { type: 'rug-8x10', name: "Rug 8'×10'", cat: 'Living', w: 120, d: 96, h: 0.5, color: '#8a8f86', build: 'rug', noCollide: true },
  { type: 'floor-lamp', name: 'Floor lamp', cat: 'Living', w: 16, d: 16, h: 62, color: '#f3ead8', build: 'lamp' },
  { type: 'plant', name: 'Plant', cat: 'Living', w: 22, d: 22, h: 48, color: '#4f7a48', build: 'plant' },
  // Dining & kitchen
  { type: 'dining-table', name: 'Dining table', cat: 'Dining & Kitchen', w: 72, d: 38, h: 30, color: '#7a5a3e', build: 'table' },
  { type: 'round-table', name: 'Bistro table', cat: 'Dining & Kitchen', w: 36, d: 36, h: 30, color: '#7a5a3e', build: 'table' },
  { type: 'dining-chair', name: 'Dining chair', cat: 'Dining & Kitchen', w: 18, d: 20, h: 36, color: '#3a3532', build: 'chair' },
  { type: 'base-cabinet', name: 'Base cabinet', cat: 'Dining & Kitchen', w: 36, d: 24, h: 36, color: '#5b6b62', build: 'baseCabinet' },
  { type: 'upper-cabinet', name: 'Upper cabinet', cat: 'Dining & Kitchen', w: 36, d: 12, h: 30, elev: 54, color: '#5b6b62', build: 'upperCabinet' },
  { type: 'fridge', name: 'Refrigerator', cat: 'Dining & Kitchen', w: 36, d: 30, h: 70, color: '#c9cbcd', build: 'appliance', kind: 'fridge' },
  { type: 'range', name: 'Range', cat: 'Dining & Kitchen', w: 30, d: 26, h: 36, color: '#c9cbcd', build: 'appliance', kind: 'range' },
  // Bedroom & office
  { type: 'bed-queen', name: 'Queen bed', cat: 'Bedroom & Office', w: 64, d: 86, h: 48, color: '#9fb2c0', build: 'bed' },
  { type: 'bed-king', name: 'King bed', cat: 'Bedroom & Office', w: 80, d: 86, h: 50, color: '#9fb2c0', build: 'bed' },
  { type: 'bed-full', name: 'Full bed', cat: 'Bedroom & Office', w: 58, d: 81, h: 44, color: '#9fb2c0', build: 'bed' },
  { type: 'nightstand', name: 'Nightstand', cat: 'Bedroom & Office', w: 20, d: 16, h: 24, color: '#6b4a33', build: 'cabinetBox' },
  { type: 'dresser', name: 'Dresser', cat: 'Bedroom & Office', w: 60, d: 18, h: 32, color: '#6b4a33', build: 'cabinetBox' },
  { type: 'desk', name: 'Desk', cat: 'Bedroom & Office', w: 55, d: 28, h: 30, color: '#7a5a3e', build: 'table' },
  { type: 'office-chair', name: 'Desk chair', cat: 'Bedroom & Office', w: 26, d: 26, h: 40, color: '#2d2d2f', build: 'chair' },
  // Music & gym
  { type: 'drums', name: 'Drum kit', cat: 'Music & Gym', w: 60, d: 54, h: 48, color: '#7a1f1f', build: 'drums' },
  { type: 'keyboard', name: 'Keyboard + stand', cat: 'Music & Gym', w: 54, d: 14, h: 32, color: '#1d1d1f', build: 'keyboard' },
  { type: 'amp', name: 'Guitar amp', cat: 'Music & Gym', w: 24, d: 10, h: 18, color: '#2a2a2a', build: 'amp' },
  { type: 'power-rack', name: 'Power rack', cat: 'Music & Gym', w: 49, d: 53, h: 90, color: '#1f1f22', build: 'rack' },
  { type: 'weight-bench', name: 'Weight bench', cat: 'Music & Gym', w: 48, d: 14, h: 18, color: '#202020', build: 'bench' },
  // Bath & utility
  { type: 'toilet', name: 'Toilet', cat: 'Bath & Utility', w: 20, d: 28, h: 30, color: '#ffffff', build: 'toilet' },
  { type: 'vanity', name: 'Vanity', cat: 'Bath & Utility', w: 30, d: 21, h: 34, color: '#ffffff', build: 'vanity' },
  { type: 'tub', name: 'Bathtub', cat: 'Bath & Utility', w: 60, d: 30, h: 18, color: '#ffffff', build: 'tub' },
  { type: 'washer', name: 'Washer', cat: 'Bath & Utility', w: 27, d: 30, h: 38, color: '#e8e8e8', build: 'appliance', kind: 'washer' },
  { type: 'dryer', name: 'Dryer', cat: 'Bath & Utility', w: 27, d: 30, h: 38, color: '#e8e8e8', build: 'appliance', kind: 'washer' },
  { type: 'stairs', name: 'Stairs', cat: 'Bath & Utility', w: 36, d: 108, h: 96, color: '#8a6a4c', build: 'stairs' },
  { type: 'block', name: 'Generic box', cat: 'Bath & Utility', w: 24, d: 24, h: 24, color: '#a0a0a0', build: 'block' },
];
export const catalogItem = (type) => CATALOG.find((c) => c.type === type) || CATALOG[CATALOG.length - 1];

/** Build a three.js group for a furniture instance. */
export function buildPiece(item) {
  const spec = catalogItem(item.type);
  const g = new THREE.Group();
  const inner = new THREE.Group();
  B[spec.build](inner, { w: item.w, d: item.d, h: item.h, color: item.color, cubes: spec.cubes, kind: spec.kind });
  g.add(inner);
  g.userData.furnitureId = item.id;
  g.userData.noCollide = !!spec.noCollide;
  g.traverse((o) => { if (o.isMesh) o.userData.furnitureId = item.id; });
  return g;
}

export function newPiece(type, x, y, level) {
  const s = catalogItem(type);
  return {
    id: 'f' + Math.random().toString(36).slice(2, 9),
    type, name: s.name, level, x, y, rot: 0,
    w: s.w, d: s.d, h: s.h, elev: s.elev || 0, color: s.color,
  };
}
