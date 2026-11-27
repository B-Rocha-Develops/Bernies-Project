# House Designer

A 3D, fully explorable model of our house for interior design decisions:
paint colors, flooring, wall/floor/ceiling tile, and furniture layout — built
from real measurements, so quantities and clearances are real too.

![dollhouse, plan and walk views](docs/screenshot.png)

## What it does

| | |
|---|---|
| **Three ways to look** | *Dollhouse* (orbit, ceilings off, optional cutaway), *Plan* (top-down with wall poche), *Walk* (first-person at eye height, WASD + drag, collision with walls/furniture) |
| **Paint** | Click any wall → paint the whole room or *just this wall* (accent walls). 6 sheens. Palette + **My colors** (save brand name/code) + **pick a color from a photo**. Ceilings and trim separately. |
| **Flooring** | Hardwood (plank width/length, straight or herringbone, direction, tone variation), tile (any size, grid / offset ⅓-½ / checker / herringbone, rotation, grout width + color, up to 4 mixed tile colors), carpet, concrete, solid vinyl. All drawn at **true scale**. |
| **Wall tile** | Per room or per wall, to any height — backsplash, 4' wainscot, 7' shower surround, full height. |
| **Furniture** | ~40 parametric pieces (sofas, beds, tables, shelving incl. a 4×4 cube shelf for records, kitchen cabinets & appliances, bath fixtures, drum kit, keyboard, amp, power rack, bench…) resizable to exact dimensions. Drag to place, `R` to rotate, live **clearance dimensions** to the nearest wall/furniture. |
| **Lighting** | Presets for midday, morning, golden hour, overcast and evening bulbs at 2700K / 3000K / 4000K / 5000K, plus manual sun direction — paint looks very different under each. |
| **Designs** | Multiple named schemes on the same house; switch to compare. Undo/redo. Screenshots. |
| **Estimate** | Paint gallons (2 coats @ 350 sq ft/gal, openings excluded), flooring sq ft (+10%, +15% herringbone/diagonal), wall tile, baseboard lin. ft. Enter unit prices → design total → CSV. |

Everything saves automatically in the browser; **Project → Export** makes a
backup file you can import on another device.

## Run it

No build step — it's plain HTML + JavaScript modules (three.js loads from a CDN).

```bash
cd Bernies-Project
python3 -m http.server 8000
# open http://localhost:8000
```

(Any static file server works. Opening `index.html` directly from disk won't,
because browsers block JS modules on `file://`.)

## Getting our real house in

The app ships with a **placeholder** Cape Cod. To replace it:

1. Follow [docs/MEASURING.md](docs/MEASURING.md) — sketch each level, measure
   rooms/openings/heights, take corner photos.
2. Turn the measurements into `house.json` ([docs/HOUSE_FORMAT.md](docs/HOUSE_FORMAT.md))
   — or hand the sketches + numbers to Claude to do the conversion.
3. **Project → Edit house** → paste → Apply (it validates and tells you exactly
   what's wrong, e.g. a window that runs past the end of a wall).

## Controls

| | |
|---|---|
| `1` `2` `3` | Dollhouse / Plan / Walk |
| Click | Select wall / floor / ceiling / trim / furniture |
| Drag furniture | Move (hold `Alt` for ¼" steps) |
| `R` / `Shift+R` | Rotate selected furniture ±90° · `[` `]` ±15° |
| Arrow keys | Nudge furniture 1" (`Shift` = 6") |
| `Delete` | Remove furniture |
| `W A S D`, `Q`/`E`, drag | Walk, turn, look (Walk mode) |
| `Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z` | Undo / redo |
| `Esc` | Deselect |

## Code map

```
index.html, style.css      UI shell
data/our-house.js          our house (from the scan + tape measurements) + "As listed" design
src/units.js               feet-inches parsing/formatting
src/house-model.js         validates/normalizes the house file
src/house-build.js         walls (split per room/opening/tile band), trim, doors, windows, floors, ceilings → merged meshes
src/materials.js           paint sheens + procedural true-scale textures (planks, tile patterns, carpet, concrete)
src/design.js              design schema, finish resolution (wall → room → default), presets & palettes
src/furniture.js           parametric furniture catalog
src/lighting.js            sun/sky/bulb rig + presets
src/walk.js                first-person controls + collision
src/estimate.js            quantities
src/store.js               save/load/undo/export
src/ui.js                  panels & editors
src/main.js                renderer, modes, picking, dragging, clearances
```

## Roadmap

1. **Sloped ceilings, knee walls & dormers** for the Cape Cod upper floor (currently flat).
2. **Draw-the-plan editor** — create/drag walls and openings in Plan view instead of editing JSON.
3. **Photo textures** — use a photo of an actual tile/flooring sample as the material.
4. **Real furniture models** — import `.glb` files (many retailers/3D sites provide them).
5. Cabinet/countertop finishes, wallpaper, rugs from photos.
6. Photoreal "render" button (path tracing) for final comparisons.

## Caveat on color

Screens aren't color-calibrated and rendering is an approximation. Use the
app to narrow options and compare *relative* differences under different
light — then confirm with sample pots on the real wall.
