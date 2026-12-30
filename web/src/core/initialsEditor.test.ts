import { describe, expect, it } from "vitest";
import { createInitialsEditor } from "./initialsEditor";

describe("createInitialsEditor", () => {
  it("starts at AAA", () => {
    expect(createInitialsEditor().value).toBe("AAA");
  });

  it("cycles a slot forward and backward with wrap-around", () => {
    const editor = createInitialsEditor();
    editor.step(0, 1);
    expect(editor.value).toBe("BAA");
    editor.step(1, -1);
    expect(editor.value).toBe("BZA");
    for (let i = 0; i < 26; i++) editor.step(2, 1);
    expect(editor.value).toBe("BZA");
  });

  it("reports validity against the blocklist", () => {
    const editor = createInitialsEditor();
    expect(editor.valid).toBe(true);
    const steps = [18, 4, 23];
    steps.forEach((count, slot) => {
      for (let i = 0; i < count; i++) editor.step(slot, 1);
    });
    expect(editor.valid).toBe(false);
  });
});
