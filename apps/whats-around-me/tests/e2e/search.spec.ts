import { expect, test } from "@playwright/test";

import { localDay } from "./local-day.mjs";
import { tapUntil } from "./tap-until";

// These tests reach the real event sources and geocoders, so they need an internet connection.

test("picking dates before a place keeps them for the search", async ({ page }) => {
  await page.goto("/");
  await tapUntil(page.getByRole("button", { name: "Choose dates" }), page.getByRole("button", { name: "Next 7 days" }));
  await page.getByRole("button", { name: "Next 7 days" }).click();
  await expect(page.getByRole("dialog", { name: "When?" })).toBeHidden();

  await page.getByRole("searchbox", { name: "Where are you?" }).fill("Cesena");
  await page.getByRole("button", { name: "Search" }).click();

  // The first search of a fresh server also asks the geocoder where Cesena is: more than the default 5 seconds.
  await expect(page).toHaveURL(/q=Cesena&from=\d{4}-\d{2}-\d{2}&to=\d{4}-\d{2}-\d{2}/, { timeout: 10_000 });
  await expect(page.getByRole("heading", { name: /near Cesena$/ })).toBeVisible();
  // The dates picked in the calendar are written on its button.
  await expect(page.getByRole("button", { name: "Choose dates" })).toHaveText(/\d/);
});

test("removing the dates searches again over the default window", async ({ page }) => {
  await page.goto("/?q=Cesena&from=2099-01-01&to=2099-01-02");
  await tapUntil(page.getByRole("button", { name: "Any date" }), page.getByRole("button", { name: "Any date", pressed: true }));
  // As above: the first search of a fresh server is slower.
  await expect(page).toHaveURL(/\/\?q=Cesena$/, { timeout: 10_000 });
  await expect(page.getByRole("heading", { name: /near Cesena$/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Any date" })).toHaveAttribute("aria-pressed", "true");
});

test("the dates beside the heading open the events per day, and a day shows only its events", async ({ page }) => {
  await page.goto(`/?q=Cesena&from=${localDay(0)}&to=${localDay(6)}`);

  const panel = page.getByRole("dialog", { name: "Events by day" });
  await expect(panel).toBeHidden();
  const datesButton = page.getByRole("button", { name: /^Events by day/ });
  await datesButton.click();
  await expect(panel).toBeVisible();

  const days = panel.getByRole("button", { name: /: \d+ events?$/ });
  await expect(days).toHaveCount(7);
  const lastDay = days.last();

  await lastDay.click();
  await expect(panel).toBeHidden();
  const dayOfMonth = String(Number(localDay(6).slice(8)));
  const signs = page.locator(".event-card .date-sign-day");
  await expect(signs.first()).toHaveText(dayOfMonth);
  for (const sign of await signs.all()) await expect(sign).toHaveText(dayOfMonth);

  await datesButton.click();
  await expect(lastDay).toHaveAttribute("aria-pressed", "true");
  await panel.getByRole("button", { name: "All days" }).click();
  await expect(panel).toBeHidden();
});

test("a refused position is explained once: the warning closes, and does not follow the next search", async ({ page }) => {
  await page.goto("/");
  const warning = page.getByRole("alert").filter({ hasText: "Can't read your location" });
  const position = page.getByRole("button", { name: "Location" });
  await tapUntil(position, warning);
  await warning.getByRole("button", { name: "Close" }).click();
  await expect(warning).toBeHidden();

  await tapUntil(position, warning);
  await page.getByRole("searchbox").fill("Cesena");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("heading", { name: /near Cesena$/ })).toBeVisible({ timeout: 10_000 });
  await expect(warning).toBeHidden();
});
