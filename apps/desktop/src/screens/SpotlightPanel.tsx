import { useEffect, useMemo, useState } from "react";
import {
  SearchableDropdown,
  TermDetail,
  TermList,
  useI18n,
  type TermListItem,
} from "@vedict/ui";
import { searchTerms, type AppSettings } from "../lib/api";
import { domainOptionList, languageOptions, domainLabel } from "../lib/labels";
import { isScopeOverridden } from "../lib/scope";

type SpotlightPanelProps = {
  settings: AppSettings;
  onClose: () => void;
  onOpenMain?: (id: string) => void;
};

export function SpotlightPanel({
  settings,
  onClose,
  onOpenMain,
}: SpotlightPanelProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [targetLang, setTargetLang] = useState<string>(settings.defaultTargetLang);
  const [domain, setDomain] = useState<string>(settings.defaultDomain);
  const [items, setItems] = useState<TermListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>();

  useEffect(() => {
    setTargetLang(settings.defaultTargetLang);
    setDomain(settings.defaultDomain);
  }, [settings.defaultDomain, settings.defaultTargetLang]);

  useEffect(() => {
    let cancelled = false;
    void searchTerms(query, targetLang, domain).then((result) => {
      if (cancelled) {
        return;
      }
      const next = result.hits.map((hit) => ({
        id: hit.term.id,
        headword: hit.term.headword,
        meaning: hit.translation.meaning,
        definition: hit.translation.definition,
        targetLang: hit.translation.targetLang,
        domain: domainLabel(hit.term.domain),
        domainCode: hit.term.domain,
        ipa: hit.term.ipa,
        standard: hit.term.standard,
        example: hit.translation.example,
      }));
      setItems(next);
      setSelectedId((current) =>
        next.some((item) => item.id === current) ? current : next[0]?.id,
      );
    });
    return () => {
      cancelled = true;
    };
  }, [domain, query, settings.uiLanguage, targetLang]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const index = items.findIndex((item) => item.id === selectedId);
        const delta = event.key === "ArrowDown" ? 1 : -1;
        const next = items[Math.max(0, Math.min(items.length - 1, index + delta))];
        if (next) {
          setSelectedId(next.id);
        }
      }
      if (event.key === "Enter" && selectedId) {
        onOpenMain?.(selectedId);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items, onClose, onOpenMain, selectedId]);

  const selected = useMemo(
    () => items.find((item) => item.id === selectedId),
    [items, selectedId],
  );
  const overridden = isScopeOverridden(
    targetLang,
    domain,
    settings.defaultTargetLang,
    settings.defaultDomain,
  );

  return (
    <div className="vd-spotlight" role="dialog" aria-label={t("spotlightAria")}>
      <div className="vd-spotlight-bar">
        <input
          autoFocus
          value={query}
          placeholder={t("spotlightPlaceholder")}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button type="button" className="vd-text-btn" onClick={onClose}>
          {t("close")}
        </button>
      </div>
      <div className="vd-spotlight-scope">
        <SearchableDropdown
          label={t("language")}
          value={targetLang}
          options={languageOptions()}
          onChange={setTargetLang}
        />
        <SearchableDropdown
          label={t("domain")}
          value={domain}
          options={domainOptionList()}
          onChange={setDomain}
        />
        {overridden ? (
          <button
            type="button"
            className="vd-text-btn"
            onClick={() => {
              setTargetLang(settings.defaultTargetLang);
              setDomain(settings.defaultDomain);
            }}
          >
            {t("resetSettings")}
          </button>
        ) : (
          <span className="vd-plain-meta">{t("scopeDefault")}</span>
        )}
      </div>
      <div className="vd-spotlight-split">
        <div className="vd-scroll">
          <TermList items={items} selectedId={selectedId} onSelect={setSelectedId} />
        </div>
        <div className="vd-scroll">
          <TermDetail term={selected} />
        </div>
      </div>
      <footer className="vd-plain-meta">{t("spotlightFooter")}</footer>
    </div>
  );
}
