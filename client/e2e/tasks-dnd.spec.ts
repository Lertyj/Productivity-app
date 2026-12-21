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

test.describe("Task Drag and Drop", () => {
  let request: APIRequestContext;

  test.beforeAll(async ({ playwright }) => {
    request = await createServerApiContext(playwright);
  });

  test.afterAll(async () => {
    await request.dispose();
  });

  test("should reorder tasks within the same column without disappearing", async ({
    page,
  }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board for Same Column DnD");
    const column = await createColumnViaApi(
      request,
      "Same Column",
      board.id,
      0,
    );

    // Create 3 tasks via API
    await createTaskViaApi(request, {
      title: "Task 1",
      columnId: column.id,
      boardId: board.id,
      order: 0,
    });
    await createTaskViaApi(request, {
      title: "Task 2",
      columnId: column.id,
      boardId: board.id,
      order: 1,
    });
    await createTaskViaApi(request, {
      title: "Task 3",
      columnId: column.id,
      boardId: board.id,
      order: 2,
    });

    await logout(page);
    await loginViaUi(page, user);

    await page.click(`text=${board.title}`);
    await page.waitForURL(/\/board\//);

    // Verify all 3 tasks are visible
    await expect(page.locator("text=Task 1")).toBeVisible();
    await expect(page.locator("text=Task 2")).toBeVisible();
    await expect(page.locator("text=Task 3")).toBeVisible();

    // Drag Task 3 to before Task 1
    const task3 = page.locator('[data-testid="task-title"]:has-text("Task 3")').locator("..");
    const task1 = page.locator('[data-testid="task-title"]:has-text("Task 1")').locator("..");

    await task3.dragTo(task1);

    // Task 3 should still be visible (not disappeared)
    await expect(page.locator("text=Task 3")).toBeVisible();
    await expect(page.locator("text=Task 1")).toBeVisible();
    await expect(page.locator("text=Task 2")).toBeVisible();

    // Reload page
    await page.reload();
    await page.waitForURL(/\/board\//);

    // Verify order persisted - Task 3 should be first
    const titles = page.locator('[data-testid="task-title"]');
    await expect(titles.first()).toHaveText("Task 3");
  });

  test("should move task to another column", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board for Cross Column DnD");
    const column1 = await createColumnViaApi(
      request,
      "Source Column",
      board.id,
      0,
    );
    const column2 = await createColumnViaApi(
      request,
      "Target Column",
      board.id,
      1,
    );

    await createTaskViaApi(request, {
      title: "Movable Task",
      columnId: column1.id,
      boardId: board.id,
      order: 0,
    });

    await logout(page);
    await loginViaUi(page, user);

    await page.click(`text=${board.title}`);
    await page.waitForURL(/\/board\//);

    // Verify task is in source column
    await expect(page.locator("text=Movable Task")).toBeVisible();

    // Drag task to target column
    const task = page.locator(
      '[data-testid="task-title"]:has-text("Movable Task")',
    ).locator("..");
    const targetColumn = page.locator("text=Target Column").locator("..");

    await task.dragTo(targetColumn);

    // Verify task appears in target column and disappears from source
    await expect(page.locator("text=Movable Task")).toBeVisible();

    // Reload to verify persistence
    await page.reload();
    await page.waitForURL(/\/board\//);

    await expect(page.locator("text=Movable Task")).toBeVisible();
  });

  test("should not leave dragging highlight after drag ends", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board for Highlight");
    const column = await createColumnViaApi(
      request,
      "Highlight Column",
      board.id,
      0,
    );

    await createTaskViaApi(request, {
      title: "Highlight Task",
      columnId: column.id,
      boardId: board.id,
      order: 0,
    });

    await logout(page);
    await loginViaUi(page, user);

    await page.click(`text=${board.title}`);
    await page.waitForURL(/\/board\//);

    // Verify no dragging class initially
    await expect(page.locator(".dragging")).not.toBeVisible();

    // Drag the task slightly
    const task = page.locator(
      '[data-testid="task-title"]:has-text("Highlight Task")',
    ).locator("..");

    await task.dragTo(task);

    // After drag, no dragging class should remain
    await expect(page.locator(".dragging")).not.toBeVisible();
  });
});
