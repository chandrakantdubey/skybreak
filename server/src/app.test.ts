import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "./app";

const stats = {
  flick: { spawned: 20, hits: 20, clicks: 20, hitTimesMs: Array(20).fill(250) },
  track: { onTargetMs: 15000, totalMs: 30000 },
  react: { reactionTimesMs: [200, 200, 200], falseStarts: 0 },
};

let dir: string;
let app: FastifyInstance;
let clock: Date;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "skybreak-app-"));
  clock = new Date(2026, 4, 10, 12, 0, 0);
  app = await buildApp({ dataDir: dir, now: () => clock });
});

afterEach(async () => {
  await app.close();
  await rm(dir, { recursive: true, force: true });
});

const post = (body: unknown, remoteAddress?: string) =>
  app.inject({ method: "POST", url: "/api/scores", payload: body as object, remoteAddress });

describe("POST /api/scores", () => {
  it("stores a run and recomputes the score on the server", async () => {
    const response = await post({ initials: "abc", stats, score: { total: 3000 } });
    expect(response.statusCode).toBe(201);
    const body = response.json();
    expect(body.entry.initials).toBe("ABC");
    expect(body.entry.score).toEqual({ flick: 1000, track: 500, react: 1000, total: 2500 });
    expect(body.entry.rank).toBe("Stratosphere");
    expect(body.entry.day).toBe("2026-05-10");
    expect(body.percentile).toEqual({ today: 100, allTime: 100 });
  });

  it("rejects malformed bodies", async () => {
    expect((await post({ initials: "abc" })).statusCode).toBe(400);
    expect((await post({ initials: "AB1", stats })).statusCode).toBe(400);
  });

  it("rejects implausible stats", async () => {
    const cheat = { ...stats, flick: { ...stats.flick, hits: 21 } };
    const response = await post({ initials: "ABC", stats: cheat });
    expect(response.statusCode).toBe(422);
    expect(response.json().error).toMatch(/hits/);
  });

  it("rejects oversized bodies", async () => {
    const big = { initials: "ABC", stats, pad: "x".repeat(100_000) };
    expect((await post(big)).statusCode).toBe(413);
  });
});

describe("GET /api/scores", () => {
  it("returns today's board sorted and limited", async () => {
    await post({ initials: "AAA", stats });
    const weaker = { ...stats, track: { onTargetMs: 0, totalMs: 30000 } };
    await post({ initials: "BBB", stats: weaker });
    const response = await app.inject({ method: "GET", url: "/api/scores?scope=today&limit=1" });
    expect(response.json().entries.map((e: { initials: string }) => e.initials)).toEqual(["AAA"]);
  });

  it("separates today from all-time across a day rollover", async () => {
    await post({ initials: "OLD", stats });
    clock = new Date(2026, 4, 11, 9, 0, 0);
    await post({ initials: "NEW", stats });
    const today = await app.inject({ method: "GET", url: "/api/scores?scope=today" });
    const all = await app.inject({ method: "GET", url: "/api/scores?scope=all" });
    expect(today.json().entries).toHaveLength(1);
    expect(all.json().entries).toHaveLength(2);
  });

  it("rejects an invalid scope", async () => {
    const response = await app.inject({ method: "GET", url: "/api/scores?scope=week" });
    expect(response.statusCode).toBe(400);
  });
});

describe("GET /api/percentile", () => {
  it("compares a total against today and all time", async () => {
    await post({ initials: "AAA", stats });
    const response = await app.inject({ method: "GET", url: "/api/percentile?total=2600" });
    expect(response.json()).toEqual({ today: 100, allTime: 100 });
    const low = await app.inject({ method: "GET", url: "/api/percentile?total=100" });
    expect(low.json()).toEqual({ today: 0, allTime: 0 });
  });

  it("rejects an invalid total", async () => {
    const response = await app.inject({ method: "GET", url: "/api/percentile?total=abc" });
    expect(response.statusCode).toBe(400);
  });
});

describe("admin routes", () => {
  it("resets only today's board", async () => {
    await post({ initials: "OLD", stats });
    clock = new Date(2026, 4, 11, 9, 0, 0);
    await post({ initials: "NEW", stats });
    const reset = await app.inject({ method: "POST", url: "/api/admin/reset-day" });
    expect(reset.statusCode).toBe(204);
    const all = await app.inject({ method: "GET", url: "/api/scores?scope=all" });
    expect(all.json().entries.map((e: { initials: string }) => e.initials)).toEqual(["OLD"]);
  });

  it("refuses non-local callers", async () => {
    const reset = await app.inject({
      method: "POST",
      url: "/api/admin/reset-day",
      remoteAddress: "192.168.1.20",
    });
    expect(reset.statusCode).toBe(403);
    const csv = await app.inject({
      method: "GET",
      url: "/api/admin/export.csv",
      remoteAddress: "192.168.1.20",
    });
    expect(csv.statusCode).toBe(403);
  });

  it("exports CSV", async () => {
    await post({ initials: "AAA", stats });
    const response = await app.inject({ method: "GET", url: "/api/admin/export.csv" });
    expect(response.headers["content-type"]).toContain("text/csv");
    const [header, row] = response.body.trim().split("\n");
    expect(header).toBe("at,day,initials,rank,flick,track,react,total");
    expect(row).toMatch(/AAA,Stratosphere,1000,500,1000,2500$/);
  });
});

describe("GET /api/events", () => {
  it("streams new scores and resets", async () => {
    await app.listen({ port: 0, host: "127.0.0.1" });
    const { port } = app.server.address() as AddressInfo;
    const controller = new AbortController();
    const response = await fetch(`http://127.0.0.1:${port}/api/events`, { signal: controller.signal });
    expect(response.headers.get("content-type")).toContain("text/event-stream");
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let received = "";
    const readUntil = async (needle: string) => {
      while (!received.includes(needle)) {
        const { value, done } = await reader.read();
        if (done) break;
        received += decoder.decode(value);
      }
    };

    await readUntil("ready");
    await fetch(`http://127.0.0.1:${port}/api/scores`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ initials: "AAA", stats }),
    });
    await readUntil("event: score");
    await fetch(`http://127.0.0.1:${port}/api/admin/reset-day`, { method: "POST" });
    await readUntil("event: reset");
    controller.abort();

    expect(received).toContain("event: score");
    expect(received).toContain('"initials":"AAA"');
    expect(received).toContain("event: reset");
  });
});

describe("GET /api/health", () => {
  it("reports ok", async () => {
    const response = await app.inject({ method: "GET", url: "/api/health" });
    expect(response.json()).toEqual({ status: "ok" });
  });
});
