import { createContext, useContext, useMemo, type ReactNode } from "react";
import {
  resolveUiLanguage,
  translate,
  type MessageKey,
  type UiLanguage,
} from "./i18n";

type I18nValue = {
  lang: UiLanguage;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
};

const I18nContext = createContext<I18nValue>({
  lang: "vi",
  t: (key, vars) => translate("vi", key, vars),
});

export function I18nProvider({
  lang,
  children,
}: {
  lang?: string | null;
  children: ReactNode;
}) {
  const resolved = resolveUiLanguage(lang);
  const value = useMemo<I18nValue>(
    () => ({
      lang: resolved,
      t: (key, vars) => translate(resolved, key, vars),
    }),
    [resolved],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}
