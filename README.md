# BTO 3D Layout Planner

Vite + TypeScript + three.js 3D furniture planner for an HDB 4-room BTO flat, grown from `prototype/index.html`.

## Features
- 3D flat with 6 interior styles, cutaway walls, camera presets, mirror plan.
- Furniture library; drag to move. Furniture never goes into walls or fixtures, and (with **No overlaps**
  on) not into other furniture either. Chairs tuck under tables; lamps and plants sit on top of
  sideboards/tables; wall cabinets hang over base cabinets.
- **Undo / redo** (Ctrl+Z, Ctrl+Y), save slots, **Save file / Open file** (layout JSON), **Copy share link**
  (whole layout packed into the URL).
- **Photo** (high-res PNG of the current view) and **3D model** (.glb for Blender/SketchUp).
- **Planning aids:** door swing arcs, clearance zones (recommended free space in front of beds,
  wardrobes, fridge, etc.), free-space dimensions around the selected item, **Measure** tool, warnings in
  the inspector (⚠ door blocked / clearance blocked, ✖ overlap / outside), **Shopping list** by room with
  sizes (CSV + print).
- Phone/tablet: floating rotate/duplicate/delete bar, larger tap targets, two-finger zoom/pan.

> Door swing directions are estimates; the floor plan photo doesn't show them. They are set in
> `src/plan/walls.ts` (`SW(name, hinge, side)`), so check them against the official plan.

## Run
```
npm install
npm run dev          # http://localhost:5173
npm run build        # typecheck + production build to dist/
npm test             # unit tests (plan, collision, checks; no browser)
npm run test:e2e     # headless Chrome: collision, undo, share link, exports, planning aids, phone layout
npm run screenshots  # headless Chrome: PNGs to test-output/
```
Headless tests use system Chrome (or Edge) with SwiftShader WebGL; set `CHROME_PATH` to override.

## Layout
```
src/
  plan/        units, zones (room polygons), walls/doors (+ swings)/columns/fixtures, starter layout  (pure)
  collision/   SAT/OBB push-out (resolve), stepped moveItem, placeFree, polygon overlap              (pure)
  catalog/     specs.ts (sizes, clearances, stacking flags; pure) + builders + registry
  furniture/   body.ts (heights/stacking), checks.ts (warnings), gaps.ts (free space)                (pure)
               items.ts: placed items: add/remove/select/build
  styles/      the 6 interior styles + current-style state
  textures/    procedural canvas textures
  render/      renderer/scene/lights, materials, mesh helpers, floors/walls/features/curtains
  ui/          toolbar & presets, picking/drag, inspector, library, style panel, persistence (slots,
               files, share link), history (undo), exporting (PNG/GLB), overlays (doors, clearances,
               gaps, measure), shopping list, touch (selection bar), modal
  main.ts      boot + render loop; exposes window.planner for tests
tests/unit     vitest
tests/e2e      playwright-core scripts
prototype/     original single-file prototype (reference only)
```

## Differences from the prototype
- three r128 (CDN) → three 0.187 (npm). Colour management is off and light intensities are scaled by π
  so the look matches r128; each material gets the room env map directly so per-material reflection
  strength still applies. `PCFSoftShadowMap` no longer exists, so shadows use `PCFShadowMap` (slightly crisper).
- Fix: the TV wall and bed-head wall each get their own paint material (the prototype shared one, so in
  Scandinavian the sage TV wall was painted the bed-wall beige).
- Removed the claude.ai artifact hot-reload hooks.
- Starter layout adjusted so it has no overlaps or warnings: the kitchen run moved 25 mm north,
  bedroom 2 has bed + wardrobe only (a desk left no walkway), the bedroom 3 bed is turned, and the shoe
  cabinet is out of the main door's swing.

## Roadmap status (HANDOVER.md)
Done: 1, 3, 4, 5, 7, 8. Open: 2 (real GLB furniture models), 6 (photoreal render via an image API),
and publishing (GitHub + hosting, so share links open on other devices).
