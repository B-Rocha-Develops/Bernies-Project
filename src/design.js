// A "design" is everything you can change without changing the house itself:
// paint, flooring, tile, trim, furniture. Several designs can exist per house
// so you can flip between schemes and compare.
//
// Finish shapes:
//   wall finish:   { paint: {color, sheen}, tile?: <surface finish> & {height} }
//   floor finish:  { type: 'hardwood'|'tile'|'carpet'|'concrete'|'solid', name, ...params }
//   ceiling:       { paint: {color, sheen} }

export const PAINT_PALETTE = [
  // Generic names. Enter your brand's exact color (SW/BM publish hex/RGB on each color page) in "My colors".
  { name: 'Warm white', color: '#f2efe8' }, { name: 'Bright white', color: '#f7f7f4' },
  { name: 'Cream', color: '#efe6d2' }, { name: 'Soft linen', color: '#e6ded0' },
  { name: 'Greige', color: '#cfc7bb' }, { name: 'Warm gray', color: '#b9b2a8' },
  { name: 'Cool gray', color: '#b8bcbf' }, { name: 'Charcoal', color: '#4a4b4d' },
  { name: 'Pale blue', color: '#cfdde3' }, { name: 'Dusty blue', color: '#8ea6b4' },
  { name: 'Navy', color: '#2f3d52' }, { name: 'Sage', color: '#b4bba2' },
  { name: 'Olive', color: '#7d7f5a' }, { name: 'Forest green', color: '#3d5245' },
  { name: 'Terracotta', color: '#b86f50' }, { name: 'Blush', color: '#e3c6bd' },
  { name: 'Mustard', color: '#c9a34a' }, { name: 'Oxblood', color: '#5d2a2c' },
  { name: 'Black', color: '#232323' }, { name: 'Taupe', color: '#9c8c7c' },
];

export const FLOOR_PRESETS = [
  { name: 'Natural oak', type: 'hardwood', color: '#b88a5a', plankWidth: 5, minLength: 24, maxLength: 84, variation: 0.6 },
  { name: 'White oak (light)', type: 'hardwood', color: '#cdb48f', plankWidth: 7, minLength: 36, maxLength: 96, variation: 0.5 },
  { name: 'Honey oak (strip)', type: 'hardwood', color: '#c08a4b', plankWidth: 2.25, minLength: 18, maxLength: 60, variation: 0.7 },
  { name: 'Walnut', type: 'hardwood', color: '#6b4a33', plankWidth: 5, minLength: 24, maxLength: 84, variation: 0.6 },
  { name: 'Gray-wash oak', type: 'hardwood', color: '#a39a8d', plankWidth: 7, minLength: 36, maxLength: 96, variation: 0.5 },
  { name: 'Oak herringbone', type: 'hardwood', pattern: 'herringbone', color: '#b88a5a', plankWidth: 3, plankLength: 15, variation: 0.6 },
  { name: 'B&W checker 12"', type: 'tile', pattern: 'checker', tileW: 12, tileH: 12, grout: 0.0625, groutColor: '#9a9a9a', colors: ['#f1f0ec', '#1f1f1f'], rotation: 0 },
  { name: 'Diamond checker', type: 'tile', pattern: 'checker', tileW: 12, tileH: 12, grout: 0.0625, groutColor: '#9a9a9a', colors: ['#efece4', '#2a2a2a'], rotation: 45 },
  { name: 'Porcelain 24×24 gray', type: 'tile', pattern: 'grid', tileW: 24, tileH: 24, grout: 0.125, groutColor: '#8f8c86', colors: ['#a9a6a0'], finish: 'matte' },
  { name: 'Porcelain 12×24 offset', type: 'tile', pattern: 'offset', offset: 0.333, tileW: 24, tileH: 12, grout: 0.125, groutColor: '#b4afa6', colors: ['#d6d0c4'], finish: 'matte' },
  { name: 'Terracotta 12×12', type: 'tile', pattern: 'grid', tileW: 12, tileH: 12, grout: 0.375, groutColor: '#b9ad9a', colors: ['#b56a48', '#a85f40', '#c07552'], variation: 0.4, finish: 'matte' },
  { name: 'Marble herringbone 3×12', type: 'tile', pattern: 'herringbone', tileW: 3, tileH: 12, grout: 0.0625, groutColor: '#d9d9d6', colors: ['#ecebe7', '#e2e1dc', '#f3f2ee'] },
  { name: 'Gray weathered LVP', type: 'hardwood', color: '#9d978f', plankWidth: 7, minLength: 36, maxLength: 60, variation: 0.9, rotation: 90, finish: 'matte' },
  { name: 'Charcoal speckled carpet', type: 'carpet', color: '#56585c', colors: ['#56585c', '#7c7e81', '#3a3b3e', '#9b9b9b'] },
  { name: 'Cement-look patterned 8"', type: 'tile', pattern: 'grid', tileW: 8, tileH: 8, grout: 0.0625, groutColor: '#cfcfcc', colors: ['#d7d9d9'], surface: 'encaustic', ink: '#8b959b', variation: 0.3, finish: 'matte' },
  { name: 'Black & white encaustic', type: 'tile', pattern: 'grid', tileW: 8, tileH: 8, grout: 0.0625, groutColor: '#dcdcd8', colors: ['#efeee9'], surface: 'encaustic', ink: '#2b2b2b', variation: 0.2, finish: 'matte' },
  { name: 'Carrara marble 12×24', type: 'tile', pattern: 'offset', offset: 0.5, tileW: 24, tileH: 12, grout: 0.0625, groutColor: '#d9d9d6', colors: ['#eeeeeb', '#e7e7e4'], surface: 'marble', veins: ['#9ea3a8', '#c9ccd0', '#7d8389'], variation: 0.2 },
  { name: 'Carpet – oatmeal', type: 'carpet', color: '#c2b6a2' },
  { name: 'Carpet – slate', type: 'carpet', color: '#6f737a' },
  { name: 'Sealed concrete', type: 'concrete', color: '#9a9893' },
  { name: 'Rubber gym floor', type: 'carpet', color: '#2b2b2c' },
  { name: 'Vinyl – solid', type: 'solid', color: '#a49787', roughness: 0.5 },
];

