// Turns the surface stats gathered while building the house into a shopping list.
// Rules of thumb (editable in the UI later): 350 sq ft / gallon per coat, 2 coats,
// 10% overage on flooring & tile (15% for herringbone / diagonal layouts).

import { finishLabel } from './design.js';

export const COVERAGE_SQFT_PER_GAL = 350;
export const COATS = 2;

export function estimate(stats) {
  const paint = [...stats.paint.entries()].map(([key, e]) => {
    const gallons = (e.area * COATS) / COVERAGE_SQFT_PER_GAL;
    return {
      key: 'paint|' + key, kind: 'Paint', color: e.color, label: `${e.color.toUpperCase()} · ${e.sheen}`, surface: e.surface,
      area: e.area, qty: Math.max(0.25, Math.ceil(gallons * 4) / 4), unit: 'gal', rooms: [...e.rooms],
      note: `${COATS} coats @ ${COVERAGE_SQFT_PER_GAL} sq ft/gal`,
    };
  }).sort((a, b) => b.area - a.area);
  const waste = (f) => (f.pattern === 'herringbone' || (f.rotation || 0) % 90 !== 0 ? 1.15 : 1.1);
  const floors = [...stats.floor.entries()].map(([key, e]) => {
    const f = e.finish;
    const carpet = f.type === 'carpet';
    const area = e.area * (carpet ? 1.1 : waste(f));
    return {
      key: 'floor|' + key, kind: 'Flooring', finish: f, label: finishLabel(f), area: e.area,
      qty: carpet ? Math.ceil(area / 9) : Math.ceil(area), unit: carpet ? 'sq yd' : 'sq ft', rooms: [...e.rooms],
      note: carpet ? 'incl. 10% seams/waste' : `incl. ${Math.round((waste(f) - 1) * 100)}% waste`,
    };
  }).sort((a, b) => b.area - a.area);
  const tile = [...stats.tile.entries()].map(([key, e]) => ({
    key: 'tile|' + key, kind: 'Wall tile', finish: e.finish, label: finishLabel(e.finish), area: e.area,
    qty: Math.ceil(e.area * waste(e.finish)), unit: 'sq ft', rooms: [...e.rooms], note: `incl. ${Math.round((waste(e.finish) - 1) * 100)}% waste`,
  }));
  const trim = [{ key: 'trim|baseboard', kind: 'Trim', label: 'Baseboard', area: 0, qty: Math.ceil((stats.baseboard / 12) * 1.1), unit: 'lin ft', rooms: [], note: 'incl. 10% waste' }];
  return { paint, floors, tile, trim };
}

/** Room-by-room paint & flooring quantities. */
export function roomEstimate(stats) {
  const gal = (sqft) => (sqft * COATS) / COVERAGE_SQFT_PER_GAL;
  return [...stats.rooms.values()].map((r) => ({
    ...r,
    wallGal: gal(r.walls), ceilGal: gal(r.ceiling),
    baseboardFt: r.baseboard / 12,
  }));
}
