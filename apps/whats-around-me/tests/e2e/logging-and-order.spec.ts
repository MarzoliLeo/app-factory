import { expect, test } from "@playwright/test";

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
  const day = (offset: number) => new Date(Date.now() + offset * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await page.goto(`/?q=Cesena&from=${day(0)}&to=${day(1)}`);
  await expect(page.getByRole("heading", { name: /Near Cesena/ })).toBeVisible();
  const ongoing = page.getByRole("heading", { name: "Already on during these days" });
  test.skip((await ongoing.count()) === 0, "No event near Cesena started before today");
  await expect(page.locator(".event-card").filter({ hasText: /^until/i }).first()).toBeVisible();
});
