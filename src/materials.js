// Materials: paint (color + sheen) and procedurally generated surface
// textures (hardwood, tile, carpet, concrete) drawn at REAL-WORLD scale.
// Geometry UVs are in inches, so a texture's repeat = 1 / (pattern period in inches).

import * as THREE from 'three';

export const SHEENS = {
  flat: 0.95, matte: 0.9, eggshell: 0.78, satin: 0.6, 'semi-gloss': 0.4, gloss: 0.25,
};

const matCache = new Map();
const texCache = new Map();
let maxAniso = 8;
export function setMaxAnisotropy(n) { maxAniso = n; }

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function shade(hex, amount) {
  // amount in [-1, 1]: lighten/darken in HSL lightness
  const c = new THREE.Color(hex);
  const hsl = {}; c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + amount)));
  return '#' + c.getHexString();
}

// ---------- pattern generators: produce a list of rects in one period ----------

function tileRects(f, rng) {
  const g = Math.max(0, f.grout ?? 0.125);
  const tw = Math.max(0.5, f.tileW) + g;
  const th = Math.max(0.5, f.tileH) + g;
  const ncol = Math.max(1, (f.colors || []).length);
  const pick = (i, j) => {
    if (f.pattern === 'checker') return (i + j) % 2 % ncol;
    return ncol > 1 ? Math.floor(rng() * ncol) : 0;
  };
  const rects = [];
  if (f.pattern === 'herringbone') {
    const W = Math.min(tw, th);
    const k = Math.max(1, Math.round(Math.max(tw, th) / W));
    const L = W * k; // long side, snapped to a whole multiple of the short side
    const P = 2 * L;
    const seen = new Set();
    for (let m = -6 * k; m <= 6 * k; m++) {
      for (let n = -6; n <= 6; n++) {
        const hx = m * W + n * (L + W);
        const hy = m * W + n * (W - L);
        for (const [x, y, w, h] of [[hx, hy, L, W], [hx + L, hy + W - L, W, L]]) {
          const mx = ((x % P) + P) % P, my = ((y % P) + P) % P;
          const key = `${mx.toFixed(2)},${my.toFixed(2)},${w > h ? 'h' : 'v'}`;
          if (seen.has(key)) continue;
          seen.add(key);
          rects.push({ x: mx, y: my, w, h, c: pick(m, n) });
        }
      }
    }
    return { rects, pw: P, ph: P, gap: g };
  }
  const cols = ncol > 1 ? 6 : 1;
  let rows = ncol > 1 ? 6 : 1;
  const offsetFrac = f.pattern === 'offset' ? (f.offset ?? 0.5) : 0;
  if (offsetFrac) {
    const R = Math.max(2, Math.round(1 / offsetFrac)); // rows before the pattern repeats
    rows = R * Math.ceil(rows / R);
  }
  let c = cols, r = rows;
  if (f.pattern === 'checker') { c = 2; r = 2; }
  for (let j = 0; j < r; j++) {
    const shift = offsetFrac ? ((j * offsetFrac) % 1) * tw : 0;
    for (let i = 0; i < c; i++) rects.push({ x: i * tw + shift, y: j * th, w: tw, h: th, c: pick(i, j) });
  }
  return { rects, pw: c * tw, ph: r * th, gap: g };
}

function plankRects(f, rng) {
  const pw = Math.max(1, f.plankWidth ?? 5);
  if (f.pattern === 'herringbone') {
    const plankL = Math.max(pw * 2, f.plankLength ?? pw * 5);
    const t = tileRects({ tileW: pw, tileH: plankL, grout: 0.04, pattern: 'herringbone', colors: [0, 1, 2, 3, 4, 5] }, rng);
    return t;
  }
  const rows = 8;
  const P = 192; // 16 ft repeat
  const minL = Math.max(6, f.minLength ?? 24);
  const maxL = Math.max(minL, f.maxLength ?? 84);
  const rects = [];
  for (let j = 0; j < rows; j++) {
    const shift = rng() * P;
    let x = 0;
    while (x < P - 0.01) {
      let l = minL + rng() * (maxL - minL);
      if (P - x - l < minL) l = P - x;
      rects.push({ x: (x + shift) % P, y: j * pw, w: l, h: pw, c: Math.floor(rng() * 6) });
      x += l;
    }
  }
  return { rects, pw: P, ph: rows * pw, gap: 0.04 };
}

