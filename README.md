# CALIBER — escapement roguelike deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Junior-Coding-ID/caliber/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Junior-Coding-ID/caliber/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder played on a clock face. Your energy is **Torque
(0–6)**, and your hand is played into three dial slots — **9, 12 and 3
o'clock** — that fire in order, each card winding or bleeding the needle.

- **Redline (Torque 5–6):** every effect multiplies by 1.5. End the turn
  there and the dial **snaps back**: 5 recoil through Block, Torque to 3,
  and a Jammed Gear curse shuffled into your discard.
- **Intercepts:** enemies telegraph intents as red arrows aimed at a named
  slot. Put a GUARD card in that exact slot and the arrow turns cobalt:
  **INTERCEPT −50%**.
- **The orrery map:** 13 rooms on two rings around the Core. Walk 8 rooms
  inward — fights, a Foundry (upgrade/purge), Calibration (heal/upgrade),
  a Treasury relic — then face **THE GRAND CHRONOMETRIST**, who attacks
  with two intents a turn and jams the 12 slot shut in Phase II.
- 18 cards + 1 curse, 7 enemy types, 5 relics, draft 1-of-3 after every
  fight, live turn preview (damage / block / end Torque / snapback warning)
  before you commit.

## Play

Static files, no build step, no network. Serve `game/` with any static
server, or:

```sh
node serve.ts          # http://localhost:8080
```

Mouse: click a card, then a dial slot; click EXECUTE. Keyboard: `1–6`
select, `Q/W/E` slot at 9/12/3, `SPACE` execute, `M` map, `D` deck,
`C` clear slots. Screenshot stages: `?stage=1..4` (combat, map, draft,
boss) pose real game states; `?seed=N` fixes a run.

## Structure

- `game/index.html` — page shell; `game/src/main.js` — boot + stages
- `game/src/data.js` — cards, enemies, relics, orrery map tables
- `game/src/engine.js` — the whole run as DOM-free state transitions
- `game/src/render.js` — risograph canvas rendering + hit boxes
- `game/src/input.js` — mouse + keyboard
- `game/src/core.js` — seeded RNG and torque constants
- `tests/engine.test.mjs` — logic tests (`node --test tests/engine.test.mjs`)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to
  `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via the
  kit's `vendor/makefun-game.ts`, unchanged.

## License

MIT — see `LICENSE`.
