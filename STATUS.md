# Owl Town 3D handoff

## Verified on rpg-3d

- Read the complete original Python game and tests before implementation. No changes to main.py, scripts, tests or workflows.
- 55c7aed added local Python runtime packaging and the spatial adapter. 2ef9d37 added the Three.js world and UI. cbd8270 corrected the missing crest, combat framing and stale target after reset.
- Windows, Node 24, Python 3.12, installed Chrome. All 18 upstream tests and the adapter test passed. TypeScript, Vite production build and two consecutive full Playwright runs passed. Inspected intro, walking, debate, library and boss screenshots.
- Chrome route uses seed 2 in the test response only. Parker reads, approaches a student, uses one special, argues or flees until 16, defeats the Professor with the other special, then restarts as Corey and borrows Deutsch. Defeat and boss escape are covered in the Python suite.
- Static build only. No deployment or merge. See README for commands.

## Decisions and next tasks

Keep Game.submit authoritative. A student or shelf selects the corresponding initial exploration flips. X retains free exploration. The library allows repeated visits and students can be challenged repeatedly. The rally starts immediately at 16. All progress is in memory.
The scene uses simple geometry and distance checks. The crowd is scenery. Opponents share a student model. No physics engine or navigation mesh.
1. Improve camera obstruction around library pillars and trees and add collision for pillars. Check random fights near world boundaries.
2. Test Firefox, Safari, narrow windows and integrated GPUs. Only desktop Chrome verified. Test production on the intended static host before publishing.
3. Consider batching static meshes and reducing the initial runtime download. Vite warns about the classic Pyodide script (copied by prepare.mjs) and a roughly 507 kB JS chunk. Keep all runtime files together.
4. If adding CI for Chrome, install Chrome and run the README commands. Existing CI runs upstream Python tests only.

## Autumn Term art pass (2026-12-15)

The playable prototype is preserved in history at e4d8aaf. This pass changes only the browser presentation and smoke tests, not the original Python game or bridge.

- Direction: collegiate fantasy, 1999; autumn sunset, aged stone, oxblood and brass, pixel-sampled textures, period journal HUD.
- Original canvas-painted brick, stone, wood, grass, roof, sky, clock, owl banners and campus notice artwork; no new downloaded assets or dependencies.
- Distinct student outfits, articulated limbs, walk and debate animations, atmospheric bells, falling leaves, architectural trim, library roof cutaway and rally scenery.
- Static scenery batching and instanced leaves reduce the cost of the expanded scene. Camera collision around pillars and trees still needs playtesting.
- Added browser assertions for viewport fit, framebuffer size, journal phases and objective HUD, retaining the existing full victory/restart/library smoke route.

Validation: the preceding section documents the **prototype's** successful tests only. This art pass was edited through GitHub; full build and browser verification are not yet established because the editing environment could not download the repository and its npm dependencies. Run `pnpm.cmd run build` and `pnpm.cmd test` from web on Windows; inspect the resulting JPGs and play the new scene. If a fresh installation rejects the frozen lockfile, use `pnpm.cmd install --no-frozen-lockfile` as a local workaround. No deployment or merge.

CI follow-up: added a browser build/smoke workflow restricted to rpg-3d pushes affecting web code, with screenshot artifacts. GitHub Actions confirmed dependency installation and the TypeScript/Vite production build; the original Python test job also passed. The Playwright step was still running at last observation (run 49611141078), so no new visual playthrough is claimed.
