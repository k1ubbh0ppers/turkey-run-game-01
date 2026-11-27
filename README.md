# turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/k1ubbh0ppers/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/k1ubbh0ppers/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming, and you are the dinner. **Turkey Run** is a canvas runner where a turkey sprints 1500m across an autumn farm to reach the gate, with the farmer right behind the whole way.

## The run

The farmer is gaining on you from the first step, and the farm is not on your side: ovens glow in your path, fences block the way, and carving knives come spinning through the air with a warning flash. Corn is scattered along the route for points, and the golden ears are worth 25 apiece. The pace keeps rising the further you get, so the final metres to the gate are the toughest of the run. Get caught and you are dinner; slip through the gate and the turkey gets to gobble another day.

## How to play

Open `game/index.html` in desktop Chrome (keyboard + mouse, no install, no network):

- **SPACE** — jump
- **Down arrow** — duck
- **P** — pause
- **Click / tap** — jump

The HUD shows your score, distance, and lives. Press SPACE or click to restart after a run ends.

## Screenshots

Real renders captured from the game itself, in `screenshots/`: the title screen, mid-run action, the caught-for-dinner ending, and a knife-dodging moment.

## Run

```sh
python3 -m http.server
```

then open `http://localhost:8000/game/index.html`. Everything the game loads lives under `game/` or a `data:` URI — no external assets, all art drawn in code, all sounds made with WebAudio.

## License

MIT. See `LICENSE`.

<sub>Entered on [make.fun](https://make.fun/?ref=r9rev335&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
