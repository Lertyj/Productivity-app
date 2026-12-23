import {
  getCachedStats,
  setCachedStats,
  invalidateCachedStats,
  initCachedStats,
  clearAllCachedStats,
} from "../pomodoroStatsCache";

const TZ = "Europe/Minsk";
const DATA: any = {
  totalCycles: 1,
  completedCycles: 1,
  incompleteCycles: 0,
  todayCycles: 1,
  periodCycles: 1,
  chartData: [
    { label: "00", completed: 1, incomplete: 0, total: 1 },
    { label: "03", completed: 0, incomplete: 0, total: 0 },
  ],
};

beforeEach(() => {
  clearAllCachedStats();
  localStorage.clear();
});

afterEach(() => {
  clearAllCachedStats();
  localStorage.clear();
});

describe("pomodoroStatsCache", () => {
  it("get returns null before set", () => {
    initCachedStats();
    expect(getCachedStats("week", TZ)).toBeNull();
  });

  it("set then get returns the same data", () => {
    initCachedStats();
    setCachedStats("week", TZ, DATA);
    expect(getCachedStats("week", TZ)).toEqual(DATA);
  });

  it("different periods/tz are independent keys", () => {
    initCachedStats();
    setCachedStats("week", TZ, DATA);
    const other = { ...DATA, totalCycles: 9 };
    setCachedStats("day", TZ, other);
    expect(getCachedStats("week", TZ)).toEqual(DATA);
    expect(getCachedStats("day", TZ)).toEqual(other);
    expect(getCachedStats("week", "UTC")).toBeNull();
  });

  it("invalidate one key removes it", () => {
    initCachedStats();
    setCachedStats("week", TZ, DATA);
    invalidateCachedStats("week", TZ);
    expect(getCachedStats("week", TZ)).toBeNull();
  });

  it("invalidate all clears memory and storage", () => {
    initCachedStats();
    setCachedStats("week", TZ, DATA);
    clearAllCachedStats();
    expect(getCachedStats("week", TZ)).toBeNull();
    expect(localStorage.getItem("pomodoro_stats_cache_v1")).toBeNull();
  });

  it("persists to localStorage and reloads on init", () => {
    setCachedStats("week", TZ, DATA);
    const raw = localStorage.getItem("pomodoro_stats_cache_v1");
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed["week|Europe/Minsk"].data).toEqual(DATA);

    // New map instance loads from storage: clear memory, keep storage,
    // then init populates memory from localStorage.
    clearAllCachedStats();
    // clearAll also wiped storage; rewrite storage only.
    localStorage.setItem(
      "pomodoro_stats_cache_v1",
      JSON.stringify({
        "week|Europe/Minsk": { data: DATA, ts: Date.now() },
      })
    );
    initCachedStats();
    expect(getCachedStats("week", TZ)).toEqual(DATA);
  });

  it("expired entry is treated as missing", () => {
    const oldEntry = { data: DATA, ts: Date.now() - 2 * 60 * 1000 };
    localStorage.setItem(
      "pomodoro_stats_cache_v1",
      JSON.stringify({ "week|Europe/Minsk": oldEntry })
    );
    initCachedStats();
    expect(getCachedStats("week", TZ)).toBeNull();
  });
});
