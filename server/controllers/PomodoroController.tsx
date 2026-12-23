import { Request, Response } from "express";
import PomodoroSessionModel from "../models/PomodoroSession";
import {
  CreatePomodoroSessionRequestBody,
  PomodoroStatsQuery,
} from "../types/Type";
import { Types } from "mongoose";

function validateTimezone(tz: string | undefined): string {
  if (!tz) return "UTC";
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
}

// UTC offset (ms) of the given tz at `now`: local wall-clock = UTC + offsetMs.
// For Europe/Minsk (UTC+3) this is +10800000. Date.getTimezoneOffset() returns
// the opposite sign (-180 for UTC+3), so we compute the offset explicitly via
// Intl to avoid sign mistakes.
export function getUTCOffsetMs(tz: string, now: number = Date.now()): number {
  const d = new Date(now);
  const utcMs = d.getTime();
  const s = d.toLocaleString("en-US", { timeZone: tz, hour12: false });
  // e.g. "12/23/2026, 00:30:00"
  const [datePart, timePart] = s.split(", ");
  const [m, day, y] = datePart.split("/").map(Number);
  const [hh, mm, ss] = timePart.split(":").map(Number);
  const wallClockUtcMs = Date.UTC(y, m - 1, day, hh, mm, ss);
  // wallClockUtcMs is the local wall-clock read as UTC; offset = local - UTC.
  return wallClockUtcMs - utcMs;
}

function todayDateInTz(tz: string): string {
  return new Date().toLocaleDateString("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

// Bounds of the current day/week/month in the given tz, returned as UTC Dates.
// `now` (epoch ms) is injectable for deterministic tests.
export function boundsInTz(
  period: "day" | "week" | "month",
  tz: string,
  now: number = Date.now()
): {
  startDate: Date;
  endDate: Date;
} {
  const offsetMs = getUTCOffsetMs(tz, now);
  const nowLocalMs = now + offsetMs; // wall-clock ms since epoch in tz
  const startOfDayLocalMs =
    Math.floor(nowLocalMs / 86400000) * 86400000;
  const toUTC = (localMs: number) => new Date(localMs - offsetMs);

  if (period === "day") {
    return {
      startDate: toUTC(startOfDayLocalMs),
      endDate: toUTC(startOfDayLocalMs + 86399999),
    };
  }
  if (period === "week") {
    // localNow is treated as UTC date to extract components
    const ld = new Date(nowLocalMs);
    const day = ld.getUTCDay(); // 0 = Sun
    const mondayOffset = (day + 6) % 7;
    const mondayLocalMs =
      startOfDayLocalMs - mondayOffset * 86400000;
    return {
      startDate: toUTC(mondayLocalMs),
      endDate: toUTC(mondayLocalMs + 6 * 86400000 + 86399999),
    };
  }
  // month
  const ld = new Date(nowLocalMs);
  const monthStartLocalMs = Date.UTC(
    ld.getUTCFullYear(),
    ld.getUTCMonth(),
    1
  );
  // last day of month in local tz
  const nextMonthLocalMs = Date.UTC(
    ld.getUTCFullYear(),
    ld.getUTCMonth() + 1,
    1
  );
  const lastDayLocalMs = nextMonthLocalMs - 86400000;
  return {
    startDate: toUTC(monthStartLocalMs),
    endDate: toUTC(lastDayLocalMs + 86399999),
  };
}

export const createPomodoroSession = async (
  req: Request<{}, {}, CreatePomodoroSessionRequestBody>,
  res: Response
): Promise<void> => {
  try {
    const {
      durationMinutes,
      completedAt,
      mode,
      kind,
      status,
      roundId,
      roundSettings,
      completedWorkIntervals,
    } = req.body;
    const userId = req.user?._id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Пользователь не авторизован",
      });
      return;
    }

    if (!durationMinutes || durationMinutes < 1) {
      res.status(400).json({
        success: false,
        message: "durationMinutes должен быть больше 0",
      });
      return;
    }

    if (!completedAt || isNaN(new Date(completedAt).getTime())) {
      res.status(400).json({
        success: false,
        message: "completedAt должна быть валидной датой",
      });
      return;
    }

    const session = new PomodoroSessionModel({
      userId: new Types.ObjectId(userId),
      completedAt: new Date(completedAt),
      durationMinutes,
      mode: mode || "focus",
      kind: kind || "work",
      status: status || "completed",
      roundId: roundId ? new Types.ObjectId(roundId) : undefined,
      roundSettings: roundSettings || undefined,
      completedWorkIntervals: completedWorkIntervals || 0,
    });

    const saved = await session.save();

    res.status(201).json({ success: true, data: saved });
  } catch (err) {
    console.error("Error creating pomodoro session:", err);
    res.status(500).json({
      success: false,
      message: "Не удалось сохранить сессию помодоро",
    });
  }
};

