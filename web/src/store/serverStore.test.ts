import { describe, expect, it, vi } from "vitest";
import type { Submission } from "@skybreak/shared";
import { createServerStore } from "./serverStore";
import { RejectedError } from "./types";

const submission = { initials: "AAA", stats: {} } as unknown as Submission;
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("createServerStore", () => {
  it("posts submissions and returns the server result", async () => {
    const payload = { entry: { id: "1" }, percentile: { today: 50, allTime: 60 } };
    const fetchFn = vi.fn().mockResolvedValue(json(201, payload));
    const result = await createServerStore("http://x", fetchFn).submit(submission);
    expect(result).toEqual(payload);
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(url).toBe("http://x/api/scores");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual(submission);
  });

  it("surfaces the server's rejection reason", async () => {
    const fetchFn = vi.fn().mockResolvedValue(json(422, { error: "hits exceed clicks" }));
    await expect(createServerStore("", fetchFn).submit(submission)).rejects.toThrow(
      /hits exceed clicks/,
    );
  });

  it("marks client errors as rejections and server errors as outages", async () => {
    const rejected = vi.fn().mockResolvedValue(json(422, { error: "no" }));
    await expect(createServerStore("", rejected).submit(submission)).rejects.toBeInstanceOf(RejectedError);
    const broken = vi.fn().mockResolvedValue(json(500, { error: "boom" }));
    const error = await createServerStore("", broken).submit(submission).catch((e: unknown) => e);
    expect(error).not.toBeInstanceOf(RejectedError);
  });

  it("requests the board with scope and limit", async () => {
    const fetchFn = vi.fn().mockResolvedValue(json(200, { entries: [{ id: "1" }] }));
    const entries = await createServerStore("", fetchFn).top("all", 5);
    expect(fetchFn.mock.calls[0]![0]).toBe("/api/scores?scope=all&limit=5");
    expect(entries).toEqual([{ id: "1" }]);
  });

  it("requests percentiles", async () => {
    const fetchFn = vi.fn().mockResolvedValue(json(200, { today: 10, allTime: 20 }));
    expect(await createServerStore("", fetchFn).percentile(1500)).toEqual({ today: 10, allTime: 20 });
    expect(fetchFn.mock.calls[0]![0]).toBe("/api/percentile?total=1500");
  });

  it("throws on network failure", async () => {
    const fetchFn = vi.fn().mockRejectedValue(new TypeError("offline"));
    await expect(createServerStore("", fetchFn).top("today", 5)).rejects.toThrow();
  });
});
