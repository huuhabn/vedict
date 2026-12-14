import { useEffect, useState } from "react";
import { I18nProvider, ScopeBar, SearchableDropdown, TermDetail, useI18n } from "@vedict/ui";
import { explainTerm, searchTerms, submitContribution } from "../../lib/bridge";
import { domainLabel, domainOptionList, languageOptions } from "../../lib/labels";
import { DEFAULT_EXT_SETTINGS, resolveExtAppearance } from "../../lib/settings";
import { useLookup } from "../../lib/useLookup";

type PopoverAppProps = {
  word: string;
  onClose: () => void;
};

export function PopoverApp({ word, onClose }: PopoverAppProps) {
  const lookup = useLookup(word, { applyToDocument: false });
  return (
    <I18nProvider lang={lookup.settings?.uiLanguage}>
      <PopoverBody word={word} onClose={onClose} lookup={lookup} />
    </I18nProvider>
  );
}

function PopoverBody({
  word,
  onClose,
  lookup,
}: PopoverAppProps & { lookup: ReturnType<typeof useLookup> }) {
  const { t } = useI18n();
  const [ai, setAi] = useState("");
  const [busy, setBusy] = useState(false);
  const [contributeStatus, setContributeStatus] = useState("");
  const selected = lookup.items[0];

  useEffect(() => {
    lookup.setQuery(word);
  }, [word]);

  async function runAi() {
    setBusy(true);
    try {
      const result = await explainTerm({
        word,
        targetLang: lookup.targetLang,
        domain: lookup.domain === "all" ? "tech" : lookup.domain,
      });
      setAi(`${result.meaning}. ${result.summary}`);
    } catch (err) {
      setAi(err instanceof Error ? err.message : t("aiFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function contribute() {
    setContributeStatus(t("sendingBridge"));
    try {
      await submitContribution({
        word,
        targetLang: lookup.targetLang,
        domain: lookup.domain,
        proposedMeaning: selected?.meaning || ai || word,
        definition: selected?.definition || ai || t("popoverContributeDef", { word }),
        author: "Extension",
      });
      setContributeStatus(t("sentQueue"));
    } catch (err) {
      setContributeStatus(err instanceof Error ? err.message : t("contribFailed"));
    }
  }

  const activeSettings = lookup.settings ?? DEFAULT_EXT_SETTINGS;
  const appearance = resolveExtAppearance(activeSettings, lookup.bridgeScope);

  return (
    <div
      className="vd-ext-popover vd-ui-root"
      data-theme={appearance.theme}
      data-theme-preset={appearance.themePreset}
      data-accent={appearance.accent}
      data-ui-font={appearance.uiFont}
      data-ui-lang={activeSettings.uiLanguage}
      dir={activeSettings.uiLanguage === "ar" ? "rtl" : "ltr"}
    >
      <header className="vd-ext-head">
        <div>
          <div className="vd-ext-brand">vedict</div>
          <p className="vd-plain-meta">EN → {lookup.targetLang.toUpperCase()}</p>
        </div>
        <button type="button" className="vd-text-btn" onClick={onClose}>
          {t("close")}
        </button>
      </header>
      <div className="vd-ext-body">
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
        {selected ? (
          <TermDetail term={selected} />
        ) : (
          <p className="vd-plain-meta">{t("notFoundTerm", { word })}</p>
        )}
        {busy ? (
          <div className="vd-shimmer-bar" style={{ height: 12 }} />
        ) : ai ? (
          <p className="vd-plain-meta">{ai}</p>
        ) : null}
        <div className="vd-ext-actions">
          <button type="button" className="vd-text-btn" onClick={() => void runAi()}>
            AI Explain
          </button>
          <button type="button" className="vd-primary-btn" onClick={() => void contribute()}>
            {selected ? t("contributeEdit") : t("contributeQuery", { query: word })}
          </button>
        </div>
        {contributeStatus ? <p className="vd-plain-meta">{contributeStatus}</p> : null}
        <button
          type="button"
          className="vd-text-btn"
          onClick={() => {
            void searchTerms(word, lookup.targetLang, lookup.domain);
          }}
        >
          {t("refreshDict")}
        </button>
      </div>
    </div>
  );
}
