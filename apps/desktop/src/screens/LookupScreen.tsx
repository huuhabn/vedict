import {
  Button,
  DomainTabs,
  ScopeBar,
  SearchableDropdown,
  SearchInput,
  StatusBar,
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
          <SearchInput
            className="vd-lookup-search-field"
            value={query}
            placeholder={t("lookupPlaceholder")}
            clearLabel={t("search")}
            onChange={onQuery}
          />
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
          <div className="vd-list-head">
            <span>{t("termsCount", { count: items.length })}</span>
          </div>
          <TermList items={items} selectedId={selected?.id} onSelect={onSelect} />
          {query.trim() && items.length === 0 ? (
            <div className="vd-lookup-empty">
              <Button
                variant="primary"
                onClick={() => onContribute({ word: query, source: "not-found" })}
              >
                {t("contributeQuery", { query })}
              </Button>
            </div>
          ) : null}
        </aside>

        <section className="vd-lookup-detail">
          <div className="vd-lookup-detail-body vd-scroll">
            <TermDetail term={selected} />
            {selected ? (
              <div className="vd-detail-actions">
                <Button
                  variant="secondary"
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
                </Button>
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
          <StatusBar
            className="vd-lookup-status"
            left={
              <span>
                {t("indexReady")} · {t("termsCount", { count: termCount })}
              </span>
            }
            right={<span className="vd-mono-meta">{elapsedMs.toFixed(1)} ms</span>}
          />
        </section>
      </div>
    </div>
  );
}
