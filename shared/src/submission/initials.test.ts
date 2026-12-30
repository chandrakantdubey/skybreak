import { describe, expect, it } from "vitest";
import { isValidInitials, normalizeInitials } from "./initials";

describe("normalizeInitials", () => {
  it("uppercases and trims", () => {
    expect(normalizeInitials(" abc ")).toBe("ABC");
  });
});

describe("isValidInitials", () => {
  it("accepts three letters", () => {
    expect(isValidInitials("ABC")).toBe(true);
  });

  it.each(["AB", "ABCD", "A1C", "A C", "", "abc"])("rejects %j", (value) => {
    expect(isValidInitials(value)).toBe(false);
  });

  it("rejects blocklisted words", () => {
    expect(isValidInitials("ASS")).toBe(false);
    expect(isValidInitials("KKK")).toBe(false);
  });
});
