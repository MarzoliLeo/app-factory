import { expect, test } from "@playwright/test";

import { localDay } from "./local-day.mjs";
import { signUp } from "./sign-up";
import { tapUntil } from "./tap-until";

// These tests reach the real event sources and geocoders, so they need an internet connection.

test("picking dates before a place keeps them for the search", async ({ page }) => {
  await page.goto("/");
  await tapUntil(page.getByRole("button", { name: "Choose dates" }), page.getByRole("dialog", { name: "When?" }));
  const calendar = page.getByRole("dialog", { name: "When?" });
  // Next month: on the last day of this one there would be only one day to pick.
  await calendar.getByRole("button", { name: "Next" }).first().click();
  const days = calendar.getByRole("gridcell").getByRole("button", { disabled: false });
  await days.nth(0).click();
  await days.nth(1).click();
  await calendar.getByRole("button", { name: "Apply" }).click();
  await expect(calendar).toBeHidden();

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
  await tapUntil(datesButton, panel);

  const days = panel.getByRole("button", { name: /: \d+ events?$/ });
  await expect(days).toHaveCount(7);
  // The last one with events: a day without any cannot be tapped.
  const label = (await panel.getByRole("button", { name: /: [1-9]\d* events?$/ }).last().getAttribute("aria-label")) ?? "";
  const lastDay = panel.getByRole("button", { name: label, exact: true });

  await lastDay.click();
  await expect(panel).toBeHidden();
  const dayOfMonth = /^\d+/.exec(label)?.[0] ?? "";
  const signs = page.locator(".event-card .date-sign-day");
  await expect(signs.first()).toHaveText(dayOfMonth);
  for (const sign of await signs.all()) await expect(sign).toHaveText(dayOfMonth);

  await datesButton.click();
  await expect(lastDay).toHaveAttribute("aria-pressed", "true");
  await panel.getByRole("button", { name: "All days" }).click();
  await expect(panel).toBeHidden();
});

test("the filter opens in a panel, starts empty, and each choice changes the list at once", async ({ page }) => {
  await page.goto("/?q=Cesena");
  const panel = page.getByRole("dialog", { name: "What are you looking for?" });
  await tapUntil(page.getByRole("button", { name: "Filter events" }), panel);
  await expect(panel.getByRole("button", { pressed: true })).toHaveText(["All"]);

  // No test publishes a sports event: private ones may be online from the tests that run beside this one.
  await panel.getByRole("button", { name: "Sport", exact: true }).click();
  await expect(page).toHaveURL(/\?q=Cesena&kind=sport$/);
  await expect(page.getByText("No events with these filters")).toBeVisible();

  await panel.getByRole("button", { name: "Sport", exact: true }).click();
  await panel.getByRole("button", { name: "Fairs", exact: true }).click();
  await expect(page).toHaveURL(/\?q=Cesena&kind=fair$/);
  await expect(page.locator(".event-card").first()).toBeVisible();
  await expect(panel).toBeVisible();

  await panel.getByRole("button", { name: "All" }).click();
  await expect(page).toHaveURL(/\?q=Cesena$/);
  await panel.getByRole("button", { name: "Done" }).click();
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

test("every event of a long search is there: the list goes on by itself, the map counts and opens them all", async ({ page }) => {
  await signUp(page, "long-list@example.com");
  // Only Pro shows more than 40: the simulated payments start it at once.
  await page.request.post("/plans", { form: { intent: "subscribe", legal: "on" } });
  await page.goto("/?lat=45.05&lon=9.7");
  const cards = page.locator("article.event-card");
  await expect(page.getByRole("heading", { name: /^150 events near/ })).toBeVisible();
  await expect
    .poll(
      async () => {
        await page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)");
        return cards.count();
      },
      // The pieces come one after the other: with other tests at work, more than the default 5 seconds.
      { timeout: 15_000 },
    )
    .toBe(150);
  // The texts of the last ones came with them.
  await cards.last().getByRole("link").click();
  await expect(page.getByRole("dialog").getByText("Evento di prova")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(cards).toHaveCount(150);

  // The map counts them all too, and opens also those far down the list.
  await page.goto("/map?lat=45.05&lon=9.7");
  await expect(page.getByRole("status").filter({ hasText: "150 events on the map" })).toBeVisible();
  // From an empty page, like someone opening a link: on the same page only the "#" would change, maybe before its code runs.
  await page.goto("about:blank");
  await page.goto("/map?lat=45.05&lon=9.7#event/e2e%3Amany-149");
  await expect(page.getByRole("dialog").getByText("Evento di prova")).toBeVisible();
});
