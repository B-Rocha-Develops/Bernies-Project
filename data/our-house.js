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
// Ceilings: 8'0" main floor; den slopes 8'2" → 6'8" (north); basement 7'0" with
// the duct soffit at 6'3"; upstairs 8'1" max, attic room 3'0" knee walls to 6'0".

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
            { type: 'opening', center: 142.2, width: 54, height: 84, label: 'Kitchen → den' },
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
        { id: 'back', name: 'Den', points: [[0, 0], [XE, 0], [XE, 119.2], [56, 119.2], [56, 89.6], [0, 89.6]],
          ceiling: { type: 'shed', high: "8'2\"", low: "6'8\"", lowSide: 'north' } },
        { id: 'closet2', name: 'Bedroom 2 Closet', points: [[0, 89.6], [56, 89.6], [56, 119.2], [0, 119.2]] },
        { id: 'bed2', name: 'Bedroom 2', points: [[0, 119.2], [101.2, 119.2], [101.2, 238.5], [0, 238.5]] },
        { id: 'bath', name: 'Bathroom', points: [[0, 238.5], [101.2, 238.5], [101.2, 293.3], [0, 293.3]] },
        { id: 'kitchen', name: 'Kitchen', points: [[101.2, 119.2], [XE, 119.2], [XE, 293.3], [101.2, 293.3]] },
        { id: 'bed1', name: 'Bedroom 1', points: [[0, 293.3], [113, 293.3], [113, 446.4], [0, 446.4]] },
        { id: 'closet1', name: 'Bedroom 1 Closet', points: [[72.2, 446.4], [113, 446.4], [113, 491.7], [72.2, 491.7]] },
        { id: 'dining', name: 'Dining', points: [[113, 293.3], [XE, 293.3], [XE, 442.3], [113, 442.3]] },
        { id: 'living', name: 'Living Room', points: [[113, 442.3], [XE, 442.3], [XE, YS], [204, 621.4], [154.3, 621.4], [121.4, YS], [121.4, 491.7], [113, 491.7]] },
        { id: 'foyer', name: 'Foyer & Stairs', points: [[0, 446.4], [72.2, 446.4], [72.2, 491.7], [121.4, 491.7], [121.4, YS], [0, YS]] },
      ],
    },

    // ======================= BASEMENT =======================
    // Same foundation as the main house (not under the den). Scan anchored to the main floor's
    // exterior walls; checks: 10'3" south wall ✓, 8'7" ✓, 9'4" (used), 7'0" ≈.
    {
      id: 'basement', name: 'Basement', elevation: -94, height: 84,
      walls: [
        { id: 'b-north', from: [0, 119.2], to: [XE, 119.2], exterior: true,
          openings: [{ type: 'door', center: 163.2, width: 34, height: 78, swing: 'L', label: 'Basement door' }] },
        { id: 'b-east', from: [XE, 119.2], to: [XE, YS], exterior: true,
          openings: [
            { type: 'window', center: 218.2, width: 32, height: 22, sill: 56 },
            { type: 'window', center: 389, width: 34, height: 22, sill: 56 },
          ] },
        { id: 'b-bay-e', from: [XE, YS], to: [208.6, 620.2], exterior: true },
        { id: 'b-bay-s', from: [208.6, 620.2], to: [162.7, 620.2], exterior: true, openings: [{ type: 'window', width: 27, height: 22, sill: 56 }] },
        { id: 'b-bay-w', from: [162.7, 620.2], to: [129, YS], exterior: true },
        { id: 'b-south', from: [0, YS], to: [129, YS], exterior: true },
        { id: 'b-west', from: [0, 119.2], to: [0, YS], exterior: true },
        // bathroom + mechanical closet block
        { id: 'b-cx-n', from: [0, 229.8], to: [121.5, 229.8], thickness: 5 },
        { id: 'b-cx-e', from: [121.5, 229.8], to: [121.5, 326.5], thickness: 5,
          openings: [
            { type: 'door', center: 30, width: 34, leaf: false, label: 'Bifold' },
            { type: 'door', center: 70, width: 34, leaf: false, label: 'Bifold' },
          ] },
        { id: 'b-cx-s', from: [62, 326.5], to: [121.5, 326.5], thickness: 5 },
        { id: 'b-cx-v1', from: [92, 229.8], to: [92, 279.8], thickness: 5 },
        { id: 'b-cx-h', from: [62, 279.8], to: [92, 279.8], thickness: 5 },
        { id: 'b-bath-e', from: [62, 279.8], to: [62, 345.3], thickness: 5 },
        { id: 'b-bath-s', from: [0, 345.3], to: [62, 345.3], thickness: 5,
          openings: [{ type: 'door', center: 40, width: 28, swing: 'L', hinge: 'end', label: 'Bathroom' }] },
        // stair enclosure under the foyer stairs
        { id: 'b-stair-n', from: [0, 444.6], to: [40, 444.6], thickness: 5 },
        { id: 'b-stair-e', from: [40, 444.6], to: [40, 563.2], thickness: 5,
          openings: [{ type: 'door', center: 20.5, width: 30, swing: 'R', label: 'Stair door' }] },
        { id: 'b-stair-s', from: [0, 563.2], to: [40, 563.2], thickness: 5 },
      ],
      rooms: [
        { id: 'b-main', name: 'Rec Room / Gym', points: [[0, 119.2], [XE, 119.2], [XE, YS], [208.6, 620.2], [162.7, 620.2], [129, YS], [0, YS], [0, 563.2], [40, 563.2], [40, 444.6], [0, 444.6], [0, 345.3], [62, 345.3], [62, 326.5], [121.5, 326.5], [121.5, 229.8], [0, 229.8]] },
        { id: 'b-bath', name: 'Basement Bath', points: [[0, 229.8], [92, 229.8], [92, 279.8], [62, 279.8], [62, 345.3], [0, 345.3]] },
        { id: 'b-mech', name: 'Utility Closet', points: [[92, 229.8], [121.5, 229.8], [121.5, 326.5], [62, 326.5], [62, 279.8], [92, 279.8]] },
        { id: 'b-stairs', name: 'Basement Stairs', points: [[0, 444.6], [40, 444.6], [40, 563.2], [0, 563.2]] },
      ],
    },
    // ======================= UPPER (½ story) =======================
    // E–W from the scan (matches the main floor's 241" width); N–S set by the tape:
    // attic 13'7", middle bedroom 12'0", primary 11'11". Checks: 13'2" ✓, 9'10" ✓, 10' ✓, 9'2" ✓, 4'10" ✓, 5'9" ✓.
    {
      id: 'upper', name: 'Upper Floor', elevation: 106, height: 97,
      walls: [
        // attic room (knee walls 3'0", peak 6'0")
        { id: 'u-attic-n', from: [61.5, 113.9], to: [179, 113.9], exterior: true,
          openings: [{ type: 'window', center: 58.7, width: 26, height: 36, sill: 18 }] },
        { id: 'u-attic-e', from: [179, 113.9], to: [179, 286.4], exterior: true },
        { id: 'u-attic-w', from: [61.5, 113.9], to: [61.5, 286.4], exterior: true },
        { id: 'u-north-w', from: [0, 286.4], to: [61.5, 286.4], exterior: true },
        { id: 'u-attic-s', from: [61.5, 286.4], to: [179, 286.4], thickness: 5,
          openings: [{ type: 'opening', center: 78.5, width: 30, height: 64, label: 'Arch to attic room' }] },
        { id: 'u-north-e', from: [179, 286.4], to: [XE, 286.4], exterior: true,
          openings: [{ type: 'window', center: 38.7, width: 28, height: 40, sill: 30 }] },
        { id: 'u-east', from: [XE, 286.4], to: [XE, YS], exterior: true },
        { id: 'u-south', from: [0, YS], to: [XE, YS], exterior: true,
          openings: [{ type: 'window', center: 122.8, width: 60, height: 54, sill: 26, label: 'Primary bedroom' }] },
        { id: 'u-west', from: [0, 286.4], to: [0, YS], exterior: true,
          openings: [{ type: 'window', center: 97.8, width: 24, height: 30, sill: 44, label: 'Bath' }] },
        // interior
        { id: 'u-closet-w', from: [80.6, 286.4], to: [80.6, 357.7], thickness: 5 },
        { id: 'u-closet-s', from: [80.6, 357.7], to: [116.5, 357.7], thickness: 5 },
        { id: 'u-mid', from: [116.5, 286.4], to: [116.5, 485.5], thickness: 5,
          openings: [
            { type: 'door', center: 16.5, width: 24, swing: 'R', label: 'Closet' },
            { type: 'door', center: 127.5, width: 30, swing: 'R', hinge: 'end', label: 'Bedroom 3' },
            { type: 'door', center: 176, width: 30, swing: 'R', label: 'Primary bedroom' },
          ] },
        { id: 'u-bed3-s', from: [116.5, 437.4], to: [XE, 437.4], thickness: 5 },
        { id: 'u-bath-s', from: [73.8, 393.6], to: [116.5, 393.6], thickness: 5,
          openings: [{ type: 'door', center: 21.3, width: 28, swing: 'R', label: 'Bath' }] },
        { id: 'u-alcove-e', from: [73.8, 393.6], to: [73.8, 440.3], thickness: 5 },
        { id: 'u-alcove-s', from: [12, 440.3], to: [73.8, 440.3], thickness: 5 },
        { id: 'u-alcove-w', from: [12, 403.5], to: [12, 440.3], thickness: 5 },
        { id: 'u-bath-jog', from: [0, 403.5], to: [12, 403.5], thickness: 5 },
        { id: 'u-hall-s', from: [73.8, 485.5], to: [116.5, 485.5], thickness: 5 },
        { id: 'u-wic-e', from: [73.8, 485.5], to: [73.8, YS], thickness: 5,
          openings: [{ type: 'door', center: 64.1, width: 28, swing: 'R', label: 'Walk-in closet' }] },
        { id: 'u-wic-n', from: [0, 527.4], to: [73.8, 527.4], thickness: 5 },
      ],
      rooms: [
        { id: 'u-attic', name: 'Attic Room', points: [[61.5, 113.9], [179, 113.9], [179, 286.4], [61.5, 286.4]],
          ceiling: { type: 'gable', ridge: 'ns', low: "3'0\"", high: "6'0\"", flat: 30 } },
        { id: 'u-bath', name: 'Upstairs Bath', points: [[0, 286.4], [80.6, 286.4], [80.6, 357.7], [116.5, 357.7], [116.5, 393.6], [73.8, 393.6], [73.8, 440.3], [12, 440.3], [12, 403.5], [0, 403.5]] },
        { id: 'u-closet3', name: 'Bedroom 3 Closet', points: [[80.6, 286.4], [116.5, 286.4], [116.5, 357.7], [80.6, 357.7]] },
        { id: 'u-bed3', name: 'Bedroom 3', points: [[116.5, 286.4], [XE, 286.4], [XE, 437.4], [116.5, 437.4]] },
        { id: 'u-landing', name: 'Landing & Stairwell', points: [[73.8, 393.6], [116.5, 393.6], [116.5, 485.5], [73.8, 485.5], [73.8, 527.4], [0, 527.4], [0, 440.3], [73.8, 440.3]] },
        { id: 'u-wic', name: 'Walk-in Closet', points: [[0, 527.4], [73.8, 527.4], [73.8, YS], [0, YS]] },
        { id: 'u-primary', name: 'Primary Bedroom', points: [[116.5, 437.4], [XE, 437.4], [XE, YS], [73.8, YS], [73.8, 485.5], [116.5, 485.5]] },
      ],
    },
  ],
};

