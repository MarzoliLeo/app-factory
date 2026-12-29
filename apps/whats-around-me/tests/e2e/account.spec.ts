import { expect, test } from "@playwright/test";

import { tapUntil } from "./tap-until";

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
  await tapUntil(page.getByRole("button", { name: "Account and language" }), page.getByRole("link", { name: "Account" }));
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
  await expect(page).toHaveURL(/\/$/);
  // The menu answers only once React has started.
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Account and language" }).click();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
});

test("a forgotten password is replaced through the emailed link, which then stops working", async ({ page }) => {
  const newPassword = "staple-battery-horse-2";
  await page.goto("/sign-in");
  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await expect(page.getByRole("heading", { name: "Forgot your password" })).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me the link" }).click();
  await expect(page.getByText(`If ${email} has an account`)).toBeVisible();

  await page.goto("/dev/mailbox");
  const link = page.locator("article", { hasText: "Choose a new password" }).getByRole("link", { name: /reset-password/ }).first();
  const resetLink = (await link.getAttribute("href")) ?? "";
  await link.click();
  await expect(page).toHaveURL(/\/reset-password\?token=/);
  // Reached through a redirect, with a full page load: wait until the page is interactive before typing.
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Password", { exact: true }).fill(newPassword);
  await page.getByRole("button", { name: "Save the new password" }).click();

  await expect(page).toHaveURL(/\/sign-in\?reset=done/);
  await expect(page.getByRole("status")).toHaveText("Password changed. Now sign in with the new one.");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(newPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/$/);

  // The same link a second time: refused.
  await page.goto(resetLink);
  await expect(page.getByRole("alert")).toContainText("This link no longer works");
});
