// Builds three.js geometry for a normalized house + a design.
//
// Walls are modelled as two faces (one per side) plus caps, jambs and trim.
// Each side is cut into columns at every opening edge and wherever the
// side passes from one room into another, so a single long wall can be
// painted differently on each room's side. Each column is split again at
// the tile height (for wainscot / backsplash / tub surrounds).
//
// All faces with the same material are merged into one mesh per level;
// each triangle remembers what it belongs to (wall side, floor, ceiling...)
// so clicks can be mapped back to the thing you want to edit.

import * as THREE from 'three';
import { roomAt, ceilingAt, ceilingKinks, netFloorArea } from './house-model.js';
import { wallFinish, floorFinish, ceilingFinish, sideKey } from './design.js';
import { paintMaterial, surfaceMaterial, glassMaterial, capMaterial } from './materials.js';

const pocheMaterial = new THREE.MeshBasicMaterial({ color: '#3a3835' });

const V = (x, y, z) => new THREE.Vector3(x, y, z);

class Batcher {
  constructor() { this.groups = new Map(); }
  _g(mat) {
    if (!this.groups.has(mat)) this.groups.set(mat, { pos: [], nor: [], uv: [], metas: [] });
    return this.groups.get(mat);
  }
  tri(a, b, c, ua, ub, uc, n, mat, meta) {
    const g = this._g(mat);
    const cr = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (cr.dot(n) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    for (const p of [a, b, c]) g.pos.push(p.x, p.y, p.z);
    for (let i = 0; i < 3; i++) g.nor.push(n.x, n.y, n.z);
    for (const u of [ua, ub, uc]) g.uv.push(u[0], u[1]);
    g.metas.push(meta);
  }
  quad(p, uv, n, mat, meta) {
    this.tri(p[0], p[1], p[2], uv[0], uv[1], uv[2], n, mat, meta);
    this.tri(p[0], p[2], p[3], uv[0], uv[2], uv[3], n, mat, meta);
  }
  build(opts = {}) {
    const meshes = [];
    for (const [mat, g] of this.groups) {
      if (!g.metas.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.nor, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData.metas = g.metas;
      mesh.castShadow = opts.cast ?? true;
      mesh.receiveShadow = true;
      meshes.push(mesh);
    }
    return meshes;
  }
}

function distToSegment(p, a, b) {
  const vx = b[0] - a[0], vy = b[1] - a[1];
  const l2 = vx * vx + vy * vy || 1;
  let t = ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - (a[0] + t * vx), p[1] - (a[1] + t * vy));
}
function isConnected(level, wall, pt) {
  return level.walls.some((w) => w !== wall && distToSegment(pt, w.a, w.b) <= w.thickness / 2 + 0.75);
}

export function newStats() {
  return { paint: new Map(), tile: new Map(), floor: new Map(), baseboard: 0, rooms: new Map() };
}
// per-room totals (sq ft / inches) for the room-by-room estimate
function roomStat(stats, room, level, field, amount) {
  if (!stats.rooms.has(room.id)) stats.rooms.set(room.id, { id: room.id, name: room.name, level: level.name, walls: 0, tile: 0, ceiling: 0, floor: 0, baseboard: 0 });
  stats.rooms.get(room.id)[field] += amount;
}
function addStat(map, key, data, area, roomName) {
  if (!map.has(key)) map.set(key, { ...data, area: 0, rooms: new Set() });
  const e = map.get(key);
  e.area += area;
  if (roomName) e.rooms.add(roomName);
}

function buildWall(B, glass, caps, level, wall, design, stats) {
  const [ax, ay] = wall.a, [bx, by] = wall.b;
  const L = wall.length, t = wall.thickness, H = wall.height, E = level.elevation;
  const dx = (bx - ax) / L, dy = (by - ay) / L;
  const nx = -dy, ny = dx;
  const P = (u, v, w) => V(ax + dx * u + nx * w, E + v, ay + dy * u + ny * w);
  const P2 = (u, w) => [ax + dx * u + nx * w, ay + dy * u + ny * w];
  const nD = V(dx, 0, dy), nN = V(nx, 0, ny), UP = V(0, 1, 0), DOWN = V(0, -1, 0);
  const trim = paintMaterial(design.defaults.trim);
  const trimMeta = { kind: 'trim', levelId: level.id };

  const connA = isConnected(level, wall, wall.a), connB = isConnected(level, wall, wall.b);
  const u0 = connA ? -t / 2 : 0, u1 = connB ? L + t / 2 : L;

  // generic axis-aligned box in wall space
  const box = (ua, ub, va, vb, wa, wb, mat, meta, faces = 'all') => {
    if (ua > ub) [ua, ub] = [ub, ua];
    if (va > vb) [va, vb] = [vb, va];
    if (wa > wb) [wa, wb] = [wb, wa];
    const f = faces === 'all' ? ['u-', 'u+', 'v-', 'v+', 'w-', 'w+'] : faces;
    if (f.includes('w+')) B.quad([P(ua, va, wb), P(ub, va, wb), P(ub, vb, wb), P(ua, vb, wb)], [[ua, va], [ub, va], [ub, vb], [ua, vb]], nN, mat, meta);
    if (f.includes('w-')) B.quad([P(ua, va, wa), P(ub, va, wa), P(ub, vb, wa), P(ua, vb, wa)], [[ua, va], [ub, va], [ub, vb], [ua, vb]], nN.clone().negate(), mat, meta);
    if (f.includes('u+')) B.quad([P(ub, va, wa), P(ub, va, wb), P(ub, vb, wb), P(ub, vb, wa)], [[wa, va], [wb, va], [wb, vb], [wa, vb]], nD, mat, meta);
    if (f.includes('u-')) B.quad([P(ua, va, wa), P(ua, va, wb), P(ua, vb, wb), P(ua, vb, wa)], [[wa, va], [wb, va], [wb, vb], [wa, vb]], nD.clone().negate(), mat, meta);
    if (f.includes('v+')) B.quad([P(ua, vb, wa), P(ub, vb, wa), P(ub, vb, wb), P(ua, vb, wb)], [[ua, wa], [ub, wa], [ub, wb], [ua, wb]], UP, mat, meta);
    if (f.includes('v-')) B.quad([P(ua, va, wa), P(ub, va, wa), P(ub, va, wb), P(ua, va, wb)], [[ua, wa], [ub, wa], [ub, wb], [ua, wb]], DOWN, mat, meta);
  };

  // ---- columns: split the wall wherever an opening edge, a room boundary or a ceiling kink crosses it
  const us = new Set([u0, u1, 0, L]);
  wall.openings.forEach((o) => { us.add(o.offset); us.add(o.offset + o.width); });
  const addU = (u) => { if (u > u0 + 1e-6 && u < u1 - 1e-6) us.add(u); };
  for (const s of [1, -1]) {
    const A = P2(0, (s * t) / 2);
    for (const r of level.rooms) {
      for (let i = 0; i < r.points.length; i++) {
        const q0 = r.points[i], q1 = r.points[(i + 1) % r.points.length];
        const ex = q1[0] - q0[0], ey = q1[1] - q0[1];
        const det = -dx * ey + ex * dy;
        if (Math.abs(det) < 1e-9) continue;
        const rx = q0[0] - A[0], ry = q0[1] - A[1];
        const u = (-rx * ey + ex * ry) / det;
        const sp = (dx * ry - dy * rx) / det;
        if (sp >= -1e-6 && sp <= 1 + 1e-6) addU(u);
      }
    }
  }
  for (const r of level.rooms) {
    for (const [axis, val] of ceilingKinks(r)) {
      if (axis === 'x' && Math.abs(dx) > 1e-9) addU((val - ax) / dx);
      if (axis === 'y' && Math.abs(dy) > 1e-9) addU((val - ay) / dy);
    }
  }
  const cols = [...us].filter((u) => u >= u0 - 1e-6 && u <= u1 + 1e-6).sort((a, b) => a - b);
  const clampU = (u) => Math.min(Math.max(u, Math.min(1, L / 2)), Math.max(L - 1, L / 2));
  const sideRoom = (u, s) => { const sp = P2(clampU(u), s * (t / 2 + 1.5)); return roomAt(level, sp[0], sp[1]); };
  // wall top at u: the higher of the two rooms' ceilings (the wall must reach both); H if no room either side
  const topWith = (rooms, u) => {
    let h = -Infinity;
    rooms.forEach((r, i) => { if (r) { const sp = P2(clampU(u), (i ? -1 : 1) * (t / 2 + 1.5)); h = Math.max(h, ceilingAt(r, sp[0], sp[1])); } });
    return h === -Infinity ? H : h;
  };
  const topAt = (u) => topWith([sideRoom(u, 1), sideRoom(u, -1)], u);
  const quadV = (ua, ub, b0, b1, t0, t1, w, normal, mat, meta, us_) => {
    if (t0 - b0 < 0.01 && t1 - b1 < 0.01) return;
    B.quad([P(ua, b0, w), P(ub, b1, w), P(ub, t1, w), P(ua, t0, w)], [[ua * us_, b0], [ub * us_, b1], [ub * us_, t1], [ua * us_, t0]], normal, mat, meta);
  };

  for (let i = 0; i < cols.length - 1; i++) {
    const ua = cols[i], ub = cols[i + 1];
    if (ub - ua < 0.01) continue;
    const um = (ua + ub) / 2;
    const rooms = [sideRoom(um, 1), sideRoom(um, -1)];
    const tA = topWith(rooms, ua), tB = topWith(rooms, ub);
    const op = wall.openings.find((o) => um > o.offset && um < o.offset + o.width);
    const statW = Math.max(0, Math.min(ub, L) - Math.max(ua, 0));
    for (const s of [1, -1]) {
      const w = (s * t) / 2;
      const normal = s > 0 ? nN : nN.clone().negate();
      const room = rooms[s > 0 ? 0 : 1];
      const key = sideKey(wall.id, s, room?.id);
      const fin = wallFinish(design, key, room?.id);
      const meta = { kind: 'wall', key, wallId: wall.id, side: s, roomId: room?.id || null, levelId: level.id };
      // vertical segments [bottom, topA, topB]
      const segs = op ? [[0, op.sill, op.sill], [op.head, tA, tB]] : [[0, tA, tB]];
      const tileH = fin.tile ? (fin.tile.height ?? 48) : 0;
      const paintMat = paintMaterial(fin.paint);
      const tileMat = fin.tile ? surfaceMaterial(fin.tile) : null;
      for (const [va, ta, tb] of segs) {
        if (ta - va < 0.01 && tb - va < 0.01) continue;
        if (tileH > va) {
          const la = Math.max(va, Math.min(ta, tileH)), lb = Math.max(va, Math.min(tb, tileH));
          quadV(ua, ub, va, va, la, lb, w, normal, tileMat, meta, s);
          if (room) { const a = (statW * ((la + lb) / 2 - va)) / 144; addStat(stats.tile, JSON.stringify(fin.tile), { finish: fin.tile, surface: 'wall' }, a, room.name); roomStat(stats, room, level, 'tile', a); }
        }
        const ba = Math.min(Math.max(va, tileH), ta), bb = Math.min(Math.max(va, tileH), tb);
        if (ta > ba || tb > bb) {
          quadV(ua, ub, ba, bb, ta, tb, w, normal, paintMat, meta, 1);
          if (room) { const a = (statW * ((ta - ba + tb - bb) / 2)) / 144; addStat(stats.paint, `${fin.paint.color}|${fin.paint.sheen}|wall`, { color: fin.paint.color, sheen: fin.paint.sheen, surface: 'walls' }, a, room.name); roomStat(stats, room, level, 'walls', a); }
        }
      }
      // tile cap / bullnose line where tile stops below the ceiling
      if (room && tileH > 0 && tileH < Math.min(tA, tB) - 0.5 && segs.some(([a, b]) => tileH > a && tileH <= b)) {
        box(ua, ub, tileH - 0.5, tileH + 0.25, w, w + s * 0.375, tileMat, meta, ['w' + (s > 0 ? '+' : '-'), 'v+', 'v-']);
      }
      // baseboard (rooms only, not across door/cased openings, not where tiled)
      if (room && (!op || op.sill > 0) && tileH <= 0) {
        box(ua, ub, 0, 4.5, w, w + s * 0.75, trim, trimMeta, [s > 0 ? 'w+' : 'w-', 'v+']);
        stats.baseboard += statW;
        roomStat(stats, room, level, 'baseboard', statW);
      }
    }
    // top cap (visible in dollhouse view), following the ceiling slope
    B.quad([P(ua, tA, -t / 2), P(ub, tB, -t / 2), P(ub, tB, t / 2), P(ua, tA, t / 2)], [[ua, 0], [ub, 0], [ub, t], [ua, t]], UP, capMaterial, { kind: 'wall-top', wallId: wall.id, levelId: level.id });
  }
  if (!connA) box(0, 0.01, 0, topAt(0), -t / 2, t / 2, capMaterial, { kind: 'wall-top', wallId: wall.id, levelId: level.id }, ['u-']);
  if (!connB) box(L - 0.01, L, 0, topAt(L), -t / 2, t / 2, capMaterial, { kind: 'wall-top', wallId: wall.id, levelId: level.id }, ['u+']);

  // plan "poche": solid fill drawn where walls are cut (plan view / cutaway), gaps at openings
  let ranges = [[u0, u1]];
  for (const o of wall.openings) {
    ranges = ranges.flatMap(([a, b]) => [[a, Math.min(b, o.offset)], [Math.max(a, o.offset + o.width), b]]).filter(([a, b]) => b - a > 0.01);
  }
  const C = (u, w) => V(ax + dx * u + nx * w, 0, ay + dy * u + ny * w);
  for (const [a, b] of ranges) caps.quad([C(a, -t / 2), C(b, -t / 2), C(b, t / 2), C(a, t / 2)], [[0, 0], [1, 0], [1, 1], [0, 1]], UP, pocheMaterial, { kind: 'cap' });

  for (const o of wall.openings) {
    const o0 = o.offset, o1 = o.offset + o.width;
    // jambs + head + sill reveals
    B.quad([P(o0, o.sill, -t / 2), P(o0, o.sill, t / 2), P(o0, o.head, t / 2), P(o0, o.head, -t / 2)], [[0, 0], [t, 0], [t, 1], [0, 1]], nD, trim, trimMeta);
    B.quad([P(o1, o.sill, -t / 2), P(o1, o.sill, t / 2), P(o1, o.head, t / 2), P(o1, o.head, -t / 2)], [[0, 0], [t, 0], [t, 1], [0, 1]], nD.clone().negate(), trim, trimMeta);
    B.quad([P(o0, o.head, -t / 2), P(o1, o.head, -t / 2), P(o1, o.head, t / 2), P(o0, o.head, t / 2)], [[0, 0], [1, 0], [1, 1], [0, 1]], DOWN, trim, trimMeta);
    if (o.sill > 0) B.quad([P(o0, o.sill, -t / 2), P(o1, o.sill, -t / 2), P(o1, o.sill, t / 2), P(o0, o.sill, t / 2)], [[0, 0], [1, 0], [1, 1], [0, 1]], UP, trim, trimMeta);
    // casing (flat trim) around doors & windows on room sides
    for (const s of [1, -1]) {
      const w = (s * t) / 2, w2 = w + s * 0.6, cw = 3.5;
      const sp = P2((o0 + o1) / 2, s * (t / 2 + 1.5));
      if (!roomAt(level, sp[0], sp[1])) continue;
      const face = [s > 0 ? 'w+' : 'w-', 'u-', 'u+', 'v+'];
      const H = Math.min(topAt(o0), topAt(o1));
      box(o0 - cw, o0, o.sill > 0 ? o.sill - 1 : 0, Math.min(H, o.head + cw), w, w2, trim, trimMeta, face);
      box(o1, o1 + cw, o.sill > 0 ? o.sill - 1 : 0, Math.min(H, o.head + cw), w, w2, trim, trimMeta, face);
      if (o.head + 0.5 < H) box(o0, o1, o.head, Math.min(H, o.head + cw), w, w2, trim, trimMeta, [s > 0 ? 'w+' : 'w-', 'v+']);
      if (o.sill > 0) box(o0 - cw - 1, o1 + cw + 1, o.sill - 1, o.sill, w, w + s * 2.5, trim, trimMeta, [s > 0 ? 'w+' : 'w-', 'v+', 'u-', 'u+']);
    }
    if (o.type === 'window') {
      glass.push([P(o0, o.sill, 0), P(o1, o.sill, 0), P(o1, o.head, 0), P(o0, o.head, 0)]);
      // simple frame + muntin
      box(o0, o1, o.sill, o.sill + 1.5, -1, 1, trim, trimMeta);
      box(o0, o1, o.head - 1.5, o.head, -1, 1, trim, trimMeta);
      box(o0, o1, (o.sill + o.head) / 2 - 0.75, (o.sill + o.head) / 2 + 0.75, -1, 1, trim, trimMeta);
      box(o0, o0 + 1.5, o.sill, o.head, -1, 1, trim, trimMeta);
      box(o1 - 1.5, o1, o.sill, o.head, -1, 1, trim, trimMeta);
    }
    if (o.leaf) {
      const sg = o.swing === 'L' ? 1 : -1;
      const th = 1.375;
      const uh = o.hinge === 'start' ? o0 : o1;
      const ux = o.hinge === 'start' ? uh + th : uh - th;
      box(Math.min(uh, ux), Math.max(uh, ux), 0.5, o.height - 0.25, Math.min(sg * t / 2, sg * (t / 2 + o.width - 1)), Math.max(sg * t / 2, sg * (t / 2 + o.width - 1)), trim, { kind: 'trim', levelId: level.id, door: true });
    }
  }
}

function clipHalf(pts, axis, val, keepBelow) {
  const k = axis === 'x' ? 0 : 1;
  const inside = (p) => (keepBelow ? p[k] <= val + 1e-9 : p[k] >= val - 1e-9);
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const ia = inside(a), ib = inside(b);
    if (ia) out.push(a);
    if (ia !== ib) {
      const tt = (val - a[k]) / (b[k] - a[k]);
      out.push([a[0] + (b[0] - a[0]) * tt, a[1] + (b[1] - a[1]) * tt]);
    }
  }
  return out;
}