function drawWrapped(ctx, x, y, w, h, PW, PH, s, fn) {
  for (const ox of [0, -PW]) for (const oy of [0, -PH]) {
    const X = x + ox, Y = y + oy;
    if (X + w <= 0 || Y + h <= 0 || X >= PW || Y >= PH) continue;
    fn(X * s, Y * s, w * s, h * s);
  }
}

function patternCanvases(f) {
  const rng = mulberry32(hashStr(JSON.stringify(f)));
  let pat;
  if (f.type === 'hardwood') pat = plankRects(f, rng);
  else pat = tileRects(f, rng);
  const maxDim = Math.max(pat.pw, pat.ph);
  const s = Math.min(24, Math.max(2, (f.type === 'hardwood' ? 2048 : 1400) / maxDim)); // pixels per inch
  const W = Math.max(4, Math.round(pat.pw * s)), H = Math.max(4, Math.round(pat.ph * s));
  const sx = W / pat.pw; // exact scale used
  const col = document.createElement('canvas'); col.width = W; col.height = H;
  const bump = document.createElement('canvas'); bump.width = W; bump.height = H;
  const c = col.getContext('2d'), b = bump.getContext('2d');
  const g = pat.gap;

  if (f.type === 'hardwood') {
    const base = f.color || '#a87b4f';
    const v = f.variation ?? 0.5;
    // plank tones: lightness + slight warm/cool drift, like printed LVP or real boards
    const tones = [0, 1, 2, 3, 4, 5, 6, 7].map(() => {
      const cc = new THREE.Color(shade(base, (rng() - 0.5) * 0.3 * v));
      cc.offsetHSL((rng() - 0.5) * 0.02, (rng() - 0.5) * 0.06 * v, 0);
      return '#' + cc.getHexString();
    });
    c.fillStyle = shade(base, -0.3); c.fillRect(0, 0, W, H);
    b.fillStyle = '#000'; b.fillRect(0, 0, W, H);
    for (const r of pat.rects) {
      const tone = tones[r.c % tones.length];
      const horiz = r.w >= r.h;
      const seed = rng();
      drawWrapped(c, r.x + g / 2, r.y + g / 2, r.w - g, r.h - g, pat.pw, pat.ph, sx, (X, Y, w, h) => {
        const pr = mulberry32(Math.floor(seed * 1e9));
        const len = horiz ? w : h, across = horiz ? h : w;
        const at = (t, o) => (horiz ? [X + t, Y + o] : [X + o, Y + t]);
        c.save(); c.beginPath(); c.rect(X, Y, w, h); c.clip();
        c.fillStyle = tone; c.fillRect(X, Y, w, h);
        // soft lengthwise streaks
        const gr = horiz ? c.createLinearGradient(X, Y, X, Y + h) : c.createLinearGradient(X, Y, X + w, Y);
        for (let k = 0; k <= 5; k++) gr.addColorStop(k / 5, pr() > 0.5 ? `rgba(255,255,255,${0.07 * pr()})` : `rgba(0,0,0,${0.09 * pr()})`);
        c.fillStyle = gr; c.fillRect(X, Y, w, h);
        // patches of weathering along the length
        for (let k = 0; k < 4; k++) {
          const t0 = pr() * len, tl = len * (0.1 + pr() * 0.3);
          const g2 = horiz ? c.createLinearGradient(X + t0, 0, X + t0 + tl, 0) : c.createLinearGradient(0, Y + t0, 0, Y + t0 + tl);
          const col2 = pr() > 0.5 ? '255,255,255' : '0,0,0';
          g2.addColorStop(0, `rgba(${col2},0)`); g2.addColorStop(0.5, `rgba(${col2},${0.05 + 0.07 * pr()})`); g2.addColorStop(1, `rgba(${col2},0)`);
          c.fillStyle = g2; c.fillRect(X, Y, w, h);
        }
        // grain: many fine wavy lines
        const n = Math.round(across / Math.max(1.2, sx * 0.09));
        for (let i = 0; i < n; i++) {
          const o = pr() * across, amp = pr() * sx * 0.35, fq = (1 + pr() * 3) * Math.PI * 2 / len, ph = pr() * 6;
          const dark = pr() > 0.35;
          c.strokeStyle = dark ? `rgba(30,24,20,${0.05 + pr() * 0.16})` : `rgba(255,255,255,${0.04 + pr() * 0.1})`;
          c.lineWidth = Math.max(0.6, sx * (0.03 + pr() * 0.08));
          c.beginPath();
          for (let k = 0; k <= 32; k++) {
            const t = (k / 32) * len;
            const [px, py] = at(t, o + Math.sin(t * fq + ph) * amp);
            k ? c.lineTo(px, py) : c.moveTo(px, py);
          }
          c.stroke();
        }
        // cathedral figure on some boards
        if (pr() < 0.35) {
          const cx = pr() * len, co = across * (0.3 + pr() * 0.4);
          for (let k = 1; k < 7; k++) {
            c.strokeStyle = `rgba(30,24,20,${0.1 + pr() * 0.08})`; c.lineWidth = Math.max(0.7, sx * 0.06);
            c.beginPath();
            for (let j = -16; j <= 16; j++) {
              const t = cx + j * k * sx * 0.9, off = co + (j * j) * 0.012 * across / k - k * across * 0.06;
              const [px, py] = at(t, off);
              j === -16 ? c.moveTo(px, py) : c.lineTo(px, py);
            }
            c.stroke();
          }
        }
        // occasional knot
        if (pr() < 0.18) {
          const [kx, ky] = at(pr() * len, across * (0.25 + pr() * 0.5));
          const rad = sx * (0.25 + pr() * 0.35);
          const kg = c.createRadialGradient(kx, ky, 0, kx, ky, rad * 3);
          kg.addColorStop(0, 'rgba(35,28,22,0.55)'); kg.addColorStop(0.35, 'rgba(35,28,22,0.25)'); kg.addColorStop(1, 'rgba(35,28,22,0)');
          c.fillStyle = kg; c.fillRect(kx - rad * 3, ky - rad * 3, rad * 6, rad * 6);
        }
        // fine flecks
        for (let k = 0; k < len * across / (sx * sx) * 0.6; k++) {
          const [px, py] = at(pr() * len, pr() * across);
          c.fillStyle = pr() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
          c.fillRect(px, py, horiz ? sx * 0.5 : 1, horiz ? 1 : sx * 0.5);
        }
        // micro-bevel
        c.fillStyle = 'rgba(255,255,255,0.12)'; horiz ? c.fillRect(X, Y, w, 1) : c.fillRect(X, Y, 1, h);
        c.fillStyle = 'rgba(0,0,0,0.18)'; horiz ? c.fillRect(X, Y + h - 1, w, 1) : c.fillRect(X + w - 1, Y, 1, h);
        c.restore();
      });
      drawWrapped(b, r.x + g / 2, r.y + g / 2, r.w - g, r.h - g, pat.pw, pat.ph, sx, (X, Y, w, h) => {
        b.fillStyle = '#fff'; b.fillRect(X, Y, w, h);
        b.fillStyle = 'rgba(0,0,0,0.25)'; horiz ? b.fillRect(X, Y + h - 2, w, 2) : b.fillRect(X + w - 2, Y, 2, h);
      });
    }
  } else {
    const colors = (f.colors && f.colors.length ? f.colors : ['#eeeeee']);
    const v = f.variation ?? 0.15;
    c.fillStyle = f.groutColor || '#cfcac2'; c.fillRect(0, 0, W, H);
    b.fillStyle = '#000'; b.fillRect(0, 0, W, H);
    for (const r of pat.rects) {
      const tone = shade(colors[r.c % colors.length], (rng() - 0.5) * 0.08 * v * 4);
      const seed = rng();
      drawWrapped(c, r.x + g / 2, r.y + g / 2, r.w - g, r.h - g, pat.pw, pat.ph, sx, (X, Y, w, h) => {
        c.save(); c.beginPath(); c.rect(X, Y, w, h); c.clip();
        c.fillStyle = tone; c.fillRect(X, Y, w, h);
        tileSurface(c, f, X, Y, w, h, sx, mulberry32(Math.floor(seed * 1e9)), tone);
        // subtle glaze highlight
        const grd = c.createLinearGradient(X, Y, X + w, Y + h);
        grd.addColorStop(0, 'rgba(255,255,255,0.06)'); grd.addColorStop(1, 'rgba(0,0,0,0.05)');
        c.fillStyle = grd; c.fillRect(X, Y, w, h);
        c.restore();
      });
      drawWrapped(b, r.x + g / 2, r.y + g / 2, r.w - g, r.h - g, pat.pw, pat.ph, sx, (X, Y, w, h) => {
        b.fillStyle = '#fff'; b.fillRect(X, Y, w, h);
        if (f.surface === 'wave') {
          b.save(); b.beginPath(); b.rect(X, Y, w, h); b.clip();
          waveLines(b, X, Y, w, h, sx, mulberry32(Math.floor(seed * 1e9)), true);
          b.restore();
        }
      });
    }
  }
  return { col, bump, pw: pat.pw, ph: pat.ph };
}


