# Skybreak

A 90-second aim lab for an event booth. Players flick, track and react, then get a skill profile, a rank and a place on today's board.

Play in the browser: https://chandrakantdubey.github.io/skybreak/ (scores stay on your device).

Mouse only. One click starts a run. Everything is drawn in code and every sound is synthesized with WebAudio, so the game needs no assets, fonts or network.

## The run

| Phase | Time | Task | Measured |
|---|---|---|---|
| Warm-up | 3 s | Countdown | |
| Flick | 30 s | Click orbs that pop up one to three at a time | Hit rate, precision, median hit time |
| Track | 30 s | Hold the button with the reticle on a drifting drone | Share of time on target |
| React | 30 s | Click as soon as the pad turns into a green circle | Median reaction time, false starts |

Each phase scores 0 to 1000. The total maps to a rank: Mist, Cirrus, Cumulus, Cumulonimbus, Stratosphere. The tuning values live in [`shared/src/config/scoring.ts`](shared/src/config/scoring.ts).

After the run the player sees a three-axis profile, enters initials and sees today's board. Every screen after the run returns to the attract screen on its own when nobody touches it.

## Quick start

Requires Node 20 or newer and npm.

```
npm install
npm run build
npm start
```

Open http://127.0.0.1:8080 for the game and http://127.0.0.1:8080/board for the leaderboard display.

### Booth mode

```
npm run kiosk            # server plus fullscreen game window
npm run kiosk -- --board # also opens the board on a second monitor
```

The launcher looks for Chrome or Chromium. Set `CHROME_PATH` if it is somewhere else.

### Without a server

The built `web/dist` folder is a static site. When `/api/health` does not answer, the game keeps scores in the browser's local storage. Add `?mode=local` to force this.

### Operator panel

Press `Ctrl+Shift+O` in the game window. It can reset today's board (press twice to confirm), export all scores as CSV, mute, and set the volume. Admin routes only answer requests from the same machine.

## Architecture

```
shared/   Pure TypeScript used by both sides: scoring, ranks, state machine,
          seeded random, drone path, submission schema and plausibility checks
server/   Fastify leaderboard: append-only NDJSON log plus snapshot, SSE events
web/      Phaser 3 game and the board page, built with Vite
scripts/  Playwright bot for the end-to-end and soak tests, kiosk launcher
```

- **Session flow.** `ATTRACT → WARMUP → FLICK → TRACK → REACT → RESULTS → INITIALS → BOARD → ATTRACT`. One state machine in `shared/src/session/machine.ts` owns the flow. Each state maps to a Phaser scene. Results, initials and board return to attract after 20, 20 and 15 seconds without input. A run is never interrupted.
- **Game logic is separate from rendering.** Each mode is a plain object in `web/src/core` that takes elapsed time and clicks and returns stats. The scenes only draw it, so the modes are unit tested without a browser.
- **The server does not trust the client.** The client sends raw stats. The server checks that they are possible (hits not above clicks, human reaction times, phase length), then computes the score itself.
- **Storage survives power cuts.** Each score is one line appended to `scores.ndjson` and synced to disk. On start the server loads the snapshot, replays newer lines and drops a torn last line. A test kills a writer with `SIGKILL` mid-write and checks the board reloads intact.
- **Two stores, one interface.** `ServerStore` talks to the API. `LocalStore` uses local storage. `ResilientStore` uses the server and falls back to local when it is unreachable. Scores saved during an outage wait in a queue in local storage and are sent, in order, as soon as the server answers again.
- **Start-up choice.** If `/api/health` answers, the game uses the server. If the host has no API (a 404, as on GitHub Pages), it uses local storage only. If the server is expected but not answering, for example when the kiosk browser starts first, the game keeps trying it.

### API

| Route | Purpose |
|---|---|
| `POST /api/scores` | Submit `{ initials, stats }`. Returns the stored entry and percentiles |
| `GET /api/scores?scope=today\|all&limit=n` | Top entries |
| `GET /api/percentile?total=n` | Share of today's and all-time scores below `n` |
| `GET /api/events` | Server-sent events: `score`, `reset` |
| `POST /api/admin/reset-day` | Clear today's board (local only) |
| `GET /api/admin/export.csv` | All scores as CSV (local only) |

Environment: `PORT` (default 8080), `HOST` (default 127.0.0.1), `DATA_DIR` (default `server/data`).

## Testing

```
npm run check   # typecheck and unit tests for every workspace
npm run e2e     # one full run by a bot in headless Chromium against a real server
npm run soak    # many runs back to back, kills the server halfway, checks heap growth
```

`soak` reads `RUNS` (default 50), `TIME_SCALE` (default 20), `IDLE_MINUTES` (default 0, time on the attract screen before playing) and `MIN_FPS` (default 0). The soak always fails if the frame rate drops more than 20% while idle. Set `MIN_FPS=55` on the booth machine to also enforce the frame budget. The bot reads target positions through a debug hook that only exists with `?debug=1`.

## More

- [METHODOLOGY.md](METHODOLOGY.md): how it was built and verified
- [TOOLING.md](TOOLING.md): which tool did what
- [AI_SHOWCASE.md](AI_SHOWCASE.md): what the AI agents got wrong and how it was caught
- [docs/a11y.md](docs/a11y.md): accessibility checklist

## License

MIT. See [LICENSE](LICENSE).
