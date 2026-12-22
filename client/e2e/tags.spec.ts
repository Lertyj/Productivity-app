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

test.describe("Tags", () => {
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

  test("should add a tag with color and see it in the card", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board for Tags");
    const column = await createColumnViaApi(
      request,
      "Tags Column",
      board.id,
      0,
    );

    await logout(page);
    await loginViaUi(page, user);

    await openTaskModal(page, board.title);

    // Fill title
    await page.fill('[data-testid="modal-title-input"]', "Task with Tags");

    // Add a tag - this opens TagEditor automatically
    await page.click('button:has-text("+ Добавить тег")');

    // Wait for TagEditor to open (it opens automatically after adding tag)
    await expect(page.locator("[data-testid='tag-editor-dialog']")).toBeVisible();

    // Change tag name in the editor input
    const tagInput = page.locator('[data-testid="tag-editor-title-input"]');
    await tagInput.fill("Urgent");

    // Select a color from palette (red)
    await page.click('[data-testid="color-swatch-#FF6B6B"]');

    // Save tag
    await page.click('button:has-text("Сохранить")');

    // Save task
    await page.click('[data-testid="modal-save-btn"]');

    // Verify tag appears in card
    await expect(page.locator('[data-testid="tag-badge"]:has-text("Urgent")')).toBeVisible();
  });

  test("should edit a tag name and color", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board for Tag Edit");
    const column = await createColumnViaApi(
      request,
      "Tag Edit Column",
      board.id,
      0,
    );

    await createTaskViaApi(request, {
      title: "Task with Editable Tag",
      columnId: column.id,
      boardId: board.id,
      order: 0,
      tags: [{ title: "Original Tag", color: "#FFD93D" }],
    });

    await logout(page);
    await loginViaUi(page, user);

    await openTaskModal(page, board.title);

    // Add a new tag to edit (TagEditor opens automatically)
    await page.click('button:has-text("+ Добавить тег")');
    await expect(page.locator("[data-testid='tag-editor-dialog']")).toBeVisible();

    // Change tag name
    const tagInput = page.locator('[data-testid="tag-editor-title-input"]');
    await tagInput.fill("Updated Tag");

    // Change color to blue
    await page.click('[data-testid="color-swatch-#4A90E2"]');

    // Save tag
    await page.click('button:has-text("Сохранить")');

    // Save task
    await page.click('[data-testid="modal-save-btn"]');

    // Verify updated tag appears in card
    await expect(page.locator('[data-testid="tag-badge"]:has-text("Updated Tag")')).toBeVisible();
  });

  test("should delete a tag", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    const board = await createBoardViaApi(request, "Board for Tag Delete");
    const column = await createColumnViaApi(
      request,
      "Tag Delete Column",
      board.id,
      0,
    );

    await createTaskViaApi(request, {
      title: "Task with Tag to Delete",
      columnId: column.id,
      boardId: board.id,
      order: 0,
      tags: [{ title: "To Remove", color: "#FF6B6B" }],
    });

    await logout(page);
    await loginViaUi(page, user);

    await openTaskModal(page, board.title);

    // Close the add-task modal, then open the existing task's edit modal
    await page.click('[data-testid="modal-cancel-btn"]');
    await page.click('[data-testid="task-edit-btn"]');

    // Verify tag is displayed in the modal
    await expect(
      page.locator('[data-testid="modal-dialog"]').locator('[data-testid="tag-badge"]:has-text("To Remove")')
    ).toBeVisible();

    // Click on tag badge to open TagEditor
    await page
      .locator('[data-testid="modal-dialog"]')
      .locator('[data-testid="tag-badge"]:has-text("To Remove")')
      .click();
    await expect(page.locator("[data-testid='tag-editor-dialog']")).toBeVisible();

    // Click delete in TagEditor
    await page.click('button:has-text("Удалить")');

    // Save task
    await page.click('[data-testid="modal-save-btn"]');

    // Verify tag is gone
    await expect(page.locator('[data-testid="tag-badge"]:has-text("To Remove")')).not.toBeVisible();
  });
});
