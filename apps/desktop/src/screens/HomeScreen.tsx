import { SearchableDropdown, useI18n, type TermListItem } from "@vedict/ui";
import { domainOptionList, languageOptions } from "../lib/labels";
import type { IndexStats } from "../lib/api";

type HomeScreenProps = {
  query: string;
  targetLang: string;
  domain: string;
  overridden: boolean;
  stats: IndexStats | null;
  items: TermListItem[];
  statusTheme: "light" | "dark";
  onQuery: (value: string) => void;
  onTargetLang: (value: string) => void;
  onDomain: (value: string) => void;
  onResetScope: () => void;
  onOpenLookup: () => void;
  onOpenCompare: () => void;
  onOpenLibrary: () => void;
};

const SUGGESTIONS = ["Idempotency", "Anaphylaxis", "Force Majeure", "Amortization"];
const PAIRS = [
  ["Idempotency vs Immutability", "pairIdempotency", "tech"],
  ["Concurrency vs Parallelism", "pairConcurrency", "tech"],
  ["Amortization vs Depreciation", "pairAmortization", "finance"],
  ["Indemnity vs Warranty", "pairIndemnity", "legal"],
] as const;

export function HomeScreen({
  query,
  targetLang,
  domain,
  overridden,
  stats,
  items,
  statusTheme,
  onQuery,
  onTargetLang,
  onDomain,
  onResetScope,
  onOpenLookup,
  onOpenCompare,
  onOpenLibrary,
}: HomeScreenProps) {
  const { t } = useI18n();
  const featured = items[0];
  const languages = languageOptions();
  const domains = domainOptionList().map((item) =>
    item.value === "all" ? { ...item, label: t("allDomains") } : item,
  );
  const langLabel = languages.find((item) => item.value === targetLang)?.label ?? targetLang;
  const domainLabelText = domains.find((item) => item.value === domain)?.label ?? domain;

  return (
    <div className="vd-home-canvas">
      <div className="vd-home-content">
        <div className="vd-home-command">
          <div className="vd-home-heading">
            <h1>{t("homeTitle")}</h1>
            <p className="vd-plain-meta">{t("homeHint")}</p>
          </div>
          <div className="vd-home-search-row">
            <div className="vd-home-search-box">
              <svg className="vd-icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="6.5" />
                <path d="M16 16l4.5 4.5" />
              </svg>
              <input
                value={query}
                placeholder={t("homePlaceholder")}
                onChange={(event) => onQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    onOpenLookup();
                  }
                }}
              />
              {query ? (
                <button
                  type="button"
                  className="vd-clear-btn"
                  aria-label={t("search")}
                  onClick={() => onQuery("")}
                >
                  ×
                </button>
              ) : null}
            </div>
            <div className="vd-home-search-divider" aria-hidden="true" />
            <SearchableDropdown
              variant="plain"
              label={t("language")}
              value={targetLang}
              options={languages}
              onChange={onTargetLang}
            />
            <div className="vd-home-search-divider" aria-hidden="true" />
            <SearchableDropdown
              variant="plain"
              label={t("domain")}
              value={domain}
              options={domains}
              onChange={onDomain}
            />
            <button type="button" className="vd-home-submit" onClick={onOpenLookup}>
              {t("openResults")}
            </button>
          </div>
          <div className="vd-home-quick">
            <div className="vd-home-suggest">
              <span className="vd-plain-meta">{t("quickLookup")}:</span>
              {SUGGESTIONS.map((word) => (
                <button
                  key={word}
                  type="button"
                  className="vd-suggest-link"
                  onClick={() => {
                    onQuery(word);
                    onOpenLookup();
                  }}
                >
                  {word}
                </button>
              ))}
            </div>
            <div className="vd-home-scope">
              <span className="vd-plain-meta">
                {overridden
                  ? t("scopeOverride")
                  : t("scopeNote", { lang: langLabel, domain: domainLabelText })}
              </span>
              {overridden ? (
                <button type="button" className="vd-text-btn" onClick={onResetScope}>
                  {t("resetSettings")}
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <div className="vd-home-split">
          <div>
            <section className="vd-home-panel">
              <div className="vd-home-panel-head">
                <span className="vd-home-panel-title">{t("featuredTerm")}</span>
                <span className="vd-mono-meta">
                  {new Date().toLocaleDateString()}
                </span>
              </div>
              <div className="vd-featured-body">
                {featured ? (
                  <>
                    <div className="vd-featured-top">
                      <div>
                        <h2>{featured.headword}</h2>
                        <p className="vd-plain-meta">
                          EN → {featured.targetLang.toUpperCase()} · {featured.domain}
                        </p>
                        <p className="vd-featured-meaning">{featured.meaning}</p>
                      </div>
                      <div className="vd-featured-actions">
                        <span className="vd-plain-meta">{t("saved")}</span>
                        <button type="button" className="vd-ghost-btn" onClick={onOpenLookup}>
                          {t("openDetail")}
                        </button>
                      </div>
                    </div>
                    <p>{featured.definition ?? featured.meaning}</p>
                  </>
                ) : (
                  <p className="vd-plain-meta">{t("emptyTerm")}</p>
                )}
              </div>
            </section>

            <section className="vd-home-panel">
              <div className="vd-home-panel-head">
                <span className="vd-home-panel-title">{t("recentLookups")}</span>
                <button type="button" className="vd-text-btn" onClick={onOpenLookup}>
                  {t("viewAll")}
                </button>
              </div>
              {items.slice(0, 5).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="vd-recent-row"
                  onClick={() => {
                    onQuery(item.headword);
                    onOpenLookup();
                  }}
                >
                  <span>
                    <span className="vd-recent-word">{item.headword}</span>
                    <span className="vd-recent-sub">{item.meaning}</span>
                  </span>
                  <span className="vd-recent-meta">{item.domain}</span>
                </button>
              ))}
            </section>
          </div>

          <div>
            <section className="vd-home-panel">
              <div className="vd-home-panel-head">
                <span className="vd-home-panel-title">{t("offlineIndex")}</span>
                <button type="button" className="vd-text-btn" onClick={onOpenLibrary}>
                  {t("managePacks")}
                </button>
              </div>
              <div className="vd-index-row">
                <span className="vd-plain-meta">{t("activePacks")}</span>
                <span className="vd-index-val">
                  {stats?.packCount ?? 0} {t("packsUnit")}
                </span>
              </div>
              <div className="vd-index-row">
                <span className="vd-plain-meta">{t("indexedTerms")}</span>
                <span className="vd-index-val">{stats?.termCount ?? 0}</span>
              </div>
              <div className="vd-index-row">
                <span className="vd-plain-meta">{t("localLatency")}</span>
                <span className="vd-index-val">{(stats?.lastQueryMs ?? 0).toFixed(1)} ms</span>
              </div>
            </section>

            <section className="vd-home-panel">
              <div className="vd-home-panel-head">
                <span className="vd-home-panel-title">{t("confusingPairs")}</span>
                <button type="button" className="vd-text-btn" onClick={onOpenCompare}>
                  {t("openBoard")}
                </button>
              </div>
              {PAIRS.map(([title, key, domainCode]) => (
                <button
                  key={title}
                  type="button"
                  className="vd-recent-row"
                  onClick={onOpenCompare}
                >
                  <span>
                    <span className="vd-recent-word">{title}</span>
                    <span className="vd-recent-sub">{t(key)}</span>
                  </span>
                  <span className="vd-recent-meta">
                    {domainCode === "tech"
                      ? t("railTech").split(" ")[0]
                      : domainCode === "finance"
                        ? t("railFinance").split(" ")[0]
                        : t("railLegal").split(" ")[0]}
                  </span>
                </button>
              ))}
            </section>
          </div>
        </div>
      </div>
      <footer className="vd-home-status">
        <span>{t("statusEngine")}</span>
        <span className="vd-mono-meta">{statusTheme === "dark" ? t("statusDark") : t("statusLight")}</span>
      </footer>
    </div>
  );
}
