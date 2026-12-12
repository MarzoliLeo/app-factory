import { expect, test } from "@playwright/test";

import { localDay } from "./local-day";

// These tests reach the real event sources and geocoders, so they need an internet connection.

test("picking dates before a place keeps them for the search", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose dates" }).click();
  await page.getByRole("button", { name: "Next 7 days" }).click();
  await expect(page.getByRole("dialog", { name: "When?" })).toBeHidden();

  await page.getByRole("searchbox", { name: "Where are you?" }).fill("Cesena");
  await page.getByRole("button", { name: "Search" }).click();

  // Often the first search of a fresh server: it downloads the regional feeds (Italian and English, about 3.5 s each,
  // while the other test files search at the same time), so it gets more than the default 5 seconds.
  await expect(page).toHaveURL(/q=Cesena&from=\d{4}-\d{2}-\d{2}&to=\d{4}-\d{2}-\d{2}/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: /^Near Cesena · / })).toBeVisible();
});

test("removing the dates searches again over the default window", async ({ page }) => {
  await page.goto("/?q=Cesena&from=2099-01-01&to=2099-01-02");
  await page.getByRole("button", { name: "Choose dates" }).click();
  await page.getByRole("button", { name: "Any date" }).click();
  await expect(page).toHaveURL(/\/\?q=Cesena$/);
  await expect(page.getByRole("heading", { name: "Near Cesena", exact: true })).toBeVisible();
});

test("the dates in the heading open the events per day, and a day shows only its events", async ({ page }) => {
  const to = new Date(Date.now() + 6 * 24 * 60 * 60 * 1000);
  await page.goto(`/?q=Cesena&from=${localDay(0)}&to=${localDay(6)}`);

  const panel = page.getByRole("dialog", { name: "Events by day" });
  await expect(panel).toBeHidden();
  const datesButton = page.getByRole("heading", { level: 2 }).getByRole("button");
  await datesButton.click();
  await expect(panel).toBeVisible();

  const days = panel.getByRole("button", { name: /: \d+ events?$/ });
  await expect(days).toHaveCount(7);
  const lastDay = days.last();
  test.skip(await lastDay.isDisabled(), "No events near Cesena on the last day this week");

  await lastDay.click();
  await expect(panel).toBeHidden();
  const dayOfMonth = String(to.getDate());
  const signs = page.locator(".event-card summary > div:first-child > span:first-child");
  await expect(signs.first()).toHaveText(dayOfMonth);
  for (const sign of await signs.all()) await expect(sign).toHaveText(dayOfMonth);

  await datesButton.click();
  await expect(lastDay).toHaveAttribute("aria-pressed", "true");
  await panel.getByRole("button", { name: "All days" }).click();
  await expect(panel).toBeHidden();
});