// ---------- decorative tile surfaces (drawn inside one tile, already clipped) ----------
function waveLines(c, X, Y, w, h, sx, pr, bump) {
  // flowing horizontal ridges like 3D "wave" ceramic wall tile
  const n = Math.max(3, Math.round(h / (sx * 1.1)));
  const amp = sx * 0.6, fq = (Math.PI * 2) / Math.max(1, w * (0.6 + pr() * 0.3)), ph = pr() * 6;
  for (let i = 0; i <= n; i++) {
    const y0 = Y + (i / n) * h;
    for (const [dy, col] of [[0, bump ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0.10)'], [sx * 0.35, bump ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.35)']]) {
      c.strokeStyle = col; c.lineWidth = Math.max(1, sx * 0.25);
      c.beginPath();
      for (let k = 0; k <= 40; k++) {
        const x = X + (k / 40) * w;
        const y = y0 + dy + Math.sin(x * fq + ph + i * 0.5) * amp + Math.sin(x * fq * 2.3 + i) * amp * 0.3;
        k ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.stroke();
    }
  }
}

function tileSurface(c, f, X, Y, w, h, sx, pr, tone) {
  if (f.surface === 'marble') {
    // soft clouding
    for (let k = 0; k < 6; k++) {
      const cx = X + pr() * w, cy = Y + pr() * h, rad = Math.max(w, h) * (0.2 + pr() * 0.4);
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, rad);
      const col = pr() > 0.5 ? '255,255,255' : '40,60,70';
      g.addColorStop(0, `rgba(${col},${0.08 + pr() * 0.1})`); g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g; c.fillRect(X, Y, w, h);
    }
    // veins: wandering lines, layered soft → sharp
    const veins = f.veins || ['#a5683f', '#efe7d8', '#5f727c'];
    const nv = 2 + Math.floor(pr() * 3);
    for (let k = 0; k < nv; k++) {
      const pts = [];
      let x = X - w * 0.1, y = Y + pr() * h, ang = (pr() - 0.5) * 1.2;
      while (x < X + w * 1.1 && pts.length < 200) {
        pts.push([x, y]);
        ang += (pr() - 0.5) * 0.6; ang = Math.max(-1.1, Math.min(1.1, ang));
        x += Math.cos(ang) * sx * 1.5; y += Math.sin(ang) * sx * 1.5;
      }
      const col = veins[k % veins.length];
      for (const [lw, a] of [[sx * 2.2, 0.08], [sx * 0.9, 0.22], [sx * 0.3, 0.7]]) {
        c.strokeStyle = col; c.globalAlpha = a; c.lineWidth = lw * (0.5 + pr());
        c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke();
      }
      c.globalAlpha = 1;
    }
  } else if (f.surface === 'wave') {
    waveLines(c, X, Y, w, h, sx, pr, false);
  } else if (f.surface === 'encaustic') {
    // patterned cement-style tile: quarter motifs meet at the corners, so 4 tiles form a medallion
    const ink = f.ink || shade(tone, -0.25);
    c.strokeStyle = ink; c.fillStyle = ink; c.lineWidth = Math.max(1, sx * 0.18);
    const R = Math.min(w, h);
    for (const [cx, cy] of [[X, Y], [X + w, Y], [X, Y + h], [X + w, Y + h]]) {
      c.beginPath(); c.arc(cx, cy, R * 0.42, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.arc(cx, cy, R * 0.3, 0, Math.PI * 2); c.stroke();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        c.beginPath(); c.ellipse(cx + Math.cos(a) * R * 0.18, cy + Math.sin(a) * R * 0.18, R * 0.07, R * 0.035, a, 0, Math.PI * 2); c.fill();
      }
    }
    const cx = X + w / 2, cy = Y + h / 2;
    c.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      c.moveTo(cx, cy); c.quadraticCurveTo(cx + Math.cos(a - 0.5) * R * 0.3, cy + Math.sin(a - 0.5) * R * 0.3, cx + Math.cos(a) * R * 0.28, cy + Math.sin(a) * R * 0.28);
      c.quadraticCurveTo(cx + Math.cos(a + 0.5) * R * 0.3, cy + Math.sin(a + 0.5) * R * 0.3, cx, cy);
    }
    c.fill();
    c.globalAlpha = 0.5; c.strokeRect(X + R * 0.04, Y + R * 0.04, w - R * 0.08, h - R * 0.08); c.globalAlpha = 1;
    // printed-cement mottling
    for (let k = 0; k < 40; k++) { c.fillStyle = pr() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'; c.fillRect(X + pr() * w, Y + pr() * h, sx * pr() * 1.5, sx * pr() * 1.5); }
  }
}

