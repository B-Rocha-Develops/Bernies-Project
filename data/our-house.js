// OUR HOUSE — main floor, from the Mappedin Scan floor plan + hand tape measurements.
//
// How this was made: the scan printout photo was perspective-corrected, wall
// positions were measured off it, and the scale (2.72 px/in) was calibrated on
// the long tape measurements (19'0", 13'6", 11'8", 11'2" all agree within ~2%).
// Where the tape and the scan disagreed, the tape won (back room east-west depth).
//
// Plan orientation: NORTH IS UP. x → east, y → south. The front of the house
// (bay window) faces SOUTH. Coordinates are wall centerlines in inches.
// Exterior walls are brick, ~12" thick; interior walls ~7" (sketch notes 6.5"–8").
//
// Still to confirm (see the questions in the chat): ceiling heights, window
// sizes/sills, door swings, the back-room ceiling slope, basement & upper floor.

const XE = 241.2;   // east wall centerline
const YS = 589.9;   // south wall centerline (foyer)

export const OUR_HOUSE = {
  name: 'Our House',
  front: 'south',
  defaults: { exteriorWallThickness: 12, interiorWallThickness: 7 },
  levels: [
    {
      id: 'main', name: 'Main Floor', elevation: 0, height: 96,
      walls: [
        // ---------- exterior ----------
        { id: 'm-north', from: [0, 0], to: [XE, 0], exterior: true,
          openings: [
            { type: 'window', center: 54.6, width: 32, height: 40, sill: 36 },
            { type: 'window', center: 96.1, width: 32, height: 40, sill: 36 },
            { type: 'window', center: 144.8, width: 32, height: 40, sill: 36 },
            { type: 'door', center: 213.5, width: 34, height: 80, swing: 'L', hinge: 'end', label: 'Back door (glass)' },
          ] },
        { id: 'm-east', from: [XE, 0], to: [XE, YS], exterior: true,
          openings: [
            { type: 'window', center: 217, width: 36, height: 30, sill: 44, label: 'Kitchen sink' },
            // dining window group (3 units) — split evenly over the scanned window band
            { type: 'window', center: 327.6, width: 35, height: 58, sill: 28 },
            { type: 'window', center: 368.7, width: 35, height: 58, sill: 28 },
            { type: 'window', center: 409.8, width: 35, height: 58, sill: 28 },
          ] },
        // bay window (living room, front of house)
        { id: 'm-bay-e', from: [XE, YS], to: [204, 621.4], exterior: true, openings: [{ type: 'window', width: 28, height: 58, sill: 24 }] },
        { id: 'm-bay-s', from: [204, 621.4], to: [154.3, 621.4], exterior: true, openings: [{ type: 'window', width: 32, height: 58, sill: 24 }] },
        { id: 'm-bay-w', from: [154.3, 621.4], to: [121.4, YS], exterior: true, openings: [{ type: 'window', width: 28, height: 58, sill: 24 }] },
        { id: 'm-south', from: [0, YS], to: [121.4, YS], exterior: true,
          openings: [{ type: 'door', center: 58.75, width: 36, height: 80, swing: 'R', hinge: 'end', label: 'Front door' }] },
        { id: 'm-west', from: [0, 0], to: [0, YS], exterior: true,
          openings: [
            { type: 'window', center: 208.6, width: 30, height: 54, sill: 30 },  // bedroom 2
            { type: 'window', center: 369, width: 30, height: 54, sill: 30 },    // bedroom 1
          ] },

        // ---------- interior ----------
        // kitchen | back room, bedroom 2 | its closet
        { id: 'm-back', from: [0, 119.2], to: [XE, 119.2],
          openings: [
            { type: 'door', offset: 14, width: 28, swing: 'L', label: 'Closet' },
            { type: 'opening', center: 142.2, width: 54, height: 84, label: 'Kitchen → back room' },
          ] },
        { id: 'm-closet2-e', from: [56, 89.6], to: [56, 119.2] },
        { id: 'm-closet2-n', from: [0, 89.6], to: [56, 89.6] },
        // bedroom 2 / bath | kitchen
        { id: 'm-kitchen-w', from: [101.2, 119.2], to: [101.2, 293.3],
          openings: [
            { type: 'door', center: 30.2, width: 32, swing: 'L', hinge: 'start', label: 'Bedroom 2' },
            { type: 'door', center: 141.6, width: 28, swing: 'L', hinge: 'end', label: 'Bathroom' },
          ] },
        { id: 'm-bed2-bath', from: [0, 238.5], to: [101.2, 238.5] },
        // bath / bedroom 1 | dining / kitchen
        { id: 'm-mid', from: [0, 293.3], to: [XE, 293.3],
          openings: [{ type: 'opening', offset: 158.7, width: 46, height: 84, label: 'Dining → kitchen' }] },
        // bedroom 1 | dining/living
        { id: 'm-bed1-e', from: [113, 293.3], to: [113, 491.7],
          openings: [{ type: 'door', center: 63.1, width: 32, swing: 'L', hinge: 'start', label: 'Bedroom 1' }] },
        // bedroom 1 | foyer + closet
        { id: 'm-bed1-s', from: [0, 446.4], to: [113, 446.4],
          openings: [{ type: 'door', center: 92.6, width: 28, swing: 'R', label: 'Closet' }] },
        { id: 'm-closet1-w', from: [72.2, 446.4], to: [72.2, 491.7] },
        { id: 'm-closet1-s', from: [72.2, 491.7], to: [113, 491.7] },
        // short wall between foyer and living room (beside the front door)
        { id: 'm-foyer-stub', from: [121.4, 549], to: [121.4, YS] },
      ],
      rooms: [
        { id: 'back', name: 'Back Room', points: [[0, 0], [XE, 0], [XE, 119.2], [56, 119.2], [56, 89.6], [0, 89.6]] },
        { id: 'closet2', name: 'Bedroom 2 Closet', points: [[0, 89.6], [56, 89.6], [56, 119.2], [0, 119.2]] },
        { id: 'bed2', name: 'Bedroom 2', points: [[0, 119.2], [101.2, 119.2], [101.2, 238.5], [0, 238.5]] },
        { id: 'bath', name: 'Bathroom', points: [[0, 238.5], [101.2, 238.5], [101.2, 293.3], [0, 293.3]] },
        { id: 'kitchen', name: 'Kitchen', points: [[101.2, 119.2], [XE, 119.2], [XE, 293.3], [101.2, 293.3]] },
        { id: 'bed1', name: 'Bedroom 1', points: [[0, 293.3], [113, 293.3], [113, 446.4], [0, 446.4]] },
        { id: 'closet1', name: 'Bedroom 1 Closet', points: [[72.2, 446.4], [113, 446.4], [113, 491.7], [72.2, 491.7]] },
        { id: 'dining', name: 'Dining', points: [[113, 293.3], [XE, 293.3], [XE, 447.7], [113, 447.7]] },
        { id: 'living', name: 'Living Room', points: [[113, 447.7], [XE, 447.7], [XE, YS], [204, 621.4], [154.3, 621.4], [121.4, YS], [121.4, 491.7], [113, 491.7]] },
        { id: 'foyer', name: 'Foyer & Stairs', points: [[0, 446.4], [72.2, 446.4], [72.2, 491.7], [121.4, 491.7], [121.4, YS], [0, YS]] },
      ],
    },
  ],
};

