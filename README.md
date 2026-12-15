# Two of a Kind — Spot the Difference 🔍

An original spot-the-difference game for the make.fun bounty
*"Make the best spot the difference game"*. It runs **offline in a desktop
browser from static files** — no build step, no library, no network request.
Every scene is drawn in code on a canvas; every sound is synthesised with
WebAudio. Nothing is borrowed from a commercial game.

## Play

Open `game/index.html` in Chrome (or any desktop browser), or serve the
`game/` folder with any static file server. Two near-identical pictures sit
side by side — **click a difference in either picture** to mark it.

- **3 hand-drawn scenes, 27 differences**
  1. 🌅 *The Tea Garden at Dawn* — 8 differences (a sleepy cat, a missing koi…)
  2. ⛵ *The Harbour at Dusk* — 9 differences (lighthouse beam, crescent moon…)
  3. 📚 *The Snowy Bookshop Street* — 10 differences (footprints, a window cat…)
- **Remaining counter** front and centre, progress dots, found markers with
  ticks on *both* pictures, and a toast naming each difference you found.
- **Timer** per scene; wrong clicks cost **−25 pts and −5 seconds** and shake
  the board. Fast consecutive finds build a **combo** (×2, ×3…) for bonus points.
- **3 hints** per scene pulse a ring around one unfound difference (−50 pts).
- **Keyboard play**: arrow keys move the gold ring, `Enter` marks the spot,
  `Tab` switches picture, `H` hint, `R` restart, `1`/`2`/`3` jump to a level,
  `M` mute. Mouse and keyboard work interchangeably.
- Animated scenes (falling snow, swaying lantern light, bobbing boats,
  steam, butterflies), star ratings, time bonuses, win / time-up screens
  with restart and next-scene flow.

## Layout

```
main.ts                  Node 22 entry: copies game/ + screenshots/ to /output,
                         writes dossier.json via the vendored make.fun library
vendor/makefun-game.ts   make.fun kit library, copied unchanged
game/index.html          page, HUD and styles (offline, self-contained shell)
game/src/scenes.js       the three original scenes + their difference maps
game/src/game.js         state, timer, scoring, mouse + keyboard input, markers
game/src/audio.js        WebAudio sound effects (no audio files)
screenshots/             4 real renders of the game (cover first)
LICENSE                  MIT
```

## Verify locally

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # Node 22.18+
ls out/game out/screenshots && head -c 400 out/dossier.json
```

`?demo=1`, `?demo=2`, `?demo=3` and `?demo=win` open preset mid-game states;
they exist only so the entry screenshots are reproducible. A normal open
starts a fresh, fully playable game.

## License

MIT — see `LICENSE`. (`vendor/makefun-game.ts` is make.fun's kit file,
copied unchanged.)
