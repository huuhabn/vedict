import {
  DomainTabs,
  ScopeBar,
  SearchableDropdown,
  TermDetail,
  TermList,
  useI18n,
  type TermListItem,
} from "@vedict/ui";
import type { Domain, TargetLanguage } from "@vedict/schemas";
import type { AppSettings, ExplainResult } from "../lib/api";
import { domainLabel, domainOptionList, languageOptions } from "../lib/labels";
import { AiExplainCard } from "./AiExplainCard";

type LookupScreenProps = {
  query: string;
  targetLang: string;
  domain: string;
  overridden: boolean;
  items: TermListItem[];
  selectedId?: string;
  elapsedMs: number;
  termCount: number;
  settings: AppSettings;
  onQuery: (value: string) => void;
  onTargetLang: (value: string) => void;
  onDomain: (value: string) => void;
  onResetScope: () => void;
  onSelect: (id: string) => void;
  onContribute: (prefill?: {
    word?: string;
    meaning?: string;
    definition?: string;
    example?: string;
    source?: string;
  }) => void;
  onOpenAiSettings: () => void;
};

export function LookupScreen({
  query,
  targetLang,
  domain,
  overridden,
  items,
  selectedId,
  elapsedMs,
  termCount,
  settings,
  onQuery,
  onTargetLang,
  onDomain,
  onResetScope,
  onSelect,
  onContribute,
  onOpenAiSettings,
}: LookupScreenProps) {
  const { t } = useI18n();
  const selected = items.find((item) => item.id === selectedId) ?? items[0];
  const explainDomain = (selected?.domainCode ?? (domain === "all" ? "tech" : domain)) as Domain;
  const explainWord = selected?.headword || query;

  return (
    <div className="vd-lookup">
      <header className="vd-lookup-toolbar">
        <div className="vd-lookup-searchbar">
          <div className="vd-lookup-input-wrap">
            <svg className="vd-icon vd-lookup-search-icon" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              className="vd-search-input"
              value={query}
              placeholder={t("lookupPlaceholder")}
              onChange={(event) => onQuery(event.target.value)}
            />
            {query ? (
              <button
                type="button"
                className="vd-lookup-clear"
                aria-label={t("search")}
                onClick={() => onQuery("")}
              >
                ×
              </button>
            ) : null}
          </div>
          <SearchableDropdown
            label={t("language")}
            value={targetLang}
            options={languageOptions()}
            onChange={onTargetLang}
          />
          <ScopeBar
            targetLang={targetLang}
            domain={domainLabel(domain)}
            overridden={overridden}
            onReset={onResetScope}
          />
        </div>
        <DomainTabs value={domain} tabs={domainOptionList()} onChange={onDomain} />
      </header>

      <div className="vd-lookup-body">
        <aside className="vd-lookup-master">
          <div className="vd-lookup-list-head">
            <span className="vd-plain-meta">{t("termsCount", { count: items.length })}</span>
          </div>
          <TermList items={items} selectedId={selected?.id} onSelect={onSelect} />
          {query.trim() && items.length === 0 ? (
            <div className="vd-lookup-empty">
              <button
                type="button"
                className="vd-primary-btn"
                onClick={() => onContribute({ word: query, source: "not-found" })}
              >
                {t("contributeQuery", { query })}
              </button>
            </div>
          ) : null}
        </aside>

        <section className="vd-lookup-detail">
          <div className="vd-lookup-detail-body vd-scroll">
            <TermDetail term={selected} />
            {selected ? (
              <div className="vd-detail-actions">
                <button
                  type="button"
                  className="vd-secondary-btn"
                  onClick={() =>
                    onContribute({
                      word: selected.headword,
                      meaning: selected.meaning,
                      definition: selected.definition,
                      source: "lookup",
                    })
                  }
                >
                  {t("contributeEdit")}
                </button>
              </div>
            ) : null}
            <AiExplainCard
              word={explainWord}
              targetLang={targetLang as TargetLanguage}
              domain={explainDomain || "tech"}
              standard={selected?.standard}
              settings={settings}
              onOpenSettings={onOpenAiSettings}
              onContribute={(result: ExplainResult) =>
                onContribute({
                  word: explainWord,
                  meaning: result.meaning,
                  definition: result.summary,
                  example: result.exampleEn,
                  source: "ai",
                })
              }
            />
          </div>
          <footer className="vd-statusbar">
            <span className="vd-plain-meta">
              {t("indexReady")} · {t("termsCount", { count: termCount })}
            </span>
            <span className="vd-plain-meta">{elapsedMs.toFixed(1)} ms</span>
          </footer>
        </section>
      </div>
    </div>
  );
}
