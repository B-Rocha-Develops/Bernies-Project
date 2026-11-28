import { PAINT_PALETTE, FLOOR_PRESETS, WALL_TILE_PRESETS, wallFinish, floorFinish, ceilingFinish, roomEntry, finishLabel, newDesign } from './design.js';
import { CATALOG } from './furniture.js';
import { LIGHT_PRESETS } from './lighting.js';
import { SHEENS, swatchURL } from './materials.js';
import { len, fmt } from './units.js';
import { normalizeHouse, levelBounds } from './house-model.js';
import { downloadFile, pickFile } from './store.js';
import { roomEstimate } from './estimate.js';

// ---------- tiny DOM helper ----------
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
const $ = (s) => document.querySelector(s);
const clone = (o) => JSON.parse(JSON.stringify(o));
const sq = (sqin) => `${Math.round(sqin / 144)} sq ft`;

let app;
let currentTab = 'rooms';

export function initUI(theApp) {
  app = theApp;
  try { currentTab = localStorage.getItem('hd.tab') || 'rooms'; } catch { /* storage unavailable */ }
  buildTopbar();
  renderSidebar();
  renderInspector();
  app.on('change', (opts) => {
    renderSidebar();
    if (!opts.keepInspector) renderInspector();
    syncTopbar();
  });
  app.on('select', () => { renderInspector(); renderSidebar(); });
  app.on('view', () => { syncTopbar(); renderSidebar(); });
  $('#sidebar-toggle').addEventListener('click', () => document.body.classList.toggle('sidebar-open'));
  if (app.houseError) toast('Your house file has problems — showing the last good version. Open Project → Edit house.', true);
}

function toast(msg, warn) {
  const t = h('div', { class: 'toast' + (warn ? ' warn' : '') }, msg);
  document.body.append(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 4200);
}

// ---------- top bar ----------
function buildTopbar() {
  const bar = $('#topbar-controls');
  bar.innerHTML = '';
  const modes = h('div', { class: 'seg', role: 'group', 'aria-label': 'View mode' },
    ...[['dollhouse', 'Dollhouse', '1'], ['plan', 'Plan', '2'], ['walk', 'Walk', '3']].map(([m, label, key]) =>
      h('button', { 'data-mode': m, title: `${label} view (${key})`, onclick: () => app.setMode(m) }, label)));
  const level = h('select', { id: 'level-select', 'aria-label': 'Level', onchange: (e) => app.setLevel(e.target.value) });
  const cut = h('label', { class: 'chk', id: 'cutaway-wrap', title: 'Cut walls at 40" so you can see in' },
    h('input', { type: 'checkbox', id: 'cutaway', onchange: (e) => app.setCutaway(e.target.checked) }), 'Cutaway');
  const undo = h('button', { class: 'icon', id: 'undo', title: 'Undo (Ctrl+Z)', onclick: () => app.undo() }, '↶');
  const redo = h('button', { class: 'icon', id: 'redo', title: 'Redo (Ctrl+Shift+Z)', onclick: () => app.redo() }, '↷');
  const shot = h('button', { class: 'icon', title: 'Save a screenshot', onclick: () => app.screenshot() }, '📷');
  const design = h('select', { id: 'design-select', 'aria-label': 'Design', title: 'Switch design scheme',
    onchange: (e) => app.commit((p) => { p.active = Number(e.target.value); }) });
  bar.append(modes, level, cut, h('span', { class: 'spacer' }), design, undo, redo, shot);
  syncTopbar();
}

function syncTopbar() {
  document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === app.mode));
  const ls = $('#level-select');
  ls.innerHTML = '';
  for (const L of [...app.house.levels].sort((a, b) => b.elevation - a.elevation)) ls.append(h('option', { value: L.id, selected: L.id === app.levelId }, L.name));
  $('#cutaway').checked = app.cutaway;
  $('#cutaway-wrap').style.display = app.mode === 'dollhouse' ? '' : 'none';
  $('#undo').disabled = !app.canUndo();
  $('#redo').disabled = !app.canRedo();
  const ds = $('#design-select');
  ds.innerHTML = '';
  app.project.designs.forEach((d, i) => ds.append(h('option', { value: i, selected: i === app.project.active }, d.name)));
  const hint = {
    dollhouse: 'Drag to orbit · right-drag to pan · scroll to zoom · click a wall/floor to edit · drag furniture to move',
    plan: 'Drag to pan · scroll to zoom · drag furniture to move · R rotates 90° · [ ] rotate 15° · arrows nudge',
    walk: 'W A S D to walk · drag to look · Q/E turn · Shift = faster · click any surface to edit it',
  }[app.mode];
  $('#hint').textContent = hint;
}

// ---------- sidebar ----------
const TABS = [['rooms', 'Rooms'], ['furniture', 'Furniture'], ['light', 'Lighting'], ['estimate', 'Estimate'], ['project', 'Project']];

function renderSidebar() {
  const sb = $('#sidebar');
  const scroll = sb.querySelector('.panel')?.scrollTop || 0;
  sb.innerHTML = '';
  sb.append(h('nav', { class: 'tabs', role: 'tablist' }, ...TABS.map(([id, label]) =>
    h('button', { role: 'tab', class: id === currentTab ? 'on' : '', 'aria-selected': id === currentTab ? 'true' : 'false',
      onclick: () => { currentTab = id; try { localStorage.setItem('hd.tab', id); } catch { /* ignore */ } renderSidebar(); } }, label))));
  const panel = h('div', { class: 'panel' });
  ({ rooms: roomsTab, furniture: furnitureTab, light: lightTab, estimate: estimateTab, project: projectTab })[currentTab](panel);
  sb.append(panel);
  panel.scrollTop = scroll;
}

