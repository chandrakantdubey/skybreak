import { describe, expect, it, vi } from "vitest";
import { chooseStoreMode } from "./storeMode";

const ok = () => Promise.resolve(new Response("{}", { status: 200 }));
const missing = () => Promise.resolve(new Response("", { status: 404 }));
const unreachable = () => Promise.reject(new TypeError("connection refused"));

describe("chooseStoreMode", () => {
  it("uses local storage when asked to in the query", async () => {
    const probe = vi.fn(ok);
    expect(await chooseStoreMode("?mode=local", probe)).toBe("local");
    expect(probe).not.toHaveBeenCalled();
  });

  it("uses the server when it answers", async () => {
    expect(await chooseStoreMode("", ok)).toBe("server");
  });

  it("uses local storage on a static host with no API", async () => {
    expect(await chooseStoreMode("", missing)).toBe("local");
  });

  it("keeps trying the server when it is expected but not answering", async () => {
    expect(await chooseStoreMode("", unreachable)).toBe("server");
  });
});
