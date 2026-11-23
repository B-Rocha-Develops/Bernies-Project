# Measuring the house

The app is only as accurate as the measurements behind it. This guide is the
checklist for one measuring session (plan on ~2–3 hours for a 1½-story Cape
Cod with a basement, with a helper). You don't need to convert anything into
coordinates — collect the raw numbers and sketches, and they get turned into
`house.json` (see [HOUSE_FORMAT.md](HOUSE_FORMAT.md)).

## Tools

| Tool | Why |
|---|---|
| **Laser distance measurer** (~$30–60) | Fast, one-person, accurate to ~1/16". Worth it. |
| 25' tape measure | Short runs, openings, wall thickness, heights |
| Graph paper + pencil (or a tablet) | Sketch each floor — *not to scale*, just shape + labels |
| Phone with a compass app | Which way the front of the house faces (for sunlight) |
| A sheet of plain white printer paper | Color reference in photos |

> **Shortcut if you have an iPhone/iPad Pro (LiDAR):** a room-scanning app
> (e.g. Polycam, Magicplan, or any Apple RoomPlan-based app) can capture walls,
> doors and windows in a few minutes per room. Export the floor plan (PDF/DXF/
> USDZ) and send it along — it's a great cross-check, though hand measurements
> are still more reliable for old plaster walls.

## Step 1 — Sketch each level

For each level (basement, main, upper) draw the outline and every room. Then:

1. **Number every wall segment** on the sketch (W1, W2, …). A new number
   wherever a wall changes direction.
2. **Mark the front of the house** and the compass direction it faces.
3. Mark doors (with the swing direction — draw the arc), windows, cased
   openings, stairs, chimney/columns, radiators, built-ins.

## Step 2 — Measure every room

Measure **inside, wall-face to wall-face**, at about 3 ft above the floor
(above baseboards, below window sills).

- **Length and width — measure both walls in each direction.** Old Chicago
  houses are rarely square; if the two widths differ by more than ½", note both.
- **Ceiling height** in two spots (houses settle).
- **Upstairs (Cape Cod sloped ceilings), for each room:**
  - knee-wall height (the short vertical wall)
  - horizontal distance from the knee wall to where the slope meets the flat ceiling
  - flat ceiling height and its width
  - dormers: width, depth, and their ceiling height
- **Odd shapes** (L-shaped rooms, closets, chimney bump-outs, angled walls):
  measure each segment, and for angled walls the two diagonal points.

## Step 3 — Walls and openings

- **Wall thickness:** measure at a door jamb (interior walls are usually
  4½"–5") and at a window or exterior door (Chicago brick + plaster is
  typically 10"–13").
- **For every door, window, and cased opening:**
  - which wall number it's on
  - distance **from a named corner to the near edge** of the opening (inside
    the trim/casing, not the outside edge of the trim)
  - width and height of the opening (inside the jambs)
  - **windows:** sill height from the floor
  - **doors:** which side it swings into and which side the hinges are on

## Step 4 — Vertical relationships

- **Floor-to-floor height:** count stair risers × riser height (measure one
  riser), or measure ceiling height + estimate ~10" for the floor structure.
- Basement ceiling height (to the underside of the joists *and* to any
  ductwork/beams that hang lower).
- Stair width, number of steps, and where the stair starts and ends on each level.

## Step 5 — Fixed stuff worth modeling

Kitchen cabinet runs (length, depth, counter height, upper-cabinet bottom
height), bathroom fixtures (tub, toilet, vanity positions), radiators,
fireplace, built-ins, the water heater/furnace footprint in the basement,
and any beams or soffits.

## Photos

Photos let the layout be checked and give real colors to start from.

1. **Every room from each corner** (4 shots), standing in the corner, phone
   held horizontally at chest height, using the ultra-wide (0.5×) lens.
2. **Close-ups of existing finishes:** floors, tile, trim, countertops — with
   a tape measure in frame for scale (lets tile/plank sizes be read off).
3. **For color sampling:** include the white sheet of paper in the frame,
   shoot in daylight with lights off, no flash. Phones auto-adjust white
   balance, so the paper gives a neutral reference.
4. **Paint candidates:** once you have sample pots, photograph the swatches on
   the actual wall at morning, midday and evening — then compare with the
   app's lighting presets.
5. Existing paint cans (basement shelves!) — photograph the label so the
   current brand/color codes can go into *My colors*.

## Recording template

Copy this per room (a phone notes app is fine):

```
Room: Living Room           Level: Main
Walls (clockwise from front-left corner): W1 front 14'0", W2 right 15'1", W3 back 14'0½", W4 left 15'0"
Ceiling: 8'0" / 7'11½"
Wall thickness: interior 4¾", exterior 12"
Openings:
  W1 window  from front-left corner 2'6" to edge, 4'0" wide x 4'6" tall, sill 2'4"
  W1 door    from front-left corner 9'4", 3'0" x 6'8", swings in, hinges on right
  W2 door    from front-right corner 8'0", 2'6" x 6'8", swings into bedroom
Notes: radiator under W4 window 36" x 8" x 24"; picture rail at 7'2"
```
