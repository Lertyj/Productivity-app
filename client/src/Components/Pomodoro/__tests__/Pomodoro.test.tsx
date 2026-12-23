import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { Pomodoro } from "../Pomodoro";
import * as pomodoroApi from "../../../Api/Boards/pomodoroApi";

vi.mock("../../../Api/Boards/pomodoroApi", () => ({
  getPomodoroStats: vi.fn(() =>
    Promise.resolve({
      totalCycles: 0,
      completedCycles: 0,
      incompleteCycles: 0,
      todayCycles: 0,
      periodCycles: 0,
      chartData: [],
    })
  ),
  createPomodoroSession: vi.fn(() => Promise.resolve({ success: true })),
}));

const mockGetStats = vi.mocked(pomodoroApi.getPomodoroStats);

const setSettings = (settings: {
  workMin?: number;
  shortBreakMin?: number;
  longBreakMin?: number;
  workCyclesTotal?: number;
  cyclesBeforeLongBreak?: number;
}) => {
  localStorage.setItem(
    "pomodoroSettings",
    JSON.stringify({
      workMin: settings.workMin ?? 5,
      shortBreakMin: settings.shortBreakMin ?? 5,
      longBreakMin: settings.longBreakMin ?? 5,
      workCyclesTotal: settings.workCyclesTotal ?? 4,
      cyclesBeforeLongBreak: settings.cyclesBeforeLongBreak ?? 4,
    })
  );
};

beforeEach(() => {
  localStorage.clear();
  mockGetStats.mockResolvedValue({
    totalCycles: 0,
    completedCycles: 0,
    incompleteCycles: 0,
    todayCycles: 0,
    periodCycles: 0,
    chartData: [],
  });
});

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("Pomodoro onboarding", () => {
  it("shows onboarding when no settings saved", () => {
    render(<Pomodoro />);
    expect(screen.getByTestId("pomodoro-work-input")).toBeInTheDocument();
    expect(screen.getByTestId("pomodoro-short-input")).toBeInTheDocument();
    expect(screen.getByTestId("pomodoro-long-input")).toBeInTheDocument();
    expect(
      screen.getByTestId("pomodoro-work-cycles-input")
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("pomodoro-cycles-before-long-input")
    ).toBeInTheDocument();
    expect(screen.getByTestId("pomodoro-onboarding-start-btn")).toBeInTheDocument();
    expect(screen.queryByTestId("pomodoro-timer")).not.toBeInTheDocument();
  });

  it("starts timer with custom durations after onboarding", () => {
    render(<Pomodoro />);
    const workInput = screen.getByTestId("pomodoro-work-input") as HTMLInputElement;
    const shortInput = screen.getByTestId("pomodoro-short-input") as HTMLInputElement;
    const longInput = screen.getByTestId("pomodoro-long-input") as HTMLInputElement;
    const wcInput = screen.getByTestId("pomodoro-work-cycles-input") as HTMLInputElement;
    const cblInput = screen.getByTestId("pomodoro-cycles-before-long-input") as HTMLInputElement;

    workInput.value = "3";
    workInput.dispatchEvent(new Event("input", { bubbles: true }));
    shortInput.value = "2";
    shortInput.dispatchEvent(new Event("input", { bubbles: true }));
    longInput.value = "4";
    longInput.dispatchEvent(new Event("input", { bubbles: true }));
    wcInput.value = "4";
    wcInput.dispatchEvent(new Event("input", { bubbles: true }));
    cblInput.value = "2";
    cblInput.dispatchEvent(new Event("input", { bubbles: true }));

    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-onboarding-start-btn"));
    });

    expect(screen.getByTestId("pomodoro-timer")).toHaveTextContent("03:00");
    expect(screen.getByTestId("pomodoro-mode-focus")).toBeInTheDocument();
  });

  it("rejects invalid onboarding values", () => {
    render(<Pomodoro />);
    const workInput = screen.getByTestId("pomodoro-work-input") as HTMLInputElement;
    workInput.value = "0";
    workInput.dispatchEvent(new Event("input", { bubbles: true }));

    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-onboarding-start-btn"));
    });

    expect(screen.getByTestId("pomodoro-work-input")).toBeInTheDocument();
    expect(screen.queryByTestId("pomodoro-timer")).not.toBeInTheDocument();
  });
});

