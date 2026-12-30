# Skybreak guidelines

## Project

TypeScript monorepo with npm workspaces:

- `shared/`: pure rules used by client and server. No DOM, no Node APIs.
- `server/`: Fastify leaderboard.
- `web/`: Phaser game and board page.
- `scripts/`: browser bot, end-to-end and soak tests, kiosk launcher.

Tuning values live in `shared/src/config` and `web/src/config`. Do not hard-code numbers in scenes.

## Workflow

- Write or update the test first, run it and see it fail, then write the code.
- Game rules go in `web/src/core` as plain objects with tests. Scenes only draw and forward input.
- Scenes finish by calling `advance()`. They never start other scenes.
- Run `npm run check` before every commit. It must pass.
- Run `npm run e2e` after changing a scene or the server.

## Style

- Strict TypeScript, no `any`, no unused code.
- No comments that repeat the code. No emojis.
- Small commits with a plain subject line. End the message with `Agent: junie`.
- Stage files by path. Never use `git add -A`.

## Content rules

- No Riot Games or Cloud9 names, logos, art or audio.
- Art is drawn in code. Sound is synthesized in `web/src/audio/synth.ts`. Do not add asset files.
