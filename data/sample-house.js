// SAMPLE house — a generic 1½-story Chicago Cape Cod used as a placeholder
// until real measurements replace it. See docs/MEASURING.md and docs/HOUSE_FORMAT.md.
//
// Coordinates are WALL CENTERLINES in inches (or strings like "14'"),
// x → right (left side of house to right side), y → down the page (front to back).

export const SAMPLE_HOUSE = {
  name: 'Sample Cape Cod (placeholder)',
  defaults: { exteriorWallThickness: 10, interiorWallThickness: 4.5 },
  levels: [
    {
      id: 'basement', name: 'Basement', elevation: -92, height: 84,
      walls: [
        { id: 'b-front', from: [0, 0], to: [288, 0], exterior: true, thickness: 12,
          openings: [{ type: 'window', offset: 60, width: 30, height: 16, sill: 62 }, { type: 'window', offset: 200, width: 30, height: 16, sill: 62 }] },
        { id: 'b-right', from: [288, 0], to: [288, 432], exterior: true, thickness: 12,
          openings: [{ type: 'window', offset: 150, width: 30, height: 16, sill: 62 }] },
        { id: 'b-back', from: [288, 432], to: [0, 432], exterior: true, thickness: 12 },
        { id: 'b-left', from: [0, 432], to: [0, 0], exterior: true, thickness: 12,
          openings: [{ type: 'window', offset: 200, width: 30, height: 16, sill: 62 }] },
        { id: 'b-util-n', from: [192, 288], to: [288, 288] },
        { id: 'b-util-w', from: [192, 288], to: [192, 432],
          openings: [{ type: 'door', offset: 20, width: 30, swing: 'L' }] },
      ],
      rooms: [
        { id: 'gym', name: 'Home Gym', points: [[0, 0], [288, 0], [288, 288], [192, 288], [192, 432], [0, 432]] },
        { id: 'utility', name: 'Laundry / Utility', points: [[192, 288], [288, 288], [288, 432], [192, 432]] },
      ],
    },
    {
      id: 'main', name: 'Main Floor', elevation: 0, height: 96,
      walls: [
        { id: 'm-front', from: [0, 0], to: [288, 0], exterior: true,
          openings: [
            { type: 'window', offset: 30, width: 48, height: 54, sill: 28 },
            { type: 'door', offset: 112, width: 36, height: 80, swing: 'L', hinge: 'end', label: 'Front door' },
            { type: 'window', offset: 202, width: 36, height: 54, sill: 28 },
          ] },
        { id: 'm-right', from: [288, 0], to: [288, 432], exterior: true,
          openings: [
            { type: 'window', offset: 50, width: 32, height: 54, sill: 28 },
            { type: 'window', offset: 155, width: 24, height: 30, sill: 52 },
            { type: 'window', offset: 250, width: 32, height: 54, sill: 28 },
            { type: 'door', offset: 352, width: 34, swing: 'L', label: 'Side door' },
          ] },
        { id: 'm-back', from: [288, 432], to: [0, 432], exterior: true,
          openings: [{ type: 'window', offset: 186, width: 42, height: 40, sill: 42 }] },
        { id: 'm-left', from: [0, 432], to: [0, 0], exterior: true,
          openings: [
            { type: 'window', offset: 40, width: 32, height: 44, sill: 38 },
            { type: 'window', offset: 168, width: 48, height: 54, sill: 28 },
            { type: 'window', offset: 320, width: 48, height: 54, sill: 28 },
          ] },
        // one long interior "spine" wall — room changes along it are detected automatically
        { id: 'm-spine', from: [168, 0], to: [168, 432],
          openings: [
            { type: 'door', offset: 96, width: 30, swing: 'R', hinge: 'end' },
            { type: 'door', offset: 150, width: 28, swing: 'R' },
            { type: 'door', offset: 292, width: 30, swing: 'R', hinge: 'end' },
            { type: 'opening', offset: 370, width: 40 },
          ] },
        { id: 'm-living-dining', from: [0, 180], to: [168, 180], openings: [{ type: 'opening', offset: 34, width: 100, height: 84 }] },
        { id: 'm-dining-kitchen', from: [0, 300], to: [168, 300], openings: [{ type: 'opening', offset: 66, width: 36 }] },
        { id: 'm-bed1-bath', from: [168, 132], to: [288, 132] },
        { id: 'm-bath-bed2', from: [168, 204], to: [288, 204] },
        { id: 'm-bed2-hall', from: [168, 336], to: [288, 336] },
      ],
      rooms: [
        { id: 'living', name: 'Living Room', points: [[0, 0], [168, 0], [168, 180], [0, 180]] },
        { id: 'dining', name: 'Dining Room', points: [[0, 180], [168, 180], [168, 300], [0, 300]] },
        { id: 'kitchen', name: 'Kitchen', points: [[0, 300], [168, 300], [168, 432], [0, 432]] },
        { id: 'bed1', name: 'Bedroom', points: [[168, 0], [288, 0], [288, 132], [168, 132]] },
        { id: 'bath', name: 'Bathroom', points: [[168, 132], [288, 132], [288, 204], [168, 204]] },
        { id: 'music', name: 'Music Room', points: [[168, 204], [288, 204], [288, 336], [168, 336]] },
        { id: 'hall', name: 'Back Hall / Stairs', points: [[168, 336], [288, 336], [288, 432], [168, 432]] },
      ],
    },
    {
      id: 'upper', name: 'Upper (½ story)', elevation: 106, height: 90,
      walls: [
        { id: 'u-front', from: [36, 0], to: [252, 0], exterior: true, openings: [{ type: 'window', offset: 90, width: 36, height: 48, sill: 30 }] },
        { id: 'u-right', from: [252, 0], to: [252, 432], exterior: true },
        { id: 'u-back', from: [252, 432], to: [36, 432], exterior: true, openings: [{ type: 'window', offset: 90, width: 36, height: 48, sill: 30 }] },
        { id: 'u-left', from: [36, 432], to: [36, 0], exterior: true },
        { id: 'u-front-landing', from: [36, 200], to: [252, 200], openings: [{ type: 'door', offset: 150, width: 30, swing: 'R' }] },
        { id: 'u-landing-back', from: [36, 260], to: [252, 260], openings: [{ type: 'door', offset: 150, width: 30, swing: 'L' }] },
      ],
      rooms: [
        { id: 'bed3', name: 'Front Bedroom', points: [[36, 0], [252, 0], [252, 200], [36, 200]] },
        { id: 'landing', name: 'Landing', points: [[36, 200], [252, 200], [252, 260], [36, 260]] },
        { id: 'bed4', name: 'Back Bedroom', points: [[36, 260], [252, 260], [252, 432], [36, 432]] },
      ],
    },
  ],
};

