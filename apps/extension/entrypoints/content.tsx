import { createRoot, type Root } from "react-dom/client";
import { autoUpdate, computePosition, flip, offset, shift } from "@floating-ui/dom";
import css from "@vedict/ui/styles.css?inline";
import uiCss from "../ui.css?inline";
import { searchTerms } from "../lib/bridge";
import { loadExtSettings } from "../lib/settings";
import { PopoverApp } from "./content/PopoverApp";

export default defineContentScript({
  matches: ["<all_urls>"],
  cssInjectionMode: "ui",
  async main(ctx) {
    let root: Root | undefined;
    let stopAutoUpdate: (() => void) | undefined;

    const ui = await createShadowRootUi(ctx, {
      name: "vedict-selection-popover",
      position: "overlay",
      onMount: (container) => {
        const style = document.createElement("style");
        style.textContent = `${css}\n${uiCss}`;
        container.append(style);
        const mount = document.createElement("div");
        container.append(mount);
        root = createRoot(mount);
        return { root, mount };
      },
      onRemove: () => {
        stopAutoUpdate?.();
        root?.unmount();
      },
    });

    function hide() {
      stopAutoUpdate?.();
      ui.remove();
    }

    async function show(word: string, rect: DOMRect) {
      ui.mount();
      const mounted = ui.mounted as { mount?: HTMLElement } | undefined;
      const floating = mounted?.mount ?? ui.shadow.querySelector("div");
      if (!floating) {
        return;
      }
      root?.render(<PopoverApp word={word} onClose={hide} />);
      const virtual = {
        getBoundingClientRect: () => rect,
      };
      const update = async () => {
        const { x, y } = await computePosition(virtual, floating, {
          placement: "bottom-start",
          middleware: [offset(8), flip(), shift({ padding: 8 })],
        });
        Object.assign(floating.style, {
          position: "fixed",
          left: `${x}px`,
          top: `${y}px`,
          zIndex: "2147483646",
        });
      };
      stopAutoUpdate = autoUpdate(virtual as unknown as Element, floating, update);
    }

    document.addEventListener("mouseup", (event) => {
      void (async () => {
        const settings = await loadExtSettings();
        if (!settings.autoPopover) {
          return;
        }
        if (settings.blocklist.some((host) => location.hostname.endsWith(host))) {
          return;
        }
        if (settings.selectionModifier === "alt" && !event.altKey) {
          return;
        }
        if (settings.selectionModifier === "cmd" && !event.metaKey) {
          return;
        }
        const selection = window.getSelection();
        const word = selection?.toString().trim() ?? "";
        if (!word || word.length > 80) {
          hide();
          return;
        }
        const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
        if (!range) {
          return;
        }
        await show(word, range.getBoundingClientRect());
      })();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        hide();
      }
    });

    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message?.type !== "vedict:scan-page") {
        return;
      }
      void (async () => {
        const settings = await loadExtSettings();
        const result = await searchTerms("", settings.defaultTargetLang, settings.defaultDomain);
        const text = document.body?.innerText.toLowerCase() ?? "";
        const terms = result.hits
          .map((hit) => hit.term.headword)
          .filter((headword) => text.includes(headword.toLowerCase()));
        if (settings.autoScan) {
          markTerms(terms);
        }
        sendResponse({ terms });
      })();
      return true;
    });
  },
});

function markTerms(terms: string[]) {
  if (document.querySelector("[data-vedict-marked]")) {
    return;
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) {
    nodes.push(walker.currentNode as Text);
  }
  for (const node of nodes) {
    const value = node.nodeValue ?? "";
    const match = terms.find((term) => value.toLowerCase().includes(term.toLowerCase()));
    if (!match || !node.parentElement || node.parentElement.closest("[data-vedict-shadow]")) {
      continue;
    }
    const index = value.toLowerCase().indexOf(match.toLowerCase());
    const mark = document.createElement("button");
    mark.type = "button";
    mark.className = "vd-term-mark";
    mark.dataset.vedictMarked = "true";
    mark.textContent = value.slice(index, index + match.length);
    const after = node.splitText(index);
    after.nodeValue = after.nodeValue?.slice(match.length) ?? "";
    node.parentElement.insertBefore(mark, after);
  }
}
