# Ember Clash — a two-player fighting game

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/ichwann12/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard)
[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/ichwann12/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

**Ember Clash** is an original two-player fighting game that plays offline in a
desktop browser from its own static files. Ember, flame of the old forge, faces Tide,
voice of the deep current, on a bridge over still water at sunset. Best of three
rounds, 60 seconds a round, first to two rounds takes the match.

## How it plays

Two fighters on one screen, health bars, a shared meter, and a round that ends with a
winner — K.O. or time. Every move has its own reach and recovery, so a round rewards
reading your opponent:

| Move | What it does |
| --- | --- |
| Jab | Fast, short — wins trades, builds meter |
| Kick | Mid reach, heavy hitstop |
| Sweep | Low, knocks the foe down |
| Uppercut | Anti-air, launches the foe into the air |
| Wave | A projectile that costs 50 meter, fired from mid range |
| Block | Hold back (or crouch) to block; a low sweep must be blocked low |

Hits stop the action for a frame, sparks fly, the screen shakes, and a knockout slows
time before the banner. Sounds are synthesized live with WebAudio — no audio files,
no network.

## Controls

- **P1 Ember** — A/D move · W jump · S crouch/block · F jab · G kick · H sweep · J uppercut · K wave · double-tap A/D dash
- **P2 Tide** — ←/→ move · ↑ jump · ↓ crouch/block · , jab · . kick · / sweep · ' uppercut · ; wave · double-tap ←/→ dash

Press **Enter** for two players, **C** to fight the CPU, click to start, **R** for a
rematch after the match ends. The title screen runs an attract match behind it.

## Play it

Serve `game/` with any static server and open `game/index.html`, for example:

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

- `game/index.html` — the page; `game/src/main.js` is the entry point
- `game/src/config.js` — arena, timings and palette
- `game/src/fighters.js` — Ember and Tide and their move tables
- `game/src/combat.js` — the fixed-step fight: moves, hits, blocks, rounds, timer
- `game/src/input.js` — keyboard input for both players, double-tap dash
- `game/src/ai.js` — the autopilot (attract mode and the CPU opponent)
- `game/src/audio.js` — synthesized sound effects, WebAudio only
- `game/src/render.js` — the stage, the fighters, the HUD and the banners
- `game/src/shots.js` — the staged screenshot scenes (`?shot=clash|fireball|uppercut|ko`)
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — four real renders of the game's own code: the clash, the wave, the uppercut, the K.O.

## Entry

Built for the make.fun bounty
[best-two-player-fighting-game-20261129-1200](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).
MIT licensed.
