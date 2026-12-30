# AI showcase

How AI agents were used to build Skybreak, including what they got wrong. Each entry links to the commit where it happened.

Tool for every entry so far: Kiro CLI. Time saved was not measured.

## 1. Repository and scoring, test first

**Task.** "Create a repo and start building... clean architecture, test driven development."

**What came back.** A workspace scaffold with CI, then scoring tests written before the scoring code.

**Correction.** One test expected a mid-range flick score of 588. The implementation returned 625. Working the formula by hand (0.5 × 0.6 hit rate + 0.3 × 0.75 precision + 0.2 × 0.5 speed = 0.625) showed the test's expected value was wrong, not the code. The test was fixed.

**Evidence.** `6c40e1d`

## 2. Plausibility test with the wrong boundary

**What came back.** A test meant to reject a tracking phase longer than 30 s used 31 s, which sits inside the 1 s tolerance the same agent had just configured. The test failed against correct code.

**Correction.** The case was moved to 33 s, outside the tolerance.

**Evidence.** `229df12`

## 3. Crash test caught a duplicate-ID bug in its own helper

**What came back.** A test that kills a writer process with `SIGKILL` three times and checks the reloaded board. It failed: 1,358 entries but only 1,092 unique IDs.

**Cause.** The helper gave entries IDs from a counter that restarted with each process, so later writers reused IDs. The log itself was fine.

**Correction.** IDs now include the process ID.

**Evidence.** `14a41f9`

## 4. Software rendering made the game look slow

**What came back.** The first end-to-end run timed out. The frame rate in headless Chromium fell from 60 to 9 fps within seconds.

**Investigation.** A CPU profile showed almost no time in game code. The Canvas renderer held 58 fps, so the cause was WebGL on the software rasterizer. Launching Chromium with the host GPU held 58 fps.

**Correction.** The test harness launches Chromium with the GPU. No game code changed.

**Evidence.** `b3e9145`

## 5. Operator panel showed when it should be hidden

**What came back.** An operator panel hidden by default with the `hidden` attribute.

**Caught by.** A screenshot of the track phase showed the panel over the score. The CSS `display: flex` rule overrode `hidden`.

**Correction.** Added an explicit `[hidden]` rule.

**Evidence.** `4d1465a`

## 6. Soak test found a phase-skipping bug

**What came back.** The first soak "passed": no crash, flat memory.

**Rejected.** The numbers did not add up: 133 runs counted, 6 scores stored. Logging every state change showed runs going from warm-up straight to results.

**Cause.** When the game runs faster than real time, each frame is split into substeps. A scene that finished on one substep kept reporting done on the remaining ones, and each report advanced the session by one phase.

**Correction.** A scene can report done once per activation, and substepping stops when it does. Unit tests cover the stepper, and the soak now fails if stored scores do not match completed runs. The next soak stored 50 of 50.

**Evidence.** `3b32c91`

## 7. Board page clipped long rank names

**Caught by.** A screenshot of the board page. "Stratosphere" overflowed the row.

**Correction.** The rank column got a wider fixed width.

**Evidence.** `a735864`

## 8. A stale process could stall or fool the browser tests

**What came back.** One end-to-end run failed once after several passes and could not be reproduced.

**Investigation.** With a dummy listener on the test port, the harness hung. The new server died on start, and the health check waited forever on the dummy. A stale real server would have answered in its place and served old scores.

**Correction.** The harness fails as soon as the server process exits during start-up, and health checks time out after 1 s. The failure report now includes the game state and a screenshot.

**Evidence.** `09a156f`

## 9. An idle check that measured the machine, not the game

**What came back.** An idle phase for the soak that failed when the frame rate after 15 minutes on the attract screen was below 55 fps. It failed at 40 fps.

**Investigation.** Sampling every 30 seconds showed the rate rising and falling between 24 and 56 fps from the first sample, with a constant object and tween count. The browser's own frame callback showed the same numbers. Other processes had the 8-core machine at a load average near 8.

**Correction.** The idle check now fails only if the frame rate drops more than 20% between the start and end of the idle, which is what a leak would cause. The absolute 55 fps budget became an opt-in `MIN_FPS` setting for the booth machine.

**Evidence.** `24d781e`

## 10. A score lost during a server restart

**What came back.** The 500-run soak finished with no crash and flat memory, then failed its own count check: 501 runs counted, 499 scores stored.

**Investigation.** One missing score was the counter's fault. The bot counted a run when it started, so the 501st was still in progress. The other was real. After the server was killed it took longer to restart than the next run took, so that score fell back to browser storage as designed and then stayed there for good.

**Correction.** Scores saved during an outage now wait in a queue and are sent in order when the server answers. Start-up now tells "no API on this host" apart from "server expected but down", so a kiosk browser that starts before the server keeps trying. The bot counts runs that reach the board, and the soak keeps the server down for 8 seconds so the outage path is always exercised. Result: 2 runs finished during the outage, 40 of 40 scores reached the server.

**Evidence.** The commit after `24d781e`

## Where AI did not help

- **Feel.** Whether the targets are too small or the drone too fast needs people. Scoring weights are guesses until the playtest.
- **Name clearance.** The agent searched and wrote up what it found in `docs/names.md`, but the decision is a person's.
- **Hardware.** The two-monitor kiosk layout was never tried on two real monitors. Only the launch arguments are tested.
- **Self-inflicted delays.** While debugging, the agent killed processes by matching their command line. The pattern also matched its own shell, which ended the command and left a server holding a port. That cost several rounds and caused entry 8.
