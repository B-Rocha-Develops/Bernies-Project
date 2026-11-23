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
  const s = Math.min(24, Math.max(2, 1400 / maxDim)); // pixels per inch
  const W = Math.max(4, Math.round(pat.pw * s)), H = Math.max(4, Math.round(pat.ph * s));
  const sx = W / pat.pw; // exact scale used
  const col = document.createElement('canvas'); col.width = W; col.height = H;
  const bump = document.createElement('canvas'); bump.width = W; bump.height = H;
  const c = col.getContext('2d'), b = bump.getContext('2d');
  const g = pat.gap;

  if (f.type === 'hardwood') {
    const base = f.color || '#a87b4f';
    const v = f.variation ?? 0.5;
    const tones = [0, 1, 2, 3, 4, 5].map(() => shade(base, (rng() - 0.5) * 0.16 * v));
    c.fillStyle = shade(base, -0.25); c.fillRect(0, 0, W, H);
    b.fillStyle = '#000'; b.fillRect(0, 0, W, H);
    for (const r of pat.rects) {
      const tone = tones[r.c % tones.length];
      const horiz = r.w >= r.h;
      drawWrapped(c, r.x + g / 2, r.y + g / 2, r.w - g, r.h - g, pat.pw, pat.ph, sx, (X, Y, w, h) => {
        c.fillStyle = tone; c.fillRect(X, Y, w, h);
        // grain streaks
        c.save(); c.beginPath(); c.rect(X, Y, w, h); c.clip();
        const n = Math.round((horiz ? h : w) / (sx * 0.35));
        for (let i = 0; i < n; i++) {
          c.strokeStyle = shade(tone, (rng() - 0.5) * 0.09);
          c.globalAlpha = 0.35 + rng() * 0.4;
          c.lineWidth = Math.max(1, sx * (0.06 + rng() * 0.18));
          c.beginPath();
          const off = rng() * (horiz ? h : w);
          const amp = sx * rng() * 0.25;
          if (horiz) { c.moveTo(X, Y + off); c.bezierCurveTo(X + w * 0.3, Y + off + amp, X + w * 0.7, Y + off - amp, X + w, Y + off); }
          else { c.moveTo(X + off, Y); c.bezierCurveTo(X + off + amp, Y + h * 0.3, X + off - amp, Y + h * 0.7, X + off, Y + h); }
          c.stroke();
        }
        c.restore(); c.globalAlpha = 1;
      });
      drawWrapped(b, r.x + g / 2, r.y + g / 2, r.w - g, r.h - g, pat.pw, pat.ph, sx, (X, Y, w, h) => {
        b.fillStyle = '#fff'; b.fillRect(X, Y, w, h);
      });
    }
  } else {
    const colors = (f.colors && f.colors.length ? f.colors : ['#eeeeee']);
    const v = f.variation ?? 0.15;
    c.fillStyle = f.groutColor || '#cfcac2'; c.fillRect(0, 0, W, H);
    b.fillStyle = '#000'; b.fillRect(0, 0, W, H);
    for (const r of pat.rects) {
      const tone = shade(colors[r.c % colors.length], (rng() - 0.5) * 0.08 * v * 4);
      drawWrapped(c, r.x + g / 2, r.y + g / 2, r.w - g, r.h - g, pat.pw, pat.ph, sx, (X, Y, w, h) => {
        c.fillStyle = tone; c.fillRect(X, Y, w, h);
        // subtle glaze highlight
        const grd = c.createLinearGradient(X, Y, X + w, Y + h);
        grd.addColorStop(0, 'rgba(255,255,255,0.06)'); grd.addColorStop(1, 'rgba(0,0,0,0.05)');
        c.fillStyle = grd; c.fillRect(X, Y, w, h);
      });
      drawWrapped(b, r.x + g / 2, r.y + g / 2, r.w - g, r.h - g, pat.pw, pat.ph, sx, (X, Y, w, h) => {
        b.fillStyle = '#fff'; b.fillRect(X, Y, w, h);
      });
    }
  }
  return { col, bump, pw: pat.pw, ph: pat.ph };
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
    const amp = f.type === 'carpet' ? 0.22 : 0.16;
    const m = 1 + (v - 0.5) * amp * 2;
    const i = (y * size + x) * 4;
    img.data[i] = Math.min(255, rgb.r * 255 * m);
    img.data[i + 1] = Math.min(255, rgb.g * 255 * m);
    img.data[i + 2] = Math.min(255, rgb.b * 255 * m);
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
  if (f.type === 'hardwood' || f.type === 'tile') out = patternCanvases(f);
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
