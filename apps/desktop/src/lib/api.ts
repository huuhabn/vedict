import { invoke } from "@tauri-apps/api/core";
import type { AiByokConfig, Domain, TargetLanguage, DomainScope } from "@vedict/schemas";

export type SearchHit = {
  term: {
    id: string;
    headword: string;
    sourceLang: string;
    domain: string;
    ipa?: string;
    standard?: string;
  };
  translation: {
    termId: string;
    targetLang: string;
    meaning: string;
    definition: string;
    example?: string;
  };
  rank: number;
};

export type IndexStats = {
  termCount: number;
  translationCount: number;
  packCount: number;
  lastQueryMs: number;
};

export type SearchResponse = {
  hits: SearchHit[];
  elapsedMs: number;
  stats: IndexStats;
};

export type AppSettings = {
  themeMode: string;
  themePreset: string;
  accent: string;
  density: string;
  radius: string;
  uiFont: string;
  uiLanguage: string;
  defaultTargetLang: TargetLanguage;
  defaultDomain: DomainScope;
  inheritSettingsScope: boolean;
  startupScreen: string;
  aiByok: AiByokConfig;
};

export type ContributionRecord = {
  id: string;
  type: "new_term" | "translation_edit";
  targetTermId?: string | null;
  status: "pending" | "approved" | "rejected";
  word: string;
  ipa?: string | null;
  sourceLang: "en";
  targetLang: TargetLanguage;
  domain: Domain;
  proposedMeaning: string;
  definition: string;
  example?: string | null;
  standard?: string | null;
  author: string;
  likes?: number | null;
  reviewNote?: string | null;
  mergedTermId?: string | null;
};

export type ContributionDraft = {
  word: string;
  ipa?: string | null;
  targetLang: TargetLanguage;
  domain: Domain;
  proposedMeaning: string;
  definition: string;
  example?: string | null;
  standard?: string | null;
  author: string;
};

export type PackRecord = {
  id: string;
  name: string;
  author: string;
  enabled: boolean;
  termCount: number;
};

export type ExplainRequest = {
  word: string;
  targetLang: TargetLanguage;
  domain: Domain;
  standard?: string | null;
};

export type ExplainResult = {
  meaning: string;
  summary: string;
  exampleEn: string;
  exampleLoc: string;
  caution: string;
  latencyMs: number;
  tokensUsed: number;
};

export const DEFAULT_AI: AiByokConfig = {
  enabled: false,
  provider: "openai",
  model: "gpt-4.1-mini",
  baseUrl: "https://api.openai.com/v1/chat/completions",
  temperature: 0.3,
  autoExplain: false,
  promptPreset: "deep",
  customPrompt:
    "Explain the English term {{word}} in {{targetLang}} for the {{domain}} domain. Return JSON only with keys meaning, summary, exampleEn, exampleLoc, caution. Standard: {{standard}}.",
};

export const DEFAULT_SETTINGS: AppSettings = {
  themeMode: "light",
  themePreset: "macos-classic",
  accent: "blue",
  density: "standard",
  radius: "default",
  uiFont: "open-sans",
  uiLanguage: "vi",
  defaultTargetLang: "vi",
  defaultDomain: "all",
  inheritSettingsScope: true,
  startupScreen: "home",
  aiByok: DEFAULT_AI,
};

