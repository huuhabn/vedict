import type { KeyboardEventHandler } from "react";
import { useI18n } from "./locale-context";

export type SearchInputProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  clearLabel?: string;
  ariaLabel?: string;
  variant?: "default" | "plain";
  autoFocus?: boolean;
  className?: string;
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
};

export function SearchInput({
  value,
  onChange,
  placeholder,
  clearLabel,
  ariaLabel,
  variant = "default",
  autoFocus,
  className,
  onKeyDown,
}: SearchInputProps) {
  const { t } = useI18n();
  const rootClass = [
    "vd-search-field",
    variant === "plain" ? "vd-search-field-plain" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClass}>
      <svg className="vd-search-field-icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="6.5" />
        <path d="M16 16l4.5 4.5" />
      </svg>
      <input
        type="text"
        className="vd-search-field-input"
        autoFocus={autoFocus}
        value={value}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
      />
      {value ? (
        <button
          type="button"
          className="vd-search-field-clear"
          aria-label={clearLabel ?? t("search")}
          onClick={() => onChange("")}
        >
          ×
        </button>
      ) : null}
    </div>
  );
}
