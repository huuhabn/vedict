import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../lib/fonts";
import "@vedict/ui/styles.css";
import "../../ui.css";
import { App } from "./App";

const root = document.getElementById("root");
if (!root) {
  throw new Error("[ERR] Missing #root");
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