// ---------- hexagon mosaic (pointy-top), e.g. kitchen backsplash ----------
function hexCanvases(f, rng) {
  const a = Math.max(0.3, (f.tileW || 1) / Math.sqrt(3));        // side length; tileW = flat-to-flat width
  const g = f.grout ?? 0.0625;
  const hw = Math.sqrt(3) * a, rowH = 1.5 * a;
  const NC = 6, NR = 6;                                           // repeat block in offset coords (even rows)
  const PW = NC * hw, PH = NR * rowH;
  const s = Math.min(40, 1024 / Math.max(PW, PH));
  const W = Math.round(PW * s), H = Math.round(PH * s);
  const col = document.createElement('canvas'); col.width = W; col.height = H;
  const bump = document.createElement('canvas'); bump.width = W; bump.height = H;
  const c = col.getContext('2d'), b = bump.getContext('2d');
  c.fillStyle = f.groutColor || '#d9d9d6'; c.fillRect(0, 0, W, H);
  b.fillStyle = '#000'; b.fillRect(0, 0, W, H);
  const colors = f.colors && f.colors.length ? f.colors : ['#eeeeee', '#999999'];
  // rings of accent hexes inside each repeat block
  const cube = (cq, rr) => { const q = cq - (rr - (rr & 1)) / 2; return [q, rr, -q - rr]; };
  const center = cube(3, 3);
  const ringOf = (cq, rr) => { const p = cube(cq, rr); return Math.max(Math.abs(p[0] - center[0]), Math.abs(p[1] - center[1]), Math.abs(p[2] - center[2])); };
  const hexPath = (ctx, cx, cy, rad) => { ctx.beginPath(); for (let k = 0; k < 6; k++) { const an = Math.PI / 6 + (k * Math.PI) / 3; const px = cx + rad * Math.cos(an), py = cy + rad * Math.sin(an); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); };
  for (let rr = -1; rr <= NR; rr++) for (let cq = -1; cq <= NC; cq++) {
    const ring = ringOf(((cq % NC) + NC) % NC, ((rr % NR) + NR) % NR);
    const ci = f.rings ? (ring === 2 || ring === 0 ? 1 : 0) : Math.floor(rng() * colors.length);
    const tone = shade(colors[ci % colors.length], (rng() - 0.5) * 0.05);
    const cx = (cq * hw + ((rr & 1) ? hw / 2 : 0) + hw / 2) * s, cy = (rr * rowH + a) * s;
    for (const ox of [0, W, -W]) for (const oy of [0, H, -H]) {
      hexPath(c, cx + ox, cy + oy, (a - g / 2) * s); c.fillStyle = tone; c.fill();
      hexPath(b, cx + ox, cy + oy, (a - g / 2) * s); b.fillStyle = '#fff'; b.fill();
    }
  }
  return { col, bump, pw: PW, ph: PH };
}

