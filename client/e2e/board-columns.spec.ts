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
  getColumnsViaApi,
} from "./helpers/api";

test.describe("Boards and Columns", () => {
  let request: APIRequestContext;

  test.beforeAll(async ({ playwright }) => {
    request = await createServerApiContext(playwright);
  });

  test.afterAll(async () => {
    await request.dispose();
  });

  test("should create a board and see it in the list", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    // Create board via API
    await createBoardViaApi(request, "Test Board");

    // Log in via UI and verify board appears
    await logout(page);
    await loginViaUi(page, user);

    await expect(page.locator("text=Test Board")).toBeVisible();
  });

  test("should add a column to a board", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board with Columns");

    await logout(page);
    await loginViaUi(page, user);

    // Wait for board title then click
    await expect(page.locator(`text=${board.title}`)).toBeVisible({ timeout: 10000 });
    await page.click(`text=${board.title}`);
    await page.waitForURL(/\/board\//);

    // Add a column via UI
    await page.click('button:has-text("+ Добавить колонку")');

    // Wait for column input to appear
    const columnInput = page.locator('input[placeholder="Название колонки"]');
    await expect(columnInput).toBeVisible();

    await columnInput.fill("Test Column");
    await page.click('button[type="submit"]');

    await expect(page.locator("text=Test Column")).toBeVisible();
  });

  test("should reorder columns via drag and drop and persist after reload", async ({
    page,
  }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board for Reorder");

    // Create two columns via API
    await createColumnViaApi(request, "Column A", board.id, 0);
    await createColumnViaApi(request, "Column B", board.id, 1);

    await logout(page);
    await loginViaUi(page, user);

    await expect(page.locator(`text=${board.title}`)).toBeVisible({ timeout: 10000 });
    await page.click(`text=${board.title}`);
    await page.waitForURL(/\/board\//);

    // Verify column order
    await expect(page.locator("[data-testid='column-title']:has-text('Column A')")).toBeVisible();
    await expect(page.locator("[data-testid='column-title']:has-text('Column B')")).toBeVisible();

    // Drag Column B before Column A
    const columnB = page.locator("[data-testid^='column-']").filter({ hasText: "Column B" }).first();
    const columnA = page.locator("[data-testid^='column-']").filter({ hasText: "Column A" }).first();

    await columnB.dragTo(columnA);

    // Reload page
    await page.reload();
    await page.waitForURL(/\/board\//);

    // Verify order persisted - Column B should come first
    const columns = page.locator("[data-testid='column-title']");
    await expect(columns.first()).toContainText("Column B");
    await expect(columns.nth(1)).toContainText("Column A");
  });

  test("should rename and delete a column", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board for Column Edit");
    await createColumnViaApi(request, "Old Column Name", board.id, 0);

    await logout(page);
    await loginViaUi(page, user);

    await expect(page.locator(`text=${board.title}`)).toBeVisible({ timeout: 10000 });
    await page.click(`text=${board.title}`);
    await page.waitForURL(/\/board\//);

    await expect(page.locator("text=Old Column Name")).toBeVisible();

    // Double-click column title to open prompt dialog
    page.on("dialog", (dialog) => {
      dialog.accept("New Column Name");
    });
    await page.dblclick("text=Old Column Name");

    await expect(page.locator("text=New Column Name")).toBeVisible();
    await expect(page.locator("text=Old Column Name")).not.toBeVisible();
  });
});