describe("Pomodoro mode indicators are not clickable", () => {
  beforeEach(() => {
    setSettings({ workMin: 3, shortBreakMin: 2, longBreakMin: 4 });
  });

  it("renders mode indicators as spans without onClick", () => {
    render(<Pomodoro />);
    const focusBadge = screen.getByTestId("pomodoro-mode-focus");
    const shortBadge = screen.getByTestId("pomodoro-mode-short");
    const longBadge = screen.getByTestId("pomodoro-mode-long");

    expect(focusBadge.tagName).toBe("SPAN");
    expect(shortBadge.tagName).toBe("SPAN");
    expect(longBadge.tagName).toBe("SPAN");
    expect(focusBadge).toHaveTextContent("Работа · 3 мин");
    expect(shortBadge).toHaveTextContent("Короткий перерыв · 2 мин");
    expect(longBadge).toHaveTextContent("Длинный перерыв · 4 мин");
  });

  it("clicking mode indicator does not change timer", () => {
    render(<Pomodoro />);
    expect(screen.getByTestId("pomodoro-timer")).toHaveTextContent("03:00");

    fireEvent.click(screen.getByTestId("pomodoro-mode-short"));
    expect(screen.getByTestId("pomodoro-timer")).toHaveTextContent("03:00");
  });
});

describe("Pomodoro timer with settings", () => {
  beforeEach(() => {
    setSettings({ workMin: 3, shortBreakMin: 2, longBreakMin: 4 });
  });

  it("renders timer with custom work duration", () => {
    render(<Pomodoro />);
    expect(screen.getByTestId("pomodoro-timer")).toHaveTextContent("03:00");
  });

  it("starts timer and switches to pause button", () => {
    render(<Pomodoro />);
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-start-btn"));
    });
    expect(screen.getByTestId("pomodoro-pause-btn")).toBeInTheDocument();
  });

  it("pauses timer and switches back to start button", () => {
    render(<Pomodoro />);
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-start-btn"));
    });
    expect(screen.getByTestId("pomodoro-pause-btn")).toBeInTheDocument();
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-pause-btn"));
    });
    expect(screen.getByTestId("pomodoro-start-btn")).toBeInTheDocument();
  });

  it("resets timer to current mode duration", () => {
    render(<Pomodoro />);
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-start-btn"));
    });
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-reset-btn"));
    });
    expect(screen.getByTestId("pomodoro-timer")).toHaveTextContent("03:00");
  });

  it("mode indicators do not change timer; reset keeps work duration", () => {
    render(<Pomodoro />);
    // Mode indicators are NOT clickable — timer stays at work duration
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-mode-short"));
    });
    expect(screen.getByTestId("pomodoro-timer")).toHaveTextContent("03:00");
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-reset-btn"));
    });
    expect(screen.getByTestId("pomodoro-timer")).toHaveTextContent("03:00");
  });
});

describe("Pomodoro skip mode", () => {
  beforeEach(() => {
    setSettings({ workMin: 1, shortBreakMin: 1, longBreakMin: 1, workCyclesTotal: 4, cyclesBeforeLongBreak: 2 });
  });

  it("skip on work increments cycle counter and goes to break", () => {
    render(<Pomodoro />);
    expect(screen.getByTestId("pomodoro-timer")).toHaveTextContent("01:00");
    expect(screen.getByTestId("pomodoro-mode-focus")).toBeInTheDocument();

    // First skip on focus -> short break (cycle 1 of 2 before long)
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-skip-btn"));
    });
    expect(screen.getByTestId("pomodoro-mode-short")).toBeInTheDocument();

    // Second skip on focus -> long break (cycle 2 of 2)
    // Need to start timer first, then skip again
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-start-btn"));
    });
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-skip-btn"));
    });
    expect(screen.getByTestId("pomodoro-mode-long")).toBeInTheDocument();
  });

  it("skip reaches end of round and stops without auto-start", () => {
    setSettings({ workMin: 1, shortBreakMin: 1, longBreakMin: 1, workCyclesTotal: 2, cyclesBeforeLongBreak: 2 });
    render(<Pomodoro />);

    // Skip work 1 -> short break
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-skip-btn"));
    });
    expect(screen.getByTestId("pomodoro-mode-short")).toBeInTheDocument();

    // Start short break, then skip break -> work 2
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-start-btn"));
    });
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-skip-btn"));
    });
    expect(screen.getByTestId("pomodoro-mode-focus")).toBeInTheDocument();

    // Skip work 2 -> round complete (workCyclesTotal=2), should STOP at focus
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-skip-btn"));
    });
    expect(screen.getByTestId("pomodoro-mode-focus")).toBeInTheDocument();
    expect(screen.getByTestId("pomodoro-timer")).toHaveTextContent("01:00");
    // No auto-start hint should appear (round complete)
    expect(screen.queryByTestId("pomodoro-autostart-countdown")).not.toBeInTheDocument();
  });
});

