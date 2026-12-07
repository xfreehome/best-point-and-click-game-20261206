# Marlowe & the Midnight Library

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/xfreehome/best-point-and-click-game-20261206/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/xfreehome/best-point-and-click-game-20261206/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

A point-and-click mystery in a single painted room: an old library on a rainy
night. Marlowe, the night librarian, must find the missing Midnight Ledger
before the clock strikes twelve.

Built for the make.fun competition
[“Make the best point and click game”](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
(`best-point-and-click-game-20261206-2000`).

## How to play

Click to explore. Follow the clues:

1. Open the **desk drawer** — a small brass key hides under a bent paper clip.
2. Pick up the **torn page** on the floor — it says the Ledger sleeps where
   the painted eyes watch.
3. Read the **founder's portrait** — her eyes rest on the oak cabinet.
4. Use the **brass key** on the **oak cabinet**, take the **Midnight Ledger**,
   and close the case.

Along the way you can pet **Mischief** the cat (she knows everything and
tells nothing), warm yourself at the **fireplace**, and watch the rain at the
**window**. Click an inventory item to inspect it; click it again to put it
away. A selected item can be used on a hotspot — the wrong key in the wrong
lock is politely refused.

### Controls

| Input | Does |
| --- | --- |
| Click | Explore: inventory first, then hotspot, then walk to empty floor |
| Tab / Shift+Tab | Cycle hotspots (shows all labels) |
| Enter / Space | Use the focused hotspot |
| 1–7 | Jump straight to a hotspot |
| H | Show / hide all hotspot labels |
| R | Restart |
| M | Mute / unmute |
| Esc | Cancel selection / dismiss dialogue |

The HUD shows the current objective, clues found (n/3), play time, click
count, and sound status. Dialogue fades after about five seconds.

## How to run it

```sh
node serve.ts            # serves game/ on http://localhost:8080
node serve.ts --port 8081
```

Then open <http://localhost:8080>. No build step, no network, no files
beyond `game/`: everything is drawn on a 2D canvas and every sound is
synthesized with WebAudio.

## Tests

```sh
node test/test.mjs       # headless logic tests, no browser needed
```

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library
(`vendor/makefun-game.ts`).

## Files

| Path | What it is |
| --- | --- |
| `main.ts` | Hand-in: copies the game + screenshots, writes `dossier.json` |
| `serve.ts` | Tiny static server for `game/` (Node standard library only) |
| `package.json` | `{"type":"module"}`, private, version 1.0.0 |
| `shots.json` | The four screenshot scenes (`?shot=<name>&seed=1`) |
| `game/index.html` | Page + 1280×720 canvas + screen-reader status line |
| `game/src/config.js` | Tuning, palette, hotspots, items, every line of dialogue |
| `game/src/random.js` | Seeded RNG (mulberry32) — one seed, one room |
| `game/src/world.js` | Pure rules: screens, puzzle chain, inventory, timers |
| `game/src/input.js` | Keyboard action bits (digits on bits 7–13, clear of controls) |
| `game/src/render.js` | All canvas painting: room, Marlowe, HUD, dialogue, title, win |
| `game/src/audio.js` | Synthesized WebAudio: clicks, keys, purrs, rain + fire bed |
| `game/src/shots.js` | Screenshot staging: plays the real rules, then `__shotReady` |
| `game/src/main.js` | Boot + fixed 1/60 s loop + input wiring |
| `test/test.mjs` | Headless logic tests |
| `screenshots/` | Four 1280×720 JPEGs taken from this code |
| `vendor/makefun-game.ts` | make.fun library, copied byte-for-byte from the kit |
| `.makefun/owner.json` | Payout wallet for the `repo_owner` check |

## License

MIT — see [LICENSE](LICENSE).
