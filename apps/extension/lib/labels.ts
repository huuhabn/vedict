import {
  domainLabel as uiDomainLabel,
  domainOptions,
  resolveUiLanguage,
  targetLanguageOptions,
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

export function domainLabel(domain: string, lang: UiLanguage = currentUiLang()): string {
  return uiDomainLabel(lang, domain);
}

export function isScopeOverridden(
  targetLang: string,
  domain: string,
  defaultTargetLang: string,
  defaultDomain: string,
): boolean {
  return targetLang !== defaultTargetLang || domain !== defaultDomain;
}
