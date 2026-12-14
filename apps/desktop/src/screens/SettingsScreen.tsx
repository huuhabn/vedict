import { useEffect, useState } from "react";
import { SearchableDropdown, UI_LANGUAGES, useI18n } from "@vedict/ui";
import {
  clearApiKey,
  getBridgeStatus,
  saveApiKey,
  testAiConnection,
  type AppSettings,
  type BridgeStatus,
} from "../lib/api";
import {
  ACCENT_OPTIONS,
  domainOptionList,
  FONT_OPTIONS,
  languageOptions,
  THEME_PRESETS,
} from "../lib/labels";

const PROVIDER_OPTIONS = [
  { value: "openai", label: "OpenAI" },
  { value: "anthropic", label: "Anthropic" },
  { value: "gemini", label: "Google Gemini" },
  { value: "openrouter", label: "OpenRouter" },
  { value: "custom", label: "OpenAI-compatible" },
];

const MODEL_OPTIONS: Record<string, { value: string; label: string }[]> = {
  openai: [
    { value: "gpt-4.1-mini", label: "gpt-4.1-mini" },
    { value: "gpt-4.1", label: "gpt-4.1" },
  ],
  anthropic: [
    { value: "claude-3-5-haiku-latest", label: "claude-3-5-haiku-latest" },
    { value: "claude-sonnet-4-0", label: "claude-sonnet-4-0" },
  ],
  gemini: [
    { value: "gemini-2.0-flash", label: "gemini-2.0-flash" },
    { value: "gemini-2.5-pro", label: "gemini-2.5-pro" },
  ],
  openrouter: [
    { value: "openai/gpt-4.1-mini", label: "openai/gpt-4.1-mini" },
    { value: "anthropic/claude-3.5-haiku", label: "anthropic/claude-3.5-haiku" },
  ],
  custom: [{ value: "llama3.1", label: "llama3.1" }],
};

const DEFAULT_URL: Record<string, string> = {
  openai: "https://api.openai.com/v1/chat/completions",
  anthropic: "https://api.anthropic.com/v1/messages",
  gemini: "https://generativelanguage.googleapis.com/v1beta",
  openrouter: "https://openrouter.ai/api/v1/chat/completions",
  custom: "http://127.0.0.1:11434/v1/chat/completions",
};

const PROMPTS: Record<string, string> = {
  deep: "Explain the English term {{word}} in {{targetLang}} for the {{domain}} domain. Return JSON only with keys meaning, summary, exampleEn, exampleLoc, caution. Standard: {{standard}}.",
  pitfall:
    "Explain {{word}} in {{targetLang}} for {{domain}}. Focus on translation pitfalls versus nearby terms. Return JSON with keys meaning, summary, exampleEn, exampleLoc, caution. Standard: {{standard}}.",
  concise:
    "Explain {{word}} in {{targetLang}} for the {{domain}} domain. Return JSON with keys meaning, summary, exampleEn, exampleLoc, caution. Keep it short. Standard: {{standard}}.",
};

type SettingsScreenProps = {
  pane: "general" | "theme" | "ai" | "bridge";
  settings: AppSettings;
  onPane: (pane: "general" | "theme" | "ai" | "bridge") => void;
  onChange: (settings: AppSettings) => void;
  onTryAi: () => void;
};

export function SettingsScreen({
  pane,
  settings,
  onPane,
  onChange,
  onTryAi,
}: SettingsScreenProps) {
  const { t } = useI18n();
  return (
    <div className="vd-settings">
      <nav className="vd-settings-nav vd-scroll" aria-label={t("settingsNav")}>
        <button type="button" className="vd-text-btn" onClick={() => window.dispatchEvent(new CustomEvent("vedict:home"))}>
          {t("settingsBackHome")}
        </button>
        <button
          type="button"
          className="vd-settings-nav-btn"
          aria-current={pane === "general" ? "page" : undefined}
          onClick={() => onPane("general")}
        >
          {t("settingsGeneral")}
        </button>
        <button
          type="button"
          className="vd-settings-nav-btn"
          aria-current={pane === "theme" ? "page" : undefined}
          onClick={() => onPane("theme")}
        >
          {t("settingsTheme")}
        </button>
        <button
          type="button"
          className="vd-settings-nav-btn"
          aria-current={pane === "ai" ? "page" : undefined}
          onClick={() => onPane("ai")}
        >
          {t("settingsAi")}
        </button>
        <button
          type="button"
          className="vd-settings-nav-btn"
          aria-current={pane === "bridge" ? "page" : undefined}
          onClick={() => onPane("bridge")}
        >
          {t("settingsBridge")}
        </button>
      </nav>
      <div className="vd-settings-content vd-scroll">
        {pane === "general" ? (
          <GeneralPane settings={settings} onChange={onChange} />
        ) : pane === "theme" ? (
          <ThemePane settings={settings} onChange={onChange} />
        ) : pane === "bridge" ? (
          <BridgePane />
        ) : (
          <AiPane settings={settings} onChange={onChange} onTryAi={onTryAi} />
        )}
      </div>
    </div>
  );
}

