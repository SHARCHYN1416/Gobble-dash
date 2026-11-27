# gobble-dash

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/YOUR_GITHUB_USERNAME/gobble-dash/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/YOUR_GITHUB_USERNAME/gobble-dash/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

> **Before pushing to GitHub:** Replace `YOUR_GITHUB_USERNAME` (and `gobble-dash` if your repository name differs) in the `rank.svg` and `reward.svg` badge URLs above with your GitHub username and repository name.

Play as Barnaby the turkey in **Gobble Dash**, an original Thanksgiving action-stealth escape game! Outrun Farmer Grumble across the Golden Farmyard, Twilight Pantry, and Midnight Kitchen to reach the Moonlit Woods Sanctuary (`1,200m`), or test your stamina in Endless Rush mode.

![Gobble Dash Title Screen](screenshots/1-title.jpg)

## Gameplay & Features

- **3 Escalating Stages + Endless Mode**: Golden Farmyard (`0–400m`), Twilight Pantry (`400–800m`), Midnight Kitchen (`800–1200m`), and Moonlit Woods escape finale (or keep going in Endless Rush).
- **Skill-Based Movement & Stealth**: Coyote-time variable jumping, ducking under high blades, hiding behind cover spots (`hay bales`, `flour sacks`, `kitchen prep tables`) to trigger Farmer Grumble's lantern search mode, and a regenerable Feather Dash with brief knife-graze grace.
- **Interactive Hazards**: Thrown and overhead-plunging carving knives, cast-iron ovens with telegraphed heat plumes and standable top racks, rolling harvest/kitchen obstacles, and bouncy copper roasting pans.
- **Offline Zero-Dependency Audio & Art**: Layered procedural HTML5 Canvas graphics and a Web Audio API soundtrack & SFX synthesizer with zero external network requests.

## Controls

| Action | Keyboard | Mouse |
| --- | --- | --- |
| Move Left / Right | `A` / `D` or `←` / `→` | — |
| Jump | `W`, `↑`, or `Space` | Right-Click |
| Duck / Hide in Cover | `S` or `↓` | — |
| Feather Dash | `Shift`, `E`, or `J` | Left-Click |
| Pause / Resume | `P` or `Esc` | HUD Pause Button |
| Mute / Unmute Audio | `M` | HUD Speaker Button |

## Run It

Requires **Node.js 22.18 or later** and a desktop browser (e.g., Chrome):

```sh
node serve.ts
```

Then open **http://127.0.0.1:8080** in your browser.

### Build the Submission Dossier

```sh
mkdir out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Project Structure

- `main.ts` — Competition entry point that copies `game/` and `screenshots/` to `/output` and generates `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — Local static HTTP server for `game/`
- `shots.json` — Deterministic screenshot scene manifest (`?shot=start|farmyard|kitchen|end&seed=42`)
- `game/index.html` — Offline game page
- `game/src/` — Modular ES modules (`config.js`, `random.js`, `audio.js`, `input.js`, `turkey.js`, `farmer.js`, `hazards.js`, `world.js`, `render.js`, `shots.js`, `main.js`, `art/characters.js`, `art/environment.js`)
- `screenshots/` — `1280×720` browser captures (`1-title.jpg`, `2-farmyard.jpg`, `3-kitchen.jpg`, `4-end.jpg`)

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
