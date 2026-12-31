import { expect, test, type Page } from "@playwright/test";

import { signUp } from "./sign-up";
import { totp } from "./totp";

const email = "two-step@example.com";
const password = "correct-horse-battery";

test.describe.configure({ mode: "serial" });

// Sign-in allows 5 attempts a minute and the code checks 3 every 10 seconds from one address: each test comes from its
// own address (Cloudflare's header), so neither the other tests nor the previous one use up its attempts.
let address = 0;
test.beforeEach(async ({ page }) => {
  address += 1;
  await page.setExtraHTTPHeaders({ "cf-connecting-ip": `203.0.113.${address}` });
});

let key = "";
let backupCodes: string[] = [];

async function signInWithPassword(page: Page) {
  await page.goto("/sign-in?redirectTo=%2Fsaved");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/two-factor\?redirectTo=%2Fsaved/);
}

async function signOut(page: Page) {
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
}

test("a person turns on two-step verification with the password, the QR code and a first code", async ({ page }) => {
  await signUp(page, email);
  await page.getByRole("link", { name: /Two-step verification/ }).click();
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByRole("img", { name: "QR code for the authenticator app" })).toBeVisible();
  key = (await page.locator("code").textContent()) ?? "";
  backupCodes = await page.getByRole("list", { name: "Backup codes" }).getByRole("listitem").allTextContents();
  expect(backupCodes).toHaveLength(10);

  // A wrong first code keeps the QR code on screen.
  await page.getByLabel("3. Type the code the app shows now").fill("000000");
  await page.getByRole("button", { name: "Turn on", exact: true }).click();
  await expect(page.getByText("That code isn't right. Check it and try again.")).toBeVisible();
  await expect(page.getByRole("img", { name: "QR code for the authenticator app" })).toBeVisible();
  await page.getByLabel("3. Type the code the app shows now").fill(totp(key));
  await page.getByRole("button", { name: "Turn on", exact: true }).click();
  await expect(page.getByText("Two-step verification is on: from your next sign-in")).toBeVisible();
  await page.reload();
  await expect(page.getByText("On", { exact: true })).toBeVisible();
});

test("signing in then asks for the app code, and refuses a wrong one", async ({ page }) => {
  await signInWithPassword(page);
  await page.getByLabel("App code").fill("123456");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert")).toHaveText("That code isn't right. Check it and try again.");

  await page.getByLabel("App code").fill(totp(key));
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/saved$/);
  await signOut(page);
});

test("a backup code works once", async ({ page }) => {
  await signInWithPassword(page);
  await page.getByRole("link", { name: "No phone? Use a backup code" }).click();
  await page.getByLabel("Backup code").fill(backupCodes[0]);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/saved$/);
  await signOut(page);

  await signInWithPassword(page);
  await page.getByRole("link", { name: "No phone? Use a backup code" }).click();
  await page.getByLabel("Backup code").fill(backupCodes[0]);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert")).toHaveText("That code isn't right. Check it and try again.");
});

test("turning it off needs the password, and then signing in asks only for the password", async ({ page }) => {
  await signInWithPassword(page);
  await page.getByLabel("App code").fill(totp(key));
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/saved$/);

  await page.goto("/account");
  await page.getByRole("link", { name: /Two-step verification/ }).click();
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Turn off" }).click();
  await expect(page.getByText("Two-step verification is off.")).toBeVisible();
  await signOut(page);

  await page.goto("/sign-in?redirectTo=%2Fsaved");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/saved$/);
});
