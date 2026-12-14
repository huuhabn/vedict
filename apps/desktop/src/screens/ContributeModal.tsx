import { useMemo, useState } from "react";
import { SearchableDropdown, useI18n } from "@vedict/ui";
import type { Domain, TargetLanguage } from "@vedict/schemas";
import { submitContribution, type ContributionDraft } from "../lib/api";
import { domainOptionList, languageOptions } from "../lib/labels";

export type ContributePrefill = {
  word?: string;
  meaning?: string;
  definition?: string;
  example?: string;
  standard?: string;
  targetLang: TargetLanguage;
  domain: Domain;
  source?: string;
};

type ContributeModalProps = {
  open: boolean;
  prefill: ContributePrefill;
  onClose: () => void;
  onSubmitted: () => void;
};

export function ContributeModal({
  open,
  prefill,
  onClose,
  onSubmitted,
}: ContributeModalProps) {
  const { t } = useI18n();
  const [word, setWord] = useState(prefill.word ?? "");
  const [ipa, setIpa] = useState("");
  const [targetLang, setTargetLang] = useState<TargetLanguage>(prefill.targetLang);
  const [domain, setDomain] = useState<Domain>(prefill.domain);
  const [meaning, setMeaning] = useState(prefill.meaning ?? "");
  const [definition, setDefinition] = useState(prefill.definition ?? "");
  const [example, setExample] = useState(prefill.example ?? "");
  const [standard, setStandard] = useState(prefill.standard ?? "");
  const [author, setAuthor] = useState(t("communityAuthor"));
  const [error, setError] = useState("");
  const domainOnly = domainOptionList().filter((item) => item.value !== "all");

  const classified = useMemo(
    () => (prefill.source === "ai" ? t("prefillAi") : t("prefillLookup")),
    [prefill.source, t],
  );

  if (!open) {
    return null;
  }

  async function submit() {
    if (!word.trim() || !meaning.trim() || !definition.trim()) {
      setError(t("contributeRequired"));
      return;
    }
    const draft: ContributionDraft = {
      word,
      ipa: ipa || null,
      targetLang,
      domain,
      proposedMeaning: meaning,
      definition,
      example: example || null,
      standard: standard || null,
      author,
    };
    await submitContribution(draft);
    onSubmitted();
    onClose();
  }

  return (
    <div className="vd-overlay" onClick={onClose}>
      <div
        className="vd-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="contributeModalTitle"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="vd-modal-head">
          <h2 id="contributeModalTitle">{t("contributeTitle")}</h2>
          <button type="button" className="vd-text-btn" onClick={onClose}>
            {t("close")}
          </button>
        </header>
        <p className="vd-plain-meta">
          EN → {targetLang.toUpperCase()} · {classified}
        </p>
        <div className="vd-form-grid">
          <label>
            {t("headwordEn")}
            <input value={word} onChange={(event) => setWord(event.target.value)} />
          </label>
          <label>
            {t("ipa")}
            <input value={ipa} onChange={(event) => setIpa(event.target.value)} />
          </label>
          <SearchableDropdown
            label={t("targetLang")}
            value={targetLang}
            options={languageOptions()}
            onChange={(value) => setTargetLang(value as TargetLanguage)}
          />
          <SearchableDropdown
            label={t("domain")}
            value={domain}
            options={domainOnly}
            onChange={(value) => setDomain(value as Domain)}
          />
          <label className="vd-span-2">
            {t("equivalentMeaning")}
            <input value={meaning} onChange={(event) => setMeaning(event.target.value)} />
          </label>
          <label className="vd-span-2">
            {t("definition")}
            <textarea
              value={definition}
              onChange={(event) => setDefinition(event.target.value)}
            />
          </label>
          <label className="vd-span-2">
            {t("exampleEn")}
            <input value={example} onChange={(event) => setExample(event.target.value)} />
          </label>
          <label>
            {t("standardSource")}
            <input value={standard} onChange={(event) => setStandard(event.target.value)} />
          </label>
          <label>
            {t("contributor")}
            <input value={author} onChange={(event) => setAuthor(event.target.value)} />
          </label>
        </div>
        {error ? <p className="vd-plain-meta">{error}</p> : null}
        <footer className="vd-modal-foot">
          <button type="button" className="vd-text-btn" onClick={onClose}>
            {t("cancel")}
          </button>
          <button type="button" className="vd-primary-btn" onClick={() => void submit()}>
            {t("submitReview")}
          </button>
        </footer>
      </div>
    </div>
  );
}
