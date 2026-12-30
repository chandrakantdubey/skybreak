import { EventEmitter } from "node:events";
import { randomUUID } from "node:crypto";
import Fastify, { type FastifyInstance, type FastifyRequest } from "fastify";
import {
  buildEntry,
  checkPlausibility,
  dayKey,
  parseSubmission,
  percentile,
  topEntries,
  type ScoreEntry,
} from "@skybreak/shared";
import { toCsv } from "./csv";
import { openScoreLog } from "./scoreLog";

export interface AppOptions {
  dataDir: string;
  now?: () => Date;
}

const BODY_LIMIT = 16 * 1024;
const MAX_LIMIT = 100;
const LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);

const isLocal = (request: FastifyRequest): boolean => LOOPBACK.has(request.ip);

export async function buildApp(options: AppOptions): Promise<FastifyInstance> {
  const now = options.now ?? (() => new Date());
  const log = await openScoreLog(options.dataDir);
  const events = new EventEmitter();
  events.setMaxListeners(0);
  const app = Fastify({ bodyLimit: BODY_LIMIT });

  const today = (): ScoreEntry[] => log.entries().filter((e) => e.day === dayKey(now()));

  const percentilesFor = (total: number) => ({
    today: percentile(total, today()),
    allTime: percentile(total, log.entries()),
  });

  app.get("/api/health", async () => ({ status: "ok" }));

  app.post("/api/scores", async (request, reply) => {
    const parsed = parseSubmission(request.body);
    if (!parsed.ok) return reply.code(400).send({ error: parsed.reason });
    const plausible = checkPlausibility(parsed.value.stats);
    if (!plausible.ok) return reply.code(422).send({ error: plausible.reason });

    const entry = buildEntry(parsed.value, randomUUID(), now());
    const percentiles = percentilesFor(entry.score.total);
    await log.addScore(entry);
    events.emit("score", entry);
    return reply.code(201).send({ entry, percentile: percentiles });
  });

  app.get<{ Querystring: { scope?: string; limit?: string } }>("/api/scores", async (request, reply) => {
    const scope = request.query.scope ?? "today";
    if (scope !== "today" && scope !== "all") return reply.code(400).send({ error: "invalid scope" });
    const requested = Number(request.query.limit ?? 10);
    const limit = Number.isInteger(requested) && requested > 0 ? Math.min(requested, MAX_LIMIT) : 10;
    const source = scope === "today" ? today() : log.entries();
    return { entries: topEntries(source, limit) };
  });

  app.get<{ Querystring: { total?: string } }>("/api/percentile", async (request, reply) => {
    const total = Number(request.query.total);
    if (!Number.isFinite(total) || total < 0 || total > 3000) {
      return reply.code(400).send({ error: "invalid total" });
    }
    return percentilesFor(total);
  });

  app.get("/api/events", (request, reply) => {
    reply.hijack();
    reply.raw.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-cache",
      connection: "keep-alive",
    });
    const send = (event: string, data: unknown): void => {
      reply.raw.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };
    const onScore = (entry: ScoreEntry): void => send("score", entry);
    const onReset = (): void => send("reset", {});
    events.on("score", onScore);
    events.on("reset", onReset);
    send("ready", {});
    const heartbeat = setInterval(() => reply.raw.write(": ping\n\n"), 15000);
    request.raw.on("close", () => {
      clearInterval(heartbeat);
      events.off("score", onScore);
      events.off("reset", onReset);
    });
  });

  app.post("/api/admin/reset-day", async (request, reply) => {
    if (!isLocal(request)) return reply.code(403).send({ error: "local only" });
    const date = now();
    await log.resetDay(dayKey(date), date.toISOString());
    events.emit("reset");
    return reply.code(204).send();
  });

  app.get("/api/admin/export.csv", async (request, reply) => {
    if (!isLocal(request)) return reply.code(403).send({ error: "local only" });
    return reply.type("text/csv").send(toCsv(log.entries()));
  });

  app.addHook("onClose", async () => {
    await log.close();
  });

  return app;
}
