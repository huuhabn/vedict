import { useEffect, useState, type ReactNode } from "react";
import { I18nProvider, SearchableDropdown, UI_LANGUAGES, useI18n } from "@vedict/ui";
import { cacheCount, clearCache } from "../../lib/cache";
import { fetchScope, pingBridge, type BridgeScope } from "../../lib/bridge";
import { domainOptionList, languageOptions } from "../../lib/labels";
import {
  applyExtAppearance,
  DEFAULT_EXT_SETTINGS,
  loadExtSettings,
  saveExtSettings,
  type ExtSettings,
} from "../../lib/settings";

type Pane = "general" | "inline" | "bridge" | "privacy";

function Icon({ d }: { d: string }) {
  return (
    <svg className="vd-ext-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function Switch({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      className="mac-switch"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
    />
  );
}

function Pref({
  label,
  desc,
  children,
}: {
  label: string;
  desc?: string;
  children: ReactNode;
}) {
  return (
    <div className="vd-pref-row">
      <div>
        <div className="vd-pref-label">{label}</div>
        {desc ? <p className="vd-pref-desc">{desc}</p> : null}
      </div>
      {children}
    </div>
  );
}

export function App() {
  const [settings, setSettings] = useState<ExtSettings>(DEFAULT_EXT_SETTINGS);
  return (
    <I18nProvider lang={settings.uiLanguage}>
      <OptionsBody settings={settings} setSettings={setSettings} />
    </I18nProvider>
  );
}