function swatchFor(finish) {
  if (!finish) return h('span', { class: 'sw' });
  if (finish.paint) return h('span', { class: 'sw', style: { background: finish.paint.color } });
  return h('img', { class: 'sw', src: swatchURL(finish, 40), alt: '' });
}

function roomsTab(p) {
  const d = app.design;
  const L = app.level();
  p.append(h('p', { class: 'muted' }, 'Click a room to edit its floor, or click any wall/floor/ceiling in the 3D view.'));
  for (const level of [...app.house.levels].sort((a, b) => b.elevation - a.elevation)) {
    p.append(h('h3', { class: level.id === L.id ? 'cur' : '' }, level.name));
    const ul = h('ul', { class: 'rooms' });
    for (const r of level.rooms) {
      const wf = d.rooms[r.id]?.wall || d.defaults.wall;
      const b = levelBounds({ walls: [], rooms: [r] });
      const sel = app.selection?.roomId === r.id;
      ul.append(h('li', { class: sel ? 'sel' : '', onclick: () => { if (app.levelId !== level.id) app.setLevel(level.id); app.select({ kind: 'floor', roomId: r.id, levelId: level.id }); } },
        h('span', { class: 'sws' }, swatchFor(wf), swatchFor(floorFinish(d, r.id)), swatchFor(ceilingFinish(d, r.id))),
        h('span', { class: 'rn' }, r.name, h('small', {}, `${fmt(b.maxX - b.minX)} × ${fmt(b.maxY - b.minY)} · ${sq(r.area)}`))));
    }
    p.append(ul);
  }
  p.append(h('h3', {}, 'House-wide'),
    h('div', { class: 'btnrow' },
      h('button', { onclick: () => app.select({ kind: 'trim' }) }, swatchFor({ paint: d.defaults.trim }), 'Trim & doors'),
      h('button', { onclick: () => app.select({ kind: 'defaults' }) }, 'Default finishes')));
}

function furnitureTab(p) {
  const L = app.level();
  p.append(h('p', { class: 'muted' }, `Adds to ${L.name}${app.selection?.roomId ? ' (selected room)' : ''}. Sizes are editable after placing.`));
  const cats = [...new Set(CATALOG.map((c) => c.cat))];
  for (const cat of cats) {
    p.append(h('h3', {}, cat));
    p.append(h('div', { class: 'catalog' }, ...CATALOG.filter((c) => c.cat === cat).map((c) =>
      h('button', { onclick: () => app.addFurniture(c.type), title: `${fmt(c.w)} W × ${fmt(c.d)} D × ${fmt(c.h)} H` },
        c.name, h('small', {}, `${fmt(c.w)} × ${fmt(c.d)}`)))));
  }
  const here = app.design.furniture.filter((f) => f.level === L.id);
  p.append(h('h3', {}, `On this level (${here.length})`));
  p.append(h('ul', { class: 'rooms' }, ...here.map((f) => h('li', { class: app.selection?.id === f.id ? 'sel' : '', onclick: () => app.select({ kind: 'furniture', id: f.id }) },
    h('span', { class: 'sw', style: { background: f.color } }), h('span', { class: 'rn' }, f.name, h('small', {}, `${fmt(f.w)} × ${fmt(f.d)} × ${fmt(f.h)}`))))));
}

function lightTab(p) {
  const s = app.project.lighting;
  const set = (patch, coalesce) => app.commit((pr) => { Object.assign(pr.lighting, patch); }, { coalesce, keepInspector: true });
  p.append(h('p', { class: 'muted' }, 'Check paint under the light you actually live with. Screens aren\'t color-calibrated — use this to compare options side by side, then confirm with sample pots on the real wall.'));
  p.append(h('label', { class: 'field' }, 'Preset',
    h('select', { onchange: (e) => set({ preset: e.target.value, ...LIGHT_PRESETS[e.target.value] }) },
      ...Object.keys(LIGHT_PRESETS).map((k) => h('option', { selected: k === s.preset }, k)),
      h('option', { selected: !LIGHT_PRESETS[s.preset], disabled: true }, 'Custom'))));
  const slider = (label, key, min, max, step, show = (v) => v) => {
    const out = h('output', {}, show(s[key]));
    return h('label', { class: 'field' }, h('span', {}, label, ' ', out),
      h('input', { type: 'range', min, max, step, value: s[key], oninput: (e) => { const v = Number(e.target.value); out.textContent = show(v); set({ [key]: v, preset: 'Custom' }, 'light-' + key); } }));
  };
  p.append(h('h3', {}, 'Sun & sky'),
    slider('Sun strength', 'sun', 0, 4, 0.05),
    slider('Sun direction', 'sunAz', 0, 359, 1, (v) => `${v}° ${['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(v / 45) % 8]}`),
    slider('Sun height', 'sunEl', 2, 85, 1, (v) => `${v}°`),
    slider('Sun color temp', 'sunTemp', 2500, 7500, 100, (v) => `${v}K`),
    slider('Sky light', 'sky', 0, 4, 0.05),
    h('p', { class: 'muted small' }, 'North is up in Plan view, so these directions match the real house: the bay window faces south.'),
    h('h3', {}, 'Interior bulbs'),
    h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: !!s.bulbs, onchange: (e) => set({ bulbs: e.target.checked, preset: 'Custom' }) }), 'Ceiling lights on'),
    slider('Bulb color temp', 'bulbTemp', 2200, 6500, 100, (v) => `${v}K`),
    slider('Bulb brightness', 'bulb', 0, 3, 0.05),
    h('h3', {}, 'Camera'),
    slider('Exposure', 'exposure', 0.4, 2, 0.02));
}