function noiseCanvases(f) {
  const rng = mulberry32(hashStr(JSON.stringify(f)));
  const size = 256;
  const period = f.type === 'carpet' ? 24 : 96;
  const col = document.createElement('canvas'); col.width = col.height = size;
  const bump = document.createElement('canvas'); bump.width = bump.height = size;
  const c = col.getContext('2d'), b = bump.getContext('2d');
  const rgb = {};
  new THREE.Color(f.color || (f.type === 'carpet' ? '#b9ad9a' : '#9a9a96')).getRGB(rgb, THREE.SRGBColorSpace);
  const img = c.createImageData(size, size), bimg = b.createImageData(size, size);
  // multi-color fibers (speckled / frieze carpet): f.colors = [main, light, dark, accent]
  const speck = f.type === 'carpet' && f.colors?.length ? f.colors.map((h) => { const o = {}; new THREE.Color(h).getRGB(o, THREE.SRGBColorSpace); return o; }) : null;
  while (speck && speck.length < 4) speck.push(speck[0]);
  // value noise (tileable) with a few octaves
  const grid = (n) => { const a = []; for (let i = 0; i < n * n; i++) a.push(rng()); return a; };
  const octs = f.type === 'carpet' ? [[64, 0.6], [128, 0.4]] : [[4, 0.45], [16, 0.3], [64, 0.25]];
  const grids = octs.map(([n]) => grid(n));
  const smooth = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let v = 0;
    octs.forEach(([n, w], k) => {
      const gx = (x / size) * n, gy = (y / size) * n;
      const x0 = Math.floor(gx), y0 = Math.floor(gy);
      const fx = smooth(gx - x0), fy = smooth(gy - y0);
      const G = grids[k];
      const at = (i, j) => G[((j % n + n) % n) * n + ((i % n + n) % n)];
      const top = at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx;
      const bot = at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx;
      v += (top * (1 - fy) + bot * fy) * w;
    });
    const amp = f.type === 'carpet' ? 0.22 : (f.amp ?? 0.16);
    const m = 1 + (v - 0.5) * amp * 2;
    const i = (y * size + x) * 4;
    let base = rgb;
    if (speck) { const r = rng(); base = speck[r < 0.5 ? 0 : r < 0.75 ? 1 : r < 0.92 ? 2 : 3 % speck.length] || rgb; }
    img.data[i] = Math.min(255, base.r * 255 * m);
    img.data[i + 1] = Math.min(255, base.g * 255 * m);
    img.data[i + 2] = Math.min(255, base.b * 255 * m);
    img.data[i + 3] = 255;
    const bv = f.type === 'carpet' ? rng() * 255 : v * 255;
    bimg.data[i] = bimg.data[i + 1] = bimg.data[i + 2] = bv; bimg.data[i + 3] = 255;
  }
  c.putImageData(img, 0, 0); b.putImageData(bimg, 0, 0);
  return { col, bump, pw: period, ph: period };
}