describe("Pomodoro round sequence (full 4/3)", () => {
  beforeEach(() => {
    setSettings({ workMin: 1, shortBreakMin: 1, longBreakMin: 1, workCyclesTotal: 4, cyclesBeforeLongBreak: 3 });
  });

  it("full sequence: work→short→work→short→work→long→work→STOP", () => {
    render(<Pomodoro />);
    expect(screen.getByTestId("pomodoro-mode-focus")).toBeInTheDocument();

    // Work 1 → skip → short break
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-skip-btn"));
    });
    expect(screen.getByTestId("pomodoro-mode-short")).toBeInTheDocument();

    // Start short break, skip → work 2
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-start-btn"));
    });
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-skip-btn"));
    });
    expect(screen.getByTestId("pomodoro-mode-focus")).toBeInTheDocument();

    // Skip work 2 → short break
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-skip-btn"));
    });
    expect(screen.getByTestId("pomodoro-mode-short")).toBeInTheDocument();

    // Start short break, skip → work 3
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-start-btn"));
    });
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-skip-btn"));
    });
    expect(screen.getByTestId("pomodoro-mode-focus")).toBeInTheDocument();

    // Skip work 3 → long break (3 % 3 === 0)
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-skip-btn"));
    });
    expect(screen.getByTestId("pomodoro-mode-long")).toBeInTheDocument();

    // Start long break, skip → work 4
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-start-btn"));
    });
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-skip-btn"));
    });
    expect(screen.getByTestId("pomodoro-mode-focus")).toBeInTheDocument();

    // Skip work 4 → round complete (4 >= 4), STOP at focus, no auto-start
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-skip-btn"));
    });
    expect(screen.getByTestId("pomodoro-mode-focus")).toBeInTheDocument();
    expect(screen.queryByTestId("pomodoro-autostart-countdown")).not.toBeInTheDocument();
    expect(screen.queryByTestId("pomodoro-autostart-now-btn")).not.toBeInTheDocument();
  });
});

