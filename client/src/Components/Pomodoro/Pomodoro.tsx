import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from "react";
import style from "./Pomodoro.module.css";
import {
  PomodoroMode,
  PomodoroStats,
  PomodoroSettings,
  PomodoroChartBar,
} from "../../App/Types/Type";
import {
  createPomodoroSession,
  getPomodoroStats,
} from "../../Api/Boards/pomodoroApi";
import {
  getCachedStats,
  setCachedStats,
  invalidateCachedStats,
  initCachedStats,
} from "../../Api/Boards/pomodoroStatsCache";
import { ConfirmDialog } from "../Board/Task/ConfirmDialog";

const MODES: Record<
  PomodoroMode,
  { label: string; color: string }
> = {
  focus: { label: "Работа", color: "#3BAF58" },
  short: { label: "Короткий перерыв", color: "#4A90E2" },
  long: { label: "Длинный перерыв", color: "#B366FF" },
};

const DEFAULT_SETTINGS: PomodoroSettings = {
  workMin: 25,
  shortBreakMin: 5,
  longBreakMin: 15,
  workCyclesTotal: 4,
  cyclesBeforeLongBreak: 4,
};

const SETTINGS_KEY = "pomodoroSettings";
const STATE_KEY = "pomodoro_state";
const MIN_MINUTES = 1;
const MAX_MINUTES = 180;
const MIN_CYCLES = 1;
const MAX_CYCLES = 20;
const ABORTED_DURATION_MINUTES = 1;
const CHART_HEIGHT = 180;
const STATS_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;

interface SavedState {
  mode: PomodoroMode;
  remainingMs: number;
  running: boolean;
  endAt: number | null;
  focusCount: number;
  completedWorkInRound: number;
  abortedLoggedEndAt: number | null;
  autoStartAt: number | null;
  autoStartMode: PomodoroMode | null;
}

