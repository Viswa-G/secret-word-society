import type { WordEntry } from "@/data/categories";

export type TempStorageData = {
  timestamp: number;
  imposterCounts: Record<string, number>;
  lastImposters: string[];
};

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
const STORAGE_KEY = "sws_temp_storage";
// Played words are kept forever (never expire) so a word never comes back
// until the player clears it from the Word Box.
const USED_WORDS_KEY = "sws_used_words";

// In-memory fallback for server runtime (SSR / API routes)
let inMemoryStorage: TempStorageData = {
  timestamp: Date.now(),
  imposterCounts: {},
  lastImposters: [],
};
let inMemoryUsedWords: string[] = [];

function normalizeWord(word: string): string {
  return word.trim().toLowerCase();
}

/**
 * Retrieves temporary storage data.
 * Automatically clears and resets data if older than 2 hours.
 */
export function getTempStorage(): TempStorageData {
  if (typeof window === "undefined") {
    if (Date.now() - inMemoryStorage.timestamp >= TWO_HOURS_MS) {
      inMemoryStorage = {
        timestamp: Date.now(),
        imposterCounts: {},
        lastImposters: [],
      };
    }
    return inMemoryStorage;
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data: TempStorageData = JSON.parse(raw);
      if (data.timestamp && Date.now() - data.timestamp < TWO_HOURS_MS) {
        return data;
      }
    }
  } catch (e) {
    console.error("Failed to read local storage", e);
  }

  // If expired or missing, clear and initialize
  const fresh: TempStorageData = {
    timestamp: Date.now(),
    imposterCounts: {},
    lastImposters: [],
  };
  saveTempStorage(fresh);
  return fresh;
}

/**
 * Persists temporary storage data to Local Storage (and in-memory).
 * Clears and resets timestamp every 2 hours.
 */
export function saveTempStorage(data: TempStorageData): void {
  if (!data.timestamp || Date.now() - data.timestamp >= TWO_HOURS_MS) {
    data.timestamp = Date.now();
    data.imposterCounts = {};
    data.lastImposters = [];
  }

  if (typeof window === "undefined") {
    inMemoryStorage = data;
    return;
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error("Failed to write local storage", e);
  }
}

/**
 * Manually clears temporary storage data.
 */
export function clearTempStorage(): void {
  const fresh: TempStorageData = {
    timestamp: Date.now(),
    imposterCounts: {},
    lastImposters: [],
  };
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch (e) {
      console.error("Failed to clear local storage", e);
    }
  }
  inMemoryStorage = fresh;
}

/**
 * Reads the permanent list of played words (case-insensitive, duplicates removed).
 * This list never expires, so a played word does not come back after days.
 */
export function getUsedWords(): string[] {
  if (typeof window === "undefined") return inMemoryUsedWords;

  try {
    const raw = localStorage.getItem(USED_WORDS_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((w): w is string => typeof w === "string");
      }
    }

    // One-time migration: take the word list from the old temporary storage
    const legacyRaw = localStorage.getItem(STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as { usedWords?: unknown };
      if (Array.isArray(legacy.usedWords)) {
        const migrated = legacy.usedWords.filter((w): w is string => typeof w === "string");
        saveUsedWords(migrated);
        return getUsedWords();
      }
    }

    saveUsedWords([]);
    return [];
  } catch (e) {
    console.error("Failed to read used words", e);
    return inMemoryUsedWords;
  }
}

/**
 * Stores the permanent played-words list.
 */
export function saveUsedWords(words: string[]): void {
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const word of words) {
    const key = normalizeWord(word);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(word.trim());
  }

  inMemoryUsedWords = unique;

  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(USED_WORDS_KEY, JSON.stringify(unique));
  } catch (e) {
    console.error("Failed to write used words", e);
  }
}

/**
 * Marks one word as played, forever.
 */
export function markWordUsed(word: string): void {
  saveUsedWords([...getUsedWords(), word]);
}

/**
 * Clears the played-words list, so all words can be used again.
 */
export function clearUsedWords(): void {
  saveUsedWords([]);
}

/**
 * Picks a random word from the pool, excluding every word played before.
 * Marks the chosen word as played.
 * Returns null when every word in the pool is already played, so no word repeats.
 */
export function selectAndMarkWord(
  pool: { entry: WordEntry; cat: string }[],
): { entry: WordEntry; cat: string } | null {
  const usedSet = new Set(getUsedWords().map(normalizeWord));
  const unusedPool = pool.filter((item) => !usedSet.has(normalizeWord(item.entry.word)));

  if (unusedPool.length === 0) return null;

  const chosen = unusedPool[Math.floor(Math.random() * unusedPool.length)];
  markWordUsed(chosen.entry.word);

  return chosen;
}

/**
 * Selects imposter(s) with true randomness and a light anti-repeat weight:
 * 1. Uses Fisher-Yates shuffle on the player pool so seat order never biases selection.
 * 2. No cumulative imposter-count rotation, so all players stay unpredictable every round.
 * 3. Players who were imposter in the immediately preceding match get a light 0.5x weight
 *    (back-to-back repeats are still possible, just slightly less frequent).
 */
export function selectImposters(players: string[], imposterCount: number): string[] {
  if (players.length === 0) return [];
  const count = Math.min(imposterCount, players.length - 1);
  if (count <= 0) return [];

  const storage = getTempStorage();
  const lastImposters = new Set(storage.lastImposters || []);

  // Fisher-Yates shuffle so seat order has zero influence
  const pool = [...players];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const getWeight = (p: string): number => (lastImposters.has(p) ? 0.5 : 1.0);

  const picked: string[] = [];
  for (let c = 0; c < count; c++) {
    if (pool.length === 0) break;
    const weights = pool.map(getWeight);
    const totalWeight = weights.reduce((acc, v) => acc + v, 0);

    let rand = Math.random() * totalWeight;
    let selectedIdx = pool.length - 1;
    for (let i = 0; i < weights.length; i++) {
      rand -= weights[i];
      if (rand <= 0) {
        selectedIdx = i;
        break;
      }
    }

    picked.push(pool[selectedIdx]);
    pool.splice(selectedIdx, 1);
  }

  // Update storage
  storage.lastImposters = picked;
  saveTempStorage(storage);

  return picked;
}
