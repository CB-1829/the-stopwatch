# THE STOPWATCH

Chronometry Tycoon — a modular multi-file idle and timing arcade web game.

## Project Structure

- `index.html` — Layout, HUD, tabs, watch roster table, arcade panels, and Time Warp modal.
- `css/styles.css` — Horological grid, tactile controls, and 3D flip-and-move watch animations.
- `js/config.js` — Tailwind theme tokens.
- `js/audio.js` — Multi-movement Tone.js engine (*Brass Waltz*, *Neon Pendulum*, *Tourbillon Drift*, *Pulsar March*) with auto-rotation and manual track switching.
- `js/data.js` — Stopwatch tiers (with click time/cash yields), upgrades, customers, and quests.
- `js/minigames.js` — *Pendulum Blitz* (combo strike) and *Gear Rush* (12s gear-and-bomb frenzy).
- `js/game.js` — Core loop, watch table rendering, flip-collect actions, prestige warp, and persistence.

## Running Locally

Serve the repository with any static HTTP server (e.g., `npx serve .` or `python3 -m http.server`) and open `index.html`.
