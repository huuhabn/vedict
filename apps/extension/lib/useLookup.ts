import { useEffect, useMemo, useState } from "react";
import type { TermListItem } from "@vedict/ui";
import { fetchScope, searchTerms } from "./bridge";
import { domainLabel, isScopeOverridden } from "./labels";
import { resolveUiLanguage } from "@vedict/ui";
import {
  applyExtAppearance,
  loadExtSettings,
  type ExtSettings,
} from "./settings";

export function useLookup(initialQuery = "") {
  const [settings, setSettings] = useState<ExtSettings | null>(null);
  const [query, setQuery] = useState(initialQuery);
  const [targetLang, setTargetLang] = useState("vi");
  const [domain, setDomain] = useState("all");
  const [items, setItems] = useState<TermListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const [elapsedMs, setElapsedMs] = useState(0);
  const [source, setSource] = useState<"bridge" | "cache">("cache");

  useEffect(() => {
    void (async () => {
      const loaded = await loadExtSettings();
      const scope = await fetchScope();
      const next = {
        ...loaded,
        defaultTargetLang:
          loaded.inheritScope && scope ? scope.defaultTargetLang : loaded.defaultTargetLang,
        defaultDomain: loaded.inheritScope && scope ? scope.defaultDomain : loaded.defaultDomain,
      };
      setSettings(next);
      applyExtAppearance(next, scope?.themeMode);
      setTargetLang(next.defaultTargetLang);
      setDomain(next.defaultDomain);
    })();
  }, []);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      void searchTerms(query, targetLang, domain).then((result) => {
        const next = result.hits.map((hit) => ({
          id: hit.term.id,
          headword: hit.term.headword,
          meaning: hit.translation.meaning,
          definition: hit.translation.definition,
          targetLang: hit.translation.targetLang,
          domain: domainLabel(hit.term.domain, resolveUiLanguage(settings?.uiLanguage)),
          domainCode: hit.term.domain,
        }));
        setItems(next);
        setElapsedMs(result.elapsedMs);
        setSource(result.source);
        setSelectedId((current) =>
          next.some((item) => item.id === current) ? current : next[0]?.id,
        );
      });
    }, 80);
    return () => window.clearTimeout(handle);
  }, [domain, query, settings?.uiLanguage, targetLang]);

  const overridden = useMemo(() => {
    if (!settings) {
      return false;
    }
    return isScopeOverridden(
      targetLang,
      domain,
      settings.defaultTargetLang,
      settings.defaultDomain,
    );
  }, [domain, settings, targetLang]);

  function resetScope() {
    if (!settings) {
      return;
    }
    setTargetLang(settings.defaultTargetLang);
    setDomain(settings.defaultDomain);
  }

  return {
    settings,
    query,
    setQuery,
    targetLang,
    setTargetLang,
    domain,
    setDomain,
    items,
    selectedId,
    setSelectedId,
    elapsedMs,
    source,
    overridden,
    resetScope,
  };
}
