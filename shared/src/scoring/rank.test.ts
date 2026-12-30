import { describe, expect, it } from "vitest";
import { rankFor } from "./rank";

describe("rankFor", () => {
  it.each([
    [0, "Mist"],
    [599, "Mist"],
    [600, "Cirrus"],
    [1199, "Cirrus"],
    [1200, "Cumulus"],
    [1799, "Cumulus"],
    [1800, "Cumulonimbus"],
    [2399, "Cumulonimbus"],
    [2400, "Stratosphere"],
    [3000, "Stratosphere"],
  ])("maps %i to %s", (total, rank) => {
    expect(rankFor(total)).toBe(rank);
  });

  it("rejects totals outside the valid range", () => {
    expect(() => rankFor(-1)).toThrow(RangeError);
    expect(() => rankFor(3001)).toThrow(RangeError);
  });
});
