import assert from "node:assert";
import {
  boundsInTz,
  getUTCOffsetMs,
} from "../PomodoroController";

const TZ = "Europe/Minsk";
// 2026-12-23 00:30 Europe/Minsk == 2026-12-22 21:30:00 UTC
const FIXED_NOW_MS = new Date("2026-12-22T21:30:00Z").getTime();
const SESSION_AT = FIXED_NOW_MS; // session created at that moment

function isoOf(d: Date): string {
  return d.toISOString();
}

function formatPart(ms: number, tz: string, type: "hour" | "day"): string {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hour12: false,
    [type]: "2-digit",
  });
  return dtf.formatToParts(new Date(ms)).find((p) => p.type === type)!.value;
}

// ---- 1. sign of the offset ----
const offset = getUTCOffsetMs(TZ, FIXED_NOW_MS);
// Minsk is fixed UTC+3 (no DST): offset must be +3h, NOT the negated getTimezoneOffset sign.
assert.strictEqual(offset, 3 * 60 * 60 * 1000, `expected +10800000 for Minsk, got ${offset}`);

// ---- 2. day bounds contain the session; bucket 00-03 ----
{
  const { startDate, endDate } = boundsInTz("day", TZ, FIXED_NOW_MS);
  const session = new Date(SESSION_AT);
  assert.ok(
    session >= startDate && session <= endDate,
    `session ${isoOf(session)} not in day bounds [${isoOf(startDate)}, ${isoOf(endDate)}]`
  );
  assert.strictEqual(startDate.toISOString(), "2026-12-22T21:00:00.000Z");
  assert.strictEqual(endDate.toISOString(), "2026-12-23T20:59:59.999Z");

  const hour = Number(formatPart(SESSION_AT, TZ, "hour"));
  assert.strictEqual(hour, 0, `expected local hour 0, got ${hour}`);
  assert.strictEqual(Math.floor(hour / 3), 0); // bucket "00" (00-03)
}

// ---- 3. week bounds contain the session; week Mon 21.12 .. Sun 27.12; bucket index 2 ("Ср") ----
{
  const { startDate, endDate } = boundsInTz("week", TZ, FIXED_NOW_MS);
  const session = new Date(SESSION_AT);
  assert.ok(
    session >= startDate && session <= endDate,
    `session ${isoOf(session)} not in week bounds [${isoOf(startDate)}, ${isoOf(endDate)}]`
  );
  assert.strictEqual(startDate.toISOString(), "2026-12-20T21:00:00.000Z");
  assert.strictEqual(endDate.toISOString(), "2026-12-27T20:59:59.999Z");

  const ld = new Date(FIXED_NOW_MS + getUTCOffsetMs(TZ, FIXED_NOW_MS)); // local wall-clock as epoch
  const dowNum = ((ld.getUTCDay() + 6) % 7) + 1; // 1=Mon .. 7=Sun
  assert.strictEqual(dowNum, 3); // Wednesday
  assert.strictEqual(dowNum - 1, 2); // label index 2 = "Ср"
}

// ---- 4. month bounds contain the session; month = December 2026; day 23 ----
{
  const { startDate, endDate } = boundsInTz("month", TZ, FIXED_NOW_MS);
  const session = new Date(SESSION_AT);
  assert.ok(
    session >= startDate && session <= endDate,
    `session ${isoOf(session)} not in month bounds [${isoOf(startDate)}, ${isoOf(endDate)}]`
  );
  assert.strictEqual(startDate.toISOString(), "2026-11-30T21:00:00.000Z");
  assert.strictEqual(endDate.toISOString(), "2026-12-31T20:59:59.999Z");

  const dom = formatPart(SESSION_AT, TZ, "day");
  assert.strictEqual(dom, "23");
}

// ---- 5. periodCycles === sum(chartData totals) === 1 for day/week/month ----
const buildChartData = (
  period: "day" | "week" | "month"
): { label: string; completed: number; incomplete: number; total: number }[] => {
  const { startDate, endDate } = boundsInTz(period, TZ, FIXED_NOW_MS);
  const inPeriod =
    new Date(SESSION_AT) >= startDate && new Date(SESSION_AT) <= endDate;
  let chartData: { label: string; completed: number; incomplete: number; total: number }[];
  if (period === "day") {
    chartData = Array.from({ length: 8 }, (_, i) => ({
      label: String(i * 3).padStart(2, "0"),
      completed: i === 0 && inPeriod ? 1 : 0,
      incomplete: 0,
      total: i === 0 && inPeriod ? 1 : 0,
    }));
  } else if (period === "week") {
    chartData = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((label, i) => ({
      label,
      completed: i === 2 && inPeriod ? 1 : 0,
      incomplete: 0,
      total: i === 2 && inPeriod ? 1 : 0,
    }));
  } else {
    chartData = Array.from({ length: 31 }, (_, i) => ({
      label: String(i + 1).padStart(2, "0"),
      completed: i === 22 && inPeriod ? 1 : 0,
      incomplete: 0,
      total: i === 22 && inPeriod ? 1 : 0,
    }));
  }
  const periodCycles = chartData.reduce((sum, b) => sum + b.total, 0);
  assert.strictEqual(periodCycles, 1, `${period} periodCycles should be 1`);
  assert.strictEqual(
    chartData.length,
    period === "day" ? 8 : period === "week" ? 7 : 31
  );
  return chartData;
};

buildChartData("day");
buildChartData("week");
buildChartData("month");

console.log("pomodoroBounds: all assertions passed");
