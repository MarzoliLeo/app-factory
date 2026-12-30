import { expect, test } from "@playwright/test";

const HINT = "Type where you are, or use your location, and we'll show you what's on nearby.";

test("who never searched is guided to it; the magnifying glass sparkles whenever there are no events yet", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const bar = page.getByRole("searchbox", { name: "Where are you?" });
  // Screen readers have the whole sentence at once; the last letter of the bar's question arrives at the end.
  await expect(page.locator(".sr-only", { hasText: HINT })).toHaveCount(1);
  await expect(page.locator(".typed-question .typed-letter").last()).toHaveCSS("opacity", "1", { timeout: 10_000 });
  await expect(page.locator(".sparks")).toHaveCount(0);

  await bar.fill("Cesena");
  await expect(page.locator(".typed-question")).toHaveCount(0);
  await expect(page.locator(".sparks")).toBeVisible();
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("heading", { name: /near Cesena$/ })).toBeVisible({ timeout: 10_000 });
  await expect(page.locator(".sparks")).toHaveCount(0);
  await bar.fill("Rimini");
  await expect(page.locator(".sparks")).toHaveCount(0);

  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect(page.getByText(HINT)).toBeVisible();
  await expect(page.locator(".typed-letter")).toHaveCount(0);
  await bar.fill("Cesena");
  await expect(page.locator(".sparks")).toBeVisible();
});

test("without motion everything is written from the start", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".typed-letter").last()).toHaveCSS("opacity", "1", { timeout: 500 });
  await expect(page.locator(".typed-question .typed-letter").last()).toHaveCSS("opacity", "1", { timeout: 500 });
});
