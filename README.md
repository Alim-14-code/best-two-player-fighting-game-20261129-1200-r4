# LANTERN BRAWL — Festival of Four Fists

[![Competition](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Alim-14-code/best-two-player-fighting-game-20261129-1200-r4/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Alim-14-code/best-two-player-fighting-game-20261129-1200-r4/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

A complete original two-player fighting game for the make.fun
**best-two-player-fighting-game-20261129-1200** competition. Two fighters
duel on a sky lantern bridge over a night market at dusk — best of 3
rounds, 60-second timer, health bars, meter, combos, hitstop, blockstun
and chip damage, KO slow-mo and a winner screen.

## The fighters

| Fighter | Style | Feel |
| --- | --- | --- |
| **Sura — Ember Fist** | Balanced fire punches | Honest, all-round |
| **Bayu — Storm Kite** | Fast, long sweeping kicks | Quick, light hits |
| **Nala — Tide Dancer** | Long water whip | Huge reach, slow recovery |
| **Raka — Stone Drum** | Slow, heavy, armored | Hits like a gong |

Every fighter has six moves with distinct reach and recovery: jab,
heavy punch, kick, low sweep, a meter-powered special, plus block, dash
and jump. Meter builds as you attack and take hits; a full meter unlocks
your special. Blocking absorbs hits but takes chip damage and blockstun.

## Modes

- **Arcade Ladder (vs CPU):** beat Bayu, then Nala, then Raka, then
  Champion Sura — four bouts, rising CPU difficulty, ladder progress
  shown on screen.
- **2-Player Versus:** two players, one keyboard, best of 3 rounds.

## How to play

Serve `game/` with any static server and open `game/index.html`
(no network requests, no build step, all sound synthesized in WebAudio).

- **P1:** A/D move · W jump · S block · F jab · G kick (hold F+G = heavy,
  S+G = sweep) · H special · E dash
- **P2:** Arrow keys move/jump/block · K jab · L kick (hold K+L = heavy,
  ↓+L = sweep) · M special · `,` dash
- **Mouse:** menus, character select, mute button (top right, or press O)

## Files

- `game/index.html` — the page (all scripts, art and sound are local)
- `game/src/config.js` — constants and helpers
- `game/src/fighters.js` — the four fighters and their movesets
- `game/src/input.js` — keyboard + mouse input
- `game/src/combat.js` — hitboxes, hitstop, combos, blockstun, chip damage
- `game/src/ai.js` — CPU rival brains for the ladder
- `game/src/ladder.js` — arcade ladder (3 rivals + champion)
- `game/src/stages.js` — the night-market lantern bridge stage
- `game/src/render.js` — canvas fighters, HUD, sparks
- `game/src/audio.js` — synthesized WebAudio effects and music loop
- `game/src/main.js` — game loop, screens, bout flow
- `game/src/shots.js` — deterministic `?shot=` scenes for screenshots

All names, characters, art, music and the stage are original — made for
this festival, not copied from any commercial game.