function estimateTab(p) {
  const est = app.estimate();
  const d = app.design;
  if (!est) return;
  p.append(h('p', { class: 'muted' }, 'Quantities from your measurements (interior only, openings excluded). Enter unit prices to total a budget for this design.'));
  let total = 0;
  const section = (title, rows) => {
    if (!rows.length) return;
    p.append(h('h3', {}, title));
    const tb = h('table', { class: 'est' });
    tb.append(h('tr', {}, h('th', {}, 'Item'), h('th', {}, 'Qty'), h('th', {}, '$/unit'), h('th', {}, 'Cost')));
    for (const r of rows) {
      const price = d.prices[r.key];
      const cost = price ? price * r.qty : 0;
      total += cost;
      const costCell = h('td', { class: 'num' }, cost ? `$${cost.toFixed(0)}` : '—');
      tb.append(h('tr', {},
        h('td', {}, r.color ? h('span', { class: 'sw', style: { background: r.color } }) : r.finish ? swatchFor(r.finish) : null,
          h('span', {}, r.label, r.surface ? ` (${r.surface})` : '', h('small', { title: r.rooms.join(', ') }, `${Math.round(r.area || 0) ? Math.round(r.area) + ' sq ft · ' : ''}${r.rooms.length > 3 ? r.rooms.length + ' rooms' : r.rooms.join(', ')}${r.note ? ' · ' + r.note : ''}`))),
        h('td', { class: 'num' }, `${r.qty} ${r.unit}`),
        h('td', {}, h('input', { type: 'number', min: 0, step: 0.01, value: price ?? '', placeholder: '0', class: 'price',
          onchange: (e) => app.commit((pr, des) => { const v = parseFloat(e.target.value); if (v > 0) des.prices[r.key] = v; else delete des.prices[r.key]; }, { keepInspector: true }) })),
        costCell));
    }
    p.append(tb);
  };
  // ---- room by room
  const rooms = roomEstimate(app.stats);
  p.append(h('h3', {}, 'By room'), h('p', { class: 'muted small' }, 'Floor = area inside the walls. Paint = 2 coats @ 350 sq ft/gal; tiled wall areas and openings excluded.'));
  const rt = h('table', { class: 'est' });
  rt.append(h('tr', {}, h('th', {}, 'Room'), h('th', {}, 'Floor'), h('th', {}, 'Walls'), h('th', {}, 'Ceiling')));
  let lastLevel = null;
  for (const r of rooms) {
    if (r.level !== lastLevel) { rt.append(h('tr', {}, h('td', { colspan: 4 }, h('b', {}, r.level)))); lastLevel = r.level; }
    rt.append(h('tr', {}, h('td', {}, r.name),
      h('td', { class: 'num' }, `${Math.round(r.floor)} ft²`),
      h('td', { class: 'num' }, `${Math.round(r.walls)} ft²`, h('small', {}, `${r.wallGal.toFixed(2)} gal`)),
      h('td', { class: 'num' }, `${Math.round(r.ceiling)} ft²`, h('small', {}, `${r.ceilGal.toFixed(2)} gal`))));
  }
  p.append(h('div', { style: { overflowX: 'auto' } }, rt));
  section('Paint', est.paint);
  section('Flooring', est.floors);
  section('Wall tile', est.tile);
  section('Trim', est.trim);
  p.append(h('div', { class: 'total' }, 'Design total: ', h('b', {}, `$${total.toLocaleString(undefined, { maximumFractionDigits: 0 })}`)));
  p.append(h('button', { onclick: () => {
    const rows = [['Kind', 'Item', 'Surface', 'Area sq ft', 'Qty', 'Unit', 'Unit price', 'Cost', 'Rooms']];
    for (const r of [...est.paint, ...est.floors, ...est.tile, ...est.trim]) {
      const pr = d.prices[r.key] || '';
      rows.push([r.kind, r.label, r.surface || '', Math.round(r.area || 0), r.qty, r.unit, pr, pr ? (pr * r.qty).toFixed(2) : '', r.rooms.join('; ')]);
    }
    downloadFile(`${d.name}-estimate.csv`, rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv');
  } }, 'Download CSV'));
}

function projectTab(p) {
  const pr = app.project;
  p.append(h('h3', {}, 'Designs'), h('p', { class: 'muted' }, 'Each design is a separate scheme (colors, floors, furniture) on the same house. Switch between them to compare.'));
  const ul = h('ul', { class: 'designs' });
  pr.designs.forEach((d, i) => {
    ul.append(h('li', { class: i === pr.active ? 'sel' : '' },
      h('button', { class: 'link', onclick: () => app.commit((x) => { x.active = i; }) }, d.name),
      h('span', { class: 'acts' },
        h('button', { class: 'icon', title: 'Rename', onclick: async () => { const r = await ask('Rename design', [{ key: 'name', label: 'Design name', value: d.name }], 'Rename'); if (r?.name) app.commit((x) => { x.designs[i].name = r.name; }); } }, '✎'),
        h('button', { class: 'icon', title: 'Duplicate', onclick: () => app.commit((x) => { const c = clone(d); c.name = d.name + ' copy'; x.designs.splice(i + 1, 0, c); x.active = i + 1; }) }, '⧉'),
        pr.designs.length > 1 ? h('button', { class: 'icon', title: 'Delete', onclick: async () => { if (await ask(`Delete "${d.name}"?`, [], 'Delete', 'Undo can bring it back.')) app.commit((x) => { x.designs.splice(i, 1); x.active = Math.max(0, Math.min(x.active, x.designs.length - 1)); }); } }, '🗑') : null)));
  });
  p.append(ul, h('div', { class: 'btnrow' },
    h('button', { onclick: () => app.commit((x) => { const c = clone(app.design); c.name = `Design ${x.designs.length + 1}`; x.designs.push(c); x.active = x.designs.length - 1; }) }, '+ Copy of current'),
    h('button', { onclick: () => app.commit((x) => { const n = newDesign(`Blank ${x.designs.length + 1}`); n.furniture = clone(app.design.furniture); x.designs.push(n); x.active = x.designs.length - 1; }) }, '+ Blank (keep furniture)')));

  p.append(h('div', {}, h('h3', {}, 'House'),
    h('p', { class: 'muted' }, `${app.house.name} · ${app.house.levels.length} levels · ${app.house.levels.reduce((s, l) => s + l.rooms.length, 0)} rooms`),
    app.houseError ? h('p', { class: 'err' }, 'The saved house file has errors; showing last good version. ', h('button', { class: 'link', onclick: openHouseDialog }, 'Fix it')) : null,
    h('div', { class: 'btnrow' },
      h('button', { onclick: openHouseDialog }, 'Edit house (measurements)'),
      h('button', { onclick: () => downloadFile('house.json', JSON.stringify(pr.house, null, 2)) }, 'Download house.json'))));

  p.append(h('h3', {}, 'Save / load'),
    h('p', { class: 'muted' }, 'Work saves automatically in this browser, on this device only. To move it to another device, use Copy project here and Paste project there (or export a file).'),
    h('div', { class: 'btnrow' },
      h('button', { onclick: () => downloadFile('house-designer-project.json', JSON.stringify(pr, null, 2)) }, 'Export project'),
      h('button', { onclick: async () => { try { await navigator.clipboard.writeText(JSON.stringify(pr)); toast('Project copied — paste it into Import on another device'); } catch { toast('Copy was blocked by the browser', true); } } }, 'Copy project'),
      h('button', { onclick: async () => {
        const f = await pickFile('.json,application/json'); if (f) importText(await f.text());
      } }, 'Import file…'),
      h('button', { onclick: async () => {
        const r = await ask('Paste a project', [{ key: 'json', label: 'Paste what "Copy project" copied on your other device' }], 'Import');
        if (r?.json) importText(r.json);
      } }, 'Paste project…'),
      h('button', { class: 'danger', onclick: async () => { if (await ask('Start over from the built-in house and "As listed" design?', [], 'Start over', 'Undo can bring your work back.')) app.resetToSample(); } }, 'Start over')));
}

function importText(text) {
  try {
    const data = JSON.parse(text);
    if (data.levels) { app.setHouse(data); toast('House imported'); } // a bare house.json
    else if (data.house && Array.isArray(data.designs)) {
      app.replaceProject({ ...data, myColors: data.myColors || [], lighting: { ...app.project.lighting, ...(data.lighting || {}) } });
      toast('Project imported');
    } else throw new Error('That isn\'t a House Designer project or house file');
  } catch (e) { toast('Import failed: ' + e.message.split('\n')[0], true); }
}

// ---------- inspector ----------
function renderInspector() {
  const box = $('#inspector');
  const s = app.selection;
  box.innerHTML = '';
  if (!s) { box.hidden = true; document.body.classList.remove('inspecting'); return; }
  box.hidden = false;
  document.body.classList.add('inspecting');
  const body = h('div', { class: 'ibody' });
  let title = '';
  const d = app.design;
  if (s.kind === 'wall') {
    const room = s.roomId ? app.room(s.roomId) : null;
    title = room ? `Wall · ${room.name}` : 'Exterior wall';
    wallInspector(body, s, room);
  } else if (s.kind === 'floor') {
    const room = app.room(s.roomId);
    title = `Floor · ${room?.name}`;
    const b = levelBounds({ walls: [], rooms: [room] });
    body.append(h('p', { class: 'muted' }, `${fmt(b.maxX - b.minX)} × ${fmt(b.maxY - b.minY)} · ${sq(room.area)} · ceiling ${fmt(room.ceiling)}`));
    body.append(surfaceEditor(floorFinish(d, s.roomId), FLOOR_PRESETS, (f, co) => app.commit((pr, des) => { roomEntry(des, s.roomId).floor = f; }, { coalesce: co, keepInspector: !!co })));
    body.append(h('div', { class: 'btnrow' },
      h('button', { onclick: () => app.commit((pr, des) => { const f = clone(floorFinish(des, s.roomId)); app.level().rooms.forEach((r) => { roomEntry(des, r.id).floor = clone(f); }); }) }, 'Use on every room on this level'),
      h('button', { onclick: () => app.select({ kind: 'ceiling', roomId: s.roomId, levelId: s.levelId }) }, 'Edit ceiling'),
      h('button', { onclick: () => { const r = room; const seg = { kind: 'wall', roomId: r.id, levelId: s.levelId, key: null }; wallScopeRoom(seg); } }, 'Edit walls')));
  } else if (s.kind === 'ceiling') {
    const room = app.room(s.roomId);
    title = `Ceiling · ${room?.name}`;
    body.append(paintEditor(ceilingFinish(d, s.roomId).paint, (paint, co) => app.commit((pr, des) => { roomEntry(des, s.roomId).ceiling = { paint }; }, { coalesce: co, keepInspector: !!co })));
    body.append(h('div', { class: 'btnrow' }, h('button', { onclick: () => app.commit((pr, des) => { const c = clone(ceilingFinish(des, s.roomId)); for (const L of app.house.levels) for (const r of L.rooms) roomEntry(des, r.id).ceiling = clone(c); }) }, 'Use on every ceiling')));
  } else if (s.kind === 'trim') {
    title = 'Trim, doors & baseboards';
    body.append(h('p', { class: 'muted' }, 'One color for all trim, casings, baseboards and doors in this design.'));
    body.append(paintEditor(d.defaults.trim, (paint, co) => app.commit((pr, des) => { des.defaults.trim = paint; }, { coalesce: co, keepInspector: !!co })));
  } else if (s.kind === 'defaults') {
    title = 'Default finishes';
    body.append(h('p', { class: 'muted' }, 'Used by every room that hasn\'t been given its own finish.'));
    body.append(h('h4', {}, 'Walls'), paintEditor(d.defaults.wall.paint, (paint, co) => app.commit((pr, des) => { des.defaults.wall = { ...des.defaults.wall, paint }; }, { coalesce: co, keepInspector: !!co })));
    body.append(h('h4', {}, 'Ceilings'), paintEditor(d.defaults.ceiling.paint, (paint, co) => app.commit((pr, des) => { des.defaults.ceiling = { paint }; }, { coalesce: co, keepInspector: !!co })));
    body.append(h('h4', {}, 'Floors'), surfaceEditor(d.defaults.floor, FLOOR_PRESETS, (f, co) => app.commit((pr, des) => { des.defaults.floor = f; }, { coalesce: co, keepInspector: !!co })));
  } else if (s.kind === 'furniture') {
    const it = app.furniture(s.id);
    if (!it) { app.select(null); return; }
    title = it.name;
    furnitureInspector(body, it);
  }
  box.append(h('header', {}, h('h2', {}, title), h('button', { class: 'icon', title: 'Close (Esc)', onclick: () => app.select(null) }, '✕')), body);
}

function wallScopeRoom(sel) { app.select({ ...sel, scope: 'room' }); }

function wallInspector(body, s, room) {
  const d = app.design;
  const hasOverride = s.key && !!d.sides[s.key];
  const scope = s.scope || (hasOverride || !room ? 'wall' : 'room');
  if (room) {
    body.append(h('div', { class: 'seg full' },
      h('button', { class: scope === 'room' ? 'on' : '', onclick: () => app.select({ ...s, scope: 'room' }) }, `All walls in ${room.name}`),
      s.key ? h('button', { class: scope === 'wall' ? 'on' : '', onclick: () => app.select({ ...s, scope: 'wall' }) }, 'Just this wall') : null));
  }
  const current = scope === 'room' ? (d.rooms[room.id]?.wall || d.defaults.wall) : wallFinish(d, s.key, s.roomId);
  const write = (mut, co) => app.commit((pr, des) => {
    if (scope === 'room') { const e = roomEntry(des, room.id); e.wall = clone(e.wall || des.defaults.wall); mut(e.wall); }
    else { des.sides[s.key] = clone(des.sides[s.key] || wallFinish(des, s.key, s.roomId)); mut(des.sides[s.key]); }
  }, { coalesce: co, keepInspector: !!co });
  if (scope === 'wall' && hasOverride) body.append(h('p', { class: 'note' }, 'This wall has its own finish (accent wall). ', h('button', { class: 'link', onclick: () => app.commit((pr, des) => { delete des.sides[s.key]; }) }, 'Reset to room')));
  if (scope === 'room' && room) {
    const overrides = Object.keys(d.sides).filter((k) => k.endsWith('|' + room.id));
    if (overrides.length) body.append(h('p', { class: 'note' }, `${overrides.length} wall(s) in this room have their own finish. `, h('button', { class: 'link', onclick: () => app.commit((pr, des) => { overrides.forEach((k) => delete des.sides[k]); }) }, 'Clear them')));
  }
  body.append(h('h4', {}, 'Paint'));
  body.append(paintEditor(current.paint, (paint, co) => write((f) => { f.paint = paint; }, co)));
  body.append(h('h4', {}, 'Tile'));
  const tiled = !!current.tile;
  body.append(h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: tiled, onchange: (e) => write((f) => { if (e.target.checked) f.tile = { ...clone(WALL_TILE_PRESETS[0]), height: 48 }; else delete f.tile; }) }), 'Tile this wall (wainscot, backsplash, shower)'));
  if (tiled) {
    body.append(lengthField('Tile height from floor', current.tile.height ?? 48, (v) => write((f) => { f.tile.height = v; })),
      h('div', { class: 'btnrow tight' }, ...[['Backsplash 18"', 54], ['Wainscot 4\'', 48], ['Shower 7\'', 84], ['Full height', 9999]].map(([l, v]) =>
        h('button', { onclick: () => write((f) => { f.tile.height = v; }) }, l))));
    body.append(surfaceEditor(current.tile, WALL_TILE_PRESETS, (t, co) => write((f) => { f.tile = { ...t, height: f.tile?.height ?? 48 }; }, co), { tileOnly: true }));
  }
}

