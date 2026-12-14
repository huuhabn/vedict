import { useI18n } from "./locale-context";

export type ScopeBarProps = {
  targetLang: string;
  domain: string;
  overridden?: boolean;
  onReset?: () => void;
};

export function ScopeBar({
  targetLang,
  domain,
  overridden = false,
  onReset,
}: ScopeBarProps) {
  const { t } = useI18n();
  return (
    <div className="vd-scope-bar">
      <span className="vd-scope-meta">
        EN → {targetLang.toUpperCase()} · {domain}
        {overridden ? ` · ${t("scopeOverride")}` : ` · ${t("scopeDefault")}`}
      </span>
      {overridden ? (
        <button type="button" className="vd-scope-reset" onClick={onReset}>
          {t("resetSettings")}
        </button>
      ) : null}
    </div>
  );
}
