import { useEffect, useState, type FormEvent } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { Button, PageHeader, SearchInput, useI18n } from "@vedict/ui";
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
      <PageHeader
        title={t("libraryTitle")}
        subtitle={t("libraryMeta", { count: visible.length })}
        actions={
          <Button variant="primary" onClick={() => void upload()}>
            {t("uploadPack")}
          </Button>
        }
      />
      {importingInline ? (
        <form className="vd-inline-import" onSubmit={(event) => void submitInlineImport(event)}>
          <input
            className="vd-input"
            autoFocus
            value={packName}
            placeholder={t("packMockPrompt")}
            onChange={(event) => setPackName(event.target.value)}
          />
          <Button type="submit" variant="primary">
            {t("uploadPack")}
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setImportingInline(false);
              setPackName("");
            }}
          >
            {t("cancel")}
          </Button>
        </form>
      ) : null}
      <SearchInput
        value={filter}
        placeholder={t("libraryFilter")}
        clearLabel={t("search")}
        onChange={setFilter}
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
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                void setPackEnabled(pack.id, !pack.enabled).then(reload);
              }}
            >
              {pack.enabled ? t("packDisable") : t("packEnable")}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
