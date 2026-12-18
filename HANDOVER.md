# Handover: BTO 3D Layout Planner

## What this is
Interactive 3D planner for a 4-room HDB BTO flat (~89 sqm incl. A/C ledge).
The owner wants to rotate the model, drag furniture around, and preview interior styles. Photoreal image generation was deferred ("maybe not first").

## What exists (prototype/index.html, ~600 lines, one file)
- Three.js r128 (cdnjs) + OrbitControls + RoomEnvironment (jsdelivr). No build step.
- **Plan data**: `ZONES` (room polygons/rects, labels, spawn points), wall list in `buildWalls()` (with door/window openings, RC walls, columns, A/C ledge parapets), bath fixtures in `buildFixtures()`.
- **Collision**: every wall segment, column, fixture and feature-wall panel is an AABB in `COLS`/`featRects`. `resolve(item)` does SAT push-out of the rotated furniture footprint; `moveItem()` steps in <=60 mm increments so items slide along walls and cannot tunnel. Doors are gaps; windows block.
- **Floor-area check**: `fits()` warns (red outline) if footprint corners leave the zones.
- **Catalogue**: `reg(cat,id,name,w,d,h,build,{lift,flat})` with procedural builders (sofa, bed, table, chair, cabinet, bookshelf, plant, lamp, rug, TV, fridge, washer, wall art...). Builders read the current style (leg type, cabinet front, headboard, table top...).
- **6 styles** in `STYLES`: scandi, japandi, industrial, luxe, minimal, bio. Each sets colours, procedural canvas textures (`TG`), floors, feature walls (slat/brick/marble/flute/cane/paint), curtains, art, rug, metal/roughness.
- **UI**: camera presets (overview, top, living, main bed, bed 2, bed 3, kitchen), wall modes (full/cutaway/floor only), room labels, 50 mm snap, mirror plan, inspector (W/D/H/X/Y/rot), keyboard (R, Q/E, arrows, Del), 3 save slots in localStorage.
- `window.planner` exposes internals for tests.

## Key dimensions (mm, from the HDB floor plan photo)
Envelope 12800 x 9000. Top: 3200 / 3000 / 3000 / 3600. Left: 4450 / 1950 / 2600.
Bath widths 2350 / 1925. Shelter 1850 x 2900. Rooms: main bed 3200x4450, bed2 3000x3200, bed3 3000x3200.
Living polygon is in `ZONES.living.poly`. Treat sizes as approximate; confirm against the official unit plan.

## Known limitations / next steps (suggested order)
1. Move to a proper project: Vite + TypeScript + three (npm, not CDN). Split into modules: `plan/` (zones, walls), `collision/`, `catalog/`, `styles/`, `textures/`, `ui/`.
2. Replace procedural boxes with real GLB furniture (e.g. Kenney, Poly Haven, or user-chosen IKEA-like models); keep w/d/h scaling and footprints for collision.
3. Furniture-vs-furniture collision (currently only walls/fixtures). Optional "stack" for lamps/art/TV on cabinets.
4. Undo/redo; export/import layout JSON; share link.
5. GLB/PNG export of the scene; screenshot button.
6. Optional photoreal render: send a screenshot + style prompt to an image-model API (needs an API key, server-side), as a "Render" button.
7. Door swing / clearance overlays, measure tool, shopping list with sizes.
8. Mobile touch polish.

## Testing
`prototype/screenshot-test.js` and `collision-test.js` use playwright-core with `/usr/bin/google-chrome` and SwiftShader, routing CDN scripts to local `node_modules/three@0.128.0`. Paths inside are absolute to the old workspace; edit before reuse.
Collision test results at handoff: starter layout has 0 wall overlaps; items pushed through north/east/south walls stop at the wall face.

## Gotchas
- Mirror mode flips `root.scale.x`; call `root.updateMatrixWorld(true)` before converting camera presets.
- Rendering is on-demand (`dirty` flag); call `redraw()` after changes.
- Rebuild all furniture on style change (builders are style-dependent).
- The only owner-provided inputs are the floor plan photos/PDF. They are kept privately (not in this repository); copy them into `reference/`, which git ignores.