/** Ceiling surface: flat, or split into planar pieces at slope changes. Returns its (sloped) area in sq in. */
function addCeiling(B, room, elev, mat, meta) {
  let pieces = [room.points];
  for (const [axis, val] of ceilingKinks(room)) {
    pieces = pieces.flatMap((pc) => [clipHalf(pc, axis, val, true), clipHalf(pc, axis, val, false)]).filter((pc) => pc.length >= 3);
  }
  let area = 0;
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (const pc of pieces) {
    const contour = pc.map(([x, z]) => new THREE.Vector2(x, z));
    if (Math.abs(THREE.ShapeUtils.area(contour)) < 1) continue;
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(contour, [])) {
      const [a, b, c] = [pc[i], pc[j], pc[k]].map(([x, z]) => V(x, elev + ceilingAt(room, x, z), z));
      const n = e1.subVectors(b, a).clone().cross(e2.subVectors(c, a));
      area += n.length() / 2;
      n.normalize();
      if (n.y > 0) n.negate();
      B.tri(a, b, c, [a.x, a.z], [b.x, b.z], [c.x, c.z], n, mat, meta);
    }
  }
  return area;
}

function addPolygon(B, pts, y, up, mat, meta) {
  const contour = pts.map(([x, z]) => new THREE.Vector2(x, z));
  const tris = THREE.ShapeUtils.triangulateShape(contour, []);
  const n = up ? V(0, 1, 0) : V(0, -1, 0);
  for (const [i, j, k] of tris) {
    const a = pts[i], b = pts[j], c = pts[k];
    B.tri(V(a[0], y, a[1]), V(b[0], y, b[1]), V(c[0], y, c[1]), [a[0], a[1]], [b[0], b[1]], [c[0], c[1]], n, mat, meta);
  }
}