export const Pomodoro: React.FC = () => {
  const [settings, setSettings] = useState<PomodoroSettings | null>(null);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mode, setMode] = useState<PomodoroMode>("focus");
  const [remainingMs, setRemainingMs] = useState(0);
  const [running, setRunning] = useState(false);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [focusSessions, setFocusSessions] = useState(0);
  const [completedWorkInRound, setCompletedWorkInRound] = useState(0);
  const [stats, setStats] = useState<PomodoroStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<"day" | "week" | "month">("week");
  const [settingsConfirmOpen, setSettingsConfirmOpen] = useState(false);
  const [autoStartAt, setAutoStartAt] = useState<number | null>(null);
  const [autoStartMode, setAutoStartMode] = useState<PomodoroMode | null>(null);

  const intervalRef = useRef<number | null>(null);
  const autoStartRef = useRef<number | null>(null);
  const completedEndAtRef = useRef<number | null>(null);
  const unmountedRef = useRef(false);
  const isRestoredRef = useRef(false);

  const workMin = settings?.workMin ?? DEFAULT_SETTINGS.workMin;
  const shortBreakMin =
    settings?.shortBreakMin ?? DEFAULT_SETTINGS.shortBreakMin;
  const longBreakMin = settings?.longBreakMin ?? DEFAULT_SETTINGS.longBreakMin;
  const workCyclesTotal =
    settings?.workCyclesTotal ?? DEFAULT_SETTINGS.workCyclesTotal;
  const cyclesBeforeLongBreak =
    settings?.cyclesBeforeLongBreak ??
    DEFAULT_SETTINGS.cyclesBeforeLongBreak;

  const modeMinutes = useMemo<Record<PomodoroMode, number>>(
    () => ({
      focus: workMin,
      short: shortBreakMin,
      long: longBreakMin,
    }),
    [workMin, shortBreakMin, longBreakMin]
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed: PomodoroSettings = JSON.parse(raw);
        if (
          typeof parsed.workMin === "number" &&
          typeof parsed.shortBreakMin === "number" &&
          typeof parsed.longBreakMin === "number" &&
          typeof parsed.workCyclesTotal === "number" &&
          typeof parsed.cyclesBeforeLongBreak === "number"
        ) {
          setSettings(parsed);
        }
      }
    } catch {
      // ignore
    }
    if (!settings) {
      setOnboardingOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!settings || isRestoredRef.current) return;
    isRestoredRef.current = true;
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (raw) {
        const saved: SavedState = JSON.parse(raw);
        const now = Date.now();
        if (saved.running && saved.endAt && saved.endAt > now) {
          setMode(saved.mode);
          setRemainingMs(saved.endAt - now);
          setRunning(true);
          setEndAt(saved.endAt);
          setFocusSessions(saved.focusCount ?? 0);
          setCompletedWorkInRound(saved.completedWorkInRound ?? 0);
        } else if (saved.running && saved.endAt && saved.endAt <= now) {
          completeCycleOnce(saved.endAt, saved.mode, saved.focusCount, saved.completedWorkInRound ?? 0);
        } else if (saved.autoStartAt && saved.autoStartMode && saved.autoStartAt > now) {
          setMode(saved.mode);
          setRemainingMs(modeMinutes[saved.mode] * 60 * 1000);
          setRunning(false);
          setEndAt(null);
          setFocusSessions(saved.focusCount ?? 0);
          setCompletedWorkInRound(saved.completedWorkInRound ?? 0);
          setAutoStartAt(saved.autoStartAt);
          setAutoStartMode(saved.autoStartMode);
        } else {
          setMode(saved.mode);
          setRemainingMs(
            (saved.remainingMs ?? modeMinutes[saved.mode] * 60 * 1000) || 0
          );
          setRunning(false);
          setEndAt(null);
          setFocusSessions(saved.focusCount ?? 0);
          setCompletedWorkInRound(saved.completedWorkInRound ?? 0);
          setAutoStartAt(null);
          setAutoStartMode(null);
        }
      } else {
        setRemainingMs(modeMinutes.focus * 60 * 1000);
      }
    } catch {
      setRemainingMs(modeMinutes.focus * 60 * 1000);
    }
  }, [settings]);

  useEffect(() => {
    if (settings) {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    }
  }, [settings]);

  useEffect(() => {
    if (!settings) return;
    const state: SavedState = {
      mode,
      remainingMs,
      running,
      endAt: endAt ?? 0,
      focusCount: focusSessions,
      completedWorkInRound,
      abortedLoggedEndAt: null,
      autoStartAt,
      autoStartMode,
    };
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  }, [mode, remainingMs, running, endAt, focusSessions, completedWorkInRound, settings]);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (autoStartRef.current !== null) {
        clearTimeout(autoStartRef.current);
        autoStartRef.current = null;
      }
      window.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  const handleVisibilityChange = useCallback(() => {
    if (!document.hidden && running && endAt) {
      recomputeRemaining();
    }
  }, [running, endAt]);

  const handleFocus = useCallback(() => {
    if (running && endAt) {
      recomputeRemaining();
    }
  }, [running, endAt]);

  useEffect(() => {
    window.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);
    return () => {
      window.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, [handleVisibilityChange, handleFocus]);

  const recomputeRemaining = useCallback(() => {
    if (!running || !endAt) return;
    const now = Date.now();
    const left = endAt - now;
    if (left <= 0) {
      setRemainingMs(0);
      setRunning(false);
      setEndAt(null);
      completeCycleOnce(endAt, mode, focusSessions, completedWorkInRound);
    } else {
      setRemainingMs(left);
    }
  }, [running, endAt, mode, focusSessions, completedWorkInRound]);

  useEffect(() => {
    if (!running || !endAt) {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    const tick = () => {
      recomputeRemaining();
    };

    tick();
    intervalRef.current = window.setInterval(tick, 1000);
    return () => {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [running, endAt, recomputeRemaining]);

  useEffect(() => {
    loadStats();
  }, [period, settings]);

  useEffect(() => {
    if (!autoStartAt || !autoStartMode || running) return;
    const now = Date.now();
    if (now >= autoStartAt) {
      setEndAt(Date.now() + modeMinutes[autoStartMode] * 60 * 1000);
      setRunning(true);
      setAutoStartAt(null);
      setAutoStartMode(null);
    } else {
      autoStartRef.current = window.setTimeout(() => {
        setEndAt(Date.now() + modeMinutes[autoStartMode] * 60 * 1000);
        setRunning(true);
        setAutoStartAt(null);
        setAutoStartMode(null);
      }, autoStartAt - now);
    }
    return () => {
      if (autoStartRef.current !== null) {
        clearTimeout(autoStartRef.current);
        autoStartRef.current = null;
      }
    };
  }, [autoStartAt, autoStartMode, running, modeMinutes]);

  const loadStats = async () => {
    if (!settings) return;
    initCachedStats();
    const cached = getCachedStats(period, STATS_TZ);
    const isFirstFetch = stats === null && !cached;
    setError(null);
    if (cached) {
      setStats(cached);
    } else {
      setLoading(true);
    }
    try {
      const data = await getPomodoroStats(period);
      setStats(data);
      setCachedStats(period, STATS_TZ, data);
      setError(null);
    } catch (err: any) {
      if (!cached) {
        setError(
          err instanceof Error ? err.message : "Ошибка загрузки статистики"
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (ms: number): string => {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const completeCycleOnce = async (
    completedEndAt: number,
    completedMode: PomodoroMode,
    currentFocusCount: number,
    currentCompletedWorkInRound: number
  ) => {
    if (unmountedRef.current) return;
    if (completedEndAtRef.current === completedEndAt) return;
    completedEndAtRef.current = completedEndAt;

    if (unmountedRef.current) return;

    if (completedMode === "focus") {
      const newCompletedWork = currentCompletedWorkInRound + 1;
      setCompletedWorkInRound(newCompletedWork);

      // Round finished: 1 завершённый круг, стоп без автозапуска
      if (newCompletedWork >= workCyclesTotal) {
        await logRoundCompleted(completedEndAt);
        setCompletedWorkInRound(0);
        setMode("focus");
        setRemainingMs(modeMinutes.focus * 60 * 1000);
        setEndAt(null);
        setRunning(false);
        setAutoStartAt(null);
        setAutoStartMode(null);
        return;
      }

      // Determine next break
      if (newCompletedWork % cyclesBeforeLongBreak === 0) {
        const nextMode: PomodoroMode = "long";
        setMode(nextMode);
        setRemainingMs(modeMinutes.long * 60 * 1000);
        setAutoStartMode(nextMode);
        setAutoStartAt(Date.now() + 5000);
      } else {
        const nextMode: PomodoroMode = "short";
        setMode(nextMode);
        setRemainingMs(modeMinutes.short * 60 * 1000);
        setAutoStartMode(nextMode);
        setAutoStartAt(Date.now() + 5000);
      }
      setEndAt(null);
      setRunning(false);
    } else {
      // Break finished → next work cycle (round not over)
      const nextMode: PomodoroMode = "focus";
      setMode(nextMode);
      setRemainingMs(modeMinutes.focus * 60 * 1000);
      setAutoStartMode(nextMode);
      setAutoStartAt(Date.now() + 5000);
      setEndAt(null);
      setRunning(false);
    }
  };

  const logRoundCompleted = async (completedAt: number) => {
    if (unmountedRef.current) return;
    try {
      await createPomodoroSession({
        durationMinutes: workCyclesTotal * workMin,
        completedAt: new Date(completedAt).toISOString(),
        mode: "focus",
        kind: "round",
        status: "completed",
        roundSettings: {
          workCyclesTotal,
          cyclesBeforeLongBreak,
        },
        completedWorkIntervals: workCyclesTotal,
      });
      await loadStats();
    } catch {
      // round save failure should not break the UI flow
    }
  };

  const logRoundAborted = async (startedAt: number, completedWork: number) => {
    if (unmountedRef.current) return;
    const now = Date.now();
    const elapsedMinutes = Math.max(1, Math.ceil((now - startedAt) / 60000));
    try {
      await createPomodoroSession({
        durationMinutes: elapsedMinutes,
        completedAt: new Date(now).toISOString(),
        mode: "focus",
        kind: "round",
        status: "aborted",
        roundSettings: {
          workCyclesTotal,
          cyclesBeforeLongBreak,
        },
        completedWorkIntervals: completedWork,
      });
      await loadStats();
    } catch {
      // ignore
    }
  };

  const startTimer = () => {
    if (!settings) return;
    if (running) return;
    if (remainingMs <= 0) {
      setRemainingMs(modeMinutes[mode] * 60 * 1000);
    }
    setEndAt(Date.now() + remainingMs);
    setAutoStartAt(null);
    setAutoStartMode(null);
    setRunning(true);
  };

  const pauseTimer = () => {
    setRunning(false);
    setEndAt(null);
  };

  const resetTimer = async () => {
    if (!settings) return;
    const wasRunning = running;
    const startedAt = endAt ? endAt - remainingMs : Date.now();
    const hadProgress = wasRunning && endAt && Date.now() < endAt && remainingMs > 0;

    setRunning(false);
    setEndAt(null);
    setAutoStartAt(null);
    setAutoStartMode(null);
    setMode("focus");
    setRemainingMs(modeMinutes.focus * 60 * 1000);
    setCompletedWorkInRound(0);

    if (hadProgress) {
      await logRoundAborted(startedAt, completedWorkInRound);
    }
  };

  const skipMode = async () => {
    if (!settings) return;
    setRunning(false);
    setEndAt(null);
    setAutoStartAt(null);
    setAutoStartMode(null);
    if (mode === "focus") {
      const newCompletedWork = completedWorkInRound + 1;
      setCompletedWorkInRound(newCompletedWork);

      // Round finished: 1 завершённый круг, стоп без автозапуска
      if (newCompletedWork >= workCyclesTotal) {
        await logRoundCompleted(Date.now());
        setCompletedWorkInRound(0);
        setMode("focus");
        setRemainingMs(modeMinutes.focus * 60 * 1000);
        setEndAt(null);
        setRunning(false);
        setAutoStartAt(null);
        setAutoStartMode(null);
        return;
      }

      // Determine next break
      if (newCompletedWork % cyclesBeforeLongBreak === 0) {
        const nextMode: PomodoroMode = "long";
        setMode(nextMode);
        setRemainingMs(modeMinutes.long * 60 * 1000);
        setAutoStartMode(nextMode);
        setAutoStartAt(Date.now() + 5000);
      } else {
        const nextMode: PomodoroMode = "short";
        setMode(nextMode);
        setRemainingMs(modeMinutes.short * 60 * 1000);
        setAutoStartMode(nextMode);
        setAutoStartAt(Date.now() + 5000);
      }
    } else {
      const nextMode: PomodoroMode = "focus";
      setMode(nextMode);
      setRemainingMs(modeMinutes.focus * 60 * 1000);
      setAutoStartMode(nextMode);
      setAutoStartAt(Date.now() + 5000);
    }
  };

  const handleOnboardingStart = (next: PomodoroSettings) => {
    setSettings(next);
    setOnboardingOpen(false);
    setMode("focus");
    setRemainingMs(next.workMin * 60 * 1000);
    setRunning(false);
    setEndAt(null);
    setCompletedWorkInRound(0);
  };

  const handleSettingsSave = (next: PomodoroSettings) => {
    if (running) {
      setRunning(false);
      setEndAt(null);
    }
    setSettings(next);
    setMode("focus");
    setRemainingMs(next.workMin * 60 * 1000);
    setCompletedWorkInRound(0);
    setSettingsOpen(false);
  };

  const openSettingsConfirm = () => {
    if (running) {
      setSettingsConfirmOpen(true);
    } else {
      setSettingsOpen(true);
    }
  };

  const timerContent = settings ? (
    <div>
      <div className={style.timerCard}>
        <div className={style.timerDisplay}>
          <span data-testid="pomodoro-timer">{formatTime(remainingMs)}</span>
        </div>
        <div className={style.modeLabel}>
          {MODES[mode].label} · {modeMinutes[mode]} мин
          {running
            ? " — выполняется"
            : !endAt && remainingMs <= 0
            ? ""
            : " — на паузе"}
        </div>

        {autoStartAt && autoStartMode && !running && (
          <>
            <div className={style.autoStartHint}>
              Следующий интервал начнётся через{" "}
              <span data-testid="pomodoro-autostart-countdown">
                {Math.ceil((autoStartAt - Date.now()) / 1000)}
              </span>
              с…
            </div>
            <button
              type="button"
              className={style.btnPrimary}
              onClick={() => {
                setEndAt(Date.now() + modeMinutes[autoStartMode] * 60 * 1000);
                setRunning(true);
                setAutoStartAt(null);
                setAutoStartMode(null);
              }}
              data-testid="pomodoro-autostart-now-btn"
            >
              Начать сейчас
            </button>
          </>
        )}

        <div className={style.modeIndicators}>
          {Object.entries(MODES).map(([key]) => (
            <span
              key={key}
              className={`
                ${style.modeBadge}
                ${mode === key ? style.modeBadgeActive : ""}
              `}
              style={{
                borderColor: MODES[key as PomodoroMode].color,
                color: MODES[key as PomodoroMode].color,
              }}
              data-testid={
                key === "focus"
                  ? "pomodoro-mode-focus"
                  : key === "short"
                  ? "pomodoro-mode-short"
                  : "pomodoro-mode-long"
              }
            >
              {MODES[key as PomodoroMode].label} ·{" "}
              {modeMinutes[key as PomodoroMode]} мин
            </span>
          ))}
        </div>

        <div className={style.controlButtons}>
          <button
            type="button"
            className={style.btnPrimary}
            onClick={running ? pauseTimer : startTimer}
            disabled={!settings || (remainingMs <= 0 && !running)}
            data-testid={
              running ? "pomodoro-pause-btn" : "pomodoro-start-btn"
            }
          >
            {running ? "Пауза" : "Старт"}
          </button>
          <button
            type="button"
            className={style.btnSecondary}
            onClick={resetTimer}
            disabled={!settings}
            data-testid="pomodoro-reset-btn"
          >
            Перезапуск
          </button>
          <button
            type="button"
            className={style.btnSecondary}
            onClick={skipMode}
            disabled={!settings}
            data-testid="pomodoro-skip-btn"
          >
            Пропустить
          </button>
        </div>

        <button
          type="button"
          className={style.settingsBtn}
          onClick={openSettingsConfirm}
          disabled={!settings}
          data-testid="pomodoro-settings-btn"
        >
          Настройки таймера
        </button>

        {error && (
          <div className={style.errorMessage}>{error}</div>
        )}
      </div>

      <div className={style.statsCard}>
        <h2 className={style.statsTitle}>Статистика</h2>

        {loading ? (
          <div className={style.loading}>Загрузка статистики…</div>
        ) : (
          <>
            <div className={style.statsRow}>
              <div className={style.statItem}>
                <span className={style.statLabel}>Всего циклов (кругов):</span>
                <span
                  className={style.statValue}
                  data-testid="pomodoro-stats-total"
                >
                  {stats?.totalCycles ?? 0}
                </span>
              </div>
              <div className={style.statItem}>
                <span className={style.statLabel}>Завершённых кругов:</span>
                <span
                  className={style.statValue}
                  data-testid="pomodoro-stats-completed"
                >
                  {stats?.completedCycles ?? 0}
                </span>
              </div>
              <div className={style.statItem}>
                <span className={style.statLabel}>Незаконченных кругов:</span>
                <span
                  className={style.statValue}
                  data-testid="pomodoro-stats-incomplete"
                >
                  {stats?.incompleteCycles ?? 0}
                </span>
              </div>
              <div className={style.statItem}>
                <span className={style.statLabel}>Сегодня:</span>
                <span
                  className={style.statValue}
                  data-testid="pomodoro-stats-today"
                >
                  {stats?.todayCycles ?? 0}
                </span>
              </div>
              <div className={style.statItem}>
                <span className={style.statLabel}>За период:</span>
                <span
                  className={style.statValue}
                  data-testid="pomodoro-stats-period"
                >
                  {stats?.periodCycles ?? 0}
                </span>
              </div>
            </div>

            <div className={style.periodToggle}>
              <button
                type="button"
                className={`${style.periodBtn} ${
                  period === "day" ? style.periodBtnActive : ""
                }`}
                onClick={() => setPeriod("day")}
                disabled={!settings}
                data-testid="pomodoro-period-day"
              >
                День
              </button>
              <button
                type="button"
                className={`${style.periodBtn} ${
                  period === "week" ? style.periodBtnActive : ""
                }`}
                onClick={() => setPeriod("week")}
                disabled={!settings}
                data-testid="pomodoro-period-week"
              >
                Неделя
              </button>
              <button
                type="button"
                className={`${style.periodBtn} ${
                  period === "month" ? style.periodBtnActive : ""
                }`}
                onClick={() => setPeriod("month")}
                disabled={!settings}
                data-testid="pomodoro-period-month"
              >
                Месяц
              </button>
            </div>

            <div className={style.chartWrapper}>
              <div className={style.chartLegend}>
                <span className={style.chartLegendItem}>
                  <span
                    data-testid="pomodoro-legend-completed"
                    style={{
                      display: "inline-block",
                      width: 10,
                      height: 10,
                      borderRadius: 2,
                      backgroundColor: "#3BAF58",
                      marginRight: 6,
                    }}
                  />
                  Завершённые
                </span>
                <span className={style.chartLegendItem}>
                  <span
                    data-testid="pomodoro-legend-incomplete"
                    style={{
                      display: "inline-block",
                      width: 10,
                      height: 10,
                      borderRadius: 2,
                      backgroundColor: "#F5A623",
                      marginRight: 6,
                    }}
                  />
                  Незаконченные
                </span>
              </div>
              <div
                className={`${style.chartScroll} ${style.chartGrid} ${style[
                  period === "day"
                    ? "chartGridDay"
                    : period === "week"
                    ? "chartGridWeek"
                    : "chartGridMonth"
                ]}`}
                data-testid="pomodoro-chart"
                style={{
                  gridTemplateColumns:
                    period === "month"
                      ? `repeat(${stats?.chartData.length ?? 31}, minmax(0, 1fr))`
                      : undefined,
                }}
              >
                {stats?.chartData.map(
                  (bar: PomodoroChartBar, i: number) => {
                    const total = bar.completed + bar.incomplete;
                    const totals = stats.chartData.map(
                      (b) => b.completed + b.incomplete
                    );
                    const maxTotal = Math.max(1, ...totals);
                    const columnPx =
                      total > 0
                        ? Math.max(4, (total / maxTotal) * CHART_HEIGHT)
                        : 0;
                    const greenPx = total
                      ? Math.max(
                          bar.completed ? 3 : 0,
                          (bar.completed / total) * columnPx
                        )
                      : 0;
                    const orangePx = total
                      ? Math.max(
                          bar.incomplete ? 3 : 0,
                          (bar.incomplete / total) * columnPx
                        )
                      : 0;
                    return (
                      <div key={i} className={style.chartCell}>
                        <div
                          className={style.chartStackCol}
                          style={{
                            height: `${columnPx}px`,
                            width: "100%",
                          }}
                        >
                          {bar.completed > 0 && (
                            <div
                              className={`${style.chartBar} completed`}
                              data-testid="pomodoro-bar-completed"
                              style={{
                                height: `${greenPx}px`,
                                width: "100%",
                                backgroundColor: "#3BAF58",
                              }}
                            />
                          )}
                          {bar.incomplete > 0 && (
                            <div
                              className={`${style.chartBar} incomplete`}
                              data-testid="pomodoro-bar-incomplete"
                              style={{
                                height: `${orangePx}px`,
                                width: "100%",
                                backgroundColor: "#F5A623",
                              }}
                            />
                          )}
                        </div>
                        <span className={style.chartLabel}>{bar.label}</span>
                      </div>
                    );
                  }
                )}
              </div>

              {stats?.chartData.length === 0 && (
                <div className={style.emptyChart}>
                  Данных за выбранный период нет.
                </div>
              )}

              {stats &&
                stats.periodCycles > 0 &&
                stats.chartData.every((b) => b.total === 0) && (
                <div className={style.errorMessage}>
                  Предупреждение: период не пуст, но все столбцы графика
                  нулевые — проверьте привязку chartData к бакетам.
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  ) : null;

  return (
    <section className={style.wrapper} data-testid="pomodoro-wrapper">
      <h1 className={style.title}>Pomodoro-таймер</h1>

      {!settings && (
        <div className={style.modalOverlay} onClick={() => setOnboardingOpen(false)}>
          <div className={style.modalPanel} onClick={(e) => e.stopPropagation()}>
            <h2 className={style.modalTitle}>Выберите длительность таймера</h2>
            <div className={style.settingsForm}>
              <div className={style.settingsField}>
                <label>Работа (мин)</label>
                <input
                  type="number"
                  className={style.settingsInput}
                  defaultValue={DEFAULT_SETTINGS.workMin}
                  min={MIN_MINUTES}
                  max={MAX_MINUTES}
                  data-testid="pomodoro-work-input"
                />
              </div>
              <div className={style.settingsField}>
                <label>Короткий перерыв (мин)</label>
                <input
                  type="number"
                  className={style.settingsInput}
                  defaultValue={DEFAULT_SETTINGS.shortBreakMin}
                  min={MIN_MINUTES}
                  max={MAX_MINUTES}
                  data-testid="pomodoro-short-input"
                />
              </div>
              <div className={style.settingsField}>
                <label>Длинный перерыв (мин)</label>
                <input
                  type="number"
                  className={style.settingsInput}
                  defaultValue={DEFAULT_SETTINGS.longBreakMin}
                  min={MIN_MINUTES}
                  max={MAX_MINUTES}
                  data-testid="pomodoro-long-input"
                />
              </div>
              <div className={style.settingsField}>
                <label>Рабочих циклов в круге</label>
                <input
                  type="number"
                  className={style.settingsInput}
                  defaultValue={DEFAULT_SETTINGS.workCyclesTotal}
                  min={MIN_CYCLES}
                  max={MAX_CYCLES}
                  data-testid="pomodoro-work-cycles-input"
                />
              </div>
              <div className={style.settingsField}>
                <label>Циклов до длинного перерыва</label>
                <input
                  type="number"
                  className={style.settingsInput}
                  defaultValue={DEFAULT_SETTINGS.cyclesBeforeLongBreak}
                  min={MIN_CYCLES}
                  max={MAX_CYCLES}
                  data-testid="pomodoro-cycles-before-long-input"
                />
              </div>
            </div>
            <button
              type="button"
              className={style.btnPrimary}
              onClick={() => {
                const w = parseInt(
                  String(
                    (document.querySelector(
                      '[data-testid="pomodoro-work-input"]'
                    ) as HTMLInputElement)?.value || "25"
                  ),
                  10
                );
                const s = parseInt(
                  String(
                    (document.querySelector(
                      '[data-testid="pomodoro-short-input"]'
                    ) as HTMLInputElement)?.value || "5"
                  ),
                  10
                );
                const l = parseInt(
                  String(
                    (document.querySelector(
                      '[data-testid="pomodoro-long-input"]'
                    ) as HTMLInputElement)?.value || "15"
                  ),
                  10
                );
                const wc = parseInt(
                  String(
                    (document.querySelector(
                      '[data-testid="pomodoro-work-cycles-input"]'
                    ) as HTMLInputElement)?.value || "4"
                  ),
                  10
                );
                const cbl = parseInt(
                  String(
                    (document.querySelector(
                      '[data-testid="pomodoro-cycles-before-long-input"]'
                    ) as HTMLInputElement)?.value || "4"
                  ),
                  10
                );
                if (
                  w < MIN_MINUTES ||
                  w > MAX_MINUTES ||
                  s < MIN_MINUTES ||
                  s > MAX_MINUTES ||
                  l < MIN_MINUTES ||
                  l > MAX_MINUTES ||
                  wc < MIN_CYCLES ||
                  wc > MAX_CYCLES ||
                  cbl < MIN_CYCLES ||
                  cbl > MAX_CYCLES ||
                  cbl > wc ||
                  Number.isNaN(w) ||
                  Number.isNaN(s) ||
                  Number.isNaN(l) ||
                  Number.isNaN(wc) ||
                  Number.isNaN(cbl)
                ) {
                  setError("Введите целые числа в допустимых пределах");
                  return;
                }
                setError(null);
                handleOnboardingStart({
                  workMin: w,
                  shortBreakMin: s,
                  longBreakMin: l,
                  workCyclesTotal: wc,
                  cyclesBeforeLongBreak: cbl,
                });
              }}
              data-testid="pomodoro-onboarding-start-btn"
            >
              Начать
            </button>
            {error && (
              <div className={style.errorMessage}>{error}</div>
            )}
          </div>
        </div>
      )}

      {timerContent}

      <ConfirmDialog
        isOpen={settingsConfirmOpen}
        title="Применить настройки?"
        message="Текущий таймер будет остановлен и сброшен к началу рабочего интервала с новой длительностью. Продолжить?"
        confirmLabel="Продолжить"
        cancelLabel="Отмена"
        onConfirm={() => {
          setSettingsConfirmOpen(false);
          setSettingsOpen(true);
        }}
        onCancel={() => setSettingsConfirmOpen(false)}
        data-testid="pomodoro-settings-confirm"
      />

      {settings && settingsOpen && (
        <div className={style.modalOverlay} onClick={() => setSettingsOpen(false)}>
          <div className={style.modalPanel} onClick={(e) => e.stopPropagation()}>
            <h2 className={style.modalTitle}>Настройки таймера</h2>
            <div className={style.settingsForm}>
              <div className={style.settingsField}>
                <label>Работа (мин)</label>
                <input
                  type="number"
                  className={style.settingsInput}
                  defaultValue={settings.workMin}
                  min={MIN_MINUTES}
                  max={MAX_MINUTES}
                  data-testid="pomodoro-settings-work-input"
                />
              </div>
              <div className={style.settingsField}>
                <label>Короткий перерыв (мин)</label>
                <input
                  type="number"
                  className={style.settingsInput}
                  defaultValue={settings.shortBreakMin}
                  min={MIN_MINUTES}
                  max={MAX_MINUTES}
                  data-testid="pomodoro-settings-short-input"
                />
              </div>
              <div className={style.settingsField}>
                <label>Длинный перерыв (мин)</label>
                <input
                  type="number"
                  className={style.settingsInput}
                  defaultValue={settings.longBreakMin}
                  min={MIN_MINUTES}
                  max={MAX_MINUTES}
                  data-testid="pomodoro-settings-long-input"
                />
              </div>
              <div className={style.settingsField}>
                <label>Рабочих циклов в круге</label>
                <input
                  type="number"
                  className={style.settingsInput}
                  defaultValue={settings.workCyclesTotal}
                  min={MIN_CYCLES}
                  max={MAX_CYCLES}
                  data-testid="pomodoro-settings-work-cycles-input"
                />
              </div>
              <div className={style.settingsField}>
                <label>Циклов до длинного перерыва</label>
                <input
                  type="number"
                  className={style.settingsInput}
                  defaultValue={settings.cyclesBeforeLongBreak}
                  min={MIN_CYCLES}
                  max={MAX_CYCLES}
                  data-testid="pomodoro-settings-cycles-before-long-input"
                />
              </div>
            </div>
            <div className={style.settingsActions}>
              <button
                type="button"
                className={style.btnSecondary}
                onClick={() => setSettingsOpen(false)}
                data-testid="pomodoro-settings-cancel-btn"
              >
                Отмена
              </button>
              <button
                type="button"
                className={style.btnPrimary}
                onClick={() => {
                  const w = parseInt(
                    String(
                      (document.querySelector(
                        '[data-testid="pomodoro-settings-work-input"]'
                      ) as HTMLInputElement)?.value || settings.workMin
                    ),
                    10
                  );
                  const s = parseInt(
                    String(
                      (document.querySelector(
                        '[data-testid="pomodoro-settings-short-input"]'
                      ) as HTMLInputElement)?.value ||
                        settings.shortBreakMin
                    ),
                    10
                  );
                  const l = parseInt(
                    String(
                      (document.querySelector(
                        '[data-testid="pomodoro-settings-long-input"]'
                      ) as HTMLInputElement)?.value ||
                        settings.longBreakMin
                    ),
                    10
                  );
                  const wc = parseInt(
                    String(
                      (document.querySelector(
                        '[data-testid="pomodoro-settings-work-cycles-input"]'
                      ) as HTMLInputElement)?.value ||
                        settings.workCyclesTotal
                    ),
                    10
                  );
                  const cbl = parseInt(
                    String(
                      (document.querySelector(
                        '[data-testid="pomodoro-settings-cycles-before-long-input"]'
                      ) as HTMLInputElement)?.value ||
                        settings.cyclesBeforeLongBreak
                    ),
                    10
                  );
                  if (
                    w < MIN_MINUTES ||
                    w > MAX_MINUTES ||
                    s < MIN_MINUTES ||
                    s > MAX_MINUTES ||
                    l < MIN_MINUTES ||
                    l > MAX_MINUTES ||
                    wc < MIN_CYCLES ||
                    wc > MAX_CYCLES ||
                    cbl < MIN_CYCLES ||
                    cbl > MAX_CYCLES ||
                    cbl > wc ||
                    Number.isNaN(w) ||
                    Number.isNaN(s) ||
                    Number.isNaN(l) ||
                    Number.isNaN(wc) ||
                    Number.isNaN(cbl)
                  ) {
                    setError("Введите целые числа в допустимых пределах");
                    return;
                  }
                  setError(null);
                  handleSettingsSave({
                    workMin: w,
                    shortBreakMin: s,
                    longBreakMin: l,
                    workCyclesTotal: wc,
                    cyclesBeforeLongBreak: cbl,
                  });
                }}
                data-testid="pomodoro-settings-save-btn"
              >
                Сохранить
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default Pomodoro;
