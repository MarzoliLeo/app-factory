import { expect, test } from "@playwright/test";

// The test database starts empty at every run (see playwright.config.ts), so a fixed address is enough.
const email = "visitor@example.com";
const password = "correct-horse-battery";

test.describe.configure({ mode: "serial" });

test("a visitor signs up, confirms the email and is signed in", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();

  // Locally emails land in the test mailbox instead of being sent.
  await page.goto("/dev/mailbox");
  await page.locator("article", { hasText: email }).getByRole("link", { name: /verify-email/ }).first().click();

  await expect(page).toHaveURL(/\/account\?welcome=1/);
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByRole("link", { name: "Account" })).toBeVisible();
});

test("the account page is closed to anonymous visitors", async ({ page }) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/\/sign-in\?redirectTo=%2Faccount/);
});

test("a wrong password is refused without saying which part is wrong", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("not-the-right-one");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert")).toHaveText("Wrong email or password.");
});

test("signing in brings the visitor back, and signing out closes the session", async ({ page }) => {
  await page.goto("/sign-in?redirectTo=%2Faccount");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/account$/);

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
});
