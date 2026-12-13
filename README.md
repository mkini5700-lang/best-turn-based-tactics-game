# best-turn-based-tactics-game

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/mkini5700-lang/best-turn-based-tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/mkini5700-lang/best-turn-based-tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Bannerfall Tactics — a complete turn-based tactics game in the browser: lead four heroes, a cleaving Knight, a piercing Archer, a fireball Mage and a healing Cleric, through a three-battle campaign against brutes, skirmishers, hexers and wraiths.

Terrain decides fights. Forests give cover, hills extend ranged reach, rivers and rock walls block movement and shots. Every attack previews its damage, hit chance, cover modifier and counterattack before you commit; the enemy AI hunts your weakest hero, keeps its casters at range and takes cover when it can.

## How to play

- Click a hero to see its movement range (blue) and attack range (red); hover a tile to preview the path, click to move.
- Click an enemy in range to see the damage forecast, click again (or press Enter) to strike. Each hero also has a signature ability on a cooldown.
- Tab cycles heroes who have not acted, Esc cancels, Space ends your turn, M mutes. Undo takes back a move before you attack.
- Win all three battles — Ember Ford, Thornwood Hollow and Ashen Keep — with as many heroes standing as you can.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Or serve the `game/` folder with any static file server and open `game/index.html` in a desktop browser. No build step, no network requests: vanilla JavaScript ES modules and canvas art drawn in code, procedural WebAudio sound. The command above copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json` with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?ref=yjkvqd23&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
