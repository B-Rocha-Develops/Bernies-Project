# House file format (`house.json`)

The house is plain JSON, editable in the app (**Project → Edit house**) or as
a file. Everything that's *about the building* lives here; everything that's
*a design choice* (paint, floors, tile, furniture) lives in designs, so you can
change measurements without losing your schemes.

## Units and coordinates

- Lengths are **inches** as numbers, or strings: `"12'6\""`, `"12' 6 1/2\""`,
  `"150in"`, `"12.5ft"`, `"30cm"`.
- Plan coordinates `[x, y]`: **x** runs left → right across the front of the
  house, **y** runs front → back (down the page in plan view). Pick one
  corner as `[0, 0]` — usually the outside front-left corner.
- **Walls are drawn along their centerlines.** A room measured 14'0" inside
  between two walls 4½" thick spans 14'0" + 2¼" + 2¼" = 14'4½" centerline to
  centerline.

## Structure

```jsonc
{
  "name": "Our House",
  "defaults": { "exteriorWallThickness": 12, "interiorWallThickness": 4.5 },
  "levels": [
    {
      "id": "main",              // unique id
      "name": "Main Floor",
      "elevation": 0,            // height of this floor above the main floor (basement is negative)
      "height": 96,              // default wall/ceiling height for this level
      "walls": [ /* ... */ ],
      "rooms": [ /* ... */ ]
    }
  ]
}
```

### Walls

```jsonc
{
  "id": "m-front",             // unique; used to remember accent-wall colors
  "from": [0, 0], "to": [288, 0],
  "exterior": true,            // outside face gets the exterior finish; uses exteriorWallThickness
  "thickness": 12,             // optional override
  "height": 96,                // optional override (defaults to level height)
  "openings": [
    { "type": "window", "offset": 30, "width": 48, "height": 54, "sill": 28 },
    { "type": "door", "offset": "9'4\"", "width": 36, "height": 80, "swing": "L", "hinge": "end" },
    { "type": "opening", "center": 150, "width": 60, "height": 84 }
  ]
}
```

- `offset` = distance from the wall's **`from`** end to the near edge of the
  opening. Or give `center` instead.
- `type`: `door` (draws a door leaf, open 90°), `window` (glass + frame;
  needs `sill`), `opening` (cased opening, no door). `"leaf": false` hides a
  door leaf.
- `swing`: which side of the wall the door opens into. Looking from `from`
  toward `to`, `"L"` is the left side, `"R"` the right.
- `hinge`: `"start"` (hinges at the edge nearer `from`) or `"end"`.
- A long wall can border several rooms on each side — paint is split
  automatically where rooms change. Walls that meet should share endpoints
  (or end on the other wall's centerline for T-junctions).

### Rooms

```jsonc
{ "id": "living", "name": "Living Room", "points": [[0,0],[168,0],[168,180],[0,180]], "ceiling": 96 }
```

- `points`: the room outline on wall centerlines, in order (either direction).
  Any polygon works (L-shapes, angled walls).
- `ceiling`: optional ceiling height (defaults to the level height), or a sloped ceiling:
  - **Shed** (one slope), e.g. a den that drops toward the back wall:
    `{ "type": "shed", "high": "8'2\"", "low": "6'8\"", "lowSide": "north" }`
  - **Gable** (Cape Cod knee walls), sloping down to two walls with an optional flat strip in the middle:
    `{ "type": "gable", "ridge": "ns", "low": "3'0\"", "high": "6'0\"", "flat": 30 }`
    — `ridge` is the direction the peak runs (`"ns"` or `"ew"`), `low` is the knee-wall height,
    `high` the flat/peak height, `flat` the width of the flat part.
  Walls automatically follow the slope, and the paint estimate uses the real sloped areas.
- If rooms overlap, the smaller one wins (handy for a closet inside a bedroom).

## Designs (stored separately, for reference)

Designs are saved in the browser and in exported project files. Room finishes
are keyed by room `id` and accent walls by `wallId|L/R|roomId`, so **keep ids
stable** when you correct measurements and your schemes will carry over.

## Current limitations

- Dormers (a sloped ceiling interrupted by a box-shaped bump-out) aren't modelled yet.
- No roof or exterior landscaping.
