import { describe, expect, it } from "vitest";

function classify(word: string, existing: string[]): "new_term" | "translation_edit" {
  return existing.some((item) => item.toLowerCase() === word.trim().toLowerCase())
    ? "translation_edit"
    : "new_term";
}

describe("contribution classification", () => {
  it("marks existing headwords as translation_edit", () => {
    expect(classify("Idempotent", ["idempotent"])).toBe("translation_edit");
  });

  it("marks unknown headwords as new_term", () => {
    expect(classify("circuit breaker", ["idempotent"])).toBe("new_term");
  });
});
