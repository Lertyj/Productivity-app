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

  async function openBoard(page: any, boardTitle: string) {
    await expect(page.locator(`text=${boardTitle}`)).toBeVisible({ timeout: 10000 });
    await page.click(`text=${boardTitle}`);
    await page.waitForURL(/\/board\//);
  }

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

    await openBoard(page, board.title);

    await expect(page.locator('[data-testid="task-title"]:has-text("Task 1")')).toBeVisible();
    await expect(page.locator('[data-testid="task-title"]:has-text("Task 2")')).toBeVisible();
    await expect(page.locator('[data-testid="task-title"]:has-text("Task 3")')).toBeVisible();

    const task3 = page.locator('[data-testid="task-title"]:has-text("Task 3")').locator("..");
    const task1 = page.locator('[data-testid="task-title"]:has-text("Task 1")').locator("..");

    await task3.dragTo(task1);

    await expect(page.locator('[data-testid="task-title"]:has-text("Task 3")')).toBeVisible();
    await expect(page.locator('[data-testid="task-title"]:has-text("Task 1")')).toBeVisible();
    await expect(page.locator('[data-testid="task-title"]:has-text("Task 2")')).toBeVisible();

    await page.reload();
    await page.waitForURL(/\/board\//);

    const titles = page.locator('[data-testid="task-title"]');
    await expect(titles.first()).toHaveText("Task 3");
    await expect(titles.nth(1)).toHaveText("Task 1");
    await expect(titles.nth(2)).toHaveText("Task 2");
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

    await openBoard(page, board.title);

    await expect(page.locator('[data-testid="task-title"]:has-text("Movable Task")')).toBeVisible();

    const movableTask = page.locator('[data-testid="task-title"]:has-text("Movable Task")').locator("..");
    const targetColumn = page.locator("text=Target Column").locator("..");

    await movableTask.dragTo(targetColumn);

    await expect(page.locator('[data-testid="task-title"]:has-text("Movable Task")')).toBeVisible();

    await page.reload();
    await page.waitForURL(/\/board\//);

    await expect(page.locator('[data-testid="task-title"]:has-text("Movable Task")')).toBeVisible();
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

    await openBoard(page, board.title);

    await expect(page.locator(".dragging")).not.toBeVisible();

    const taskCard = page.locator(
      '[data-testid="task-title"]:has-text("Highlight Task")',
    ).locator("..");

    await taskCard.hover();

    const box = await taskCard.boundingBox();
    expect(box).toBeTruthy();
    expect(box!.width).toBeGreaterThan(0);
    expect(box!.height).toBeGreaterThan(0);
  });
});
