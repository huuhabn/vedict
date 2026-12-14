import { useI18n } from "./locale-context";

export type DomainTab = {
  value: string;
  label: string;
};

export type DomainTabsProps = {
  value: string;
  tabs: DomainTab[];
  onChange: (value: string) => void;
};

export function DomainTabs({ value, tabs, onChange }: DomainTabsProps) {
  const { t } = useI18n();
  return (
    <div className="vd-tabs" role="tablist" aria-label={t("domain")}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          className="vd-tab"
          aria-selected={tab.value === value}
          onClick={() => onChange(tab.value)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
