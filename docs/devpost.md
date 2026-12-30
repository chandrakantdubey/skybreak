# Devpost draft

## Tagline

A 90-second aim lab for a booth: flick, track, react, and leave with a skill profile.

## What it does

Skybreak is a mini game for an esports event booth. A player clicks once and gets three 30-second tests: flicking to targets, tracking a moving drone, and reacting to a signal. At the end they see a three-axis skill profile, a rank, and how they compare with everyone who played today. They enter initials and see the board, which also runs live on a second monitor. Then the game resets for the next person on its own.

## How we built it

TypeScript throughout. The game uses Phaser 3 and Vite. The leaderboard is a small Fastify server that appends each score to a log on disk, so a power cut cannot corrupt it. The rules for scoring and cheat checks are shared by the client and server, and the server recomputes every score from raw stats. The game falls back to browser storage when there is no server, so it works offline and from a static host. Art is drawn in code and sound is synthesized, so the project has no assets.

## Challenges

A test bot plays the real game in a browser for hundreds of runs at up to 20× speed. That soak test found a bug no unit test caught: at high speed, a phase that finished mid-frame skipped every phase after it. The bot counted 133 runs while only 6 scores reached the server.

## What's next

Tune scoring from playtests, add more modes, and let event staff set the run length.

## Built with

TypeScript, Phaser, Vite, Fastify, Vitest, Playwright, WebAudio.