function furnitureInspector(body, it) {
  const upd = (mut, co) => app.commit((pr, des) => { mut(des.furniture.find((f) => f.id === it.id)); }, { coalesce: co, keepInspector: !!co });
  body.append(h('label', { class: 'field' }, 'Name', h('input', { value: it.name, onchange: (e) => upd((f) => { f.name = e.target.value; }) })));
  body.append(h('div', { class: 'grid3' },
    lengthField('Width', it.w, (v) => upd((f) => { f.w = Math.max(1, v); })),
    lengthField('Depth', it.d, (v) => upd((f) => { f.d = Math.max(1, v); })),
    lengthField('Height', it.h, (v) => upd((f) => { f.h = Math.max(0.25, v); }))));
  const rotOut = h('output', {}, `${Math.round(it.rot || 0)}°`);
  body.append(h('label', { class: 'field' }, h('span', {}, 'Rotation ', rotOut),
    h('input', { type: 'range', min: 0, max: 359, step: 1, value: it.rot || 0, oninput: (e) => { rotOut.textContent = e.target.value + '°'; upd((f) => { f.rot = Number(e.target.value); }, 'rot' + it.id); } })));
  body.append(h('div', { class: 'btnrow tight' },
    ...[-90, -15, 15, 90].map((dv) => h('button', { onclick: () => upd((f) => { f.rot = (((f.rot || 0) + dv) % 360 + 360) % 360; }) }, `${dv > 0 ? '+' : ''}${dv}°`))));
  body.append(h('div', { class: 'grid3' },
    lengthField('X', it.x, (v) => upd((f) => { f.x = v; })),
    lengthField('Y', it.y, (v) => upd((f) => { f.y = v; })),
    lengthField('Off floor', it.elev || 0, (v) => upd((f) => { f.elev = v; }))));
  body.append(h('label', { class: 'field' }, 'Color', colorInput(it.color, (c, co) => upd((f) => { f.color = c; }, co))));
  body.append(h('p', { class: 'muted small' }, 'Drag in the view to move (hold Alt for ¼" steps). Orange dashes show clearance to the nearest wall or furniture — under 30" turns red (36" is a comfortable walkway).'));
  body.append(h('div', { class: 'btnrow' },
    h('button', { onclick: () => { const c = { ...clone(it), id: 'f' + Math.random().toString(36).slice(2, 9), x: it.x + 12, y: it.y + 12 }; app.commit((pr, des) => des.furniture.push(c)); app.select({ kind: 'furniture', id: c.id }); } }, 'Duplicate'),
    h('select', { onchange: (e) => upd((f) => { f.level = e.target.value; }) }, ...app.house.levels.map((L) => h('option', { value: L.id, selected: L.id === it.level }, `Level: ${L.name}`))),
    h('button', { class: 'danger', onclick: () => { app.commit((pr, des) => { des.furniture = des.furniture.filter((f) => f.id !== it.id); }); app.select(null); } }, 'Delete')));
}

