import { expect, test } from "@playwright/test";

import { localDay } from "./local-day.mjs";

// Browsers report their errors to /log: the endpoint accepts well-formed reports and quietly ignores the rest.

test("accepts a browser error report", async ({ request }) => {
  const report = { id: "E2E00001", kind: "window-error", message: "Test report", path: "/?q=Cesena", detail: null };
  const response = await request.post("/log", { data: report });
  expect(response.status()).toBe(204);
});

test("answers the same to garbage, so nothing leaks", async ({ request }) => {
  const response = await request.post("/log", { data: "not a report" });
  expect(response.status()).toBe(204);
});

test("events already running are listed after the dated ones, with their last day", async ({ page }) => {
  // Two days only: few events start in them, so the ones already running fit in the anonymous list.
  const day = localDay;
  await page.goto(`/?q=Cesena&from=${day(0)}&to=${day(1)}`);
  await expect(page.getByRole("heading", { name: /near Cesena/i })).toBeVisible();
  const ongoing = page.getByRole("heading", { name: /^Already on during these days/ });
  await expect(page.locator(".event-card").filter({ hasText: /^until/i }).first()).toBeVisible();
  // The "i" answers only once React has started.
  await page.waitForLoadState("networkidle");

  // The "i" explains the heading in a popover, and a tap anywhere else closes it.
  await ongoing.getByRole("button", { name: "What does this mean?" }).click();
  await expect(page.getByRole("dialog")).toContainText("started before your dates");
  await page.mouse.click(5, 5);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("the tabs keep the search even when tapped before React starts", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/?q=Cesena");
  await expect(page.locator('nav a[href="/map?q=Cesena"]').first()).toBeAttached();
  await context.close();
});

test("the Events tab brings back the last search after visiting Map and Saved", async ({ page }) => {
  await page.goto("/?q=Cesena");
  // This test is about moving inside the app: before React starts a tap would load the whole page again.
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { name: /near Cesena/i })).toBeVisible();

  const tabs = page.getByRole("navigation");
  await tabs.getByRole("link", { name: "Map" }).click();
  await expect(page).toHaveURL(/\/map\?q=Cesena$/);
  await tabs.getByRole("link", { name: "Saved" }).click();
  await expect(page).toHaveURL(/\/saved$/);

  // Back from memory: the search is not asked again (only the shared header data, "_routes=root", is).
  let searchedAgain = false;
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.searchParams.get("q") === "Cesena" && url.searchParams.get("_routes") !== "root") searchedAgain = true;
  });
  await tabs.getByRole("link", { name: "Events", exact: true }).click();
  await expect(page).toHaveURL(/\/\?q=Cesena$/);
  await expect(page.getByRole("heading", { name: /near Cesena/i })).toBeVisible();
  expect(searchedAgain).toBe(false);
});