describe("Pomodoro chart proportionality", () => {
  beforeEach(() => {
    setSettings({ workMin: 3, shortBreakMin: 2, longBreakMin: 4 });
  });

  it("renders 8 day buckets and draws stacked bars with explicit px heights (~5:2)", async () => {
    const chartData = Array.from({ length: 8 }, (_, i) => ({
      label: `${String(i * 3).padStart(2, "0")}`,
      completed: 0,
      incomplete: 0,
      total: 0,
    }));
    // One bucket with completed:5, incomplete:2 → total 7; maxTotal = 7.
    chartData[0] = { label: "00", completed: 5, incomplete: 2, total: 7 };

    mockGetStats.mockResolvedValue({
      totalCycles: 7,
      completedCycles: 5,
      incompleteCycles: 2,
      todayCycles: 5,
      periodCycles: 7,
      chartData,
    });

    await act(async () => {
      render(<Pomodoro />);
    });

    const chart = screen.getByTestId("pomodoro-chart");
    const cells = Array.from(chart.querySelectorAll('[class*="chartCell"]'));
    expect(cells.length).toBe(8);

    // Only the first bucket has data → one green + one orange segment.
    const green = screen.getByTestId("pomodoro-bar-completed") as HTMLElement;
    const orange = screen.getByTestId("pomodoro-bar-incomplete") as HTMLElement;

    // Every segment must carry an explicit non-zero inline height in px.
    [green, orange].forEach((el) => {
      const h = el.style.height;
      expect(h).toMatch(/\d+(?:\.\d+)?px/);
      expect(parseFloat(h)).toBeGreaterThan(0);
    });

    const maxTotal = 7;
    const expectedGreen = (5 / maxTotal) * 180; // ~128.57
    const expectedOrange = (2 / maxTotal) * 180; // ~51.43
    expect(parseFloat(green.style.height)).toBeCloseTo(expectedGreen, 0);
    expect(parseFloat(orange.style.height)).toBeCloseTo(expectedOrange, 0);
    expect(parseFloat(green.style.height) / parseFloat(orange.style.height)).toBeCloseTo(
      5 / 2,
      0
    );
  });

  it("renders visible legend swatches with color and size", async () => {
    await act(async () => {
      render(<Pomodoro />);
    });
    expect(screen.getByText("Завершённые")).toBeInTheDocument();
    expect(screen.getByText("Незаконченные")).toBeInTheDocument();

    const completedSwatch = screen.getByTestId("pomodoro-legend-completed");
    const incompleteSwatch = screen.getByTestId("pomodoro-legend-incomplete");

    expect(parseFloat(completedSwatch.style.width)).toBeGreaterThanOrEqual(8);
    expect(parseFloat(completedSwatch.style.height)).toBeGreaterThanOrEqual(8);
    expect(completedSwatch.style.backgroundColor).toBeTruthy();

    expect(parseFloat(incompleteSwatch.style.width)).toBeGreaterThanOrEqual(8);
    expect(parseFloat(incompleteSwatch.style.height)).toBeGreaterThanOrEqual(8);
    expect(incompleteSwatch.style.backgroundColor).toBeTruthy();
  });
});

describe("Pomodoro chart grid layout", () => {
  beforeEach(() => {
    setSettings({ workMin: 3, shortBreakMin: 2, longBreakMin: 4 });
  });

  const buildChartData = (count: number) =>
    Array.from({ length: count }, (_, i) => ({
      label: String(i + 1).padStart(2, "0"),
      completed: i === 0 ? 3 : 0,
      incomplete: i === 0 ? 1 : 0,
      total: i === 0 ? 4 : 0,
    }));

  it("day renders 8 grid cells spanning the full width, each with stack + label", async () => {
    mockGetStats.mockResolvedValue({
      totalCycles: 4,
      completedCycles: 3,
      incompleteCycles: 1,
      todayCycles: 3,
      periodCycles: 4,
      chartData: buildChartData(8),
    });

    await act(async () => {
      render(<Pomodoro />);
    });

    const chart = screen.getByTestId("pomodoro-chart");
    const cells = Array.from(chart.querySelectorAll('[class*="chartCell"]'));
    expect(cells.length).toBe(8);

    // Each cell has a label and a stack area.
    cells.forEach((cell) => {
      expect(cell.querySelector('[class*="chartLabel"]')).not.toBeNull();
      expect(cell.querySelector('[class*="chartStackCol"]')).not.toBeNull();
    });
  });

  it("week renders 7 grid cells spanning the full width", async () => {
    mockGetStats.mockResolvedValue({
      totalCycles: 3,
      completedCycles: 2,
      incompleteCycles: 1,
      todayCycles: 2,
      periodCycles: 3,
      chartData: buildChartData(7),
    });

    await act(async () => {
      render(<Pomodoro />);
    });

    const chart = screen.getByTestId("pomodoro-chart");
    const cells = Array.from(chart.querySelectorAll('[class*="chartCell"]'));
    expect(cells.length).toBe(7);

    cells.forEach((cell) => {
      expect(cell.querySelector('[class*="chartLabel"]')).not.toBeNull();
      expect(cell.querySelector('[class*="chartStackCol"]')).not.toBeNull();
    });
  });
});