// ---------- reusable editors ----------
function lengthField(label, value, onSet) {
  const input = h('input', { value: fmt(value, { precision: 0.25 }), inputmode: 'decimal', title: 'e.g. 3\'6", 42, 42.5in, 107cm' });
  input.addEventListener('change', () => {
    try { const v = len(input.value); input.classList.remove('bad'); onSet(v); } catch { input.classList.add('bad'); }
  });
  return h('label', { class: 'field' }, label, input);
}

function colorInput(value, onChange) {
  const hex = h('input', { class: 'hex', value, maxlength: 7, size: 8, 'aria-label': 'Hex color' });
  const pick = h('input', { type: 'color', value });
  pick.addEventListener('input', () => { hex.value = pick.value; onChange(pick.value, 'color'); });
  hex.addEventListener('change', () => {
    let v = hex.value.trim(); if (!v.startsWith('#')) v = '#' + v;
    if (/^#[0-9a-f]{6}$/i.test(v)) { pick.value = v; onChange(v.toLowerCase()); hex.classList.remove('bad'); } else hex.classList.add('bad');
  });
  return h('span', { class: 'colorin' }, pick, hex);
}

function paintEditor(paint, onChange) {
  paint = paint || { color: '#f2efe8', sheen: 'eggshell' };
  const set = (patch, co) => onChange({ ...paint, ...patch }, co);
  const wrap = h('div', { class: 'paint' });
  const named = [...app.project.myColors, ...PAINT_PALETTE].find((c) => c.color.toLowerCase() === paint.color.toLowerCase());
  wrap.append(h('div', { class: 'paintrow' },
    h('span', { class: 'bigsw', style: { background: paint.color } }),
    h('div', {}, h('b', {}, named ? named.name : 'Custom color'), named?.code ? h('small', {}, ' ' + named.code) : null,
      colorInput(paint.color, (c, co) => set({ color: c }, co)),
      h('select', { 'aria-label': 'Sheen', onchange: (e) => set({ sheen: e.target.value }) }, ...Object.keys(SHEENS).map((k) => h('option', { selected: k === paint.sheen }, k))))));
  const grid = (list) => h('div', { class: 'palette' }, ...list.map((c) => h('button', {
    class: 'chip' + (c.color.toLowerCase() === paint.color.toLowerCase() ? ' on' : ''), title: `${c.name}${c.code ? ' · ' + c.code : ''} ${c.color}`,
    style: { background: c.color }, onclick: () => set({ color: c.color }) })));
  if (app.project.myColors.length) wrap.append(h('small', { class: 'lbl' }, 'My colors'), grid(app.project.myColors));
  wrap.append(h('small', { class: 'lbl' }, 'Palette'), grid(PAINT_PALETTE));
  wrap.append(h('div', { class: 'btnrow tight' },
    h('button', { onclick: async () => {
      const r = await ask('Save to My colors', [{ key: 'name', label: 'Color name (e.g. "Alabaster")', value: named?.name || '' }, { key: 'code', label: 'Brand & code (optional, e.g. "SW 7008")', value: named?.code || '' }], 'Save');
      if (!r?.name) return;
      const { name, code } = r;
      app.commit((pr) => { pr.myColors = pr.myColors.filter((c) => c.name !== name); pr.myColors.unshift({ name, code, color: paint.color }); });
    } }, '★ Save to My colors'),
    h('button', { onclick: () => openPhotoDialog((c) => set({ color: c })) }, '🖼 Pick from photo'),
    named && app.project.myColors.includes(named) ? h('button', { onclick: () => app.commit((pr) => { pr.myColors = pr.myColors.filter((c) => c.name !== named.name); }) }, `Remove "${named.name}" from My colors`) : null));
  return wrap;
}

function surfaceEditor(finish, presets, onChange, opts = {}) {
  const f = clone(finish);
  const wrap = h('div', { class: 'surface' });
  const emit = (patch, co) => { const n = { ...f, ...patch }; if (!('name' in patch)) delete n.name; onChange(n, co); };
  wrap.append(h('div', { class: 'cur' }, h('img', { class: 'bigsw', src: swatchURL(f, 96), alt: '' }), h('b', {}, finishLabel(f))));
  wrap.append(h('div', { class: 'presets' }, ...presets.map((p) => h('button', { class: 'preset', title: p.name, onclick: () => onChange(clone(p)) },
    h('img', { src: swatchURL(p, 56), alt: '' }), h('span', {}, p.name)))));
  const types = opts.tileOnly ? ['tile'] : ['hardwood', 'tile', 'carpet', 'concrete', 'solid'];
  const form = h('div', { class: 'form' });
  if (!opts.tileOnly) form.append(h('label', { class: 'field' }, 'Type', h('select', { onchange: (e) => {
    const t = e.target.value;
    const p = presets.find((x) => x.type === t) || { type: t, color: '#999' };
    onChange(clone(p));
  } }, ...types.map((t) => h('option', { selected: t === f.type }, t)))));
  const num = (label, key, def, step = 0.0625) => h('label', { class: 'field' }, label,
    h('input', { value: fmt(f[key] ?? def, { precision: step }), onchange: (e) => { try { emit({ [key]: len(e.target.value) }); } catch { e.target.classList.add('bad'); } } }));
  const color = (label, key) => h('label', { class: 'field' }, label, colorInput(f[key] || '#999999', (c, co) => emit({ [key]: c }, co)));
  const sel = (label, key, options, def) => h('label', { class: 'field' }, label, h('select', { onchange: (e) => emit({ [key]: isNaN(Number(e.target.value)) ? e.target.value : Number(e.target.value) }) },
    ...options.map(([v, l]) => h('option', { value: v, selected: String(f[key] ?? def) === String(v) }, l))));
  if (f.type === 'hardwood') {
    form.append(color('Wood color', 'color'),
      h('div', { class: 'grid2' }, sel('Layout', 'pattern', [['straight', 'Straight'], ['herringbone', 'Herringbone']], 'straight'), num('Plank width', 'plankWidth', 5, 0.25)),
      f.pattern === 'herringbone' ? num('Plank length', 'plankLength', 15, 0.5) : h('div', { class: 'grid2' }, num('Min length', 'minLength', 24, 1), num('Max length', 'maxLength', 84, 1)),
      h('div', { class: 'grid2' }, sel('Direction', 'rotation', [[0, 'Left–right'], [90, 'Front–back'], [45, 'Diagonal']], 0), sel('Finish', 'finish', [['satin', 'Satin'], ['matte', 'Matte']], 'satin')));
    form.append(h('label', { class: 'field' }, 'Color variation', h('input', { type: 'range', min: 0, max: 1.5, step: 0.05, value: f.variation ?? 0.5, onchange: (e) => emit({ variation: Number(e.target.value) }) })));
  } else if (f.type === 'tile') {
    form.append(h('div', { class: 'grid2' }, num('Tile width', 'tileW', 12), num('Tile height', 'tileH', 12)),
      h('div', { class: 'grid2' }, sel('Pattern', 'pattern', [['grid', 'Grid / stacked'], ['offset', 'Offset (brick)'], ['checker', 'Checkerboard'], ['herringbone', 'Herringbone'], ['hex', 'Hexagon mosaic']], 'grid'),
        f.pattern === 'offset' ? sel('Offset', 'offset', [[0.5, '½ (running bond)'], [0.333, '⅓'], [0.25, '¼']], 0.5) : sel('Rotation', 'rotation', [[0, '0°'], [45, '45° (diagonal)'], [90, '90°']], 0)),
      h('div', { class: 'grid2' }, num('Grout width', 'grout', 0.125, 0.0625), color('Grout color', 'groutColor')),
      h('div', { class: 'grid2' }, sel('Surface', 'surface', [['plain', 'Plain / glazed'], ['marble', 'Marble veining'], ['wave', 'Wave relief'], ['encaustic', 'Patterned (cement)']], 'plain'),
        f.surface === 'encaustic' ? color('Pattern color', 'ink') : f.surface === 'marble' ? h('span') : h('span')),
      h('div', { class: 'grid2' }, sel('Finish', 'finish', [['gloss', 'Glossy'], ['matte', 'Matte']], 'gloss'),
        h('label', { class: 'field' }, 'Shade variation', h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: f.variation ?? 0.15, onchange: (e) => emit({ variation: Number(e.target.value) }) }))));
    const cols = f.colors?.length ? f.colors : ['#eeeeee'];
    form.append(h('div', { class: 'field' }, f.pattern === 'checker' ? 'Tile colors (2 for checkerboard)' : 'Tile colors (mix up to 4)',
      h('div', { class: 'colors' }, ...cols.map((c, i) => h('span', { class: 'ci' }, colorInput(c, (v, co) => { const n = [...cols]; n[i] = v; emit({ colors: n }, co); }),
        cols.length > 1 ? h('button', { class: 'icon', title: 'Remove', onclick: () => emit({ colors: cols.filter((_, j) => j !== i) }) }, '✕') : null)),
      cols.length < 4 ? h('button', { onclick: () => emit({ colors: [...cols, cols[cols.length - 1]] }) }, '+ color') : null)));
  } else if (f.type === 'carpet' || f.type === 'concrete') {
    form.append(color('Color', 'color'));
  } else if (f.type === 'solid') {
    form.append(color('Color', 'color'), h('label', { class: 'field' }, 'Shine', h('input', { type: 'range', min: 0.1, max: 1, step: 0.05, value: 1.1 - (f.roughness ?? 0.6), onchange: (e) => emit({ roughness: 1.1 - Number(e.target.value) }) })));
  }
  wrap.append(h('details', { open: true }, h('summary', {}, 'Customize'), form));
  return wrap;
}

