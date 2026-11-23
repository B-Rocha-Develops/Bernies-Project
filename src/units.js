// Length parsing/formatting. Internally everything is in INCHES.
// Accepts numbers (inches) or strings like: 12'6"  12' 6 1/2"  12ft 6in  150in  150"  12.5ft  30cm  2.1m

const NUM = String.raw`\d+(?:\.\d+)?`;
const FRAC = String.raw`(?:${NUM}(?:\s+\d+/\d+)?|\d+/\d+)`;

function parseInchPart(s) {
  if (!s) return 0;
  s = s.trim();
  const parts = s.split(/\s+/);
  let total = 0;
  for (const p of parts) {
    if (p.includes('/')) {
      const [a, b] = p.split('/').map(Number);
      total += a / b;
    } else total += parseFloat(p);
  }
  return total;
}

const RE_FT_IN = new RegExp(String.raw`^(-?${NUM})\s*(?:'|ft|feet|foot)\s*(?:(${FRAC})\s*(?:"|in|inch|inches)?)?$`);
const RE_IN = new RegExp(String.raw`^(-?${FRAC})\s*(?:"|in|inch|inches)?$`);
const RE_METRIC = new RegExp(String.raw`^(-?${NUM})\s*(mm|cm|m)$`);

export function len(v, fallback) {
  if (v === undefined || v === null || v === '') {
    if (fallback !== undefined) return fallback;
    throw new Error('Missing length value');
  }
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new Error(`Invalid length ${v}`);
    return v;
  }
  const s = String(v).trim().toLowerCase().replace(/[’′]/g, "'").replace(/[”″]/g, '"');
  let m = s.match(RE_FT_IN);
  if (m) {
    const ft = parseFloat(m[1]);
    const inch = parseInchPart(m[2]);
    return ft < 0 ? ft * 12 - inch : ft * 12 + inch;
  }
  m = s.match(RE_IN);
  if (m) {
    const neg = m[1].startsWith('-');
    const val = parseInchPart(m[1].replace('-', ''));
    return neg ? -val : val;
  }
  m = s.match(RE_METRIC);
  if (m) {
    const n = parseFloat(m[1]);
    return m[2] === 'mm' ? n / 25.4 : m[2] === 'cm' ? n / 2.54 : n / 0.0254;
  }
  throw new Error(`Can't read length "${v}" (try 12'6" or 150)`);
}

/** Format inches as feet-inches, e.g. 150.5 -> 12' 6½" */
export function fmt(inches, { precision = 0.5 } = {}) {
  if (!Number.isFinite(inches)) return '—';
  const neg = inches < 0;
  let x = Math.abs(inches);
  x = Math.round(x / precision) * precision;
  let ft = Math.floor(x / 12);
  let inch = x - ft * 12;
  if (inch >= 12 - 1e-9) { ft += 1; inch = 0; }
  const whole = Math.floor(inch + 1e-9);
  const frac = inch - whole;
  const fracStr = frac > 0.7 ? '¾' : frac > 0.4 ? '½' : frac > 0.2 ? '¼' : '';
  const inStr = `${whole}${fracStr}"`;
  const out = ft > 0 ? `${ft}' ${inStr}` : inStr;
  return neg ? `-${out}` : out;
}

export const sqft = (sqin) => sqin / 144;
