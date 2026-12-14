import { describe, expect, it } from "vitest";
import { applyUiLocale, resolveUiLanguage, translate } from "@vedict/ui";

describe("UI localization", () => {
  it("keeps ar, en, and vi and falls back to vi", () => {
    expect(resolveUiLanguage("ar")).toBe("ar");
    expect(resolveUiLanguage("en")).toBe("en");
    expect(resolveUiLanguage("vi")).toBe("vi");
    expect(resolveUiLanguage("ja")).toBe("vi");
  });

  it("translates the same key in all three UI languages", () => {
    expect(translate("vi", "navLookup")).toBe("Tra cứu chi tiết");
    expect(translate("en", "navLookup")).toBe("Detailed lookup");
    expect(translate("ar", "navLookup")).toBe("بحث مفصل");
  });

  it("sets rtl direction for Arabic", () => {
    const root = { lang: "", dir: "", dataset: {} } as HTMLElement;
    expect(applyUiLocale("ar", root)).toBe("ar");
    expect(root.dir).toBe("rtl");
    expect(root.lang).toBe("ar");
    applyUiLocale("en", root);
    expect(root.dir).toBe("ltr");
  });
});
