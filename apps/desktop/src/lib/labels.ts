import {
  domainLabel as uiDomainLabel,
  domainOptions,
  resolveUiLanguage,
  targetLanguageOptions,
  translate,
  type UiLanguage,
} from "@vedict/ui";

export function currentUiLang(): UiLanguage {
  if (typeof document === "undefined") {
    return "vi";
  }
  return resolveUiLanguage(document.documentElement.dataset.uiLang);
}

export function languageOptions(lang: UiLanguage = currentUiLang()) {
  return targetLanguageOptions(lang);
}

export function domainOptionList(lang: UiLanguage = currentUiLang()) {
  return domainOptions(lang);
}

export const LANGUAGE_OPTIONS = languageOptions("vi");
export const DOMAIN_OPTIONS = domainOptionList("vi");

export const FONT_OPTIONS = [
  { value: "open-sans", labelKey: "fontOpenSans" as const },
  { value: "sf-pro", labelKey: "fontSfPro" as const },
  { value: "inter", labelKey: "fontInter" as const },
  { value: "system", labelKey: "fontSystem" as const },
];

export const THEME_PRESETS = [
  { value: "macos-classic", labelKey: "presetMacos" as const, descKey: "presetMacosDesc" as const },
  { value: "warm-paper", labelKey: "presetWarm" as const, descKey: "presetWarmDesc" as const },
  { value: "nordic-slate", labelKey: "presetNordic" as const, descKey: "presetNordicDesc" as const },
  { value: "clinical-sage", labelKey: "presetSage" as const, descKey: "presetSageDesc" as const },
  { value: "high-contrast", labelKey: "presetContrast" as const, descKey: "presetContrastDesc" as const },
  { value: "neutral-mono", labelKey: "presetMono" as const, descKey: "presetMonoDesc" as const },
];

export const ACCENT_OPTIONS = [
  { value: "blue", label: "Mac Blue" },
  { value: "teal", label: "Clinical Teal" },
  { value: "terracotta", label: "Terracotta" },
  { value: "amber", label: "Amber" },
  { value: "graphite", label: "Graphite" },
];

export function domainLabel(domain: string, lang: UiLanguage = currentUiLang()): string {
  return uiDomainLabel(lang, domain);
}

export function labelFor(key: Parameters<typeof translate>[1], lang: UiLanguage = currentUiLang()) {
  return translate(lang, key);
}
