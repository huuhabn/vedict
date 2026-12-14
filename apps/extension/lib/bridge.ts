import { searchCache, writeCache, type CachedHit } from "./cache";
import { resolveUiLanguage, translate } from "@vedict/ui";
import { loadExtSettings, type ExtSettings } from "./settings";

export type BridgeScope = {
  defaultTargetLang: string;
  defaultDomain: string;
  themeMode: string;
  themePreset: string;
  accent: string;
  uiFont: string;
  aiEnabled: boolean;
};

export type SearchResult = {
  hits: CachedHit[];
  elapsedMs: number;
  source: "bridge" | "cache";
};

async function headers(settings: ExtSettings): Promise<HeadersInit> {
  return {
    "Content-Type": "application/json",
    "X-Vedict-Token": settings.pairingToken,
  };
}

export async function pingBridge(): Promise<{ ok: boolean; elapsedMs: number; message: string }> {
  const settings = await loadExtSettings();
  const started = performance.now();
  try {
    const response = await fetch(`${settings.bridgeUrl}/health`, {
      headers: await headers(settings),
    });
    if (!response.ok) {
      throw new Error(`status ${response.status}`);
    }
    const body = (await response.json()) as { elapsedMs: number };
    return {
      ok: true,
      elapsedMs: performance.now() - started,
      message: translate(resolveUiLanguage(settings.uiLanguage), "bridgeConnected", {
        ms: (body.elapsedMs ?? 0).toFixed(1),
      }),
    };
  } catch (err) {
    return {
      ok: false,
      elapsedMs: performance.now() - started,
      message: err instanceof Error ? err.message : "Desktop bridge offline",
    };
  }
}

export async function fetchScope(): Promise<BridgeScope | null> {
  const settings = await loadExtSettings();
  try {
    const response = await fetch(`${settings.bridgeUrl}/scope`, {
      headers: await headers(settings),
    });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as BridgeScope;
  } catch {
    return null;
  }
}

export async function searchTerms(
  text: string,
  targetLang: string,
  domain: string,
): Promise<SearchResult> {
  const settings = await loadExtSettings();
  const started = performance.now();
  try {
    const url = new URL(`${settings.bridgeUrl}/search`);
    url.searchParams.set("text", text);
    url.searchParams.set("targetLang", targetLang);
    url.searchParams.set("domain", domain);
    const response = await fetch(url, { headers: await headers(settings) });
    if (!response.ok) {
      throw new Error("bridge search failed");
    }
    const body = (await response.json()) as { hits: CachedHit[]; elapsedMs: number };
    await writeCache(body.hits);
    return { hits: body.hits, elapsedMs: body.elapsedMs, source: "bridge" };
  } catch {
    if (!settings.offlineFallback) {
      return { hits: [], elapsedMs: performance.now() - started, source: "cache" };
    }
    const hits = await searchCache(text, targetLang, domain);
    return { hits, elapsedMs: performance.now() - started, source: "cache" };
  }
}

export async function explainTerm(input: {
  word: string;
  targetLang: string;
  domain: string;
}): Promise<{ meaning: string; summary: string; exampleEn: string; exampleLoc: string; caution: string; latencyMs: number; tokensUsed: number }> {
  const settings = await loadExtSettings();
  if (!settings.aiBridge) {
    throw new Error(translate(resolveUiLanguage(settings.uiLanguage), "aiOffBridge"));
  }
  const response = await fetch(`${settings.bridgeUrl}/ai/explain`, {
    method: "POST",
    headers: await headers(settings),
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error(translate(resolveUiLanguage(settings.uiLanguage), "aiBridgeFailed"));
  }
  return response.json();
}

export async function submitContribution(draft: {
  word: string;
  targetLang: string;
  domain: string;
  proposedMeaning: string;
  definition: string;
  example?: string | null;
  author: string;
}): Promise<void> {
  const settings = await loadExtSettings();
  const response = await fetch(`${settings.bridgeUrl}/contributions`, {
    method: "POST",
    headers: await headers(settings),
    body: JSON.stringify({
      word: draft.word,
      targetLang: draft.targetLang,
      domain: draft.domain === "all" ? "tech" : draft.domain,
      proposedMeaning: draft.proposedMeaning,
      definition: draft.definition,
      example: draft.example ?? null,
      author: draft.author,
    }),
  });
  if (!response.ok) {
    throw new Error(translate(resolveUiLanguage(settings.uiLanguage), "contribFailed"));
  }
}
