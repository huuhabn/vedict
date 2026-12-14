import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@vedict/ui";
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

  const statusTabs = [
    ["pending", t("statusPending")],
    ["approved", t("statusApproved")],
    ["rejected", t("statusRejected")],
    ["all", t("statusAll")],
  ] as const;

  return (
    <div className="vd-review">
      <header className="vd-review-head">
        <div>
          <h1>{t("reviewTitle")}</h1>
          <p className="vd-plain-meta">{t("reviewMeta")}</p>
        </div>
        <div className="vd-ai-actions">
          <button type="button" className="vd-primary-btn" onClick={onContribute}>
            {t("contributeNew")}
          </button>
          <button type="button" className="vd-text-btn" onClick={exportJson}>
            {t("exportJson")}
          </button>
        </div>
      </header>
      <div className="vd-tabs" role="tablist" aria-label={t("filterStatus")}>
        {statusTabs.map(([value, label]) => (
          <button
            key={value}
            type="button"
            className="vd-tab"
            role="tab"
            aria-selected={status === value}
            onClick={() => setStatus(value)}
          >
            {label} · {value === "all" ? allItems.length : allItems.filter((item) => item.status === value).length}
          </button>
        ))}
      </div>
      <input
        className="vd-search-input"
        value={query}
        placeholder={t("reviewFilter")}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="vd-review-split">
        <aside className="vd-scroll">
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
        <section className="vd-scroll">
          {selected ? (
            <>
              <h2>{selected.word}</h2>
              <p className="vd-plain-meta">
                {selected.status} · {selected.author} · {selected.type}
              </p>
              <div className="vd-diff">
                <div>
                  <p className="vd-plain-meta">{t("currentVersion")}</p>
                  <p>{current?.translation.meaning ?? t("notInDictionary")}</p>
                  <p>{current?.translation.definition ?? ""}</p>
                </div>
                <div>
                  <p className="vd-plain-meta">{t("proposedVersion")}</p>
                  <p>{selected.proposedMeaning}</p>
                  <p>{selected.definition}</p>
                </div>
              </div>
              <label className="vd-note">
                {t("reviewNote")}
                <textarea value={note} onChange={(event) => setNote(event.target.value)} />
              </label>
              {selected.status === "pending" ? (
                <div className="vd-ai-actions">
                  <button type="button" className="vd-primary-btn" onClick={() => void decide(true)}>
                    {t("approveMerge")}
                  </button>
                  <button type="button" className="vd-text-btn" onClick={() => void decide(false)}>
                    {t("reject")}
                  </button>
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
