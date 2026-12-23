import { test, expect, APIRequestContext } from "@playwright/test";
import {
  generateTestUser,
  registerAndLoginViaApi,
  logout,
  loginViaUi,
  createServerApiContext,
} from "./helpers/auth";

test.describe("Pomodoro", () => {
  let request: APIRequestContext;

  test.beforeAll(async ({ playwright }) => {
    request = await createServerApiContext(playwright);
  });

  test.afterAll(async () => {
    await request.dispose();
  });

  test("first visit shows onboarding with 5 fields, then timer starts", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);
    await logout(page);
    await loginViaUi(page, user);

    await page.goto("/pomodoro");

    // Onboarding should show all 5 fields
    await expect(page.locator('[data-testid="pomodoro-work-input"]')).toBeVisible();
    await expect(page.locator('[data-testid="pomodoro-short-input"]')).toBeVisible();
    await expect(page.locator('[data-testid="pomodoro-long-input"]')).toBeVisible();
    await expect(
      page.locator('[data-testid="pomodoro-work-cycles-input"]')
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="pomodoro-cycles-before-long-input"]')
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="pomodoro-onboarding-start-btn"]')
    ).toBeVisible();

    // Fill durations: 1 min work, 1 min short, 1 min long, 4 cycles, 2 before long
    await page.fill('[data-testid="pomodoro-work-input"]', "1");
    await page.fill('[data-testid="pomodoro-short-input"]', "1");
    await page.fill('[data-testid="pomodoro-long-input"]', "1");
    await page.fill('[data-testid="pomodoro-work-cycles-input"]', "4");
    await page.fill('[data-testid="pomodoro-cycles-before-long-input"]', "2");

    await page.click('[data-testid="pomodoro-onboarding-start-btn"]');

    // Timer should show 01:00
    await expect(page.locator('[data-testid="pomodoro-timer"]')).toHaveText("01:00");
    await expect(page.locator('[data-testid="pomodoro-mode-focus"]')).toBeVisible();
  });

  test("timer start, pause, reset, mode indicators not clickable", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);
    await logout(page);
    await loginViaUi(page, user);

    await page.goto("/pomodoro");
    await page.fill('[data-testid="pomodoro-work-input"]', "1");
    await page.fill('[data-testid="pomodoro-short-input"]', "1");
    await page.fill('[data-testid="pomodoro-long-input"]', "1");
    await page.fill('[data-testid="pomodoro-work-cycles-input"]', "4");
    await page.fill('[data-testid="pomodoro-cycles-before-long-input"]', "2");
    await page.click('[data-testid="pomodoro-onboarding-start-btn"]');

    await expect(page.locator('[data-testid="pomodoro-timer"]')).toHaveText("01:00");

    // Start
    await page.click('[data-testid="pomodoro-start-btn"]');
    await expect(
      page.locator('[data-testid="pomodoro-pause-btn"]')
    ).toBeVisible();

    // Pause
    await page.click('[data-testid="pomodoro-pause-btn"]');
    await expect(
      page.locator('[data-testid="pomodoro-start-btn"]')
    ).toBeVisible();

    // Reset → back to 01:00 work
    await page.click('[data-testid="pomodoro-reset-btn"]');
    await expect(page.locator('[data-testid="pomodoro-timer"]')).toHaveText(
      "01:00"
    );

    // Mode indicators are spans, not buttons — clicking them should NOT change timer
    await page.click('[data-testid="pomodoro-mode-short"]');
    await expect(page.locator('[data-testid="pomodoro-timer"]')).toHaveText(
      "01:00"
    );

    await page.click('[data-testid="pomodoro-mode-long"]');
    await expect(page.locator('[data-testid="pomodoro-timer"]')).toHaveText(
      "01:00"
    );

    await page.click('[data-testid="pomodoro-mode-focus"]');
    await expect(page.locator('[data-testid="pomodoro-timer"]')).toHaveText(
      "01:00"
    );
  });

  test("period switching updates chart labels (day shows 8 intervals)", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);
    await logout(page);
    await loginViaUi(page, user);

    await page.goto("/pomodoro");
    await page.fill('[data-testid="pomodoro-work-input"]', "1");
    await page.fill('[data-testid="pomodoro-short-input"]', "1");
    await page.fill('[data-testid="pomodoro-long-input"]', "1");
    await page.fill('[data-testid="pomodoro-work-cycles-input"]', "4");
    await page.fill('[data-testid="pomodoro-cycles-before-long-input"]', "2");
    await page.click('[data-testid="pomodoro-onboarding-start-btn"]');

    // Seed a completed round "now" so the chart has data to display.
    const now = new Date();
    await request.post("/api/pomodoro/sessions", {
      data: {
        durationMinutes: 25,
        completedAt: now.toISOString(),
        mode: "focus",
        kind: "round",
        status: "completed",
      },
    });

    await expect(page.locator('[data-testid="pomodoro-period-day"]')).toBeVisible();
    await expect(page.locator('[data-testid="pomodoro-period-week"]')).toBeVisible();
    await expect(page.locator('[data-testid="pomodoro-period-month"]')).toBeVisible();
    await expect(page.locator('[data-testid="pomodoro-chart"]')).toBeVisible();

    // Click "День" to trigger stats re-fetch with the seeded session.
    await page.click('[data-testid="pomodoro-period-day"]');
    await expect(page.locator('[data-testid="pomodoro-chart"]')).toBeVisible();

    // Legend text and visible colour swatches.
    await expect(page.getByText("Завершённые")).toBeVisible();
    await expect(page.getByText("Незаконченные")).toBeVisible();
    const completedSwatch = page.locator('[data-testid="pomodoro-legend-completed"]');
    const incompleteSwatch = page.locator('[data-testid="pomodoro-legend-incomplete"]');
    for (const swatch of [completedSwatch, incompleteSwatch]) {
      await expect(swatch).toBeVisible();
      const box = await swatch.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(8);
      expect(box!.height).toBeGreaterThanOrEqual(8);
      const bg = await swatch.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(bg).not.toBe("");
      expect(bg).not.toMatch(/rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*\)/);
    }

    // Day: periodCycles must reflect the seeded session and columns are
    // stretched evenly across the chart width (first at left edge, last at right edge).
    await expect(page.locator('[data-testid="pomodoro-stats-period"]')).toHaveText("1");
    const chart = page.locator('[data-testid="pomodoro-chart"]');
    const chartBox = await chart.boundingBox();
    expect(chartBox).not.toBeNull();
    const columns = chart.locator('[class*="chartCell"]');
    const count = await columns.count();
    expect(count).toBeGreaterThan(0);
    let anySegmentVisible = false;
    for (let i = 0; i < count; i++) {
      const cellBox = await columns.nth(i).boundingBox();
      if (cellBox && cellBox.width > 0 && cellBox.height > 0) {
        const segments = columns.nth(i).locator('[class*="chartBar"]');
        const segCount = await segments.count();
        for (let j = 0; j < segCount; j++) {
          const sb = await segments.nth(j).boundingBox();
          if (sb && sb.width > 0 && sb.height > 0) {
            anySegmentVisible = true;
            break;
          }
        }
        if (anySegmentVisible) break;
      }
    }
    expect(anySegmentVisible).toBeTruthy();

    // Columns/underpinning labels are distributed evenly across full width.
    const firstBox = await columns.nth(0).boundingBox();
    const lastBox = await columns.nth(count - 1).boundingBox();
    expect(firstBox).not.toBeNull();
    expect(lastBox).not.toBeNull();
    expect(firstBox!.x).toBeLessThanOrEqual(chartBox!.x + 4);
    expect(lastBox!.x + lastBox!.width).toBeGreaterThanOrEqual(
      chartBox!.x + chartBox!.width - 4
    );

    // Regression: switching to "Неделя" must NOT show 0 when today has sessions.
    await page.click('[data-testid="pomodoro-period-week"]');
    await expect(page.locator('[data-testid="pomodoro-chart"]')).toBeVisible();
    await expect(page.locator('[data-testid="pomodoro-stats-period"]')).toHaveText("1");

    await page.click('[data-testid="pomodoro-period-month"]');
    await expect(page.locator('[data-testid="pomodoro-chart"]')).toBeVisible();
  });

  test("full round sequence stops at end of round (no auto-start)", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);
    await logout(page);
    await loginViaUi(page, user);

    await page.goto("/pomodoro");
    await page.fill('[data-testid="pomodoro-work-input"]', "1");
    await page.fill('[data-testid="pomodoro-short-input"]', "1");
    await page.fill('[data-testid="pomodoro-long-input"]', "1");
    await page.fill('[data-testid="pomodoro-work-cycles-input"]', "2");
    await page.fill('[data-testid="pomodoro-cycles-before-long-input"]', "2");
    await page.click('[data-testid="pomodoro-onboarding-start-btn"]');

    await expect(page.locator('[data-testid="pomodoro-timer"]')).toHaveText("01:00");
    await expect(page.locator('[data-testid="pomodoro-mode-focus"]')).toBeVisible();

    // Skip work 1 → short break
    await page.click('[data-testid="pomodoro-skip-btn"]');
    await expect(page.locator('[data-testid="pomodoro-mode-short"]')).toBeVisible();

    // Start short break, skip → work 2
    await page.click('[data-testid="pomodoro-start-btn"]');
    await page.click('[data-testid="pomodoro-skip-btn"]');
    await expect(page.locator('[data-testid="pomodoro-mode-focus"]')).toBeVisible();

    // Skip work 2 → round complete (workCyclesTotal=2), STOP
    await page.click('[data-testid="pomodoro-skip-btn"]');
    await expect(page.locator('[data-testid="pomodoro-mode-focus"]')).toBeVisible();
    await expect(page.locator('[data-testid="pomodoro-timer"]')).toHaveText("01:00");

    // No auto-start hint (round complete)
    await expect(page.locator('[data-testid="pomodoro-autostart-countdown"]')).not.toBeVisible();
    await expect(page.locator('[data-testid="pomodoro-autostart-now-btn"]')).not.toBeVisible();
  });

  test("1 полный круг = 1 завершённый цикл (круг), а не 4 рабочих интервала", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);
    await logout(page);
    await loginViaUi(page, user);

    await page.goto("/pomodoro");
    await page.fill('[data-testid="pomodoro-work-input"]', "1");
    await page.fill('[data-testid="pomodoro-short-input"]', "1");
    await page.fill('[data-testid="pomodoro-long-input"]', "1");
    await page.fill('[data-testid="pomodoro-work-cycles-input"]', "2");
    await page.fill('[data-testid="pomodoro-cycles-before-long-input"]', "2");
    await page.click('[data-testid="pomodoro-onboarding-start-btn"]');

    await expect(page.locator('[data-testid="pomodoro-timer"]')).toHaveText("01:00");
    await expect(page.locator('[data-testid="pomodoro-mode-focus"]')).toBeVisible();

    // Skip work 1 → short break
    await page.click('[data-testid="pomodoro-skip-btn"]');
    await expect(page.locator('[data-testid="pomodoro-mode-short"]')).toBeVisible();

    // Start short break, skip → work 2
    await page.click('[data-testid="pomodoro-start-btn"]');
    await page.click('[data-testid="pomodoro-skip-btn"]');
    await expect(page.locator('[data-testid="pomodoro-mode-focus"]')).toBeVisible();

    // Skip work 2 → round complete (workCyclesTotal=2), STOP
    await page.click('[data-testid="pomodoro-skip-btn"]');
    await expect(page.locator('[data-testid="pomodoro-mode-focus"]')).toBeVisible();
    await expect(page.locator('[data-testid="pomodoro-timer"]')).toHaveText("01:00");

    // 1 полный круг = ровно 1 завершённый цикл
    await expect(page.locator('[data-testid="pomodoro-stats-total"]')).toHaveText("1");
    await expect(page.locator('[data-testid="pomodoro-stats-completed"]')).toHaveText("1");
    await expect(page.locator('[data-testid="pomodoro-stats-incomplete"]')).toHaveText("0");
  });

  test("сброс посреди круга = 1 незавершённый цикл, затем новый круг с Работы 1", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);
    await logout(page);
    await loginViaUi(page, user);

    await page.goto("/pomodoro");
    await page.fill('[data-testid="pomodoro-work-input"]', "1");
    await page.fill('[data-testid="pomodoro-short-input"]', "1");
    await page.fill('[data-testid="pomodoro-long-input"]', "1");
    await page.fill('[data-testid="pomodoro-work-cycles-input"]', "4");
    await page.fill('[data-testid="pomodoro-cycles-before-long-input"]', "2");
    await page.click('[data-testid="pomodoro-onboarding-start-btn"]');

    // Старт чтобы был прогресс, затем перезапуск посреди круга
    await page.click('[data-testid="pomodoro-start-btn"]');
    await expect(page.locator('[data-testid="pomodoro-pause-btn"]')).toBeVisible();
    await page.click('[data-testid="pomodoro-reset-btn"]');

    // 1 незавершённый круг, новый круг начинается с Работы
    await expect(page.locator('[data-testid="pomodoro-stats-total"]')).toHaveText("1");
    await expect(page.locator('[data-testid="pomodoro-stats-incomplete"]')).toHaveText("1");
    await expect(page.locator('[data-testid="pomodoro-mode-focus"]')).toBeVisible();
    await expect(page.locator('[data-testid="pomodoro-timer"]')).toHaveText("01:00");
  });

  test("сброс на старте (без прогресса) не создаёт незавершённый цикл", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);
    await logout(page);
    await loginViaUi(page, user);

    await page.goto("/pomodoro");
    await page.fill('[data-testid="pomodoro-work-input"]', "1");
    await page.fill('[data-testid="pomodoro-short-input"]', "1");
    await page.fill('[data-testid="pomodoro-long-input"]', "1");
    await page.fill('[data-testid="pomodoro-work-cycles-input"]', "4");
    await page.fill('[data-testid="pomodoro-cycles-before-long-input"]', "2");
    await page.click('[data-testid="pomodoro-onboarding-start-btn"]');

    // Перезапуск без старта таймера — прогресса нет, aborted не должен прибавиться
    await page.click('[data-testid="pomodoro-reset-btn"]');
    await expect(page.locator('[data-testid="pomodoro-timer"]')).toHaveText("01:00");
    await expect(page.locator('[data-testid="pomodoro-stats-total"]')).toHaveText("0");
    await expect(page.locator('[data-testid="pomodoro-stats-incomplete"]')).toHaveText("0");
  });

  test("settings modal opens, saves, and applies new durations", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);
    await logout(page);
    await loginViaUi(page, user);

    await page.goto("/pomodoro");
    await page.fill('[data-testid="pomodoro-work-input"]', "5");
    await page.fill('[data-testid="pomodoro-short-input"]', "5");
    await page.fill('[data-testid="pomodoro-long-input"]', "5");
    await page.fill('[data-testid="pomodoro-work-cycles-input"]', "4");
    await page.fill('[data-testid="pomodoro-cycles-before-long-input"]', "2");
    await page.click('[data-testid="pomodoro-onboarding-start-btn"]');

    await expect(page.locator('[data-testid="pomodoro-timer"]')).toHaveText("05:00");

    // Open settings modal
    await page.click('[data-testid="pomodoro-settings-btn"]');

    // Change work duration to 10 min
    await page.fill('[data-testid="pomodoro-settings-work-input"]', "10");
    await page.click('[data-testid="pomodoro-settings-save-btn"]');

    // Modal should close and timer should update to 10:00
    await expect(page.locator('[data-testid="pomodoro-timer"]')).toHaveText("10:00");
  });

  test("reset logs aborted session and stats show incomplete cycles", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);
    await logout(page);
    await loginViaUi(page, user);

    await page.goto("/pomodoro");
    await page.fill('[data-testid="pomodoro-work-input"]', "1");
    await page.fill('[data-testid="pomodoro-short-input"]', "1");
    await page.fill('[data-testid="pomodoro-long-input"]', "1");
    await page.fill('[data-testid="pomodoro-work-cycles-input"]', "4");
    await page.fill('[data-testid="pomodoro-cycles-before-long-input"]', "2");
    await page.click('[data-testid="pomodoro-onboarding-start-btn"]');

    // Start timer so there's progress
    await page.click('[data-testid="pomodoro-start-btn"]');
    await expect(
      page.locator('[data-testid="pomodoro-pause-btn"]')
    ).toBeVisible();

    // Reset while running → should log aborted session
    await page.click('[data-testid="pomodoro-reset-btn"]');
    await expect(page.locator('[data-testid="pomodoro-timer"]')).toHaveText(
      "01:00"
    );
    await expect(page.locator('[data-testid="pomodoro-mode-focus"]')).toBeVisible();

    // Stats should reflect the aborted session (may take a moment to load)
    await expect(page.locator('[data-testid="pomodoro-stats-total"]')).toHaveText(
      "1"
    );
    await expect(
      page.locator('[data-testid="pomodoro-stats-incomplete"]')
    ).toHaveText("1");
  });

  test("creating a session via API updates statistics", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    // Create a completed round via API
    const now = new Date();
    await request.post("/api/pomodoro/sessions", {
      data: {
        durationMinutes: 25,
        completedAt: now.toISOString(),
        mode: "focus",
        kind: "round",
        status: "completed",
      },
    });

    await logout(page);
    await loginViaUi(page, user);

    // Skip onboarding with defaults
    await page.goto("/pomodoro");
    await page.fill('[data-testid="pomodoro-work-input"]', "25");
    await page.fill('[data-testid="pomodoro-short-input"]', "5");
    await page.fill('[data-testid="pomodoro-long-input"]', "15");
    await page.fill('[data-testid="pomodoro-work-cycles-input"]', "4");
    await page.fill('[data-testid="pomodoro-cycles-before-long-input"]', "4");
    await page.click('[data-testid="pomodoro-onboarding-start-btn"]');

    // Stats should reflect the created session
    await expect(page.locator('[data-testid="pomodoro-stats-total"]')).toHaveText(
      "1"
    );
    await expect(
      page.locator('[data-testid="pomodoro-stats-completed"]')
    ).toHaveText("1");
    await expect(page.locator('[data-testid="pomodoro-stats-today"]')).toHaveText(
      "1"
    );
  });
});
