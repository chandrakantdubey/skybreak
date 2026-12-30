import { openScoreLog } from "../src/scoreLog";

const dir = process.argv[2];
if (!dir) throw new Error("data dir required");

const log = await openScoreLog(dir, { snapshotEvery: 7 });
process.stdout.write("ready\n");

for (let i = 0; ; i++) {
  await log.addScore({
    id: `${process.pid}-${i}`,
    initials: "AAA",
    day: "2026-01-01",
    at: "2026-01-01T10:00:00.000Z",
    score: { flick: 1, track: 1, react: 1, total: 3 },
    rank: "Mist",
  });
}
