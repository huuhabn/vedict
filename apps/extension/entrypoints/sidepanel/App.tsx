import { useEffect, useMemo, useState } from "react";
import {
  Button,
  DomainTabs,
  I18nProvider,
  ScopeBar,
  SearchableDropdown,
  SearchInput,
  StatusBar,
  TermDetail,
  TermList,
  useI18n,
} from "@vedict/ui";
import { searchTerms } from "../../lib/bridge";
import { domainLabel, domainOptionList, languageOptions } from "../../lib/labels";
import { useLookup } from "../../lib/useLookup";

type Tab = "page" | "search" | "notes";

export function App() {
  const lookup = useLookup();
  return (
    <I18nProvider lang={lookup.settings?.uiLanguage}>
      <SidePanelBody lookup={lookup} />
    </I18nProvider>
  );
}

function SidePanelBody({ lookup }: { lookup: ReturnType<typeof useLookup> }) {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>("page");
  const [pageFilter, setPageFilter] = useState("");
  const [pageTerms, setPageTerms] = useState<string[]>([]);
  const [notes, setNotes] = useState<string[]>([]);

  useEffect(() => {
    if (typeof chrome !== "undefined" && chrome.tabs?.query) {
      void chrome.tabs.query({ active: true, currentWindow: true }).then(async ([tabInfo]) => {
        if (!tabInfo?.id) {
          return;
        }
        const response = await chrome.tabs.sendMessage(tabInfo.id, { type: "vedict:scan-page" });
        setPageTerms(Array.isArray(response?.terms) ? response.terms : []);
      }).catch(() => setPageTerms([]));
    } else {
      setPageTerms(["idempotent", "latency", "anaphylaxis", "force majeure", "amortization"]);
    }
    const raw = localStorage.getItem("vedict.ext.notes");
    setNotes(raw ? JSON.parse(raw) : []);
  }, []);

  const filteredPage = useMemo(() => {
    const needle = pageFilter.trim().toLowerCase();
    return pageTerms.filter((term) => term.toLowerCase().includes(needle));
  }, [pageFilter, pageTerms]);

  const selected = lookup.items.find((item) => item.id === lookup.selectedId) ?? lookup.items[0];

  const panelTabs = useMemo(
    () => [
      { value: "page", label: `${t("tabPage")} · ${pageTerms.length}` },
      { value: "search", label: t("tabSearch") },
      { value: "notes", label: `${t("tabNotes")} · ${notes.length}` },
    ],
    [notes.length, pageTerms.length, t],
  );

  async function openTerm(word: string) {
    lookup.setQuery(word);
    setTab("search");
    const result = await searchTerms(word, lookup.targetLang, lookup.domain);
    if (result.hits[0]) {
      lookup.setSelectedId(result.hits[0].term.id);
    }
  }

  function saveNote() {
    if (!selected) {
      return;
    }
    const next = [`${selected.headword} · ${selected.meaning}`, ...notes];
    setNotes(next);
    localStorage.setItem("vedict.ext.notes", JSON.stringify(next));
  }

  return (
    <div className="vd-ext-panel vd-ui-root">
      <header className="vd-ext-head">
        <div>
          <div className="vd-ext-brand">{t("sidePanelTitle")}</div>
          <p className="vd-plain-meta">{t("sidePanelSub")}</p>
        </div>
      </header>
      <DomainTabs
        value={tab}
        tabs={panelTabs}
        ariaLabel={t("sidePanelTitle")}
        onChange={(value) => setTab(value as Tab)}
      />
      <div className="vd-ext-scope">
        <SearchableDropdown
          label={t("language")}
          value={lookup.targetLang}
          options={languageOptions()}
          onChange={lookup.setTargetLang}
        />
        <SearchableDropdown
          label={t("domain")}
          value={lookup.domain}
          options={domainOptionList()}
          onChange={lookup.setDomain}
        />
        <ScopeBar
          targetLang={lookup.targetLang}
          domain={domainLabel(lookup.domain)}
          overridden={lookup.overridden}
          onReset={lookup.resetScope}
        />
      </div>
      <div className="vd-ext-scroll">
        {tab === "page" ? (
          <div className="vd-ext-body">
            <SearchInput
              value={pageFilter}
              placeholder={t("filterPageTerms")}
              clearLabel={t("search")}
              onChange={setPageFilter}
            />
            {filteredPage.map((term) => (
              <Button key={term} variant="text" onClick={() => void openTerm(term)}>
                {term}
              </Button>
            ))}
          </div>
        ) : null}
        {tab === "search" ? (
          <div className="vd-ext-body">
            <SearchInput
              value={lookup.query}
              placeholder={t("searchOffline")}
              clearLabel={t("search")}
              onChange={lookup.setQuery}
            />
            <p className="vd-plain-meta">{t("searchScopeHint")}</p>
            <TermList items={lookup.items} selectedId={selected?.id} onSelect={lookup.setSelectedId} />
            <TermDetail term={selected} />
            <Button variant="primary" onClick={saveNote}>
              {t("saveNote")}
            </Button>
          </div>
        ) : null}
        {tab === "notes" ? (
          <div className="vd-ext-body">
            {notes.map((note) => (
              <p key={note} className="vd-plain-meta">{note}</p>
            ))}
          </div>
        ) : null}
      </div>
      <StatusBar
        left={
          <span>
            {lookup.source === "bridge" ? t("syncMac") : t("cacheIdb")} · {lookup.elapsedMs.toFixed(1)} ms
          </span>
        }
      />
    </div>
  );
}
