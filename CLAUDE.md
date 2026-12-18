# BTO 3D Layout Planner (4-room HDB BTO)

Read HANDOVER.md first. The app is a Vite + TypeScript + three project in `src/` (see README.md for layout and commands).
`prototype/index.html` is the original single-file version, kept for reference.
Goal: keep building out the app (see HANDOVER.md "Known limitations / next steps"; step 1 is done). Keep the plan geometry, collision logic and style system.

Rules for this repo
- Plan units are mm, origin top-left, y runs down the page. 3D: X = plan x/1000, Z = plan y/1000 (metres).
- Do not change plan dimensions (`src/plan/`) without checking the floor plan photos in `reference/` (owner copies them in; git ignores that folder).
- This repository is public. Never add the owner's address, unit/block number, estate name, name, email or the plan photos/PDF. Keep `reference/` ignored.
- Furniture must never overlap wall/column/fixture rects (see `resolve()` in `src/collision/collision.ts`).
- `src/plan`, `src/collision`, `src/catalog/specs.ts` and `src/furniture/{body,checks,gaps}.ts` stay free of three.js so they can be unit-tested in Node.
- The starter layout must stay free of errors AND warnings (door swings, clearances); a unit test and an e2e check enforce it.
- Door swing directions in `src/plan/walls.ts` are estimates until checked against the official plan.
- Loading a layout (starter, slot, file, share link) only resolves against walls; furniture-vs-furniture blocking applies to user moves and new spawns.
- Test with `npm test` (unit) and `npm run test:e2e` / `npm run screenshots` (headless Chrome, SwiftShader WebGL).
- Rendering is on demand: call `redraw()` after changes. Rebuild furniture after a style change (builders read the style).
