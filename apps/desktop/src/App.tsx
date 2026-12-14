import { useEffect, useMemo, useState } from "react";
import { I18nProvider, useI18n, type TermListItem } from "@vedict/ui";
import type { Domain, TargetLanguage } from "@vedict/schemas";
import {
  DEFAULT_SETTINGS,
  getIndexStats,
  getSettings,
  runningInTauri,
  saveSettings,
  searchTerms,
  showSpotlight,
  type AppSettings,
  type IndexStats,
} from "./lib/api";
import { applyAppearance } from "./lib/appearance";
import { domainLabel } from "./lib/labels";
import { isScopeOverridden } from "./lib/scope";
import { CompareScreen } from "./screens/CompareScreen";
import { ContributeModal, type ContributePrefill } from "./screens/ContributeModal";
import { HomeScreen } from "./screens/HomeScreen";
import { LibraryScreen } from "./screens/LibraryScreen";
import { LookupScreen } from "./screens/LookupScreen";
import { ReviewScreen } from "./screens/ReviewScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { SpotlightPanel } from "./screens/SpotlightPanel";

type Screen = "home" | "lookup" | "compare" | "library" | "review" | "settings";

function Icon({ d }: { d: string }) {
  return (
    <svg className="vd-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export function App() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  return (
    <I18nProvider lang={settings.uiLanguage}>
      <AppShell settings={settings} setSettings={setSettings} />
    </I18nProvider>
  );
}

