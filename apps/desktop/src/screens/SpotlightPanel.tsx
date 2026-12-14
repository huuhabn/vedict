import { useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  ScopeBar,
  SearchableDropdown,
  SearchInput,
  StatusBar,
  TermDetail,
  TermList,
  useI18n,
  type TermListItem,
} from "@vedict/ui";
import { searchTerms, type AppSettings } from "../lib/api";
import { domainLabel, domainOptionList, languageOptions } from "../lib/labels";
import { mapHitToTermItem } from "../lib/mappers";
import { isScopeOverridden } from "../lib/scope";

type SpotlightPanelProps = {
  settings: AppSettings;
  standalone?: boolean;
  onClose: () => void;
  onOpenMain?: (id: string) => void;
};

export function SpotlightPanel({
  settings,
  standalone = false,
  onClose,
  onOpenMain,
}: SpotlightPanelProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [targetLang, setTargetLang] = useState<string>(settings.defaultTargetLang);
  const [domain, setDomain] = useState<string>(settings.defaultDomain);
  const [items, setItems] = useState<TermListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const masterRef = useRef<HTMLDivElement>(null);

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
      const next = result.hits.map(mapHitToTermItem);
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
    if (!selectedId || !masterRef.current) {
      return;
    }
    const rows = masterRef.current.querySelectorAll<HTMLButtonElement>("[data-term-id]");
    for (const row of rows) {
      if (row.dataset.termId === selectedId) {
        row.scrollIntoView({ block: "nearest" });
        break;
      }
    }
  }, [selectedId]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented) {
        return;
      }
      const active = document.activeElement as HTMLElement | null;
      const inDropdown = Boolean(active?.closest(".vd-dropdown-popover"));

      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (inDropdown) {
        return;
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        if (items.length === 0) {
          return;
        }
        event.preventDefault();
        const index = items.findIndex((item) => item.id === selectedId);
        const start = index === -1 ? 0 : index;
        const delta = event.key === "ArrowDown" ? 1 : -1;
        const next = items[Math.max(0, Math.min(items.length - 1, start + delta))];
        if (next) {
          setSelectedId(next.id);
        }
        return;
      }
      if (
        event.key === "Enter" &&
        selectedId &&
        onOpenMain &&
        active?.tagName !== "BUTTON"
      ) {
        event.preventDefault();
        onOpenMain(selectedId);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items, onClose, onOpenMain, selectedId]);

  const selected = useMemo(
    () => items.find((item) => item.id === selectedId) ?? items[0],
    [items, selectedId],
  );
  const overridden = isScopeOverridden(
    targetLang,
    domain,
    settings.defaultTargetLang,
    settings.defaultDomain,
  );

  return (
    <div
      className={standalone ? "vd-spotlight vd-spotlight-standalone" : "vd-spotlight"}
      role={standalone ? "dialog" : undefined}
      aria-label={standalone ? t("spotlightAria") : undefined}
    >
      <div className="vd-spotlight-bar">
        <SearchInput
          variant="plain"
          autoFocus
          value={query}
          placeholder={t("spotlightPlaceholder")}
          clearLabel={t("search")}
          onChange={setQuery}
        />
        <Button variant="ghost" size="sm" onClick={onClose}>
          {t("close")}
        </Button>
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
        <ScopeBar
          targetLang={targetLang}
          domain={domainLabel(domain)}
          overridden={overridden}
          onReset={() => {
            setTargetLang(settings.defaultTargetLang);
            setDomain(settings.defaultDomain);
          }}
        />
      </div>

      <div className="vd-spotlight-split">
        <div className="vd-spotlight-master" ref={masterRef}>
          <div className="vd-list-head">
            <span>{t("termsCount", { count: items.length })}</span>
          </div>
          <TermList
            items={items}
            selectedId={selected?.id}
            onSelect={setSelectedId}
            onActivate={onOpenMain}
          />
        </div>
        <div className="vd-spotlight-detail">
          <TermDetail term={selected} />
        </div>
      </div>

      <StatusBar
        className="vd-spotlight-footer"
        left={<span>{t("spotlightFooter")}</span>}
        right={
          onOpenMain && selected ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => onOpenMain(selected.id)}
            >
              {t("openDetail")}
            </Button>
          ) : undefined
        }
      />
    </div>
  );
}
