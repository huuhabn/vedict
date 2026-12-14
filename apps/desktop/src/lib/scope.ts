export function isScopeOverridden(
  targetLang: string,
  domain: string,
  defaultTargetLang: string,
  defaultDomain: string,
): boolean {
  return targetLang !== defaultTargetLang || domain !== defaultDomain;
}
