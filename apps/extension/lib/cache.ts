export type CachedHit = {
  term: { id: string; headword: string; sourceLang: string; domain: string };
  translation: { termId: string; targetLang: string; meaning: string; definition: string };
  rank: number;
};

const DB_NAME = "vedict-ext-cache";
const STORE = "hits";

const SEED: CachedHit[] = [
  seed("tech-idempotent", "idempotent", "tech", "Tính lũy đẳng", "Thao tác lặp lại nhiều lần vẫn cho cùng một trạng thái kết quả."),
  seed("tech-latency", "latency", "tech", "Độ trễ", "Khoảng thời gian từ lúc gửi yêu cầu đến lúc nhận phản hồi."),
  seed("medical-anaphylaxis", "anaphylaxis", "medical", "Sốc phản vệ", "Phản ứng dị ứng toàn thân cấp tính."),
  seed("legal-force-majeure", "force majeure", "legal", "Bất khả kháng", "Sự kiện ngoài tầm kiểm soát khiến một bên không thể thực hiện nghĩa vụ."),
  seed("finance-amortization", "amortization", "finance", "Khấu hao / phân bổ dần", "Phân bổ chi phí tài sản hoặc khoản vay theo từng kỳ."),
];

function seed(
  id: string,
  headword: string,
  domain: string,
  meaning: string,
  definition: string,
): CachedHit {
  return {
    term: { id, headword, sourceLang: "en", domain },
    translation: { termId: id, targetLang: "vi", meaning, definition },
    rank: 0,
  };
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: "term.id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function writeCache(hits: CachedHit[]): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    for (const hit of hits) {
      store.put(hit);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function readCache(): Promise<CachedHit[]> {
  const db = await openDb();
  const hits = await new Promise<CachedHit[]>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const request = tx.objectStore(STORE).getAll();
    request.onsuccess = () => resolve(request.result as CachedHit[]);
    request.onerror = () => reject(request.error);
  });
  db.close();
  if (hits.length === 0) {
    await writeCache(SEED);
    return SEED;
  }
  return hits;
}

export async function searchCache(
  text: string,
  targetLang: string,
  domain: string,
): Promise<CachedHit[]> {
  const needle = text.trim().toLowerCase();
  const hits = await readCache();
  return hits
    .filter((hit) => domain === "all" || hit.term.domain === domain)
    .filter((hit) => {
      if (!needle) {
        return true;
      }
      const haystack = `${hit.term.headword} ${hit.translation.meaning} ${hit.translation.definition}`.toLowerCase();
      return needle.split(/\s+/).every((token) => haystack.includes(token));
    })
    .map((hit) => ({
      ...hit,
      translation: { ...hit.translation, targetLang },
    }));
}

export async function clearCache(): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function cacheCount(): Promise<number> {
  return (await readCache()).length;
}