export const WALL_TILE_PRESETS = [
  { name: 'White subway 3×6', type: 'tile', pattern: 'offset', offset: 0.5, tileW: 6, tileH: 3, grout: 0.0625, groutColor: '#d8d6d1', colors: ['#f4f3ef'] },
  { name: 'Subway 3×6 dark grout', type: 'tile', pattern: 'offset', offset: 0.5, tileW: 6, tileH: 3, grout: 0.0625, groutColor: '#555555', colors: ['#f4f3ef'] },
  { name: 'Green stacked 2×8', type: 'tile', pattern: 'grid', tileW: 2, tileH: 8, grout: 0.0625, groutColor: '#cfd2c8', colors: ['#5d7a62', '#55725a', '#678469'], variation: 0.5 },
  { name: 'Zellige-style 4×4', type: 'tile', pattern: 'grid', tileW: 4, tileH: 4, grout: 0.0625, groutColor: '#e6e2d8', colors: ['#f1ede2', '#e8e1d0', '#f6f3ea'], variation: 0.8 },
  { name: 'Large format 12×24', type: 'tile', pattern: 'offset', offset: 0.5, tileW: 24, tileH: 12, grout: 0.125, groutColor: '#c9c5bd', colors: ['#dcd8cf'], finish: 'matte' },
  { name: 'Herringbone 2×8 blue', type: 'tile', pattern: 'herringbone', tileW: 2, tileH: 8, grout: 0.0625, groutColor: '#e0e0e0', colors: ['#3e5a74', '#47647e', '#36516a'] },
  { name: 'Hex mosaic 1" (rings)', type: 'tile', pattern: 'hex', tileW: 1, grout: 0.0625, groutColor: '#d8d8d5', colors: ['#efefec', '#8f979c'], rings: true },
  { name: 'Blue onyx 24×48', type: 'tile', pattern: 'offset', offset: 0.5, tileW: 48, tileH: 24, grout: 0.0625, groutColor: '#93a3aa', colors: ['#8ea3ad', '#9bb0b9', '#86a0ac'], surface: 'marble', veins: ['#a9693d', '#efe6d4', '#5c707b', '#c08a55'], variation: 0.4 },
  { name: 'White wave 12×24', type: 'tile', pattern: 'offset', offset: 0.5, tileW: 24, tileH: 12, grout: 0.0625, groutColor: '#e6e6e3', colors: ['#f3f2ee'], surface: 'wave', variation: 0.1 },
  { name: 'Chicago common brick', type: 'tile', pattern: 'offset', offset: 0.5, tileW: 7.625, tileH: 2.25, grout: 0.375, groutColor: '#b8b0a3', colors: ['#9c5b43', '#8e5038', '#a86749', '#7d4732'], variation: 0.6, finish: 'matte' },
];

export const DEFAULTS = {
  wall: { paint: { color: '#f2efe8', sheen: 'eggshell' } },
  ceiling: { paint: { color: '#f7f7f4', sheen: 'flat' } },
  floor: { ...FLOOR_PRESETS[0] },
  trim: { color: '#f5f4ef', sheen: 'semi-gloss' },
  exterior: { paint: { color: '#9c5b43', sheen: 'flat' }, tile: { ...WALL_TILE_PRESETS.find((t) => t.name === 'Chicago common brick'), height: 9999 } },
};

export function newDesign(name = 'Design 1') {
  return {
    name,
    defaults: JSON.parse(JSON.stringify(DEFAULTS)),
    rooms: {},      // roomId -> { wall?, floor?, ceiling? }
    sides: {},      // wall-side key -> wall finish override (accent walls etc.)
    furniture: [],
    prices: {},     // estimate line -> unit price
  };
}

export const sideKey = (wallId, side, roomId) => `${wallId}|${side > 0 ? 'L' : 'R'}|${roomId || 'ext'}`;

export function wallFinish(design, key, roomId) {
  if (design.sides[key]) return design.sides[key];
  if (!roomId) return design.defaults.exterior;
  return design.rooms[roomId]?.wall || design.defaults.wall;
}
export function floorFinish(design, roomId) {
  return design.rooms[roomId]?.floor || design.defaults.floor;
}
export function ceilingFinish(design, roomId) {
  return design.rooms[roomId]?.ceiling || design.defaults.ceiling;
}
export function roomEntry(design, roomId) {
  if (!design.rooms[roomId]) design.rooms[roomId] = {};
  return design.rooms[roomId];
}

export const clone = (o) => JSON.parse(JSON.stringify(o));

export function finishLabel(f) {
  if (!f) return '—';
  if (f.name) return f.name;
  if (f.type === 'tile') return `Tile ${f.tileW}×${f.tileH} ${f.pattern || 'grid'}`;
  if (f.type === 'hardwood') return `Hardwood ${f.plankWidth}" ${f.pattern || ''}`.trim();
  return f.type || 'Paint';
}
