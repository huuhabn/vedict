import { useI18n } from "./locale-context";
import type { TermListItem } from "./TermList";

export type TermDetailProps = {
  term?: TermListItem;
};

export function TermDetail({ term }: TermDetailProps) {
  const { t } = useI18n();
  if (!term) {
    return (
      <section className="vd-term-detail">
        <p>{t("emptyTerm")}</p>
      </section>
    );
  }

  const metaParts = [
    term.ipa,
    `EN → ${term.targetLang.toUpperCase()}`,
    term.domain,
    term.standard,
  ].filter(Boolean);

  return (
    <section className="vd-term-detail">
      <h2>{term.headword}</h2>
      <p className="vd-term-meta">{metaParts.join(" · ")}</p>
      <p className="vd-term-meaning">{term.meaning}</p>
      {term.definition ? <p className="vd-term-definition">{term.definition}</p> : null}
      {term.example ? <p className="vd-term-example">{term.example}</p> : null}
    </section>
  );
}
