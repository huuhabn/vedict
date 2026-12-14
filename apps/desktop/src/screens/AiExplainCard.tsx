import { useEffect, useState } from "react";
import { useI18n } from "@vedict/ui";
import type { Domain, TargetLanguage } from "@vedict/schemas";
import {
  explainTerm,
  hasConfiguredKey,
  type AppSettings,
  type ExplainResult,
} from "../lib/api";

type AiExplainCardProps = {
  word: string;
  targetLang: TargetLanguage;
  domain: Domain;
  standard?: string;
  settings: AppSettings;
  onOpenSettings: () => void;
  onContribute: (result: ExplainResult) => void;
};

export function AiExplainCard({
  word,
  targetLang,
  domain,
  standard,
  settings,
  onOpenSettings,
  onContribute,
}: AiExplainCardProps) {
  const { t } = useI18n();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ExplainResult | null>(null);
  const [error, setError] = useState("");
  const ready = settings.aiByok.enabled && hasConfiguredKey(settings);

  useEffect(() => {
    setResult(null);
    setError("");
    if (settings.aiByok.enabled && settings.aiByok.autoExplain && word.trim() && ready) {
      void run();
    }
    // auto-run only when the selected word or scope changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word, targetLang, domain, settings.aiByok.autoExplain, settings.aiByok.enabled]);

  async function run() {
    if (!word.trim()) {
      return;
    }
    setLoading(true);
    setError("");
    try {
      const next = await explainTerm({
        word,
        targetLang,
        domain,
        standard: standard ?? null,
      });
      setResult(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("aiFailed"));
    } finally {
      setLoading(false);
    }
  }

  if (!ready) {
    return (
      <section className="vd-ai-card">
        <header className="vd-ai-head">
          <h2>AI Explain (BYOK)</h2>
          <p className="vd-plain-meta">
            {settings.aiByok.enabled ? t("aiNeedKey") : t("aiDisabled")}
          </p>
        </header>
        <p className="vd-plain-meta">{t("aiKeyLocal")}</p>
        <button type="button" className="vd-primary-btn" onClick={onOpenSettings}>
          {t("openAiSettings")}
        </button>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="vd-ai-card" aria-busy="true" aria-live="polite">
        <header className="vd-ai-head">
          <h2>AI Explain</h2>
          <p className="vd-plain-meta">
            {t("aiCalling", { provider: settings.aiByok.provider, model: settings.aiByok.model })}
          </p>
        </header>
        <div className="vd-shimmer-stack">
          <div className="vd-shimmer-bar vd-shimmer-title" />
          <div className="vd-shimmer-bar vd-shimmer-line" />
          <div className="vd-shimmer-bar vd-shimmer-line vd-shimmer-92" />
          <div className="vd-shimmer-bar vd-shimmer-line vd-shimmer-78" />
          <div className="vd-shimmer-grid">
            <div className="vd-shimmer-box">
              <div className="vd-shimmer-bar vd-shimmer-kicker" />
              <div className="vd-shimmer-bar vd-shimmer-line" />
            </div>
            <div className="vd-shimmer-box">
              <div className="vd-shimmer-bar vd-shimmer-kicker" />
              <div className="vd-shimmer-bar vd-shimmer-line vd-shimmer-64" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (result) {
    return (
      <section className="vd-ai-card">
        <header className="vd-ai-head">
          <div>
            <h2>AI Explain</h2>
            <p className="vd-plain-meta">
              {settings.aiByok.provider} · {settings.aiByok.model} · {settings.aiByok.promptPreset}
            </p>
          </div>
          <div className="vd-ai-actions">
            <button type="button" className="vd-text-btn" onClick={() => void run()}>
              {t("regenerate")}
            </button>
            <button type="button" className="vd-text-btn" onClick={onOpenSettings}>
              BYOK
            </button>
          </div>
        </header>
        <p className="vd-ai-meaning">{result.meaning}</p>
        <p>{result.summary}</p>
        <div className="vd-ai-grid">
          <div>
            <p className="vd-plain-meta">{t("examplePractical")}</p>
            <p>{result.exampleEn}</p>
            <p>{result.exampleLoc}</p>
          </div>
          <div>
            <p className="vd-plain-meta">{t("translationCaution")}</p>
            <p>{result.caution}</p>
          </div>
        </div>
        <footer className="vd-ai-foot">
          <span className="vd-plain-meta">
            {result.latencyMs} ms · {result.tokensUsed} tokens · temp {settings.aiByok.temperature}
          </span>
          <button
            type="button"
            className="vd-primary-btn"
            onClick={() => onContribute(result)}
          >
            {t("contributeAi")}
          </button>
        </footer>
      </section>
    );
  }

  return (
    <section className="vd-ai-card">
      <header className="vd-ai-head">
        <h2>AI Explain</h2>
        <p className="vd-plain-meta">
          {settings.aiByok.provider} · {settings.aiByok.model} · EN → {targetLang.toUpperCase()}
        </p>
      </header>
      <p className="vd-plain-meta">{t("aiIdle")}</p>
      {error ? <p className="vd-plain-meta">{error}</p> : null}
      <button type="button" className="vd-primary-btn" onClick={() => void run()}>
        {t("runAi")}
      </button>
    </section>
  );
}