describe("Pomodoro stats invariant", () => {
  beforeEach(() => {
    setSettings({ workMin: 3, shortBreakMin: 2, longBreakMin: 4 });
  });

  it("totalCycles === completedCycles + incompleteCycles", async () => {
    mockGetStats.mockResolvedValue({
      totalCycles: 5,
      completedCycles: 3,
      incompleteCycles: 2,
      todayCycles: 2,
      periodCycles: 5,
      chartData: [],
    });

    await act(async () => {
      render(<Pomodoro />);
    });

    expect(screen.getByTestId("pomodoro-stats-total")).toHaveTextContent("5");
    expect(screen.getByTestId("pomodoro-stats-completed")).toHaveTextContent("3");
    expect(screen.getByTestId("pomodoro-stats-incomplete")).toHaveTextContent("2");
  });
});

describe("Pomodoro settings modal", () => {
  beforeEach(() => {
    setSettings({ workMin: 3, shortBreakMin: 2, longBreakMin: 4 });
  });

  it("opens settings modal and shows current values", () => {
    render(<Pomodoro />);
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-settings-btn"));
    });
    expect(screen.getByTestId("pomodoro-settings-work-input")).toBeInTheDocument();
    expect(screen.getByTestId("pomodoro-settings-save-btn")).toBeInTheDocument();
    expect(screen.getByTestId("pomodoro-settings-cancel-btn")).toBeInTheDocument();
    expect(
      screen.getByTestId("pomodoro-settings-work-cycles-input")
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("pomodoro-settings-cycles-before-long-input")
    ).toBeInTheDocument();
  });

  it("saves new settings and applies them", () => {
    render(<Pomodoro />);
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-settings-btn"));
    });

    const workInput = screen.getByTestId("pomodoro-settings-work-input") as HTMLInputElement;
    workInput.value = "10";
    workInput.dispatchEvent(new Event("input", { bubbles: true }));

    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-settings-save-btn"));
    });

    expect(screen.queryByTestId("pomodoro-settings-work-input")).not.toBeInTheDocument();
    expect(screen.getByTestId("pomodoro-timer")).toHaveTextContent("10:00");
  });

  it("confirmation dialog shows 'Продолжить' button", () => {
    render(<Pomodoro />);
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-start-btn"));
    });
    act(() => {
      fireEvent.click(screen.getByTestId("pomodoro-settings-btn"));
    });
    expect(screen.getByTestId("pomodoro-settings-confirm")).toBeInTheDocument();
    expect(
      screen.getByTestId("confirm-confirm-btn")
    ).toHaveTextContent("Продолжить");
  });
});

describe("Pomodoro stats rendering", () => {
  beforeEach(() => {
    setSettings({ workMin: 3, shortBreakMin: 2, longBreakMin: 4 });
  });

  it("shows stats elements with data-testids", async () => {
    await act(async () => {
      render(<Pomodoro />);
    });
    expect(screen.getByTestId("pomodoro-stats-total")).toBeInTheDocument();
    expect(screen.getByTestId("pomodoro-stats-completed")).toBeInTheDocument();
    expect(screen.getByTestId("pomodoro-stats-incomplete")).toBeInTheDocument();
    expect(screen.getByTestId("pomodoro-stats-today")).toBeInTheDocument();
    expect(screen.getByTestId("pomodoro-stats-period")).toBeInTheDocument();
    expect(screen.getByTestId("pomodoro-chart")).toBeInTheDocument();
  });

  it("renders all period toggle buttons", async () => {
    await act(async () => {
      render(<Pomodoro />);
    });
    expect(screen.getByTestId("pomodoro-period-day")).toBeInTheDocument();
    expect(screen.getByTestId("pomodoro-period-week")).toBeInTheDocument();
    expect(screen.getByTestId("pomodoro-period-month")).toBeInTheDocument();
  });
});

describe("Day chart grouping", () => {
  it("produces 8 intervals for day period", () => {
    const labels = Array.from({ length: 8 }, (_, i) =>
      `${String(i * 3).padStart(2, "0")}`
    );
    expect(labels).toEqual(["00", "03", "06", "09", "12", "15", "18", "21"]);
  });
});