const MOCK_HITS: SearchHit[] = [
  mock("tech-idempotent", "idempotent", "tech", "vi", "Tính lũy đẳng", "Thao tác lặp lại nhiều lần vẫn cho cùng một trạng thái kết quả.", "/ˌaɪ.dəmˈpoʊ.tənt/", "RFC 9110 §9.2.2", "PUT /orders/42 is idempotent across retries."),
  mock("tech-latency", "latency", "tech", "vi", "Độ trễ", "Khoảng thời gian từ lúc gửi yêu cầu đến lúc nhận phản hồi.", "/ˈleɪ.tən.si/", "ISO/IEC 25010"),
  mock("medical-anaphylaxis", "anaphylaxis", "medical", "vi", "Sốc phản vệ", "Phản ứng dị ứng toàn thân cấp tính, có thể đe dọa tính mạng.", "/ˌæn.ə.fɪˈlæk.sɪs/", "ICD-11 4A84"),
  mock("medical-arrhythmia", "arrhythmia", "medical", "vi", "Rối loạn nhịp tim", "Nhịp tim bất thường về tần số hoặc tính đều đặn.", "/əˈrɪð.mi.ə/", "ICD-11 BC81"),
  mock("legal-force-majeure", "force majeure", "legal", "vi", "Bất khả kháng", "Sự kiện ngoài tầm kiểm soát khiến một bên không thể thực hiện nghĩa vụ.", "/ˌfɔːrs mæˈʒɜːr/", "ICC Clause 2020"),
  mock("legal-habeas-corpus", "habeas corpus", "legal", "vi", "Lệnh bảo thân", "Biện pháp tố tụng yêu cầu đưa người bị tạm giữ ra trước tòa.", "/ˌheɪ.bi.əs ˈkɔːr.pəs/", "Common Law"),
  mock("finance-amortization", "amortization", "finance", "vi", "Khấu hao / phân bổ dần", "Phân bổ chi phí tài sản hoặc khoản vay theo từng kỳ.", "/ˌæm.ər.təˈzeɪ.ʃən/", "IFRS / IAS 38"),
  mock("finance-liquidity", "liquidity", "finance", "vi", "Tính thanh khoản", "Khả năng chuyển tài sản thành tiền mà không làm giảm mạnh giá trị.", "/lɪˈkwɪd.ə.ti/", "Basel III"),
  mock("eng-tensile-strength", "tensile strength", "engineering", "vi", "Độ bền kéo", "Ứng suất kéo tối đa mà vật liệu chịu được trước khi đứt.", "/ˈten.saɪl streŋθ/", "ASTM E8"),
  mock("eng-torque", "torque", "engineering", "vi", "Mô-men xoắn", "Đại lượng đo xu hướng làm quay một vật quanh trục.", "/tɔːrk/", "ISO 80000-4"),
];

let mockApiKey = "";

function mock(
  id: string,
  headword: string,
  domain: string,
  lang: string,
  meaning: string,
  definition: string,
  ipa?: string,
  standard?: string,
  example?: string,
): SearchHit {
  return {
    term: { id, headword, sourceLang: "en", domain, ipa, standard },
    translation: { termId: id, targetLang: lang, meaning, definition, example },
    rank: 0,
  };
}

function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase();
}

function readJson<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key);
  return raw ? (JSON.parse(raw) as T) : fallback;
}

function writeJson(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function overlayHits(): SearchHit[] {
  return [...MOCK_HITS, ...readJson<SearchHit[]>("vedict.overlayTerms", [])];
}

function enabledPacks(): PackRecord[] {
  return readJson<PackRecord[]>("vedict.packs", [
    { id: "core-seed", name: "vedict Core Seed", author: "vedict", enabled: true, termCount: 10 },
  ]);
}

function maskKey(raw: string): string {
  if (raw.length <= 8) {
    return "••••";
  }
  return `${raw.slice(0, 3)}••••${raw.slice(-4)}`;
}

export async function searchTerms(
  text: string,
  targetLang: string,
  domain: string,
): Promise<SearchResponse> {
  if (isTauri()) {
    return invoke<SearchResponse>("search_terms", {
      query: { text, targetLang, domain },
    });
  }

  const started = performance.now();
  const packsOn = enabledPacks().some((pack) => pack.enabled);
  const needle = fold(text.trim());
  const hits = packsOn
    ? overlayHits()
        .filter((hit) => {
          const domainOk = domain === "all" || hit.term.domain === domain;
          if (!domainOk) {
            return false;
          }
          if (!needle) {
            return true;
          }
          const haystack = fold(
            `${hit.term.headword} ${hit.translation.meaning} ${hit.translation.definition}`,
          );
          return needle.split(/\s+/).every((token) => haystack.includes(token));
        })
        .map((hit) => ({
          ...hit,
          translation: { ...hit.translation, targetLang },
        }))
    : [];

  return {
    hits,
    elapsedMs: performance.now() - started,
    stats: {
      termCount: overlayHits().length,
      translationCount: overlayHits().length * 6,
      packCount: enabledPacks().filter((pack) => pack.enabled).length,
      lastQueryMs: performance.now() - started,
    },
  };
}

export async function getSettings(): Promise<AppSettings> {
  if (isTauri()) {
    return invoke<AppSettings>("get_settings");
  }
  const raw = localStorage.getItem("vedict.settings");
  const loaded = raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...loaded,
    aiByok: { ...DEFAULT_AI, ...loaded.aiByok },
  };
}

