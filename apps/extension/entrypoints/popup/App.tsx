import { useState } from "react";
import {
  Button,
  I18nProvider,
  ScopeBar,
  SearchableDropdown,
  SearchInput,
  StatusBar,
  TermDetail,
  TermList,
  useI18n,
} from "@vedict/ui";
import { submitContribution } from "../../lib/bridge";
import { domainLabel, domainOptionList, languageOptions } from "../../lib/labels";
import { useLookup } from "../../lib/useLookup";

export function App() {
  const lookup = useLookup();
  return (
    <I18nProvider lang={lookup.settings?.uiLanguage}>
      <PopupBody lookup={lookup} />
    </I18nProvider>
  );
}

function PopupBody({ lookup }: { lookup: ReturnType<typeof useLookup> }) {
  const { t } = useI18n();
  const [contributeStatus, setContributeStatus] = useState("");
  const selected = lookup.items.find((item) => item.id === lookup.selectedId) ?? lookup.items[0];

  async function contribute() {
    setContributeStatus(t("sendingBridge"));
    try {
      await submitContribution({
        word: lookup.query || selected?.headword || "",
        targetLang: lookup.targetLang,
        domain: lookup.domain,
        proposedMeaning: selected?.meaning || lookup.query,
        definition: selected?.definition || t("popupContributeDef", { query: lookup.query }),
        author: "Extension",
      });
      setContributeStatus(t("sentQueue"));
    } catch (err) {
      setContributeStatus(err instanceof Error ? err.message : t("contribFailed"));
    }
  }

  function openOptions() {
    if (typeof chrome !== "undefined" && chrome.runtime?.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    }
  }

  function openSidePanel() {
    if (typeof chrome !== "undefined" && chrome.sidePanel?.open) {
      void chrome.windows.getCurrent().then((window) => {
        if (window.id) {
          void chrome.sidePanel.open({ windowId: window.id });
        }
      });
    }
  }

  return (
    <div className="vd-ext-shell vd-ext-popup vd-ui-root">
      <header className="vd-ext-head">
        <div>
          <div className="vd-ext-brand">vedict</div>
          <p className="vd-plain-meta">{t("extPopup")}</p>
        </div>
        <Button variant="text" onClick={openOptions}>
          {t("extSettings")}
        </Button>
      </header>
      <div className="vd-ext-body vd-ext-scroll">
        <SearchInput
          value={lookup.query}
          placeholder={t("extPopupPlaceholder")}
          clearLabel={t("search")}
          onChange={lookup.setQuery}
        />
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
        {lookup.query.trim() && lookup.items.length === 0 ? (
          <>
            <Button variant="primary" onClick={() => void contribute()}>
              {t("contributeQuery", { query: lookup.query })}
            </Button>
            {contributeStatus ? <p className="vd-plain-meta">{contributeStatus}</p> : null}
          </>
        ) : (
          <>
            <TermList
              items={lookup.items}
              selectedId={selected?.id}
              onSelect={lookup.setSelectedId}
            />
            <TermDetail term={selected} />
          </>
        )}
        <div className="vd-ext-detected">
          <p className="vd-plain-meta">
            {t("pageTerms")} · {lookup.items.length}
          </p>
          {lookup.items.slice(0, 6).map((item) => (
            <button key={item.id} type="button" onClick={() => lookup.setSelectedId(item.id)}>
              {item.headword}
              <span className="vd-plain-meta"> · {item.meaning}</span>
            </button>
          ))}
        </div>
      </div>
      <StatusBar
        left={
          <span>
            {lookup.source === "bridge" ? t("syncMac") : t("cacheIdb")} · {lookup.elapsedMs.toFixed(1)} ms
          </span>
        }
        right={
          <Button variant="text" onClick={openSidePanel}>
            {t("openSidePanel")}
          </Button>
        }
      />
    </div>
  );
}