function AppShell({
  settings,
  setSettings,
}: {
  settings: AppSettings;
  setSettings: (settings: AppSettings) => void;
}) {
  const { t } = useI18n();
  const [screen, setScreen] = useState<Screen>("home");
  const [settingsPane, setSettingsPane] = useState<"general" | "theme" | "ai" | "bridge">("general");
  const [query, setQuery] = useState("");
  const [targetLang, setTargetLang] = useState("vi");
  const [domain, setDomain] = useState("all");
  const [items, setItems] = useState<TermListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const [elapsedMs, setElapsedMs] = useState(0);
  const [stats, setStats] = useState<IndexStats | null>(null);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [contributeOpen, setContributeOpen] = useState(false);
  const [contributePrefill, setContributePrefill] = useState<ContributePrefill>({
    targetLang: "vi",
    domain: "tech",
  });
  const [reloadToken, setReloadToken] = useState(0);
  useEffect(() => {
    void getSettings().then((loaded) => {
      setSettings(loaded);
      applyAppearance(loaded);
      setTargetLang(loaded.defaultTargetLang);
      setDomain(loaded.defaultDomain);
      setScreen(loaded.startupScreen === "main" ? "lookup" : "home");
    });
    void getIndexStats().then(setStats);
  }, [setSettings]);

  useEffect(() => {
    applyAppearance(settings);
  }, [settings]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      void searchTerms(query, targetLang, domain).then((result) => {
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
        setElapsedMs(result.elapsedMs);
        setStats(result.stats);
        setSelectedId((current) =>
          next.some((item) => item.id === current) ? current : next[0]?.id,
        );
      });
    }, 80);
    return () => window.clearTimeout(handle);
  }, [domain, query, reloadToken, settings.uiLanguage, targetLang]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey && event.shiftKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        void openSpotlight();
      }
      if (event.metaKey && event.key === ",") {
        event.preventDefault();
        setScreen("settings");
      }
    }
    function onHome() {
      setScreen("home");
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("vedict:home", onHome);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("vedict:home", onHome);
    };
  }, []);

  const overridden = useMemo(
    () =>
      isScopeOverridden(
        targetLang,
        domain,
        settings.defaultTargetLang,
        settings.defaultDomain,
      ),
    [domain, settings.defaultDomain, settings.defaultTargetLang, targetLang],
  );

  async function persist(next: AppSettings) {
    const saved = await saveSettings(next);
    setSettings(saved);
    applyAppearance(saved);
    if (saved.inheritSettingsScope) {
      setTargetLang(saved.defaultTargetLang);
      setDomain(saved.defaultDomain);
    }
  }

  async function openSpotlight() {
    if (runningInTauri()) {
      await showSpotlight();
      return;
    }
    setOverlayOpen(true);
  }

  function openContribute(prefill?: Partial<ContributePrefill>) {
    const fallbackDomain = (domain === "all" ? "tech" : domain) as Domain;
    setContributePrefill({
      word: prefill?.word ?? query,
      meaning: prefill?.meaning,
      definition: prefill?.definition,
      example: prefill?.example,
      standard: prefill?.standard,
      source: prefill?.source,
      targetLang: (prefill?.targetLang ?? targetLang) as TargetLanguage,
      domain: (prefill?.domain ?? fallbackDomain) as Domain,
    });
    setContributeOpen(true);
  }

  const nav = [
    ["home", "navHome", "M3 10.5L12 3l9 7.5M5.5 9.5V20h13V9.5"],
    ["lookup", "navLookup", "M4 5h16v14H4zM9 5v14"],
    ["compare", "navCompare", "M3 5.5h5.5A3.5 3.5 0 0 1 12 9v10.5M21 5.5h-5.5A3.5 3.5 0 0 0 12 9v10.5"],
    ["library", "navLibrary", "M6 4.5h12v15.5l-6-4-6 4V4.5z"],
    ["review", "navReview", "M9 11l3 3 8-8M20 12v7H6V5h9"],
  ] as const;
  const railDomains = [
    ["tech", "railTech"],
    ["medical", "railMedical"],
    ["legal", "railLegal"],
    ["finance", "railFinance"],
    ["engineering", "railEngineering"],
  ] as const;
  const showTrafficLights = !runningInTauri();

  return (
    <div className={screen === "settings" ? "vd-shell vd-shell-settings vd-ui-root" : "vd-shell vd-ui-root"}>
      {screen !== "settings" ? (
        <aside className="vd-rail">
          <div>
            <p className="vd-rail-label">{t("workspace")}</p>
            {nav.map(([id, key, d]) => (
              <button
                key={id}
                type="button"
                aria-current={screen === id ? "page" : undefined}
                onClick={() => setScreen(id)}
              >
                <Icon d={d} />
                {t(key)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setSettingsPane("bridge");
                setScreen("settings");
              }}
            >
              <Icon d="M4 5h16v14H4zM4 9h16M15 9v10" />
              {t("navExtension")}
            </button>
            {screen === "home" ? (
              <>
                <p className="vd-rail-label vd-rail-gap">{t("domainQuickFilter")}</p>
                {railDomains.map(([value, key]) => (
                  <button
                    key={value}
                    type="button"
                    aria-current={domain === value ? "page" : undefined}
                    onClick={() => {
                      setDomain(value);
                      setScreen("lookup");
                    }}
                  >
                    {t(key)}
                  </button>
                ))}
              </>
            ) : null}
          </div>
          <button type="button" onClick={() => setScreen("settings")}>
            <Icon d="M4 7h16M9 7a2.2 2.2 0 1 0 0.01 0M4 17h16M15 17a2.2 2.2 0 1 0 0.01 0" />
            {t("navSettings")}
            <span className="vd-plain-meta">⌘,</span>
          </button>
        </aside>
      ) : null}
      <main className="vd-main">
        {screen !== "settings" ? (
          <div className="vd-titlebar">
            <div className="vd-titlebar-left">
              {showTrafficLights ? (
                <span className="vd-traffic" aria-hidden="true">
                  <span className="vd-tl vd-tl-red" />
                  <span className="vd-tl vd-tl-yellow" />
                  <span className="vd-tl vd-tl-green" />
                </span>
              ) : null}
              <span>{t("windowTitle")}</span>
            </div>
            <div className="vd-titlebar-actions">
              <button type="button" className="vd-text-btn" onClick={() => void openSpotlight()}>
                {t("modalSpotlight")} · ⌘⇧K
              </button>
              <button type="button" className="vd-text-btn" onClick={() => setScreen("settings")}>
                {t("navSettings")}
              </button>
            </div>
          </div>
        ) : null}
        {screen === "home" ? (
          <HomeScreen
            query={query}
            targetLang={targetLang}
            domain={domain}
            overridden={overridden}
            stats={stats}
            items={items}
            statusTheme={settings.themeMode === "dark" ? "dark" : "light"}
            onQuery={setQuery}
            onTargetLang={setTargetLang}
            onDomain={setDomain}
            onResetScope={() => {
              setTargetLang(settings.defaultTargetLang);
              setDomain(settings.defaultDomain);
            }}
            onOpenLookup={() => setScreen("lookup")}
            onOpenCompare={() => setScreen("compare")}
            onOpenLibrary={() => setScreen("library")}
          />
        ) : null}
        {screen === "lookup" ? (
          <LookupScreen
            query={query}
            targetLang={targetLang}
            domain={domain}
            overridden={overridden}
            items={items}
            selectedId={selectedId}
            elapsedMs={elapsedMs}
            termCount={stats?.termCount ?? items.length}
            settings={settings}
            onQuery={setQuery}
            onTargetLang={setTargetLang}
            onDomain={setDomain}
            onResetScope={() => {
              setTargetLang(settings.defaultTargetLang);
              setDomain(settings.defaultDomain);
            }}
            onSelect={setSelectedId}
            onContribute={openContribute}
            onOpenAiSettings={() => {
              setSettingsPane("ai");
              setScreen("settings");
            }}
          />
        ) : null}
        {screen === "compare" ? (
          <CompareScreen
            items={items}
            targetLang={targetLang}
            domain={domain}
            overridden={overridden}
            onTargetLang={setTargetLang}
            onResetScope={() => {
              setTargetLang(settings.defaultTargetLang);
              setDomain(settings.defaultDomain);
            }}
          />
        ) : null}
        {screen === "library" ? <LibraryScreen /> : null}
        {screen === "review" ? (
          <ReviewScreen
            key={reloadToken}
            onContribute={() => openContribute()}
          />
        ) : null}
        {screen === "settings" ? (
          <SettingsScreen
            pane={settingsPane}
            settings={settings}
            onPane={setSettingsPane}
            onChange={(next) => void persist(next)}
            onTryAi={() => setScreen("lookup")}
          />
        ) : null}
      </main>
      {overlayOpen ? (
        <div className="vd-overlay" onClick={() => setOverlayOpen(false)}>
          <div onClick={(event) => event.stopPropagation()}>
            <SpotlightPanel
              settings={settings}
              onClose={() => setOverlayOpen(false)}
              onOpenMain={(id) => {
                setSelectedId(id);
                setScreen("lookup");
                setOverlayOpen(false);
              }}
            />
          </div>
        </div>
      ) : null}
      <ContributeModal
        key={`${contributeOpen}-${contributePrefill.word ?? ""}-${contributePrefill.source ?? ""}`}
        open={contributeOpen}
        prefill={contributePrefill}
        onClose={() => setContributeOpen(false)}
        onSubmitted={() => {
          setReloadToken((value) => value + 1);
          setScreen("review");
        }}
      />
    </div>
  );
}
