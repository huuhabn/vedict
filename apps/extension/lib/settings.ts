import { applyUiLocale } from "@vedict/ui";

export type ExtSettings = {
  themeMode: "sync" | "light" | "dark";
  uiLanguage: "ar" | "en" | "vi";
  inheritScope: boolean;
  defaultTargetLang: string;
  defaultDomain: string;
  popupShortcut: string;
  autoPopover: boolean;
  selectionModifier: "none" | "alt" | "cmd";
  autoScan: boolean;
  blocklist: string[];
  bridgeUrl: string;
  pairingToken: string;
  aiBridge: boolean;
  offlineFallback: boolean;
  permMode: "activeTab" | "allDocs";
};

export type DesktopAppearance = {
  themeMode?: string;
  themePreset?: string;
  accent?: string;
  uiFont?: string;
};

export type ResolvedExtAppearance = {
  theme: "light" | "dark";
  themePreset: string;
  accent?: string;
  uiFont: string;
};

export const DEFAULT_EXT_SETTINGS: ExtSettings = {
  themeMode: "sync",
  uiLanguage: "vi",
  inheritScope: true,
  defaultTargetLang: "vi",
  defaultDomain: "all",
  popupShortcut: "Alt+V",
  autoPopover: true,
  selectionModifier: "none",
  autoScan: true,
  blocklist: ["mail.google.com", "notion.so"],
  bridgeUrl: "http://127.0.0.1:47821",
  pairingToken: "",
  aiBridge: true,
  offlineFallback: true,
  permMode: "allDocs",
};

function hasChromeStorage(): boolean {
  return typeof chrome !== "undefined" && Boolean(chrome.storage?.local);
}

function systemPrefersDark(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

export async function loadExtSettings(): Promise<ExtSettings> {
  if (hasChromeStorage()) {
    const stored = await chrome.storage.local.get("vedict.ext.settings");
    return { ...DEFAULT_EXT_SETTINGS, ...(stored["vedict.ext.settings"] ?? {}) };
  }
  const raw = localStorage.getItem("vedict.ext.settings");
  return raw ? { ...DEFAULT_EXT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_EXT_SETTINGS;
}

export async function saveExtSettings(settings: ExtSettings): Promise<ExtSettings> {
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ "vedict.ext.settings": settings });
    return settings;
  }
  localStorage.setItem("vedict.ext.settings", JSON.stringify(settings));
  return settings;
}

export function resolveExtAppearance(
  settings: ExtSettings,
  desktop?: DesktopAppearance | string | null,
): ResolvedExtAppearance {
  const scope: DesktopAppearance =
    typeof desktop === "string" ? { themeMode: desktop } : (desktop ?? {});

  let theme: "light" | "dark";
  if (settings.themeMode === "sync") {
    if (scope.themeMode === "dark") {
      theme = "dark";
    } else if (scope.themeMode === "light") {
      theme = "light";
    } else {
      theme = systemPrefersDark() ? "dark" : "light";
    }
  } else {
    theme = settings.themeMode;
  }

  return {
    theme,
    themePreset: scope.themePreset || "macos-classic",
    accent: scope.accent && scope.accent !== "blue" ? scope.accent : undefined,
    uiFont:
      scope.uiFont && ["open-sans", "sf-pro", "inter", "system"].includes(scope.uiFont)
        ? scope.uiFont
        : "open-sans",
  };
}

export function applyExtAppearance(
  settings: ExtSettings,
  desktop?: DesktopAppearance | string | null,
  target: HTMLElement = document.documentElement,
): ResolvedExtAppearance {
  const resolved = resolveExtAppearance(settings, desktop);
  target.dataset.theme = resolved.theme;
  target.dataset.themePreset = resolved.themePreset;
  if (resolved.accent) {
    target.dataset.accent = resolved.accent;
  } else {
    delete target.dataset.accent;
  }
  target.dataset.uiFont = resolved.uiFont;
  applyUiLocale(settings.uiLanguage, target);
  return resolved;
}
