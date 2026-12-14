import { useEffect, useState, type FormEvent } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { useI18n } from "@vedict/ui";
import { importVdict, listPacks, runningInTauri, setPackEnabled, type PackRecord } from "../lib/api";

export function LibraryScreen() {
  const { t } = useI18n();
  const [packs, setPacks] = useState<PackRecord[]>([]);
  const [filter, setFilter] = useState("");
  const [importingInline, setImportingInline] = useState(false);
  const [packName, setPackName] = useState("");

  async function reload() {
    setPacks(await listPacks());
  }

  useEffect(() => {
    void reload();
  }, []);

  async function upload() {
    if (runningInTauri()) {
      const selected = await open({
        multiple: false,
        filters: [{ name: "vedict pack", extensions: ["vdict"] }],
      });
      if (typeof selected === "string") {
        await importVdict(selected);
        await reload();
      }
      return;
    }
    setImportingInline(true);
  }

  async function submitInlineImport(event: FormEvent) {
    event.preventDefault();
    const trimmed = packName.trim();
    if (!trimmed) {
      return;
    }
    await importVdict(trimmed);
    setPackName("");
    setImportingInline(false);
    await reload();
  }

  const visible = packs.filter((pack) =>
    `${pack.name} ${pack.author}`.toLowerCase().includes(filter.toLowerCase()),
  );

  return (
    <div className="vd-library">
      <header className="vd-library-head">
        <div>
          <h1>{t("libraryTitle")}</h1>
          <p className="vd-plain-meta">{t("libraryMeta", { count: visible.length })}</p>
        </div>
        <button type="button" className="vd-primary-btn" onClick={() => void upload()}>
          {t("uploadPack")}
        </button>
      </header>
      {importingInline ? (
        <form className="vd-inline-import" onSubmit={(event) => void submitInlineImport(event)}>
          <input
            className="vd-search-input"
            autoFocus
            value={packName}
            placeholder={t("packMockPrompt")}
            onChange={(event) => setPackName(event.target.value)}
          />
          <button type="submit" className="vd-primary-btn">
            {t("uploadPack")}
          </button>
          <button
            type="button"
            className="vd-text-btn"
            onClick={() => {
              setImportingInline(false);
              setPackName("");
            }}
          >
            {t("cancel")}
          </button>
        </form>
      ) : null}
      <input
        className="vd-search-input"
        value={filter}
        placeholder={t("libraryFilter")}
        onChange={(event) => setFilter(event.target.value)}
      />
      <ul className="vd-pack-list vd-scroll">
        {visible.map((pack) => (
          <li key={pack.id}>
            <div>
              <strong>{pack.name}</strong>
              <p className="vd-plain-meta">
                {t("packMeta", {
                  author: pack.author,
                  count: pack.termCount,
                  status: pack.enabled ? t("packOn") : t("packOff"),
                })}
              </p>
            </div>
            <button
              type="button"
              className="vd-text-btn"
              onClick={() => {
                void setPackEnabled(pack.id, !pack.enabled).then(reload);
              }}
            >
              {pack.enabled ? t("packDisable") : t("packEnable")}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
