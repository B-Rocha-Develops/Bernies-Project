// Project persistence (browser localStorage) + undo/redo + import/export.
// A project = { house (as written by you), designs[], active, lighting, myColors[] }

import { OUR_HOUSE, OUR_DESIGN_PATCH } from '../data/our-house.js';
import { newDesign, clone } from './design.js';
import { DEFAULT_LIGHTING } from './lighting.js';
import { catalogItem } from './furniture.js';

const KEY = 'house-designer.project.v2'; // v2: real house replaces the sample

export function sampleProject() {
  const d = newDesign('As listed');
  Object.assign(d.defaults, clone(OUR_DESIGN_PATCH.defaults));
  Object.assign(d.rooms, clone(OUR_DESIGN_PATCH.rooms));
  Object.assign(d.sides, clone(OUR_DESIGN_PATCH.sides));
  d.furniture = OUR_DESIGN_PATCH.furniture.map((f) => {
    const s = catalogItem(f.type);
    return { name: s.name, w: s.w, d: s.d, h: s.h, elev: s.elev || 0, color: s.color, ...f };
  });
  return { version: 2, house: clone(OUR_HOUSE), designs: [d], active: 0, lighting: { ...DEFAULT_LIGHTING }, myColors: [] };
}

export function loadProject() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && p.house && Array.isArray(p.designs) && p.designs.length) {
        p.lighting = { ...DEFAULT_LIGHTING, ...(p.lighting || {}) };
        p.myColors = p.myColors || [];
        p.active = Math.min(p.active || 0, p.designs.length - 1);
        return p;
      }
    }
  } catch (e) { console.warn('Could not load saved project', e); }
  return sampleProject();
}

let saveTimer = null;
export function saveProject(p) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { console.warn('Could not save project', e); }
  }, 250);
}

export class History {
  constructor(limit = 80) { this.undo = []; this.redo = []; this.limit = limit; }
  push(snapshot) {
    this.undo.push(snapshot);
    if (this.undo.length > this.limit) this.undo.shift();
    this.redo.length = 0;
  }
}

export function downloadFile(name, data, type = 'application/json') {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

export function pickFile(accept) {
  return new Promise((resolve) => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = accept;
    i.onchange = () => resolve(i.files[0] || null);
    i.click();
  });
}