function OptionsBody({
  settings,
  setSettings,
}: {
  settings: ExtSettings;
  setSettings: (settings: ExtSettings) => void;
}) {
  const { t } = useI18n();
  const [pane, setPane] = useState<Pane>("general");
  const [bridgeOn, setBridgeOn] = useState(false);
  const [bridgeScope, setBridgeScope] = useState<BridgeScope | null>(null);
  const [bridgeStatus, setBridgeStatus] = useState(t("bridgeUnchecked"));
  const [cacheInfo, setCacheInfo] = useState(t("cacheReading"));
  const [blockInput, setBlockInput] = useState("");
  const [exportJson, setExportJson] = useState("");

  useEffect(() => {
    void (async () => {
      const [loaded, scope] = await Promise.all([loadExtSettings(), fetchScope()]);
      setBridgeScope(scope);
      setSettings(loaded);
      applyExtAppearance(loaded, scope);
    })();
    void cacheCount().then((count) => setCacheInfo(t("cacheStored", { count })));
    void pingBridge().then((result) => setBridgeOn(result.ok));
  }, [setSettings, t]);

  async function persist(next: ExtSettings) {
    const saved = await saveExtSettings(next);
    setSettings(saved);
    applyExtAppearance(saved, bridgeScope);
  }

  const panes = [
    ["general", "paneGeneral", "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83"],
    ["inline", "paneInline", "M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"],
    ["bridge", "paneBridge", "M4 5h16v11H4zM8 19.5h8M12 16v3.5"],
    ["privacy", "panePrivacy", "M12 3l7 3v5c0 5-3.2 8.5-7 10-3.8-1.5-7-5-7-10V6l7-3z"],
  ] as const;

  const shortcuts = [
    ["Alt+V", "⌥V"],
    ["Meta+Shift+E", "⌘⇧E"],
    ["Control+Shift+V", "⌃⇧V"],
  ] as const;

  return (
    <div className="vd-ext-options vd-ui-root">
      <nav className="vd-ext-options-nav" aria-label={t("extOptionsNav")}>
        <div className="vd-ext-brand-block">
          <p className="vd-ext-brand">{t("extOptionsBrand")}</p>
          <p className="vd-ext-brand-sub">{t("extOptionsMeta")}</p>
        </div>
        {panes.map(([id, key, d]) => (
          <button
            key={id}
            type="button"
            aria-current={pane === id ? "page" : undefined}
            onClick={() => setPane(id)}
          >
            <Icon d={d} />
            {t(key)}
            {id === "bridge" ? (
              <span className={bridgeOn ? "vd-bridge-dot is-on" : "vd-bridge-dot"} aria-hidden="true" />
            ) : null}
          </button>
        ))}
      </nav>
      <div className="vd-ext-options-content">
        {pane === "general" ? (
          <section>
            <h1>{t("extGeneralTitle")}</h1>
            <p className="vd-settings-sub">{t("extGeneralSub")}</p>
            <div className="vd-pref-group">
              <Pref label={t("extTheme")} desc={t("extThemeDesc")}>
                <div className="vd-seg-control">
                  {(["sync", "light", "dark"] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={settings.themeMode === value}
                      onClick={() => void persist({ ...settings, themeMode: value })}
                    >
                      {value === "sync" ? t("followApp") : value === "light" ? t("light") : t("dark")}
                    </button>
                  ))}
                </div>
              </Pref>
              <Pref label={t("appLanguage")} desc={t("appLanguageDesc")}>
                <div className="vd-seg-control">
                  {UI_LANGUAGES.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={settings.uiLanguage === item.value}
                      onClick={() => void persist({ ...settings, uiLanguage: item.value })}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </Pref>
              <Pref label={t("inheritDesktop")} desc={t("inheritDesktopDesc")}>
                <Switch
                  checked={settings.inheritScope}
                  label={t("inheritDesktop")}
                  onChange={(inheritScope) => void persist({ ...settings, inheritScope })}
                />
              </Pref>
              <Pref label={t("defaultTarget")} desc={t("defaultTargetExtDesc")}>
                <SearchableDropdown
                  variant="plain"
                  label={t("language")}
                  value={settings.defaultTargetLang}
                  options={languageOptions()}
                  onChange={(defaultTargetLang) => void persist({ ...settings, defaultTargetLang })}
                />
              </Pref>
              <Pref label={t("defaultDomainExt")} desc={t("defaultDomainExtDesc")}>
                <SearchableDropdown
                  variant="plain"
                  label={t("domain")}
                  value={settings.defaultDomain}
                  options={domainOptionList().map((item) =>
                    item.value === "all" ? { ...item, label: t("allDomains") } : item,
                  )}
                  onChange={(defaultDomain) => void persist({ ...settings, defaultDomain })}
                />
              </Pref>
              <Pref label={t("popupShortcut")} desc={t("popupShortcutDesc")}>
                <div className="vd-seg-control">
                  {shortcuts.map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={settings.popupShortcut === value}
                      onClick={() => void persist({ ...settings, popupShortcut: value })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </Pref>
            </div>
          </section>
        ) : null}

        {pane === "inline" ? (
          <section>
            <h1>{t("inlineTitle")}</h1>
            <p className="vd-settings-sub">{t("autoPopoverDesc")}</p>
            <div className="vd-pref-group">
              <Pref label={t("autoPopover")} desc={t("autoPopoverDesc")}>
                <Switch
                  checked={settings.autoPopover}
                  label={t("autoPopover")}
                  onChange={(autoPopover) => void persist({ ...settings, autoPopover })}
                />
              </Pref>
              <Pref label={t("selectionModifier")}>
                <div className="vd-seg-control">
                  {(["none", "alt", "cmd"] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={settings.selectionModifier === value}
                      onClick={() => void persist({ ...settings, selectionModifier: value })}
                    >
                      {value === "none" ? t("modifierNone") : value === "alt" ? t("modifierAlt") : t("modifierCmd")}
                    </button>
                  ))}
                </div>
              </Pref>
              <Pref label={t("autoScan")}>
                <Switch
                  checked={settings.autoScan}
                  label={t("autoScan")}
                  onChange={(autoScan) => void persist({ ...settings, autoScan })}
                />
              </Pref>
            </div>
            <div className="vd-pref-label">{t("blocklist")}</div>
            <p className="vd-plain-meta">{settings.blocklist.join(" · ")}</p>
            <input
              value={blockInput}
              placeholder={t("blockPlaceholder")}
              onChange={(event) => setBlockInput(event.target.value)}
            />
            <button
              type="button"
              className="vd-primary-btn"
              onClick={() => {
                const host = blockInput.trim();
                if (!host) {
                  return;
                }
                void persist({ ...settings, blocklist: [...settings.blocklist, host] });
                setBlockInput("");
              }}
            >
              {t("addHost")}
            </button>
          </section>
        ) : null}

        {pane === "bridge" ? (
          <section>
            <h1>{t("extBridgeTitle")}</h1>
            <p className="vd-settings-sub">{t("extBridgeSub")}</p>
            <div className="vd-pref-group">
              <Pref label={t("bridgeAddress")}>
                <input
                  value={settings.bridgeUrl}
                  onChange={(event) => void persist({ ...settings, bridgeUrl: event.target.value })}
                />
              </Pref>
              <Pref label={t("pairingToken")} desc={t("pairingHint")}>
                <input
                  value={settings.pairingToken}
                  onChange={(event) => void persist({ ...settings, pairingToken: event.target.value })}
                />
              </Pref>
              <Pref label={t("aiPopover")}>
                <Switch
                  checked={settings.aiBridge}
                  label={t("aiPopover")}
                  onChange={(aiBridge) => void persist({ ...settings, aiBridge })}
                />
              </Pref>
              <Pref label={t("offlineFallback")}>
                <Switch
                  checked={settings.offlineFallback}
                  label={t("offlineFallback")}
                  onChange={(offlineFallback) => void persist({ ...settings, offlineFallback })}
                />
              </Pref>
            </div>
            <p className="vd-plain-meta">{bridgeStatus}</p>
            <button
              type="button"
              className="vd-primary-btn"
              onClick={() =>
                void pingBridge().then((result) => {
                  setBridgeOn(result.ok);
                  setBridgeStatus(result.message);
                })
              }
            >
              {t("checkBridge")}
            </button>
          </section>
        ) : null}

        {pane === "privacy" ? (
          <section>
            <h1>{t("privacyTitle")}</h1>
            <div className="vd-pref-group">
              <Pref label={t("permScope")}>
                <div className="vd-seg-control">
                  {(["activeTab", "allDocs"] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={settings.permMode === value}
                      onClick={() => void persist({ ...settings, permMode: value })}
                    >
                      {value === "activeTab" ? t("permActive") : t("permDocs")}
                    </button>
                  ))}
                </div>
              </Pref>
            </div>
            <p className="vd-plain-meta">{cacheInfo}</p>
            <button
              type="button"
              className="vd-text-btn"
              onClick={() => {
                void clearCache().then(() => setCacheInfo(t("cacheCleared")));
              }}
            >
              {t("clearCache")}
            </button>
            <button
              type="button"
              className="vd-primary-btn"
              onClick={() =>
                setExportJson(
                  JSON.stringify(
                    {
                      schemaVersion: "2.0",
                      app: "vedict-extension",
                      settings: { ...settings, pairingToken: settings.pairingToken ? "[set]" : "" },
                    },
                    null,
                    2,
                  ),
                )
              }
            >
              {t("viewJson")}
            </button>
            {exportJson ? <pre className="vd-plain-meta">{exportJson}</pre> : null}
          </section>
        ) : null}
      </div>
    </div>
  );
}
