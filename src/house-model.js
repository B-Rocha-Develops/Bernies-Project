// Turns the human-written house description (feet/inches strings allowed)
// into a normalized model with numeric inches, ids and defaults filled in.
//
// Coordinate system (plan view, inches): x to the right, y "down the page"
// (toward the back of the house). Wall coordinates are wall CENTERLINES.

import { len } from './units.js';

function pt(p, where) {
  if (!Array.isArray(p) || p.length !== 2) throw new Error(`${where}: point must be [x, y]`);
  return [len(p[0]), len(p[1])];
}

export function normalizeHouse(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('House must be an object');
  const errors = [];
  const d = raw.defaults || {};
  const wrap = (where, fn, fallback) => {
    try { return fn(); } catch (e) { errors.push(`${where}: ${e.message}`); return fallback; }
  };
  const intT = wrap('defaults.interiorWallThickness', () => len(d.interiorWallThickness, 4.5), 4.5);
  const extT = wrap('defaults.exteriorWallThickness', () => len(d.exteriorWallThickness, 8), 8);
  const ids = new Set();
  const uniq = (id, where) => {
    if (ids.has(id)) errors.push(`${where}: duplicate id "${id}"`);
    ids.add(id);
    return id;
  };

  const levels = (raw.levels || []).map((L, li) => {
    const lid = uniq(L.id || `level${li + 1}`, `levels[${li}]`);
    const height = wrap(`${lid}.height`, () => len(L.height, 96), 96);
    const elevation = wrap(`${lid}.elevation`, () => len(L.elevation, 0), 0);

    const walls = (L.walls || []).map((w, wi) => {
      const id = uniq(w.id || `${lid}-w${wi + 1}`, `${lid}.walls[${wi}]`);
      const where = `wall "${id}"`;
      const a = wrap(`${where}.from`, () => pt(w.from, 'from'), [0, 0]);
      const b = wrap(`${where}.to`, () => pt(w.to, 'to'), [1, 0]);
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (length < 1) errors.push(`${where}: wall is shorter than 1"`);
      const exterior = !!w.exterior;
      const thickness = wrap(`${where}.thickness`, () => len(w.thickness, exterior ? extT : intT), intT);
      const h = wrap(`${where}.height`, () => len(w.height, height), height);
      const openings = (w.openings || []).map((o, oi) => {
        const ow = `${where} opening ${oi + 1}`;
        const type = o.type || 'door';
        if (!['door', 'window', 'opening'].includes(type)) errors.push(`${ow}: type must be door, window or opening`);
        const width = wrap(`${ow}.width`, () => len(o.width, type === 'window' ? 36 : 32), 32);
        let offset;
        if (o.offset !== undefined) offset = wrap(`${ow}.offset`, () => len(o.offset), 0);
        else if (o.center !== undefined) offset = wrap(`${ow}.center`, () => len(o.center) - width / 2, 0);
        else offset = (length - width) / 2;
        const sill = type === 'window' ? wrap(`${ow}.sill`, () => len(o.sill, 30), 30) : 0;
        const oh = wrap(`${ow}.height`, () => len(o.height, type === 'window' ? 48 : type === 'door' ? 80 : 82), 80);
        if (offset < -0.01 || offset + width > length + 0.01) {
          errors.push(`${ow}: runs past the end of the wall (offset ${offset.toFixed(1)}" + width ${width}" > length ${length.toFixed(1)}")`);
        }
        if (sill + oh > h + 0.01) errors.push(`${ow}: top (${(sill + oh).toFixed(1)}") is above the wall height (${h}")`);
        return {
          type, width, offset, sill, height: oh, head: sill + oh,
          swing: o.swing === 'R' ? 'R' : 'L', hinge: o.hinge === 'end' ? 'end' : 'start',
          leaf: type === 'door' ? o.leaf !== false : false,
          label: o.label || '',
        };
      }).sort((p, q) => p.offset - q.offset);
      for (let i = 1; i < openings.length; i++) {
        if (openings[i].offset < openings[i - 1].offset + openings[i - 1].width - 0.01) {
          errors.push(`${where}: openings ${i} and ${i + 1} overlap`);
        }
      }
      return { id, a, b, length, thickness, height: h, exterior, openings, level: lid };
    });

    const rooms = (L.rooms || []).map((r, ri) => {
      const id = uniq(r.id || `${lid}-r${ri + 1}`, `${lid}.rooms[${ri}]`);
      const points = wrap(`room "${id}".points`, () => (r.points || []).map((p, i) => pt(p, `point ${i + 1}`)), []);
      if (points.length < 3) errors.push(`room "${id}": needs at least 3 points`);
      const ceiling = wrap(`room "${id}".ceiling`, () => len(r.ceiling, height), height);
      return { id, name: r.name || id, points, ceiling, level: lid, area: polygonArea(points) };
    });

    return { id: lid, name: L.name || lid, elevation, height, walls, rooms };
  });

  if (!levels.length) errors.push('House needs at least one level');
  if (errors.length) {
    const err = new Error(errors.join('\n'));
    err.list = errors;
    throw err;
  }
  const front = ['north', 'south', 'east', 'west'].includes(raw.front) ? raw.front : 'north';
  return { name: raw.name || 'My House', front, levels };
}

export function polygonArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2;
}

export function pointInPolygon(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function polygonCentroid(pts) {
  // area-weighted centroid (falls back to vertex average)
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    const f = x1 * y2 - x2 * y1;
    a += f; cx += (x1 + x2) * f; cy += (y1 + y2) * f;
  }
  if (Math.abs(a) < 1e-6) {
    const n = pts.length;
    return [pts.reduce((s, p) => s + p[0], 0) / n, pts.reduce((s, p) => s + p[1], 0) / n];
  }
  return [cx / (3 * a), cy / (3 * a)];
}

export function roomAt(level, x, y) {
  // smallest room containing the point wins (lets you nest a closet inside a room)
  let best = null;
  for (const r of level.rooms) {
    if (pointInPolygon(x, y, r.points) && (!best || r.area < best.area)) best = r;
  }
  return best;
}

export function levelBounds(level) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const add = ([x, y]) => { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); };
  level.walls.forEach((w) => { add(w.a); add(w.b); });
  level.rooms.forEach((r) => r.points.forEach(add));
  if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: 120, maxY: 120 };
  return { minX, minY, maxX, maxY };
}
