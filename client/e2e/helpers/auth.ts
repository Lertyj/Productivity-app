import { APIRequestContext, Page, expect } from "@playwright/test";

export interface TestUser {
  email: string;
  password: string;
}

export function generateTestUser(): TestUser {
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  return {
    email: `test_${suffix}@example.com`,
    password: "TestPass123!",
  };
}

/**
 * Create an API request context pointed at the backend server.
 */
export async function createServerApiContext(playwright: any): Promise<APIRequestContext> {
  return await playwright.request.newContext({
    baseURL: "http://localhost:4444",
  });
}

/**
 * Register a user via API and log them in via UI, returning the user credentials.
 * Sets the JWT cookie via API response for session persistence.
 */
export async function registerAndLoginViaApi(
  request: APIRequestContext,
  user: TestUser,
): Promise<void> {
  // Register via API
  const registerRes = await request.post("/auth/register", {
    data: { email: user.email, password: user.password },
  });
  if (!registerRes.ok()) {
    const body = await registerRes.text();
    throw new Error(`Registration failed: ${registerRes.status()} ${body}`);
  }

  // Login via API to get JWT cookie
  const loginRes = await request.post("/auth/login", {
    data: { email: user.email, password: user.password },
  });
  if (!loginRes.ok()) {
    const body = await loginRes.text();
    throw new Error(`Login failed: ${loginRes.status()} ${body}`);
  }
}

/**
 * Log in a user via UI form.
 */
export async function loginViaUi(page: Page, user: TestUser): Promise<void> {
  await page.goto("/login");
  await page.fill('input[id="login-email"]', user.email);
  await page.fill('input[id="login-password"]', user.password);
  await page.click('button:has-text("Log in")');
  await page.waitForURL("/");
}

/**
 * Register a user via UI form.
 */
export async function registerViaUi(page: Page, user: TestUser): Promise<void> {
  await page.goto("/registration");
  await page.fill('input[id="reg-email"]', user.email);
  await page.fill('input[id="reg-password"]', user.password);
  await page.click('button:has-text("Sign up with email")');
  await page.waitForURL("/login");
}

/**
 * Log out the current user.
 * Clears page cookies and navigates to home to trigger auth state change.
 */
export async function logout(page: Page): Promise<void> {
  await page.context().clearCookies();
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForURL("/");
}

/**
 * Create a board via API.
 */
export async function createBoardViaApi(
  request: APIRequestContext,
  title: string,
): Promise<{ id: string; title: string }> {
  const res = await request.post("/api/boards", {
    data: { title },
  });
  if (!res.ok()) {
    const body = await res.text();
    throw new Error(`Create board failed: ${res.status()} ${body}`);
  }
  const data = await res.json();
  return { id: data.data?._id || data.data?.id, title };
}

/**
 * Get user boards via API.
 */
export async function getBoardsViaApi(
  request: APIRequestContext,
): Promise<Array<{ id: string; title: string }>> {
  const res = await request.get("/api/boards");
  if (!res.ok()) {
    const body = await res.text();
    throw new Error(`Get boards failed: ${res.status()} ${body}`);
  }
  const data = await res.json();
  return data.data || data;
}