export function finishCanvases(f) {
  const key = JSON.stringify(f);
  if (texCache.has(key)) return texCache.get(key);
  let out = null;
  if (f.type === 'tile' && f.pattern === 'hex') out = hexCanvases(f, mulberry32(hashStr(key)));
  else if (f.type === 'hardwood' || f.type === 'tile') out = patternCanvases(f);
  else if (f.type === 'carpet' || f.type === 'concrete') out = noiseCanvases(f);
  texCache.set(key, out);
  return out;
}

function makeTex(canvas, f, pw, ph, color) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / pw, 1 / ph);
  t.rotation = THREE.MathUtils.degToRad(f.rotation || 0);
  t.anisotropy = maxAniso;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Material for a paint spec {color, sheen} */
export function paintMaterial(p) {
  const color = p?.color || '#f2efe8';
  const sheen = p?.sheen || 'eggshell';
  const key = `paint|${color}|${sheen}`;
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: SHEENS[sheen] ?? 0.8, metalness: 0 }));
  }
  return matCache.get(key);
}

/** Material for a surface finish: {type: hardwood|tile|carpet|concrete|solid, ...} */
export function surfaceMaterial(f) {
  if (!f || f.type === 'paint') return paintMaterial(f?.paint || f);
  const key = 'surf|' + JSON.stringify(f);
  if (matCache.has(key)) return matCache.get(key);
  let m;
  if (f.type === 'solid') {
    m = new THREE.MeshStandardMaterial({ color: f.color || '#888', roughness: f.roughness ?? 0.6 });
  } else {
    const cv = finishCanvases(f);
    const rough = f.type === 'tile' ? (f.finish === 'matte' ? 0.7 : 0.28) : f.type === 'hardwood' ? (f.finish === 'matte' ? 0.75 : 0.5) : f.type === 'carpet' ? 1 : 0.65;
    m = new THREE.MeshStandardMaterial({
      map: makeTex(cv.col, f, cv.pw, cv.ph, true),
      bumpMap: makeTex(cv.bump, f, cv.pw, cv.ph, false),
      bumpScale: f.type === 'tile' ? 1.2 : f.type === 'hardwood' ? 0.6 : 0.4,
      roughness: rough,
      metalness: 0,
    });
  }
  matCache.set(key, m);
  return m;
}

