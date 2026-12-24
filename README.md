# makefun-open-world-game

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/aitian1121/makefun-open-world-game/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/aitian1121/makefun-open-world-game/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

**Lantern Vale Courier** — an original open-world delivery adventure in the
browser. You are the courier of Lantern Vale on festival day, and the
lanterns are dark. Seven errands carry you across one continuous
4000×3000 world — Emberwick Village, Windmill Hill, the pine forest of
Pinewatch, the Sunshrine in the dunes, Stonebridge over the Bell River,
the Waterfall of Bells, Gullharbor, the three shore beacons, the Lamp of
the Vale lighthouse and the Starwatch Observatory — until you light the
Grand Lantern Tree and a thousand lanterns bloom.

Cross the vale **on foot** (walk, sprint, swim), by **lantern cart** on
the road network (fast on roads, bogged down in sand and snow), or by
**sail skiff** across the lake. A golden dotted route follows the roads
to your current task, the compass tick agrees, the minimap and the full
parchment map (M) name every landmark, villagers wander and talk, deer
and sheep graze, gulls circle the harbor, and a full day-night cycle
brings out lantern posts, lit windows, fireflies and stars. All art is
drawn in canvas paths and all sound is synthesized with WebAudio — no
image or audio files, no network requests, no build step.

## How to play

- **WASD / arrow keys** — walk, drive, sail · **Shift** — sprint
- **E** — talk to villagers, ride the cart or skiff, light beacons
- **M / Tab** — full map · **mouse click** — set a waypoint
- **Wheel** — zoom · **P** — pause · **H** — help · **N** — mute

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Any static file server pointed at `game/` works the same way — the game
is plain static files and plays fully offline once served. The hand-in program is
`main.ts`: it copies `game/` and `screenshots/` to `/output` (or
`$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the vendored
make.fun library.

## Layout

- `game/index.html` — the page; `game/src/` — one module per job
  (config, rng, world, quests, entities, input, audio, world/landmark/
  actor/HUD rendering, main)
- `screenshots/` — four renders of the game (cover first)
- `main.ts`, `serve.ts`, `vendor/makefun-game.ts`, `shots.json`

Entered in the make.fun bounty
[best-open-world-game-20261224-0000](https://make.fun/c/best-open-world-game-20261224-0000)
— "Make the best open world game".