function BridgePane() {
  const { t } = useI18n();
  const [status, setStatus] = useState<BridgeStatus | null>(null);

  useEffect(() => {
    void getBridgeStatus().then(setStatus);
  }, []);

  return (
    <div>
      <h1>{t("bridgeTitle")}</h1>
      <p className="vd-plain-meta">{t("bridgeSub")}</p>
      <p className="vd-plain-meta">
        {t("bridgeUrl")} · {status?.url ?? "http://127.0.0.1:47821"}
      </p>
      <p className="vd-plain-meta">
        {t("pairingToken")} · {status?.token ?? t("loading")}
      </p>
      <button
        type="button"
        className="vd-primary-btn"
        onClick={() => {
          if (status?.token) {
            void navigator.clipboard.writeText(status.token);
          }
        }}
      >
        {t("copyToken")}
      </button>
    </div>
  );
}

function GeneralPane({
  settings,
  onChange,
}: {
  settings: AppSettings;
  onChange: (settings: AppSettings) => void;
}) {
  const { t } = useI18n();
  return (
    <div>
      <h1>{t("generalTitle")}</h1>
      <p className="vd-plain-meta">{t("generalSub")}</p>
      <div className="vd-pref">
        <div>
          <div className="vd-pref-label">{t("appearance")}</div>
          <p className="vd-plain-meta">{t("appearanceDesc")}</p>
        </div>
        <div className="vd-seg">
          <button
            type="button"
            aria-pressed={settings.themeMode === "light"}
            onClick={() => onChange({ ...settings, themeMode: "light" })}
          >
            {t("light")}
          </button>
          <button
            type="button"
            aria-pressed={settings.themeMode === "dark"}
            onClick={() => onChange({ ...settings, themeMode: "dark" })}
          >
            {t("dark")}
          </button>
        </div>
      </div>
      <div className="vd-pref">
        <div>
          <div className="vd-pref-label">{t("uiFont")}</div>
          <p className="vd-plain-meta">{t("uiFontDesc")}</p>
        </div>
        <SearchableDropdown
          label={t("font")}
          value={settings.uiFont}
          options={FONT_OPTIONS.map((item) => ({ value: item.value, label: t(item.labelKey) }))}
          onChange={(uiFont) => onChange({ ...settings, uiFont })}
        />
      </div>
      <div className="vd-pref">
        <div>
          <div className="vd-pref-label">{t("appLanguage")}</div>
          <p className="vd-plain-meta">{t("appLanguageDesc")}</p>
        </div>
        <div className="vd-seg" id="appLangSelector">
          {UI_LANGUAGES.map((item) => (
            <button
              key={item.value}
              type="button"
              data-lang={item.value}
              aria-pressed={settings.uiLanguage === item.value}
              onClick={() => onChange({ ...settings, uiLanguage: item.value })}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div className="vd-pref">
        <div>
          <div className="vd-pref-label">{t("defaultTargetLang")}</div>
          <p className="vd-plain-meta">{t("defaultTargetLangDesc")}</p>
        </div>
        <SearchableDropdown
          label={t("language")}
          value={settings.defaultTargetLang}
          options={languageOptions()}
          onChange={(value) =>
            onChange({
              ...settings,
              defaultTargetLang: value as AppSettings["defaultTargetLang"],
            })
          }
        />
      </div>
      <div className="vd-pref">
        <div>
          <div className="vd-pref-label">{t("defaultDomain")}</div>
          <p className="vd-plain-meta">{t("defaultDomainDesc")}</p>
        </div>
        <SearchableDropdown
          label={t("domain")}
          value={settings.defaultDomain}
          options={domainOptionList()}
          onChange={(value) =>
            onChange({
              ...settings,
              defaultDomain: value as AppSettings["defaultDomain"],
            })
          }
        />
      </div>
    </div>
  );
}

function ThemePane({
  settings,
  onChange,
}: {
  settings: AppSettings;
  onChange: (settings: AppSettings) => void;
}) {
  const { t } = useI18n();
  return (
    <div>
      <h1>{t("themeTitle")}</h1>
      <p className="vd-plain-meta">{t("themeSub")}</p>
      <div className="vd-seg">
        {(
          [
            ["light", "light"],
            ["dark", "dark"],
            ["system", "system"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={settings.themeMode === value}
            onClick={() => onChange({ ...settings, themeMode: value })}
          >
            {t(label)}
          </button>
        ))}
      </div>
      <div className="vd-preset-grid">
        {THEME_PRESETS.map((preset) => (
          <button
            key={preset.value}
            type="button"
            className="vd-preset"
            aria-pressed={settings.themePreset === preset.value}
            onClick={() => onChange({ ...settings, themePreset: preset.value })}
          >
            <span className="vd-preset-name">{t(preset.labelKey)}</span>
            <span className="vd-plain-meta">{t(preset.descKey)}</span>
          </button>
        ))}
      </div>
      <div className="vd-pref">
        <div>
          <div className="vd-pref-label">{t("accentTitle")}</div>
          <p className="vd-plain-meta">Mac Blue · Clinical Teal · Terracotta · Amber · Graphite</p>
        </div>
        <div className="vd-accent-row">
          {ACCENT_OPTIONS.map((accent) => (
            <button
              key={accent.value}
              type="button"
              className="vd-accent"
              data-accent-choice={accent.value}
              aria-pressed={settings.accent === accent.value}
              onClick={() => onChange({ ...settings, accent: accent.value })}
            >
              {accent.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function AiPane({
  settings,
  onChange,
  onTryAi,
}: {
  settings: AppSettings;
  onChange: (settings: AppSettings) => void;
  onTryAi: () => void;
}) {
  const { t } = useI18n();
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [status, setStatus] = useState(
    settings.aiByok.apiKeyMasked
      ? t("savedKeychain", { mask: settings.aiByok.apiKeyMasked })
      : t("noApiKey"),
  );
  const ai = settings.aiByok;

  function patch(partial: Partial<AppSettings["aiByok"]>) {
    onChange({ ...settings, aiByok: { ...ai, ...partial } });
  }

  async function persistKey() {
    if (!apiKey.trim()) {
      return;
    }
    const masked = await saveApiKey(ai.provider, apiKey);
    patch({ apiKeyMasked: masked });
    setApiKey("");
    setStatus(t("savedKeychain", { mask: masked }));
  }

  return (
    <div>
      <h1>{t("aiTitle")}</h1>
      <p className="vd-plain-meta">{t("aiSub")}</p>
      <div className="vd-pref">
        <div>
          <div className="vd-pref-label">{t("enableAi")}</div>
          <p className="vd-plain-meta">{t("enableAiDesc")}</p>
        </div>
        <button
          type="button"
          className="vd-text-btn"
          aria-pressed={ai.enabled}
          onClick={() => patch({ enabled: !ai.enabled })}
        >
          {ai.enabled ? t("on") : t("off")}
        </button>
      </div>
      <div className="vd-pref">
        <div>
          <div className="vd-pref-label">{t("provider")}</div>
          <p className="vd-plain-meta">{t("providerDesc")}</p>
        </div>
        <SearchableDropdown
          label="Provider"
          value={ai.provider}
          options={PROVIDER_OPTIONS}
          onChange={(provider) =>
            patch({
              provider: provider as AppSettings["aiByok"]["provider"],
              model: MODEL_OPTIONS[provider]?.[0]?.value ?? ai.model,
              baseUrl: DEFAULT_URL[provider] ?? ai.baseUrl,
            })
          }
        />
      </div>
      <div className="vd-pref">
        <div>
          <div className="vd-pref-label">{t("model")}</div>
          <p className="vd-plain-meta">{t("modelDesc")}</p>
        </div>
        <SearchableDropdown
          label="Model"
          value={ai.model}
          options={MODEL_OPTIONS[ai.provider] ?? MODEL_OPTIONS.openai}
          onChange={(model) => patch({ model })}
        />
      </div>
      <div className="vd-pref">
        <div>
          <div className="vd-pref-label">{t("apiKey")}</div>
          <p className="vd-plain-meta">
            {ai.apiKeyMasked ? t("keyMasked", { mask: ai.apiKeyMasked }) : t("keyMissing")}
          </p>
        </div>
        <div className="vd-ai-actions">
          <input
            type={showKey ? "text" : "password"}
            value={apiKey}
            placeholder={t("pasteKey")}
            autoComplete="off"
            onChange={(event) => setApiKey(event.target.value)}
          />
          <button type="button" className="vd-text-btn" onClick={() => setShowKey((value) => !value)}>
            {showKey ? t("hide") : t("show")}
          </button>
          <button type="button" className="vd-primary-btn" onClick={() => void persistKey()}>
            {t("saveKeychain")}
          </button>
          <button
            type="button"
            className="vd-text-btn"
            onClick={() => {
              void testAiConnection(settings)
                .then(setStatus)
                .catch((err: unknown) =>
                  setStatus(err instanceof Error ? err.message : t("testFailed")),
                );
            }}
          >
            {t("test")}
          </button>
        </div>
      </div>
      <div className="vd-pref">
        <div>
          <div className="vd-pref-label">{t("baseUrl")}</div>
          <p className="vd-plain-meta">{t("baseUrlDesc")}</p>
        </div>
        <input
          value={ai.baseUrl}
          onChange={(event) => patch({ baseUrl: event.target.value })}
        />
      </div>
      <p className="vd-plain-meta">{status}</p>
      <button
        type="button"
        className="vd-text-btn"
        onClick={() => {
          void clearApiKey(ai.provider).then(() => {
            patch({ apiKeyMasked: undefined });
            setStatus(t("keyCleared"));
          });
        }}
      >
        {t("clearKey")}
      </button>
      <div className="vd-pref">
        <div>
          <div className="vd-pref-label">{t("temperature")}</div>
          <p className="vd-plain-meta">{t("temperatureDesc")}</p>
        </div>
        <div className="vd-seg">
          {[0.1, 0.3, 0.7].map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={ai.temperature === value}
              onClick={() => patch({ temperature: value })}
            >
              {value}
            </button>
          ))}
        </div>
      </div>
      <div className="vd-pref">
        <div>
          <div className="vd-pref-label">{t("autoExplain")}</div>
          <p className="vd-plain-meta">{t("autoExplainDesc")}</p>
        </div>
        <button
          type="button"
          className="vd-text-btn"
          aria-pressed={ai.autoExplain}
          onClick={() => patch({ autoExplain: !ai.autoExplain })}
        >
          {ai.autoExplain ? t("on") : t("off")}
        </button>
      </div>
      <div className="vd-pref-label">{t("customPrompt")}</div>
      <div className="vd-seg">
        {(
          [
            ["deep", "promptDeep"],
            ["pitfall", "promptPitfall"],
            ["concise", "promptConcise"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={ai.promptPreset === value}
            onClick={() =>
              patch({
                promptPreset: value,
                customPrompt: PROMPTS[value],
              })
            }
          >
            {t(label)}
          </button>
        ))}
      </div>
      <textarea
        className="vd-prompt"
        value={ai.customPrompt}
        onChange={(event) => patch({ customPrompt: event.target.value })}
      />
      <p className="vd-plain-meta">{t("insertVars")}</p>
      <div className="vd-ai-actions">
        {["{{word}}", "{{targetLang}}", "{{domain}}", "{{standard}}"].map((token) => (
          <button
            key={token}
            type="button"
            className="vd-text-btn"
            onClick={() => patch({ customPrompt: `${ai.customPrompt}${token}` })}
          >
            {token}
          </button>
        ))}
      </div>
      <div className="vd-ai-actions">
        <button
          type="button"
          className="vd-text-btn"
          onClick={() => patch({ customPrompt: PROMPTS[ai.promptPreset] ?? PROMPTS.deep })}
        >
          {t("restorePrompt")}
        </button>
        <button type="button" className="vd-primary-btn" onClick={() => onChange(settings)}>
          {t("saveByok")}
        </button>
        <button type="button" className="vd-text-btn" onClick={onTryAi}>
          {t("tryAi")}
        </button>
      </div>
    </div>
  );
}
