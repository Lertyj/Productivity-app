import { test, expect, APIRequestContext } from "@playwright/test";
import {
  generateTestUser,
  registerAndLoginViaApi,
  loginViaUi,
  registerViaUi,
  logout,
  createServerApiContext,
} from "./helpers/auth";

test.describe("Authentication", () => {
  let request: APIRequestContext;

  test.beforeAll(async ({ playwright }) => {
    request = await createServerApiContext(playwright);
  });

  test.afterAll(async () => {
    await request.dispose();
  });

  test("should register a new user via API", async () => {
    const user = generateTestUser();
    const res = await request.post("/auth/register", {
      data: { email: user.email, password: user.password },
    });
    expect(res.ok()).toBeTruthy();
  });

  test("should log in via UI and access home page", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);
    await loginViaUi(page, user);
    await expect(page).toHaveURL("/");
    await expect(page.locator("text=My boards")).toBeVisible();
  });

  test("should log out and redirect to home", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);
    await loginViaUi(page, user);
    await expect(page).toHaveURL("/");

    await logout(page);
    // Wait for the Start page to render after auth state clears
    await expect(page.locator("text=Let's start")).toBeVisible();
  });

  test("should reject login with wrong password", async ({ page }) => {
    const user = generateTestUser();
    await registerAndLoginViaApi(request, user);

    await page.goto("/login");
    await page.fill('input[id="login-email"]', user.email);
    await page.fill('input[id="login-password"]', "WrongPassword123!");
    await page.click('button:has-text("Log in")');

    await expect(page).toHaveURL("/login");
    await expect(
      page.locator("text=Incorrect email or password")
    ).toBeVisible();
  });

  test("should show required attribute on email field", async ({ page }) => {
    await page.goto("/registration");
    const emailInput = page.locator('input[id="reg-email"]');
    await expect(emailInput).toHaveAttribute("required", "");
  });
});
