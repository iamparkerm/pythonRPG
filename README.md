# Owl Town RPG · Autumn Term

On the rpg-3d branch, choose one of the original five students and reach 16 knowledge to join the free speech rally in Red Square. The game retains the original 2018 satire, including offensive language.

## Play in a desktop browser

Use Node 24, pnpm and a WebGL 2 browser. From the repository root run

```sh
cd web
pnpm install --frozen-lockfile
pnpm run dev
```

Open the local URL Vite prints. Allow a few seconds for Python to load. Refreshing resets the session. If pnpm rejects the frozen lockfile on a fresh Windows installation, run `pnpm.cmd install --no-frozen-lockfile` locally instead.

The Autumn Term presentation uses original pixel-textured architecture, a warm October sky, individual student outfits, articulated walk and debate animations, campus noticeboards and an aged-brass journal UI. The original Python game is still authoritative.

| Input | Action |
| --- | --- |
| 1–5 | Choose a character or book. Use 0 to leave the shelf. |
| WASD or up/down | Walk relative to the camera |
| Drag the scene or left/right | Aim the camera |
| E | Debate near a gold diamond, borrow inside the library on the left, or explore elsewhere |
| X | Roll an original random campus event anywhere during exploration |
| B / R | Inspect backpack / read in original author order |
| A / U / F in combat | Argue / spend a special / flee |
| M | Toggle sound |

Click the corresponding buttons if preferred. Scroll long dialogue to see earlier lines. Read the journal early to restore one knowledge. Reading during an argument gives the opponent a turn. Ordinary wins raise both current and maximum knowledge. Specials raise current knowledge only. After fleeing the Professor, explore to resume the encounter.

## Build and test

From web run the following with Google Chrome installed for the browser test.

```sh
pnpm run build
pnpm test
pnpm run preview
```

Publish the **contents of web/dist/** together on any static HTTP host serving .wasm as application/wasm. Relative paths support a subdirectory. For an extracted distribution, run `python -m http.server 8000` beside index.html and open http://localhost:8000. Opening index.html directly cannot load the runtime. No application server, CDN, API key or Python installation is needed on the hosting service.

From the repository root run both Python suites.

```sh
python -B -m unittest discover -s tests -v
python -B -m unittest discover -s web -v
```

## Architecture

- web/prepare.mjs stages Pyodide from the locked dependency into generated public/runtime. Vite copies it into dist. The original Python modules are imported as raw source and loaded into the browser's in-memory filesystem.
- web/bridge.py wraps the same Game used by main.py and returns JSON per turn. Proximity determines the initial exploration branch. All subsequent rolls, story, inventory and outcomes come from the Python engine.
- web/main.ts handles input, menus, Web Audio chimes and encounter transitions. web/world.ts draws the low-poly campus, animated students and camera with Three.js. The owl crest was generated for this edition.
- web/smoke.mjs previews the build, seeds the test response for repeatability, drives Chrome through victory and replay, and writes local JPG screenshots. See STATUS.md for remaining work.

---

# Owl Town RPG

A Python text RPG created by Parker in 2018 to learn python. Updated by Codex in 2026 to fix a few bugs and to port to web.

## Play

Open PowerShell in the repository folder:

```powershell
python main.py
```

Choose a character with 1–5. Type `help` for commands. First-letter shortcuts
work: h, s, b, e, a, r, u, f, q. The full special command is `use special`.
In the library, pick a book with 1–5 or leave with 0. Type q to quit.

## Read the code

- `scripts/classes.py`: characters, combat, exploration, books, and story data.
  Rules collect messages instead of printing them.
- `scripts/engine.py`: one game session. Tracks which part of the game you're
  in and handles one command or menu choice at a time.
- `main.py`: the terminal loop. It asks for input and prints the messages.
- `tests/`: original working rules, the known bugs, and a complete playthrough.

The main change is separating *what happens* from *how it is displayed*. The
terminal uses the engine now; a browser can use the same Python rules later.

```python
from scripts.engine import Game

game = Game()
intro = game.start()          # List of introduction messages
messages = game.submit("5")  # Select Parker
messages = game.submit("e")  # Explore
```

`start()` returns the introduction. `submit(text)` returns that turn's messages.
`game.phase` tells you whether you're choosing, exploring, fighting, or finished.
`game.prompt` is the next input prompt; `game.finished` ends the loop.
Create another `Game()` to start over.

## What was fixed

- Menu choices no longer execute Python expressions.
- Empty backpacks display correctly, and reading without books is safe.
- All collected books are shown; the book count comes from the inventory.
- Specials actually defeat the enemy, and charges stop at zero.
- Dying during the boss fight ends the game.
- Escaping the boss no longer wins. The next exploration resumes the same boss.

Knowledge still serves as both health and progression. Ordinary wins increase
current and maximum knowledge; special wins increase only current knowledge.
These original balance rules are unchanged. Parker keeps the special name from
the original introduction. Book reading keeps its original author priority.

## Run the tests

```powershell
python -B -m unittest discover -s tests -v
```

The first seven tests were checked against the original game before extraction.
The remaining tests cover the listed fixes and normal play. One Windows check
runs the same command on GitHub when code changes.