// ---------- dialogs ----------
/** In-page replacement for prompt()/confirm(). Resolves to {key: value} (or {} for a plain confirm), or null if cancelled. */
function ask(title, fields, okLabel = 'OK', note = '') {
  return new Promise((resolve) => {
    const dlg = h('dialog', { class: 'ask' });
    const inputs = fields.map((f) => h('input', { id: 'ask-' + f.key, value: f.value || '' }));
    const form = h('form', { method: 'dialog' },
      h('h2', {}, title), note ? h('p', { class: 'muted' }, note) : null,
      ...fields.map((f, i) => h('label', { class: 'field' }, f.label, inputs[i])),
      h('div', { class: 'btnrow' }, h('button', { class: 'primary', value: 'ok' }, okLabel), h('button', { value: 'cancel', formnovalidate: true }, 'Cancel')));
    dlg.append(form);
    document.body.append(dlg);
    dlg.addEventListener('close', () => {
      const ok = dlg.returnValue === 'ok';
      const out = {}; fields.forEach((f, i) => { out[f.key] = inputs[i].value.trim(); });
      dlg.remove();
      resolve(ok ? out : null);
    });
    dlg.showModal();
    inputs[0]?.select();
  });
}

function openPhotoDialog(onPick) {
  const dlg = $('#photo-dialog');
  const canvas = dlg.querySelector('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const info = dlg.querySelector('.info');
  const prev = dlg.querySelector('.preview');
  const file = dlg.querySelector('input[type=file]');
  let picked = null;
  canvas.width = canvas.height = 0;
  info.textContent = 'Choose a photo, then click the color you want (it averages a small patch).';
  prev.style.background = 'transparent';
  file.value = '';
  file.onchange = () => {
    const f = file.files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => {
      const max = Math.min(900, window.innerWidth - 60);
      const s = Math.min(1, max / img.width, (window.innerHeight * 0.6) / img.height);
      canvas.width = img.width * s; canvas.height = img.height * s;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(f);
  };
  canvas.onclick = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = Math.round(((e.clientX - r.left) / r.width) * canvas.width), y = Math.round(((e.clientY - r.top) / r.height) * canvas.height);
    const d = ctx.getImageData(Math.max(0, x - 3), Math.max(0, y - 3), 7, 7).data;
    let R = 0, G = 0, B = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { R += d[i]; G += d[i + 1]; B += d[i + 2]; n++; }
    picked = '#' + [R, G, B].map((v) => Math.round(v / n).toString(16).padStart(2, '0')).join('');
    prev.style.background = picked;
    info.textContent = `${picked} — phone photos shift color with lighting & white balance; treat this as a starting point.`;
  };
  dlg.querySelector('.use').onclick = () => { if (picked) onPick(picked); dlg.close(); };
  dlg.querySelector('.cancel').onclick = () => dlg.close();
  dlg.showModal();
}

function openHouseDialog() {
  const dlg = $('#house-dialog');
  const ta = dlg.querySelector('textarea');
  const err = dlg.querySelector('.err');
  ta.value = JSON.stringify(app.project.house, null, 2);
  err.textContent = '';
  dlg.querySelector('.apply').onclick = () => {
    let raw;
    try { raw = JSON.parse(ta.value); } catch (e) { err.textContent = 'Not valid JSON: ' + e.message; return; }
    try { normalizeHouse(raw); } catch (e) { err.textContent = e.message; return; }
    app.setHouse(raw);
    dlg.close();
    toast('House updated');
  };
  dlg.querySelector('.cancel').onclick = () => dlg.close();
  dlg.showModal();
}