/** Small preview swatch (data URL) for UI */
const swatchCache = new Map();
export function swatchURL(f, size = 56) {
  const key = JSON.stringify(f) + size;
  if (swatchCache.has(key)) return swatchCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  if (f.type === 'solid' || f.type === 'paint' || !f.type) {
    x.fillStyle = f.color || f.paint?.color || '#ccc'; x.fillRect(0, 0, size, size);
  } else {
    const cv = finishCanvases(f);
    // show ~ 36" x 36" (or one period if smaller)
    const span = Math.min(36, Math.max(cv.pw, cv.ph) * 2);
    const pat = x.createPattern(cv.col, 'repeat');
    const scale = size / span / (cv.col.width / cv.pw);
    x.save(); x.scale(scale, scale); x.rotate(THREE.MathUtils.degToRad(-(f.rotation || 0)));
    x.fillStyle = pat; x.fillRect(-size * 4 / scale, -size * 4 / scale, size * 8 / scale, size * 8 / scale);
    x.restore();
  }
  const url = c.toDataURL();
  swatchCache.set(key, url);
  return url;
}

export const glassMaterial = new THREE.MeshStandardMaterial({
  color: '#bcd7e6', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false,
});
export const capMaterial = new THREE.MeshStandardMaterial({ color: '#4a4744', roughness: 0.9 });
export const frameMaterial = (trim) => paintMaterial(trim);

export function kelvinToRGB(k) {
  // Tanner Helland approximation; returns THREE.Color (sRGB input)
  const t = k / 100;
  let r, g, b;
  if (t <= 66) { r = 255; g = 99.4708025861 * Math.log(t) - 161.1195681661; }
  else { r = 329.698727446 * Math.pow(t - 60, -0.1332047592); g = 288.1221695283 * Math.pow(t - 60, -0.0755148492); }
  if (t >= 66) b = 255; else if (t <= 19) b = 0; else b = 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  const cl = (v) => Math.min(255, Math.max(0, v)) / 255;
  return new THREE.Color().setRGB(cl(r), cl(g), cl(b), THREE.SRGBColorSpace);
}
