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

test.describe("Task Card UI", () => {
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

  async function openTaskModal(page: any) {
    const addTaskBtn = page.locator('button').filter({ hasText: /\+ Добавить задачу/ }).first();
    await expect(addTaskBtn).toBeVisible();
    await addTaskBtn.click();
    await page.waitForSelector("[data-testid='modal-dialog']", { state: "visible", timeout: 10000 });
  }

  test("should show Edit and Delete buttons fully without truncation", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board for Buttons");
    const column = await createColumnViaApi(
      request,
      "Button Column",
      board.id,
      0,
    );

    await createTaskViaApi(request, {
      title: "Button Test Task",
      columnId: column.id,
      boardId: board.id,
      order: 0,
    });

    await logout(page);
    await loginViaUi(page, user);

    await openBoard(page, board.title);

    const taskCard = page.locator(
      '[data-testid="task-title"]:has-text("Button Test Task")',
    ).locator("..");

    await taskCard.hover();

    const editBtn = page.locator('[data-testid="task-edit-btn"]');
    await expect(editBtn).toBeVisible();

    const deleteBtn = page.locator('[data-testid="task-delete-btn"]');
    await expect(deleteBtn).toBeVisible();

    const editBox = await editBtn.boundingBox();
    const deleteBox = await deleteBtn.boundingBox();
    expect(editBox).toBeTruthy();
    expect(deleteBox).toBeTruthy();
    expect(editBox!.x + editBox!.width).toBeLessThanOrEqual(deleteBox!.x + 5);
  });

  test("should display compact card with minimal content", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board for Compact");
    const column = await createColumnViaApi(
      request,
      "Compact Column",
      board.id,
      0,
    );

    await createTaskViaApi(request, {
      title: "Compact Task",
      columnId: column.id,
      boardId: board.id,
      order: 0,
    });

    await logout(page);
    await loginViaUi(page, user);

    await openBoard(page, board.title);

    const taskCard = page.locator(
      '[data-testid="task-title"]:has-text("Compact Task")',
    ).locator("..");

    const box = await taskCard.boundingBox();
    expect(box?.height).toBeLessThan(150);

    await expect(page.locator('[data-testid="task-deadline"]')).not.toBeVisible();
    await expect(page.locator('[data-testid="task-description"]')).not.toBeVisible();
    await expect(page.locator('[data-testid="task-tags"]')).not.toBeVisible();
  });

  test("should display task with deadline, tags, and description", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board for Full Card");
    const column = await createColumnViaApi(
      request,
      "Full Column",
      board.id,
      0,
    );

    await createTaskViaApi(request, {
      title: "Full Card Task",
      columnId: column.id,
      boardId: board.id,
      order: 0,
      description: "Full description",
      deadline: "2027-06-15T10:00:00.000Z",
      tags: [{ title: "Bug", color: "#FF6B6B" }],
    });

    await logout(page);
    await loginViaUi(page, user);

    await openBoard(page, board.title);

    await expect(page.locator('[data-testid="task-title"]:has-text("Full Card Task")')).toBeVisible();
    await expect(page.locator('[data-testid="task-deadline"]')).toBeVisible();
    await expect(page.locator("text=Bug")).toBeVisible();
    await expect(page.locator('[data-testid="task-description"]')).toBeVisible();
  });

  test("should render correctly on narrow viewport (mobile)", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board for Mobile");
    const column = await createColumnViaApi(
      request,
      "Mobile Column",
      board.id,
      0,
    );

    await createTaskViaApi(request, {
      title: "Mobile Task",
      columnId: column.id,
      boardId: board.id,
      order: 0,
    });

    await logout(page);
    await loginViaUi(page, user);

    await page.setViewportSize({ width: 375, height: 812 });

    await openBoard(page, board.title);

    await expect(page.locator("text=Mobile Task")).toBeVisible();

    const hasHorizontalScroll = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(hasHorizontalScroll).toBeFalsy();

    // Open modal and verify it fits
    await page.click('[data-testid="task-edit-btn"]');
    await expect(page.locator('[data-testid="modal-title-input"]')).toBeVisible();

    const modalBox = await page.locator("[data-testid='modal-dialog']").boundingBox();
    expect(modalBox?.width).toBeLessThanOrEqual(375);
  });
});
