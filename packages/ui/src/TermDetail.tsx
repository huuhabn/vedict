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

  return (
    <section className="vd-term-detail">
      <h2>{term.headword}</h2>
      <p className="vd-term-meta">
        EN → {term.targetLang.toUpperCase()} · {term.domain}
      </p>
      <p>{term.meaning}</p>
      {term.definition ? <p>{term.definition}</p> : null}
    </section>
  );
}