export async function saveSettings(settings: AppSettings): Promise<AppSettings> {
  const sanitized: AppSettings = {
    ...settings,
    aiByok: {
      ...settings.aiByok,
      apiKeyMasked: settings.aiByok.apiKeyMasked,
    },
  };
  if (isTauri()) {
    return invoke<AppSettings>("save_settings", { settings: sanitized });
  }
  writeJson("vedict.settings", sanitized);
  return sanitized;
}

export async function saveApiKey(provider: string, apiKey: string): Promise<string> {
  if (isTauri()) {
    return invoke<string>("save_api_key", { provider, apiKey });
  }
  mockApiKey = apiKey;
  return maskKey(apiKey);
}

export async function clearApiKey(provider: string): Promise<void> {
  if (isTauri()) {
    await invoke("clear_api_key", { provider });
    return;
  }
  mockApiKey = "";
}

export async function testAiConnection(settings: AppSettings): Promise<string> {
  if (isTauri()) {
    return invoke<string>("test_ai_connection", {
      config: {
        provider: settings.aiByok.provider,
        model: settings.aiByok.model,
        baseUrl: settings.aiByok.baseUrl,
        temperature: settings.aiByok.temperature,
        customPrompt: settings.aiByok.customPrompt,
      },
    });
  }
  if (!mockApiKey && !settings.aiByok.apiKeyMasked) {
    throw new Error("provider is not configured");
  }
  return `Sẵn sàng · ${settings.aiByok.provider} · ${settings.aiByok.model}`;
}

export async function explainTerm(request: ExplainRequest): Promise<ExplainResult> {
  if (isTauri()) {
    return invoke<ExplainResult>("explain_term", { request });
  }
  await new Promise((resolve) => window.setTimeout(resolve, 700));
  return {
    meaning: `${request.word} — diễn giải ${request.targetLang}`,
    summary: `Giải thích chuyên ngành ${request.domain} cho thuật ngữ ${request.word}.`,
    exampleEn: `Use ${request.word} in a precise ${request.domain} sentence.`,
    exampleLoc: `Dùng ${request.word} trong câu chuyên ngành ${request.domain}.`,
    caution: "Kết quả mock trên trình duyệt. Kiểm chứng trước khi đóng góp.",
    latencyMs: 700,
    tokensUsed: 128,
  };
}

export async function submitContribution(draft: ContributionDraft): Promise<ContributionRecord> {
  if (isTauri()) {
    return invoke<ContributionRecord>("submit_contribution", { draft });
  }
  const existing = overlayHits().find(
    (hit) => hit.term.headword.toLowerCase() === draft.word.trim().toLowerCase(),
  );
  const record: ContributionRecord = {
    id: `c-${Date.now()}`,
    type: existing ? "translation_edit" : "new_term",
    targetTermId: existing?.term.id ?? null,
    status: "pending",
    word: draft.word.trim(),
    ipa: draft.ipa ?? null,
    sourceLang: "en",
    targetLang: draft.targetLang,
    domain: draft.domain,
    proposedMeaning: draft.proposedMeaning,
    definition: draft.definition,
    example: draft.example ?? null,
    standard: draft.standard ?? null,
    author: draft.author,
    likes: 0,
    reviewNote: null,
    mergedTermId: null,
  };
  const queue = readJson<ContributionRecord[]>("vedict.contributions", []);
  writeJson("vedict.contributions", [record, ...queue]);
  return record;
}

