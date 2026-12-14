import { useEffect, useMemo, useState } from "react";
import { Button, DomainTabs, PageHeader, SearchInput, useI18n } from "@vedict/ui";
import {
  findExistingTerm,
  listContributions,
  reviewContribution,
  type ContributionRecord,
  type SearchHit,
} from "../lib/api";
import { domainLabel } from "../lib/labels";

type ReviewScreenProps = {
  onContribute: () => void;
};

export function ReviewScreen({ onContribute }: ReviewScreenProps) {
  const { t } = useI18n();
  const [status, setStatus] = useState("pending");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<ContributionRecord[]>([]);
  const [allItems, setAllItems] = useState<ContributionRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const [current, setCurrent] = useState<SearchHit | null>(null);
  const [note, setNote] = useState("");

  async function reload(nextStatus = status) {
    const all = await listContributions();
    const queue = nextStatus === "all" ? all : all.filter((item) => item.status === nextStatus);
    setAllItems(all);
    setItems(queue);
    setSelectedId((value) =>
      queue.some((item) => item.id === value) ? value : queue[0]?.id,
    );
  }

  useEffect(() => {
    void reload();
  }, [status]);

  const selected = items.find((item) => item.id === selectedId);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return items;
    }
    return items.filter((item) =>
      `${item.word} ${item.author} ${item.proposedMeaning}`.toLowerCase().includes(needle),
    );
  }, [items, query]);

  useEffect(() => {
    if (!selected) {
      setCurrent(null);
      return;
    }
    void findExistingTerm(selected.word, selected.targetLang).then(setCurrent);
  }, [selected]);

  async function decide(approve: boolean) {
    if (!selected) {
      return;
    }
    await reviewContribution(selected.id, approve, note || undefined);
    setNote("");
    await reload();
  }

  function exportJson() {
    const payload = JSON.stringify(
      {
        schemaVersion: "2.0",
        contributions: items,
      },
      null,
      2,
    );
    void navigator.clipboard.writeText(payload);
  }

  const statusTabs = useMemo(
    () =>
      (
        [
          ["pending", t("statusPending")],
          ["approved", t("statusApproved")],
          ["rejected", t("statusRejected")],
          ["all", t("statusAll")],
        ] as const
      ).map(([value, label]) => ({
        value,
        label: `${label} · ${
          value === "all" ? allItems.length : allItems.filter((item) => item.status === value).length
        }`,
      })),
    [allItems, t],
  );

  return (
    <div className="vd-review">
      <PageHeader
        title={t("reviewTitle")}
        subtitle={t("reviewMeta")}
        actions={
          <>
            <Button variant="secondary" onClick={exportJson}>
              {t("exportJson")}
            </Button>
            <Button variant="primary" onClick={onContribute}>
              {t("contributeNew")}
            </Button>
          </>
        }
      />
      <DomainTabs
        value={status}
        tabs={statusTabs}
        ariaLabel={t("filterStatus")}
        onChange={setStatus}
      />
      <SearchInput
        value={query}
        placeholder={t("reviewFilter")}
        clearLabel={t("search")}
        onChange={setQuery}
      />
      <div className="vd-review-split">
        <aside className="vd-review-list vd-scroll">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              className="vd-review-row"
              aria-current={item.id === selected?.id ? "true" : undefined}
              onClick={() => setSelectedId(item.id)}
            >
              <strong>{item.word}</strong>
              <span className="vd-plain-meta">
                {item.type === "new_term" ? t("typeNew") : t("typeEdit")} · {item.targetLang.toUpperCase()} ·{" "}
                {domainLabel(item.domain)}
              </span>
            </button>
          ))}
        </aside>
        <section className="vd-review-detail vd-scroll">
          {selected ? (
            <>
              <h2>{selected.word}</h2>
              <p className="vd-plain-meta">
                {selected.status} · {selected.author} · {selected.type}
              </p>
              <div className="vd-diff">
                <div>
                  <p className="vd-plain-meta">{t("currentVersion")}</p>
                  <p className="vd-compare-meaning">
                    {current?.translation.meaning ?? t("notInDictionary")}
                  </p>
                  <p className="vd-compare-def">{current?.translation.definition ?? ""}</p>
                </div>
                <div>
                  <p className="vd-plain-meta">{t("proposedVersion")}</p>
                  <p className="vd-compare-meaning">{selected.proposedMeaning}</p>
                  <p className="vd-compare-def">{selected.definition}</p>
                </div>
              </div>
              <label className="vd-note">
                {t("reviewNote")}
                <textarea value={note} onChange={(event) => setNote(event.target.value)} />
              </label>
              {selected.status === "pending" ? (
                <div className="vd-ai-actions">
                  <Button variant="primary" onClick={() => void decide(true)}>
                    {t("approveMerge")}
                  </Button>
                  <Button variant="secondary" onClick={() => void decide(false)}>
                    {t("reject")}
                  </Button>
                </div>
              ) : null}
            </>
          ) : (
            <p className="vd-plain-meta">{t("emptyQueue")}</p>
          )}
        </section>
      </div>
    </div>
  );
}