export const getPomodoroStats = async (
  req: Request<{}, {}, {}, PomodoroStatsQuery>,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?._id;
    const period = (req.query.period || "week") as
      | "day"
      | "week"
      | "month";
    const tz = validateTimezone(req.query.tz);

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Пользователь не авторизован",
      });
      return;
    }

    const oid = new Types.ObjectId(userId);
    const todayStr = todayDateInTz(tz);
    const roundFilter = { userId: oid, kind: "round" };

    const [totalCycles, completedCycles, incompleteCycles, todayCycles, chartData] =
      await Promise.all([
        PomodoroSessionModel.countDocuments(roundFilter),
        PomodoroSessionModel.countDocuments({
          ...roundFilter,
          $or: [{ status: "completed" }, { status: { $exists: false } }],
        }),
        PomodoroSessionModel.countDocuments({
          ...roundFilter,
          status: "aborted",
        }),
        PomodoroSessionModel.countDocuments({
          ...roundFilter,
          $expr: {
            $eq: [
              {
                $dateToString: {
                  format: "%Y-%m-%d",
                  date: "$completedAt",
                  timezone: tz,
                },
              },
              todayStr,
            ],
          },
        }),
        buildChartData(oid, period, tz),
      ]);

    const periodCycles = chartData.reduce((sum, bar) => sum + bar.total, 0);

    res.json({
      success: true,
      data: {
        totalCycles,
        completedCycles,
        incompleteCycles,
        todayCycles,
        periodCycles,
        chartData,
      },
    });
  } catch (err) {
    console.error("Error fetching pomodoro stats:", err);
    res.status(500).json({
      success: false,
      message: "Не удалось получить статистику помодоро",
    });
  }
};

async function buildChartData(
  userId: Types.ObjectId,
  period: "day" | "week" | "month",
  tz: string
): Promise<{ label: string; completed: number; incomplete: number; total: number }[]> {
  const { startDate, endDate } = boundsInTz(period, tz);
  let labels: string[];
  let groupFormat: string;

  if (period === "day") {
    labels = Array.from({ length: 8 }, (_, i) =>
      `${String(i * 3).padStart(2, "0")}`
    );
    groupFormat = "%H";
  } else if (period === "week") {
    labels = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
    groupFormat = "%u";
  } else {
    const ld = new Date(Date.now() + getUTCOffsetMs(tz));
    const daysInMonth = new Date(
      ld.getUTCFullYear(),
      ld.getUTCMonth() + 1,
      0
    ).getUTCDate();
    labels = Array.from({ length: daysInMonth }, (_, i) =>
      String(i + 1).padStart(2, "0")
    );
    groupFormat = "%d";
  }

  const groups = await PomodoroSessionModel.aggregate([
    {
      $match: {
        userId,
        kind: "round",
        completedAt: { $gte: startDate, $lte: endDate },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: { format: groupFormat, date: "$completedAt", timezone: tz },
        },
        completed: {
          $sum: {
            $cond: [
              {
                $or: [
                  { $eq: ["$status", "completed"] },
                  { $eq: ["$status", null] },
                  { $eq: ["$status", undefined] },
                ],
              },
              1,
              0,
            ],
          },
        },
        incomplete: {
          $sum: { $cond: [{ $eq: ["$status", "aborted"] }, 1, 0] },
        },
      },
    },
  ]);

  const groupMap = new Map<string, { completed: number; incomplete: number }>();
  groups.forEach((g: { _id: string; completed: number; incomplete: number }) => {
    groupMap.set(g._id, { completed: g.completed, incomplete: g.incomplete });
  });

  if (period === "day") {
    const intervalData = new Array(8).fill(0).map(() => ({ completed: 0, incomplete: 0 }));
    groups.forEach((g: { _id: string; completed: number; incomplete: number }) => {
      const hour = parseInt(g._id, 10);
      if (!isNaN(hour) && hour >= 0 && hour <= 23) {
        const intervalIdx = Math.floor(hour / 3);
        intervalData[intervalIdx].completed += g.completed;
        intervalData[intervalIdx].incomplete += g.incomplete;
      }
    });
    return labels.map((label, i) => {
      const d = intervalData[i];
      return {
        label,
        completed: d.completed,
        incomplete: d.incomplete,
        total: d.completed + d.incomplete,
      };
    });
  }

  return labels.map((label, i) => {
    // %u returns 1=Mon … 7=Sun, labels[0]="Пн"=Mon, so index i <=> day-of-week i+1.
    const d = groupMap.get(String(i + 1)) || { completed: 0, incomplete: 0 };
    return {
      label,
      completed: d.completed,
      incomplete: d.incomplete,
      total: d.completed + d.incomplete,
    };
  });
}
