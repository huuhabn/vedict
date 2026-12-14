import { useMemo, useState } from "react";
import {
  Button,
  PageHeader,
  ScopeBar,
  SearchableDropdown,
  useI18n,
  type TermListItem,
} from "@vedict/ui";
import { domainLabel, languageOptions } from "../lib/labels";

type CompareScreenProps = {
  items: TermListItem[];
  targetLang: string;
  domain: string;
  overridden: boolean;
  onTargetLang: (value: string) => void;
  onResetScope: () => void;
};

export function CompareScreen({
  items,
  targetLang,
  domain,
  overridden,
  onTargetLang,
  onResetScope,
}: CompareScreenProps) {
  const { t } = useI18n();
  const options = useMemo(
    () => items.map((item) => ({ value: item.id, label: item.headword })),
    [items],
  );
  const [leftId, setLeftId] = useState(items[0]?.id ?? "");
  const [rightId, setRightId] = useState(items[1]?.id ?? items[0]?.id ?? "");
  const left = items.find((item) => item.id === leftId) ?? items[0];
  const right = items.find((item) => item.id === rightId) ?? items[1] ?? items[0];

  function copyTable() {
    if (!left || !right) {
      return;
    }
    const text = [
      `${t("compareField")}\t${left.headword}\t${right.headword}`,
      `${t("compareMeaning")}\t${left.meaning}\t${right.meaning}`,
      `${t("compareDefinition")}\t${left.definition ?? ""}\t${right.definition ?? ""}`,
      `${t("compareDomain")}\t${left.domain}\t${right.domain}`,
    ].join("\n");
    void navigator.clipboard.writeText(text);
  }

  return (
    <div className="vd-compare">
      <PageHeader
        className="vd-compare-bar"
        title={t("compareTitle")}
        subtitle={`EN → ${targetLang.toUpperCase()} · ${domainLabel(domain)}`}
        actions={
          <div className="vd-compare-controls">
            <SearchableDropdown
              label={t("language")}
              value={targetLang}
              options={languageOptions()}
              onChange={onTargetLang}
            />
            <ScopeBar
              targetLang={targetLang}
              domain={domainLabel(domain)}
              overridden={overridden}
              onReset={onResetScope}
            />
            <Button variant="primary" onClick={copyTable}>
              {t("copyCompare")}
            </Button>
          </div>
        }
      />
      <div className="vd-compare-picks">
        <SearchableDropdown
          label={t("compareLeft")}
          value={left?.id ?? ""}
          options={options}
          onChange={setLeftId}
          searchable
        />
        <SearchableDropdown
          label={t("compareRight")}
          value={right?.id ?? ""}
          options={options}
          onChange={setRightId}
          searchable
        />
      </div>
      <div className="vd-compare-split">
        <CompareColumn item={left} empty={t("compareEmpty")} />
        <CompareColumn item={right} empty={t("compareEmpty")} />
      </div>
    </div>
  );
}

function CompareColumn({ item, empty }: { item?: TermListItem; empty: string }) {
  if (!item) {
    return <section className="vd-compare-col">{empty}</section>;
  }
  return (
    <section className="vd-compare-col vd-scroll">
      <h2>{item.headword}</h2>
      <p className="vd-plain-meta">
        EN → {item.targetLang.toUpperCase()} · {item.domain}
      </p>
      <p className="vd-compare-meaning">{item.meaning}</p>
      {item.definition ? <p className="vd-compare-def">{item.definition}</p> : null}
    </section>
  );
}
