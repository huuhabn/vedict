import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "vedict",
    description: "Specialized terminology dictionary",
    permissions: ["storage", "sidePanel", "activeTab"],
    host_permissions: ["http://127.0.0.1:47821/*", "<all_urls>"],
    action: {
      default_title: "vedict",
    },
    side_panel: {
      default_path: "sidepanel.html",
    },
    options_ui: {
      page: "options.html",
      open_in_tab: true,
    },
    commands: {
      "open-popup": {
        suggested_key: { default: "Alt+V" },
        description: "Open vedict popup",
      },
    },
    icons: {
      "16": "icon/icon-16.png",
      "32": "icon/icon-32.png",
      "48": "icon/icon-48.png",
      "128": "icon/icon-128.png",
    },
  },
});
