import { useEffect, useMemo, useRef, useState } from "react";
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
  searchable?: boolean;
};

export function SearchableDropdown({
  label,
  value,
  options,
  onChange,
  variant = "labeled",
  searchable = false,
}: SearchableDropdownProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    function onPointerDown(event: MouseEvent) {
      const root = rootRef.current;
      if (!root) {
        return;
      }
      const path = typeof event.composedPath === "function" ? event.composedPath() : [];
      if (!path.includes(root) && !root.contains(event.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open]);

  const selected = options.find((option) => option.value === value);
  const filtered = useMemo(() => {
    if (!searchable) {
      return options;
    }
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return options;
    }
    return options.filter((option) =>
      option.label.toLowerCase().includes(needle),
    );
  }, [options, query, searchable]);

  return (
    <div
      ref={rootRef}
      className={variant === "plain" ? "vd-dropdown vd-dropdown-plain" : "vd-dropdown"}
    >
      <button
        type="button"
        className="vd-dropdown-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((current) => !current)}
      >
        {variant === "plain" ? (
          <span className="vd-dropdown-trigger-content">
            <span className="vd-combo-dot" aria-hidden="true" />
            <span>{selected?.label ?? value}</span>
          </span>
        ) : (
          <span className="vd-dropdown-trigger-content">
            <span className="vd-dropdown-prefix">{label}:</span>{" "}
            <span>{selected?.label ?? value}</span>
          </span>
        )}
        <svg className="vd-dropdown-chevron" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M4.5 6.25 8 9.75l3.5-3.5" />
        </svg>
      </button>
      {open ? (
        <div className="vd-dropdown-popover">
          {searchable ? (
            <input
              className="vd-dropdown-search"
              autoFocus
              value={query}
              placeholder={t("search")}
              onChange={(event) => setQuery(event.target.value)}
            />
          ) : null}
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
