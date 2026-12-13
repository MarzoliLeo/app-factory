import { expect, test, type Page } from "@playwright/test";

import { localDay } from "./local-day";

// Saving needs a real search, so these tests reach the event sources too (internet connection needed).
const email = "saver@example.com";
const password = "correct-horse-battery";

test.describe.configure({ mode: "serial" });

test("Saved and Map tell anonymous visitors they need an account, and send no data", async ({ page }) => {
  await page.goto("/saved");
  await expect(page.getByRole("heading", { name: "Your saved events" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create an account" })).toBeVisible();
  await expect(page.getByRole("searchbox")).toHaveCount(0);

  await page.goto("/map");
  await expect(page.getByRole("heading", { name: "The events map" })).toBeVisible();
});

test("the server refuses saving and calendar files without a session", async ({ request }) => {
  const save = await request.post("/saved?index", { form: { intent: "remove", eventId: "ert:1" } });
  expect(save.status()).toBe(401);

  const calendar = await request.get("/saved/ert%3A1/calendar.ics", { maxRedirects: 0 });
  expect(calendar.status()).toBe(302);
  expect(calendar.headers().location).toContain("/sign-in");
});

test("a signed-in person saves an event, finds it, adds it to the calendar and removes it", async ({ page }) => {
  await signUp(page);

  // A few days ahead, so the email reminder can still be turned on.
  const day = localDay;
  const search = `/?q=Cesena&from=${day(3)}&to=${day(5)}`;
  await page.goto(search);
  const card = page.locator(".event-card").first();
  const title = (await card.locator("h3").textContent()) ?? "";
  // The heart is on the closed card: saving does not need to open it.
  const answered = page.waitForResponse((response) => response.url().includes("/saved") && response.request().method() === "POST");
  await card.getByRole("button", { name: "Save" }).click();
  await answered;
  // Still "Saved" once the server has answered, not only while the request runs.
  await expect(card.getByRole("button", { name: "Saved" })).toHaveAttribute("aria-pressed", "true");

  // Saved for real: still there after a reload.
  await page.reload();
  await expect(page.locator(".event-card").first().getByRole("button", { name: "Saved" })).toBeVisible();

  await page.goto("/saved");
  const saved = page.locator("article", { hasText: title });
  await expect(saved).toBeVisible();

  const searchField = page.getByRole("searchbox", { name: "Search your saved events" });
  await searchField.fill(title.slice(0, 6).toLowerCase());
  await expect(saved).toBeVisible();
  await searchField.fill("zzzz-nothing");
  await expect(page.getByText("No saved event matches your search.")).toBeVisible();
  await searchField.fill("");

  // The saved copy keeps the event's picture.
  await expect(saved.locator(".photo-frame img")).toHaveAttribute("src", /^https:\/\//);

  await saved.getByRole("button", { name: "Remind me" }).click();
  const icsLink = saved.getByRole("link", { name: /Phone calendar/ });
  const ics = await page.request.get((await icsLink.getAttribute("href")) ?? "");
  expect(ics.headers()["content-type"]).toContain("text/calendar");
  expect(await ics.text()).toContain("BEGIN:VEVENT");
  await expect(saved.getByRole("link", { name: /^Outlook/ })).toHaveAttribute("href", /outlook\.live\.com/);

  const reminder = saved.getByRole("switch", { name: /Email reminder/ });
  await reminder.click();
  await expect(reminder).toHaveAttribute("aria-checked", "true");
  await page.reload();
  await expect(page.locator("article", { hasText: title }).getByText("Email reminder on")).toBeVisible();

  await page.locator("article", { hasText: title }).getByRole("button", { name: "Remove from saved" }).click();
  await expect(page.getByText("You haven't saved any events yet.")).toBeVisible();
});

test("the map shows every event of the search, on the same place as the Events tab", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/?q=Cesena");
  const listed = await page.locator(".event-card").count();
  await page.getByRole("navigation").getByRole("link", { name: "Map" }).click();
  await expect(page).toHaveURL(/\/map\?q=Cesena$/);
  // Signed in, the map has no limit: at least as many events as the list.
  const count = Number((await page.getByRole("status").textContent())?.match(/\d+/)?.[0]);
  expect(count).toBeGreaterThanOrEqual(listed);
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
});

async function signUp(page: Page) {
  await page.goto("/sign-up");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await page.goto("/dev/mailbox");
  await page.locator("article", { hasText: email }).getByRole("link", { name: /verify-email/ }).first().click();
  await expect(page).toHaveURL(/\/account\?welcome=1/);
}