// ---------- "As listed" design: finishes as they appear in the listing photos ----------
// Colors are matched by eye to (edited) listing photos — approximate.
const LVP = { name: 'Gray weathered LVP (as listed)', type: 'hardwood', color: '#9d978f', plankWidth: 7, minLength: 36, maxLength: 60, variation: 0.9, rotation: 90, finish: 'matte' };
const CARPET = { name: 'Charcoal speckled carpet (as listed)', type: 'carpet', color: '#56585c', colors: ['#56585c', '#7c7e81', '#3a3b3e', '#9b9b9b'] };
const CEMENT_TILE = { name: 'Patterned cement-look tile (as listed)', type: 'tile', pattern: 'grid', tileW: 8, tileH: 8, grout: 0.0625, groutColor: '#cfcfcc', colors: ['#d7d9d9'], surface: 'encaustic', ink: '#8b959b', variation: 0.3, finish: 'matte' };
const CONCRETE = { name: 'Painted concrete (as listed)', type: 'concrete', color: '#b9bcbd', amp: 0.06 };
const ONYX = { name: 'Blue onyx porcelain (as listed)', type: 'tile', pattern: 'offset', offset: 0.5, tileW: 48, tileH: 24, grout: 0.0625, groutColor: '#93a3aa', colors: ['#8ea3ad', '#9bb0b9', '#86a0ac'], surface: 'marble', veins: ['#a9693d', '#efe6d4', '#5c707b', '#c08a55'], variation: 0.4, height: 9999 };
const BACKSPLASH = { name: 'Hex mosaic backsplash (as listed)', type: 'tile', pattern: 'hex', tileW: 1, grout: 0.0625, groutColor: '#d8d8d5', colors: ['#efefec', '#8f979c'], rings: true, height: 54 };
const WAVE = { name: 'White wave wall tile (as listed)', type: 'tile', pattern: 'offset', offset: 0.5, tileW: 24, tileH: 12, grout: 0.0625, groutColor: '#e6e6e3', colors: ['#f3f2ee'], surface: 'wave', variation: 0.1, height: 84 };
const GRAY = { color: '#c9c7c2', sheen: 'eggshell' };
const WHITE = { color: '#f1f0ec', sheen: 'eggshell' };