// ---------- "As listed" design: finishes as they appear in the listing photos ----------
const LVP = { name: 'Gray-wash LVP (as listed)', type: 'hardwood', color: '#a09a92', plankWidth: 7, minLength: 36, maxLength: 72, variation: 0.7, rotation: 90 };
const BATH_TILE = { name: 'Patterned gray tile (approx.)', type: 'tile', pattern: 'grid', tileW: 8, tileH: 8, grout: 0.0625, groutColor: '#c9c9c6', colors: ['#c3c8cb', '#b4bbbf', '#ced2d4'], variation: 0.6, finish: 'matte' };
const ONYX = { name: 'Blue onyx slab tile (approx.)', type: 'tile', pattern: 'offset', offset: 0.5, tileW: 48, tileH: 24, grout: 0.0625, groutColor: '#9aa9b0', colors: ['#8fa4ae', '#9fb2ba', '#7f96a1', '#a8b6bb'], variation: 0.8, height: 9999 };
const BACKSPLASH = { name: 'Mosaic backsplash (hex in reality)', type: 'tile', pattern: 'grid', tileW: 2, tileH: 2, grout: 0.0625, groutColor: '#d9d9d6', colors: ['#ecece9', '#ecece9', '#a2a8ab'], variation: 0.3, height: 54 };
const GRAY = { color: '#cbc8c1', sheen: 'eggshell' };
const WHITE = { color: '#f1f0ec', sheen: 'eggshell' };

let n = 0;
const F = (type, x, y, rot = 0, extra = {}) => ({ id: `h${++n}`, type, level: 'main', x, y, rot, ...extra });
const CAB = '#5b4f47';

export const OUR_DESIGN_PATCH = {
  defaults: { wall: { paint: GRAY }, floor: LVP },
  rooms: {
    back: { wall: { paint: WHITE } },
    bath: { floor: BATH_TILE },
  },
  sides: {
    'm-west|R|foyer': { paint: GRAY, tile: ONYX },          // onyx tile wall behind the stairs
    'm-east|L|kitchen': { paint: GRAY, tile: BACKSPLASH },  // sink wall backsplash
  },
  furniture: [
    // kitchen run on the east wall, north → south (from the listing photos)
    F('base-cabinet', 223.2, 130.2, -90, { w: 15, color: CAB }),
    F('range', 222.2, 152.7, -90, { color: '#9da1a5' }),
    F('base-cabinet', 223.2, 182.7, -90, { w: 30, color: CAB }),
    F('base-cabinet', 223.2, 215.7, -90, { w: 36, color: CAB, name: 'Sink base' }),
    F('base-cabinet', 223.2, 245.7, -90, { w: 24, color: '#a9adb0', name: 'Dishwasher' }),
    F('fridge', 220.2, 273.7, -90, { w: 32, color: '#a9adb0' }),
    F('upper-cabinet', 229.2, 160.2, -90, { w: 75, h: 36, elev: 54, color: CAB }),
    F('upper-cabinet', 229.2, 273.7, -90, { w: 32, h: 18, elev: 72, color: CAB }),
    // bar nook (4'6" × 1'6") against the dining/kitchen wall
    F('base-cabinet', 131.7, 280.8, 180, { w: 54, d: 18, color: CAB, name: 'Bar cabinet' }),
    // foyer stairs (lower flight; approximate) and the wood-slat column by the windows
    F('stairs', 25.7, 520.3, 0, { w: 36.8, d: 66.2, h: 48, name: 'Stairs (lower flight)' }),
    F('block', 232.7, 447.7, -90, { w: 14.3, d: 5, h: 96, color: '#5a3d2b', name: 'Wood slat column' }),
  ],
};
