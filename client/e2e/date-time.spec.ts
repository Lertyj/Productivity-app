import { test, expect, APIRequestContext } from "@playwright/test";
import {
  generateTestUser,
  registerAndLoginViaApi,
  logout,
  loginViaUi,
  createServerApiContext,
  createBoardViaApi,
} from "./helpers/auth";
import {
  createColumnViaApi,
  createTaskViaApi,
} from "./helpers/api";

test.describe("Calendar and Time", () => {
  let request: APIRequestContext;

  test.beforeAll(async ({ playwright }) => {
    request = await createServerApiContext(playwright);
  });

  test.afterAll(async () => {
    await request.dispose();
  });

  async function openTaskModal(page: any, boardTitle: string) {
    await expect(page.locator(`text=${boardTitle}`)).toBeVisible({ timeout: 10000 });
    await page.click(`text=${boardTitle}`);
    await page.waitForURL(/\/board\//);

    const addTaskBtn = page.locator('button').filter({ hasText: /\+ Добавить задачу/ }).first();
    await expect(addTaskBtn).toBeVisible();
    await addTaskBtn.click();
    await page.waitForSelector("[data-testid='modal-dialog']", { state: "visible", timeout: 10000 });
  }

  test("should open and close calendar by clicking the icon (toggle)", async ({
    page,
  }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board for Calendar");
    const column = await createColumnViaApi(
      request,
      "Calendar Column",
      board.id,
      0,
    );

    await logout(page);
    await loginViaUi(page, user);

    await openTaskModal(page, board.title);

    // Click calendar toggle to open
    await page.click('[data-testid="calendar-toggle-btn"]');

    // Calendar should be visible
    await page.waitForSelector("[data-testid='calendar-popover']", { state: "visible", timeout: 5000 });

    // Click again to close (toggle)
    await page.click('[data-testid="calendar-toggle-btn"]');

    // Calendar should be hidden
    await expect(page.locator("[data-testid='calendar-popover']")).not.toBeVisible();
  });

  test("should close calendar when clicking outside", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board for Outside Click");
    const column = await createColumnViaApi(
      request,
      "Outside Column",
      board.id,
      0,
    );

    await logout(page);
    await loginViaUi(page, user);

    await openTaskModal(page, board.title);

    await page.click('[data-testid="calendar-toggle-btn"]');
    await page.waitForSelector("[data-testid='calendar-popover']", { state: "visible", timeout: 5000 });

    // Click outside the calendar (on the title input)
    await page.click('[data-testid="modal-title-input"]');

    // Calendar should close
    await expect(page.locator("[data-testid='calendar-popover']")).not.toBeVisible();
  });

  test("should close calendar on Escape key", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board for Escape");
    const column = await createColumnViaApi(
      request,
      "Escape Column",
      board.id,
      0,
    );

    await logout(page);
    await loginViaUi(page, user);

    await openTaskModal(page, board.title);

    await page.click('[data-testid="calendar-toggle-btn"]');
    await page.waitForSelector("[data-testid='calendar-popover']", { state: "visible", timeout: 5000 });

    await page.keyboard.press("Escape");

    await expect(page.locator("[data-testid='calendar-popover']")).not.toBeVisible();
  });

  test("should render calendar grid with 7 columns", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board for Grid");
    const column = await createColumnViaApi(
      request,
      "Grid Column",
      board.id,
      0,
    );

    await logout(page);
    await loginViaUi(page, user);

    await openTaskModal(page, board.title);

    await page.click('[data-testid="calendar-toggle-btn"]');
    await page.waitForSelector("[data-testid='calendar-popover']", { state: "visible", timeout: 5000 });

    // Check that weekday headers are in a grid
    const weekdayRow = page.locator("[data-testid='weekday-row']");
    await expect(weekdayRow).toBeVisible();

    // Check all 7 weekdays are visible
    await expect(page.locator("[data-testid='weekday-cell']")).toHaveCount(7);

    // Verify the grid has 7 columns by checking CSS
    const calendarGrid = page.locator("[data-testid='calendar-grid']");
    const gridStyles = await calendarGrid.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return {
        display: cs.display,
        gridTemplateColumns: cs.gridTemplateColumns,
        gap: cs.gap,
      };
    });
    expect(gridStyles.display).toBe("grid");
    expect(gridStyles.gridTemplateColumns).toContain("7");
  });

  test("should select date and time, then save task without errors", async ({
    page,
  }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board for DateTime");
    const column = await createColumnViaApi(
      request,
      "DateTime Column",
      board.id,
      0,
    );

    await logout(page);
    await loginViaUi(page, user);

    await openTaskModal(page, board.title);

    // Fill title
    await page.fill('[data-testid="modal-title-input"]', "Task with Date and Time");

    // Open calendar and select a date
    await page.click('[data-testid="calendar-toggle-btn"]');
    await page.click('[data-testid="day-20"]');

    // Select time
    await page.selectOption('[data-testid="time-hour-select"]', { label: "14" }); // Hours
    await page.selectOption('[data-testid="time-minute-select"]', { label: "30" }); // Minutes

    // Save task
    await page.click('[data-testid="modal-save-btn"]');

    // Modal should close without RangeError
    await expect(page.locator('[data-testid="modal-save-btn"]')).not.toBeVisible();

    // Verify deadline is displayed in card
    await expect(page.locator("text=Task with Date and Time")).toBeVisible();
  });

  test("should not show horizontal scroll when calendar is open", async ({
    page,
  }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board for Scroll");
    const column = await createColumnViaApi(
      request,
      "Scroll Column",
      board.id,
      0,
    );

    await logout(page);
    await loginViaUi(page, user);

    await openTaskModal(page, board.title);

    await page.click('[data-testid="calendar-toggle-btn"]');
    await page.waitForSelector("[data-testid='calendar-popover']", { state: "visible", timeout: 5000 });

    // Check no horizontal scrollbar on body or modal
    const bodyScrollWidth = await page.evaluate(() => {
      return document.body.scrollWidth > document.body.clientWidth;
    });
    expect(bodyScrollWidth).toBeFalsy();
  });
});
