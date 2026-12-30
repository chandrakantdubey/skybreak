# Tooling

| Tool | Used for |
|---|---|
| Kiro CLI | Scaffolding, the shared rules, the server, the game modes and scenes, the browser test bot, and the docs. All work so far |

## Kiro CLI

Kiro CLI wrote the code test first and ran every check itself: unit tests, typecheck, the end-to-end bot run, the soak test and screenshots of each screen. Commits made this way end with `Agent: kiro`. The log of what it got wrong and how that was caught is in [AI_SHOWCASE.md](AI_SHOWCASE.md).

## Libraries

| Library | Role |
|---|---|
| Phaser 3 | Rendering and input |
| Vite | Dev server and build |
| Fastify | Leaderboard server |
| Zod | Request validation |
| Vitest and jsdom | Unit tests |
| Playwright | Drives Chromium for the end-to-end and soak tests |
| tsx | Runs TypeScript scripts without a build step |
