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

export function applyExtAppearance(settings: ExtSettings, desktopTheme?: string): void {
  const theme =
    settings.themeMode === "sync"
      ? desktopTheme === "dark"
        ? "dark"
        : "light"
      : settings.themeMode;
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.uiFont = "open-sans";
  applyUiLocale(settings.uiLanguage);
}
