export default defineBackground(() => {
  console.info("[INFO] vedict extension background ready");

  chrome.runtime.onInstalled.addListener(() => {
    if (chrome.sidePanel?.setPanelBehavior) {
      void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false });
    }
  });

  chrome.commands?.onCommand.addListener((command) => {
    if (command === "open-popup") {
      void chrome.action.openPopup?.();
    }
  });
});
