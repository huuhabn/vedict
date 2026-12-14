import { useEffect, useMemo, useState } from "react";
import { resolveUiLanguage, type TermListItem } from "@vedict/ui";
import { fetchScope, searchTerms, type BridgeScope } from "./bridge";
import { domainLabel, isScopeOverridden } from "./labels";
import {
  applyExtAppearance,
  loadExtSettings,
  type ExtSettings,
} from "./settings";

export function useLookup(
  initialQuery = "",
  options?: { applyToDocument?: boolean },
) {
  const applyToDocument = options?.applyToDocument ?? true;
  const [settings, setSettings] = useState<ExtSettings | null>(null);
  const [bridgeScope, setBridgeScope] = useState<BridgeScope | null>(null);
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
      setBridgeScope(scope);
      setSettings(next);
      if (applyToDocument) {
        applyExtAppearance(next, scope);
      }
      setTargetLang(next.defaultTargetLang);
      setDomain(next.defaultDomain);
    })();
  }, [applyToDocument]);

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
          ipa: hit.term.ipa,
          standard: hit.term.standard,
          example: hit.translation.example,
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
    bridgeScope,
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
