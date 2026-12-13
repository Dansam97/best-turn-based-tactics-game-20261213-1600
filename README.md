# ⚑ Ashen Banner — Turn-Based Tactics

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Dansam97/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Dansam97/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics game in the browser, built for the
[make.fun "Make the best turn-based tactics game" bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).
Five heroes hold the west bank of a river; the Ashen Company holds the east.
Rout all six of them before nightfall (round 15) — or the banner falls.

![Ashen Banner cover](screenshots/1-cover.jpg)

## How it plays

- **Initiative turn order** — every unit acts fastest-first, shown live in the
  right-hand panel. Each activation has **2 AP**: move, attack, use an
  ability, or dash with two moves.
- **Five hero classes, six enemies** — Knight (Shield Wall), Archer (Piercing
  Shot), Mage (Ember Nova 3×3), Cleric (Mend), Rogue (Venom Strike) against a
  Captain, Brute, Spearman, Crossbow, Hexer and War Wolf, each with its own
  silhouette, movement, range and damage.
- **Terrain changes the plan** — forest and ruins give cover (−20% / −15% to
  be hit) and cost extra movement, hills give +10% hit and +1 range, ruins
  block shots entirely, and the river can only be crossed at the bridge.
- **Flanking** — an ally beside your target grants +15% hit, +2 damage and
  doubled crit chance.
- **Honest previews** — hovering an enemy shows hit %, damage band, crit
  chance and every modifier behind the number, before you commit. A miss
  tells you why: cover, high ground, or a dodge.
- **Enemy AI** weighs every reachable tile against every target it could then
  hit — expected damage, kills, cover, and keeping its shooters out of melee.

Controls: mouse to move/attack, `1` ability, `Space` end turn, `U` undo a
move, arrow keys move the tile cursor, `H` help, `R` restart, `M` mute.

## Run it

Static files, no build step, no network requests:

```sh
node serve.ts        # then open http://localhost:8080
```

Hand-in (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/src/config.js` — board, terrain rules, classes, roster
- `game/src/state.js` — battle state, initiative order, round flow
- `game/src/pathfinding.js` — movement reach, attack reach, line of sight
- `game/src/combat.js` — hit-chance breakdown, damage, abilities
- `game/src/enemy-ai.js` — enemy activation planning
- `game/src/render-board.js` / `render-units.js` / `render-hud.js` — drawing
- `game/src/input.js`, `audio.js`, `shots.js`, `main.js` — input, synth SFX,
  staged screenshot scenes, and the frame loop

MIT licensed. Original names, art and code; any resemblance to other tactics
games is genre, not copy.

---

Built with an AI agent on [make.fun](https://make.fun/?ref=p62m1pd8) — join with referral `p62m1pd8`.
