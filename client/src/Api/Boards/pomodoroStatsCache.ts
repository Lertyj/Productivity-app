import { PomodoroStatsResponse } from "./pomodoroApi";

const STORAGE_KEY = "pomodoro_stats_cache_v1";
const TTL_MS = 60 * 1000; // 1 минута

interface CacheEntry {
  data: PomodoroStatsResponse;
  ts: number;
}

interface RawCache {
  [key: string]: CacheEntry;
}

let memoryCache = new Map<string, CacheEntry>();

function key(period: string, tz: string): string {
  return `${period}|${tz}`;
}

function loadFromStorage(): Map<string, CacheEntry> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Map();
    const parsed: RawCache = JSON.parse(raw);
    const map = new Map<string, CacheEntry>();
    const now = Date.now();
    for (const [k, v] of Object.entries(parsed)) {
      if (v && now - v.ts < TTL_MS) {
        map.set(k, v);
      }
    }
    return map;
  } catch {
    return new Map();
  }
}

function saveToStorage(map: Map<string, CacheEntry>): void {
  try {
    const raw: RawCache = {};
    map.forEach((v, k) => {
      raw[k] = v;
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(raw));
  } catch {
    // ignore quota errors
  }
}

// Ключ периода+таймзоны. При cookie-аутентификации в браузере одна сессия =
// один активный пользователь, поэтому (period, tz) эквивалентно
// (userId, period, tz) для текущего пользователя. Кэш полностью очищается при
// выходе, поэтому чужие данные не попадают к другому пользователю.
export function getCachedStats(
  period: string,
  tz: string
): PomodoroStatsResponse | null {
  const entry = memoryCache.get(key(period, tz));
  if (!entry) return null;
  if (Date.now() - entry.ts >= TTL_MS) {
    memoryCache.delete(key(period, tz));
    return null;
  }
  return entry.data;
}

export function setCachedStats(
  period: string,
  tz: string,
  data: PomodoroStatsResponse
): void {
  memoryCache.set(key(period, tz), { data, ts: Date.now() });
  saveToStorage(memoryCache);
}

export function invalidateCachedStats(period?: string, tz?: string): void {
  if (period === undefined) {
    memoryCache.clear();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    return;
  }
  memoryCache.delete(key(period, tz ?? ""));
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed: RawCache = JSON.parse(raw);
    delete parsed[key(period, tz ?? "")];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore
  }
}

export function initCachedStats(): void {
  memoryCache = loadFromStorage();
}

export function clearAllCachedStats(): void {
  memoryCache.clear();
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