let n = 0;
const F = (type, level, x, y, rot = 0, extra = {}) => ({ id: `s${++n}`, type, level, x, y, rot, ...extra });

export const SAMPLE_DESIGN_PATCH = {
  rooms: {
    kitchen: { floor: { name: 'B&W checker 12"', type: 'tile', pattern: 'checker', tileW: 12, tileH: 12, grout: 0.0625, groutColor: '#9a9a9a', colors: ['#f1f0ec', '#1f1f1f'] },
      wall: { paint: { color: '#b4bba2', sheen: 'satin' } } },
    bath: { floor: { name: 'Marble herringbone 3×12', type: 'tile', pattern: 'herringbone', tileW: 3, tileH: 12, grout: 0.0625, groutColor: '#d9d9d6', colors: ['#ecebe7', '#e2e1dc', '#f3f2ee'] },
      wall: { paint: { color: '#cfdde3', sheen: 'satin' }, tile: { name: 'White subway 3×6', type: 'tile', pattern: 'offset', offset: 0.5, tileW: 6, tileH: 3, grout: 0.0625, groutColor: '#d8d6d1', colors: ['#f4f3ef'], height: 48 } } },
    gym: { floor: { name: 'Rubber gym floor', type: 'carpet', color: '#2b2b2c' }, wall: { paint: { color: '#b8bcbf', sheen: 'eggshell' } } },
    utility: { floor: { name: 'Sealed concrete', type: 'concrete', color: '#9a9893' } },
    music: { wall: { paint: { color: '#3d5245', sheen: 'eggshell' } } },
    bed1: { floor: { name: 'Carpet – oatmeal', type: 'carpet', color: '#c2b6a2' } },
  },
  sides: {
    // accent wall: living room side of the long spine wall
    'm-spine|L|living': { paint: { color: '#2f3d52', sheen: 'eggshell' } },
  },
  furniture: [
    F('sofa', 'main', 24, 50, 90), F('coffee-table', 'main', 72, 50, 90), F('rug-5x8', 'main', 76, 50, 90),
    F('tv-stand', 'main', 153, 50, -90), F('tv', 'main', 157, 50, -90), F('armchair', 'main', 115, 150, 200),
    F('record-shelf', 'main', 16, 155, 90), F('floor-lamp', 'main', 14, 106),
    F('dining-table', 'main', 84, 240), F('dining-chair', 'main', 66, 213), F('dining-chair', 'main', 102, 213),
    F('dining-chair', 'main', 66, 267, 180), F('dining-chair', 'main', 102, 267, 180),
    F('fridge', 'main', 22, 412, 180), F('base-cabinet', 'main', 58, 415, 180), F('base-cabinet', 'main', 94, 415, 180),
    F('range', 'main', 127, 414, 180), F('base-cabinet', 'main', 154, 415, 180, { w: 24 }),
    F('upper-cabinet', 'main', 22, 422, 180, { elev: 72, h: 12 }), F('upper-cabinet', 'main', 154, 421, 180, { w: 24 }),
    F('bed-queen', 'main', 240, 66, -90), F('nightstand', 'main', 275, 21, -90), F('nightstand', 'main', 275, 111, -90),
    F('dresser', 'main', 180, 40, 90),
    F('toilet', 'main', 268, 190, 180), F('vanity', 'main', 190, 190, 180), F('tub', 'main', 252, 152, 0, { w: 60 }),
    F('drums', 'main', 240, 290, 200), F('keyboard', 'main', 180, 245, 90), F('amp', 'main', 272, 222, -60),
    F('stairs', 'main', 226, 410, 90, { w: 36, d: 108, h: 106 }),
    F('power-rack', 'basement', 46, 46), F('weight-bench', 'basement', 46, 140, 90), F('rug-8x10', 'basement', 120, 80, 0, { color: '#202022' }),
    F('washer', 'basement', 220, 412, 180), F('dryer', 'basement', 250, 412, 180),
    F('bed-full', 'upper', 144, 60), F('dresser', 'upper', 144, 345, 180), F('desk', 'upper', 90, 410, 180),
  ],
};