export async function listContributions(status?: string): Promise<ContributionRecord[]> {
  if (isTauri()) {
    return invoke<ContributionRecord[]>("list_contributions", { status: status ?? null });
  }
  const queue = readJson<ContributionRecord[]>("vedict.contributions", []);
  return status ? queue.filter((item) => item.status === status) : queue;
}

export async function reviewContribution(
  id: string,
  approve: boolean,
  note?: string,
): Promise<ContributionRecord> {
  if (isTauri()) {
    return invoke<ContributionRecord>("review_contribution", { id, approve, note: note ?? null });
  }
  const queue = readJson<ContributionRecord[]>("vedict.contributions", []);
  const record = queue.find((item) => item.id === id);
  if (!record) {
    throw new Error("contribution missing");
  }
  record.reviewNote = note ?? null;
  if (approve) {
    const termId = record.targetTermId ?? `${record.domain}-${record.word.toLowerCase().replace(/\s+/g, "-")}`;
    record.status = "approved";
    record.mergedTermId = termId;
    const overlay = readJson<SearchHit[]>("vedict.overlayTerms", []).filter(
      (hit) => hit.term.id !== termId,
    );
    overlay.push(
      mock(termId, record.word, record.domain, record.targetLang, record.proposedMeaning, record.definition),
    );
    writeJson("vedict.overlayTerms", overlay);
  } else {
    record.status = "rejected";
  }
  writeJson(
    "vedict.contributions",
    queue.map((item) => (item.id === id ? record : item)),
  );
  return record;
}

export async function findExistingTerm(
  word: string,
  targetLang: string,
): Promise<SearchHit | null> {
  if (isTauri()) {
    return invoke<SearchHit | null>("find_existing_term", { word, targetLang });
  }
  const hit = overlayHits().find(
    (item) => item.term.headword.toLowerCase() === word.trim().toLowerCase(),
  );
  return hit
    ? { ...hit, translation: { ...hit.translation, targetLang } }
    : null;
}

export async function listPacks(): Promise<PackRecord[]> {
  if (isTauri()) {
    return invoke<PackRecord[]>("list_packs");
  }
  return enabledPacks();
}

export async function setPackEnabled(id: string, enabled: boolean): Promise<void> {
  if (isTauri()) {
    await invoke("set_pack_enabled", { id, enabled });
    return;
  }
  writeJson(
    "vedict.packs",
    enabledPacks().map((pack) => (pack.id === id ? { ...pack, enabled } : pack)),
  );
}

export async function importVdict(path: string): Promise<PackRecord> {
  if (isTauri()) {
    return invoke<PackRecord>("import_vdict", { path });
  }
  const pack: PackRecord = {
    id: `pack-${Date.now()}`,
    name: path.split("/").pop() || "Imported pack",
    author: "local",
    enabled: true,
    termCount: 0,
  };
  writeJson("vedict.packs", [...enabledPacks(), pack]);
  return pack;
}

export async function getIndexStats(): Promise<IndexStats> {
  if (isTauri()) {
    return invoke<IndexStats>("get_index_stats");
  }
  return {
    termCount: overlayHits().length,
    translationCount: overlayHits().length * 6,
    packCount: enabledPacks().filter((pack) => pack.enabled).length,
    lastQueryMs: 0.4,
  };
}

export async function showSpotlight(): Promise<void> {
  if (isTauri()) {
    await invoke("show_spotlight");
  }
}

export async function hideSpotlight(): Promise<void> {
  if (isTauri()) {
    await invoke("hide_spotlight");
  }
}

export type BridgeStatus = {
  url: string;
  token: string;
  listening: boolean;
};

export async function getBridgeStatus(): Promise<BridgeStatus> {
  if (isTauri()) {
    return invoke<BridgeStatus>("get_bridge_status");
  }
  return {
    url: "http://127.0.0.1:47821",
    token: "browser-preview-token",
    listening: false,
  };
}

export function runningInTauri(): boolean {
  return isTauri();
}

export function hasConfiguredKey(settings: AppSettings): boolean {
  return Boolean(settings.aiByok.apiKeyMasked) || Boolean(mockApiKey);
}
