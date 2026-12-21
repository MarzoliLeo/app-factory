import { expect, type Page } from "@playwright/test";

/** Creates an account and confirms its email through the test mailbox: the page ends up signed in. */
export async function signUp(page: Page, email: string): Promise<void> {
  await page.goto("/sign-up");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("correct-horse-battery");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await page.goto("/dev/mailbox");
  await page.locator("article", { hasText: email }).getByRole("link", { name: /verify-email/ }).first().click();
  await expect(page).toHaveURL(/\/account\?welcome=1/);
}