export function buildHouse(house, design) {
  const root = new THREE.Group();
  root.name = 'house';
  const stats = newStats();
  const levels = [];
  for (const level of house.levels) {
    const g = new THREE.Group(); g.name = level.id;
    const walls = new Batcher(), floors = new Batcher(), ceilings = new Batcher(), caps = new Batcher();
    const glass = [];
    for (const wall of level.walls) buildWall(walls, glass, caps, level, wall, design, stats);
    for (const room of level.rooms) {
      const ff = floorFinish(design, room.id);
      addPolygon(floors, room.points, level.elevation, true, surfaceMaterial(ff), { kind: 'floor', roomId: room.id, levelId: level.id });
      const net = netFloorArea(level, room) / 144;
      addStat(stats.floor, JSON.stringify(ff), { finish: ff }, net, room.name);
      roomStat(stats, room, level, 'floor', net);
      const cf = ceilingFinish(design, room.id);
      const ceilArea = addCeiling(ceilings, room, level.elevation, paintMaterial(cf.paint), { kind: 'ceiling', roomId: room.id, levelId: level.id });
      const netC = (ceilArea * net * 144 / Math.max(1, room.area)) / 144; // sloped area scaled to inside-the-walls
      addStat(stats.paint, `${cf.paint.color}|${cf.paint.sheen}|ceiling`, { color: cf.paint.color, sheen: cf.paint.sheen, surface: 'ceilings' }, netC, room.name);
      roomStat(stats, room, level, 'ceiling', netC);
    }
    const wallMeshes = walls.build();
    const floorMeshes = floors.build({ cast: false });
    const ceilMeshes = ceilings.build();
    const wallGroup = new THREE.Group(); wallMeshes.forEach((m) => wallGroup.add(m));
    const floorGroup = new THREE.Group(); floorMeshes.forEach((m) => floorGroup.add(m));
    const ceilGroup = new THREE.Group(); ceilMeshes.forEach((m) => ceilGroup.add(m));
    // glass
    if (glass.length) {
      const pos = [];
      for (const q of glass) for (const idx of [0, 1, 2, 0, 2, 3]) pos.push(q[idx].x, q[idx].y, q[idx].z);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      const gm = new THREE.Mesh(geo, glassMaterial);
      gm.renderOrder = 2;
      gm.userData.noPick = true;
      wallGroup.add(gm);
    }
    const capGroup = new THREE.Group();
    caps.build({ cast: false }).forEach((m) => { m.receiveShadow = false; capGroup.add(m); });
    g.add(wallGroup, floorGroup, ceilGroup, capGroup);
    root.add(g);
    levels.push({ id: level.id, level, group: g, wallGroup, floorGroup, ceilGroup, capGroup, pickables: [...wallMeshes, ...floorMeshes, ...ceilMeshes], colliders: wallMeshes });
  }
  return { root, levels, stats };
}

/** Geometry of all triangles whose meta matches pred — used to highlight the selection. */
export function highlightGeometry(meshes, pred) {
  const pos = [];
  for (const m of meshes) {
    const metas = m.userData.metas; if (!metas) continue;
    const p = m.geometry.attributes.position, n = m.geometry.attributes.normal;
    metas.forEach((meta, i) => {
      if (!pred(meta)) return;
      for (let k = 0; k < 3; k++) {
        const vi = i * 3 + k;
        pos.push(p.getX(vi) + n.getX(vi) * 0.15, p.getY(vi) + n.getY(vi) * 0.15, p.getZ(vi) + n.getZ(vi) * 0.15);
      }
    });
  }
  if (!pos.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return geo;
}

export function disposeTree(obj) {
  obj.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
}
