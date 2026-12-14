import { useMemo, useState } from "react";
import { useI18n } from "./locale-context";

export type DropdownOption = {
  value: string;
  label: string;
};

export type SearchableDropdownProps = {
  label: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  variant?: "labeled" | "plain";
};

export function SearchableDropdown({
  label,
  value,
  options,
  onChange,
  variant = "labeled",
}: SearchableDropdownProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = options.find((option) => option.value === value);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return options;
    }
    return options.filter((option) =>
      option.label.toLowerCase().includes(needle),
    );
  }, [options, query]);

  return (
    <div className={variant === "plain" ? "vd-dropdown vd-dropdown-plain" : "vd-dropdown"}>
      <button
        type="button"
        className="vd-dropdown-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((current) => !current)}
      >
        {variant === "plain" ? (
          <>
            <span className="vd-combo-dot" aria-hidden="true" />
            <span>{selected?.label ?? value}</span>
          </>
        ) : (
          `${label}: ${selected?.label ?? value}`
        )}
      </button>
      {open ? (
        <div>
          <input
            className="vd-dropdown-search"
            value={query}
            placeholder={t("search")}
            onChange={(event) => setQuery(event.target.value)}
          />
          <ul className="vd-dropdown-list" role="listbox">
            {filtered.map((option) => (
              <li key={option.value}>
                <button
                  type="button"
                  className="vd-dropdown-option"
                  role="option"
                  aria-selected={option.value === value}
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                    setQuery("");
                  }}
                >
                  {option.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
