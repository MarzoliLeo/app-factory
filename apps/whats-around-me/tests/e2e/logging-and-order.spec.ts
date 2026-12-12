import { expect, test } from "@playwright/test";

import { localDay } from "./local-day";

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
  await expect(page.getByRole("heading", { name: /Near Cesena/ })).toBeVisible();
  const ongoing = page.getByRole("heading", { name: /^Already on during these days/ });
  test.skip((await ongoing.count()) === 0, "No event near Cesena started before today");
  await expect(page.locator(".event-card").filter({ hasText: /^until/i }).first()).toBeVisible();

  // The "i" explains the heading, and a tap anywhere else closes it.
  await ongoing.getByRole("button", { name: "What does this mean?" }).click();
  await expect(page.getByRole("note")).toContainText("started before your dates");
  await page.getByRole("heading", { name: /Near Cesena/ }).click();
  await expect(page.getByRole("note")).toHaveCount(0);
});

test("the Events tab brings back the last search after visiting Map and Saved", async ({ page }) => {
  await page.goto("/?q=Cesena");
  await expect(page.getByRole("heading", { name: /Near Cesena/ })).toBeVisible();

  const tabs = page.getByRole("navigation");
  await tabs.getByRole("link", { name: "Map" }).click();
  await expect(page).toHaveURL(/\/map$/);
  await tabs.getByRole("link", { name: "Saved" }).click();
  await expect(page).toHaveURL(/\/saved$/);

  // Back from memory: the search is not asked again (only the shared header data, "_routes=root", is).
  let searchedAgain = false;
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.searchParams.get("q") === "Cesena" && url.searchParams.get("_routes") !== "root") searchedAgain = true;
  });
  await tabs.getByRole("link", { name: "Events" }).click();
  await expect(page).toHaveURL(/\/\?q=Cesena$/);
  await expect(page.getByRole("heading", { name: /Near Cesena/ })).toBeVisible();
  expect(searchedAgain).toBe(false);
});
