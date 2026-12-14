import { describe, expect, it } from "vitest";
import { isScopeOverridden } from "./scope";

describe("isScopeOverridden", () => {
  it("is false when lookup scope matches Settings defaults", () => {
    expect(isScopeOverridden("vi", "all", "vi", "all")).toBe(false);
  });

  it("is true when language or domain is temporarily changed", () => {
    expect(isScopeOverridden("ja", "all", "vi", "all")).toBe(true);
    expect(isScopeOverridden("vi", "tech", "vi", "all")).toBe(true);
  });
});
