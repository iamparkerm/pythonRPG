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
