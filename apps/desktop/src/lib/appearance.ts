import { applyUiLocale } from "@vedict/ui";
import type { AppSettings } from "./api";

const VALID_UI_FONTS = new Set(["open-sans", "sf-pro", "inter", "system"]);

export function resolveUiFont(uiFont?: string | null): string {
  return uiFont && VALID_UI_FONTS.has(uiFont) ? uiFont : "open-sans";
}

export function applyAppearance(settings: AppSettings): void {
  const root = document.documentElement;
  applyUiLocale(settings.uiLanguage, root);
  const theme =
    settings.themeMode === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : settings.themeMode;
  root.dataset.theme = theme;
  root.dataset.themePreset = settings.themePreset;
  if (settings.accent === "blue") {
    delete root.dataset.accent;
  } else {
    root.dataset.accent = settings.accent;
  }
  root.dataset.density = settings.density;
  root.dataset.radius = settings.radius;
  root.dataset.uiFont = resolveUiFont(settings.uiFont);
}
