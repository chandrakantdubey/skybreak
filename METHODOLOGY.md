# Methodology

## Approach

Skybreak was built test first. For every module the test file was written and run before the code, and a module was done when its tests passed and `npm run check` was clean. The order followed the dependencies: pure rules first, then the server, then game logic, then rendering, then whole-system tests.

1. `shared/`: scoring, ranks, seeded random, drone path, state machine, submission schema, plausibility checks.
2. `server/`: append-only score log, crash recovery, HTTP API, live events.
3. `web/src/core` and `web/src/store`: the three game modes as plain objects, stores, settings, audio.
4. `web/src/scenes`: Phaser scenes that only draw what the core objects report.
5. `scripts/`: a bot that plays the real game in a browser, used by the end-to-end and soak tests.

## Design decisions

**Rules live in one place.** Scoring, ranks and plausibility are in `shared/` and imported by both the server and the client. The server never trusts a client score. It receives raw stats, checks they are possible, and computes the score itself.

**Game logic is separate from rendering.** Each mode takes elapsed time and clicks and returns stats. That makes the modes testable without a browser, and it lets the tests run the game faster than real time.

**Fair, repeatable runs.** Target placement, drone motion and reaction delays come from a seeded generator. Each run gets a new seed. The same seed always gives the same run, which the tests rely on.

**One state machine owns the session.** Scenes never switch themselves. They report that they are done, and the machine decides what comes next, including the idle return to the attract screen. A scene can report done only once per activation.

**Storage that survives a power cut.** Each score is one line appended to a log and synced to disk. A snapshot speeds up start-up. On start the server loads the snapshot, replays newer lines and drops a torn last line. No database or native module is involved.

**Works without the server.** The game checks `/api/health` at start. If the server is missing it uses browser storage, so the same build runs at the booth and from a static host.

## Verification

| Level | What it checks | Command |
|---|---|---|
| Unit | Scoring, ranks, state machine, game modes, stores, settings, audio scheduling, operator panel, kiosk arguments | `npm run check` |
| Server | API validation, plausibility rejection, day rollover, admin access from other machines, live events, 1,000 concurrent posts | `npm run check` |
| Crash | A writer process killed with `SIGKILL` mid-write, three times, then the log reopened | `npm run check` |
| End-to-end | A bot plays a full run in Chromium against a real server, then the board page is checked | `npm run e2e` |
| Soak | Idle on the attract screen, then hundreds of runs, server killed halfway, heap and frame rate sampled | `npm run soak` |

Every screen was also checked by screenshot at 1920 × 1080.

## Measured results

Soak tests on a Linux laptop with Chromium using the GPU, at 20× game speed:

| Test | Result |
|---|---|
| 15 min idle on the attract screen, then 500 runs, server killed halfway | No crash. Browser heap 18.7 MB before idle, 18.4 MB after, 20.6 MB after run 500 |
| 40 runs, server killed and kept down for 8 s while 2 runs finished | 40 of 40 scores on the server, none left waiting. Heap growth -0.3 MB |

The frame rate during the soaks ranged from 21 to 61 fps and followed the load from other processes on the machine. The idle frame-rate check therefore compares against its own starting value. The 55 fps budget is checked with `MIN_FPS=55` on the booth machine.

The 500-run soak also showed that a score made while the server was down stayed in browser storage and never reached the board. The pending queue fixed this, and the 40-run soak above checks it.

The scoring weights in `shared/src/config/scoring.ts` are first estimates. They are tuned from the playtest in `docs/playtest.md`.