let n = 0;
const F = (type, x, y, rot = 0, extra = {}) => ({ id: `h${++n}`, type, level: 'main', x, y, rot, ...extra });
const CAB = '#5b4f47';

export const OUR_DESIGN_PATCH = {
  defaults: { wall: { paint: GRAY }, floor: LVP },
  rooms: {
    back: { wall: { paint: WHITE } },
    bath: { floor: CEMENT_TILE },
    // basement
    'b-main': { floor: CONCRETE, wall: { paint: WHITE } },
    'b-bath': { floor: CEMENT_TILE, wall: { paint: WHITE } },
    'b-mech': { floor: CONCRETE, wall: { paint: WHITE } },
    'b-stairs': { floor: CONCRETE, wall: { paint: WHITE } },
    // upper
    'u-attic': { wall: { paint: WHITE } },
    'u-bath': { floor: CEMENT_TILE },
    'u-closet3': { floor: CARPET },
    'u-bed3': { floor: CARPET },
    'u-wic': { floor: CARPET },
    'u-primary': { floor: CARPET },
  },
  sides: {
    'm-west|R|foyer': { paint: GRAY, tile: ONYX },          // onyx tile wall behind the stairs
    'm-east|L|kitchen': { paint: GRAY, tile: BACKSPLASH },  // sink wall backsplash
    // upstairs tub alcove
    'u-alcove-w|R|u-bath': { paint: GRAY, tile: WAVE },
    'u-alcove-s|R|u-bath': { paint: GRAY, tile: WAVE },
    'u-alcove-e|L|u-bath': { paint: GRAY, tile: WAVE },
  },
  furniture: [
    // ---- main floor: kitchen run on the east wall, north → south (from the listing photos)
    F('base-cabinet', 223.2, 130.2, -90, { w: 15, color: CAB }),
    F('range', 222.2, 152.7, -90, { color: '#9da1a5' }),
    F('base-cabinet', 223.2, 182.7, -90, { w: 30, color: CAB }),
    F('base-cabinet', 223.2, 215.7, -90, { w: 36, color: CAB, name: 'Sink base' }),
    F('base-cabinet', 223.2, 245.7, -90, { w: 24, color: '#a9adb0', name: 'Dishwasher' }),
    F('fridge', 220.2, 273.7, -90, { w: 32, color: '#a9adb0' }),
    F('upper-cabinet', 229.2, 160.2, -90, { w: 75, h: 36, elev: 54, color: CAB }),
    F('upper-cabinet', 229.2, 273.7, -90, { w: 32, h: 18, elev: 72, color: CAB }),
    F('base-cabinet', 131.7, 280.8, 180, { w: 54, d: 18, color: CAB, name: 'Bar cabinet' }),
    // foyer stairs (lower flight; turns clockwise toward the upstairs landing) + wood-slat column
    F('stairs', 25.7, 520.3, 0, { w: 36.8, d: 66.2, h: 48, color: '#8f8a83', name: 'Stairs (lower flight)' }),
    F('block', 232.7, 442.3, -90, { w: 15, d: 5, h: 96, color: '#5a3d2b', name: 'Wood slat column' }),
    // ---- upstairs bath (positions from the scan)
    F('vanity', 16.5, 326.7, 90, { level: 'upper', w: 72, d: 21, color: '#2f2f31', name: 'Double vanity' }),
    F('toilet', 63, 303, 0, { level: 'upper' }),
    F('tub', 42.9, 422, 0, { level: 'upper', w: 56, d: 30 }),
    // ---- basement: stairs, beam/duct soffit and posts (positions approximate — drag to correct)
    F('stairs', 20, 504, 180, { level: 'basement', w: 32, d: 108, h: 94, color: '#b9bcbd', name: 'Basement stairs' }),
    F('block', 150, 290, 0, { level: 'basement', w: 18, d: 300, h: 9, elev: 75, color: '#f1f0ec', name: 'Duct soffit (approx.)' }),
    F('block', 150, 200, 0, { level: 'basement', w: 5, d: 5, h: 75, color: '#f1f0ec', name: 'Post (approx.)' }),
    F('block', 150, 300, 0, { level: 'basement', w: 5, d: 5, h: 75, color: '#f1f0ec', name: 'Post (approx.)' }),
    F('block', 150, 400, 0, { level: 'basement', w: 5, d: 5, h: 75, color: '#f1f0ec', name: 'Post (approx.)' }),
    F('block', 150, 500, 0, { level: 'basement', w: 5, d: 5, h: 84, color: '#f1f0ec', name: 'Post (approx.)' }),
  ],
};
