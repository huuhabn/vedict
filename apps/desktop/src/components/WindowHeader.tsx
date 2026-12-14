import { useI18n } from "@vedict/ui";

export type WindowHeaderProps = {
  isSettings: boolean;
  isTauri: boolean;
  onOpenSpotlight: () => void;
  onOpenSettings: () => void;
  onBackHome: () => void;
};

export function WindowHeader({
  isSettings,
  isTauri,
  onOpenSpotlight,
  onOpenSettings,
  onBackHome,
}: WindowHeaderProps) {
  const { t } = useI18n();
  const title = isSettings ? `${t("navSettings")} — VeDict` : t("windowTitle");

  return (
    <header
      className={isTauri ? "vd-titlebar vd-titlebar-tauri" : "vd-titlebar"}
      data-tauri-drag-region={isTauri ? "" : undefined}
    >
      <div
        className="vd-titlebar-left"
        data-tauri-drag-region={isTauri ? "" : undefined}
      >
        {!isTauri ? (
          <span className="vd-traffic" aria-hidden="true">
            <span className="vd-tl vd-tl-red" />
            <span className="vd-tl vd-tl-yellow" />
            <span className="vd-tl vd-tl-green" />
          </span>
        ) : null}
        <span
          className="vd-win-title"
          data-tauri-drag-region={isTauri ? "" : undefined}
        >
          {title}
        </span>
      </div>

      <div className="vd-titlebar-actions">
        {isSettings ? (
          <button
            type="button"
            className="vd-titlebar-btn"
            onClick={onBackHome}
            aria-label={t("settingsBackHome")}
          >
            <svg className="vd-icon-sm" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 10.5L12 3l9 7.5" />
              <path d="M5.5 9.5V20h13V9.5" />
            </svg>
            <span className="vd-titlebar-label">{t("settingsBackHome")}</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              className="vd-titlebar-btn"
              onClick={onOpenSpotlight}
              aria-label={t("modalSpotlight")}
            >
              <svg className="vd-icon-sm" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="6.5" />
                <line x1="16" y1="16" x2="20.5" y2="20.5" />
              </svg>
              <span className="vd-titlebar-label">{t("modalSpotlight")}</span>
              <kbd className="vd-kbd">⌘⇧K</kbd>
            </button>
            <button
              type="button"
              className="vd-titlebar-btn"
              onClick={onOpenSettings}
              aria-label={t("navSettings")}
            >
              <svg className="vd-icon-sm" viewBox="0 0 24 24" aria-hidden="true">
                <line x1="4" y1="7" x2="20" y2="7" />
                <circle cx="9" cy="7" r="2.2" className="vd-slider-knob" />
                <line x1="4" y1="17" x2="20" y2="17" />
                <circle cx="15" cy="17" r="2.2" className="vd-slider-knob" />
              </svg>
              <span className="vd-titlebar-label">{t("navSettings")}</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
