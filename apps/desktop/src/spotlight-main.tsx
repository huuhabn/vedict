import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { I18nProvider } from "@vedict/ui";
import "./lib/fonts";
import "@vedict/ui/styles.css";
import "./app.css";
import { DEFAULT_SETTINGS, getSettings, hideSpotlight, type AppSettings } from "./lib/api";
import { applyAppearance } from "./lib/appearance";
import { SpotlightPanel } from "./screens/SpotlightPanel";

function SpotlightWindow() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    void getSettings().then((loaded) => {
      setSettings(loaded);
      applyAppearance(loaded);
    });
  }, []);

  return (
    <I18nProvider lang={settings.uiLanguage}>
      <div className="vd-spotlight-window vd-ui-root">
        <SpotlightPanel standalone settings={settings} onClose={() => void hideSpotlight()} />
      </div>
    </I18nProvider>
  );
}

const root = document.getElementById("root");
if (!root) {
  throw new Error("[ERR] Missing #root");
}

createRoot(root).render(
  <StrictMode>
    <SpotlightWindow />
  </StrictMode>,
);
