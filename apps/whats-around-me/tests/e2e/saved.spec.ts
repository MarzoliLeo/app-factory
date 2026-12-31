import { expect, test, type Page } from "@playwright/test";

import { localDay } from "./local-day.mjs";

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

test("the server refuses saving without a session and calendar links it did not sign", async ({ request }) => {
  const save = await request.post("/saved?index", { form: { intent: "remove", eventId: "ert:1" } });
  expect(save.status()).toBe(401);

  for (const query of ["", `?user=someone&signature=${"0".repeat(64)}`]) {
    const calendar = await request.get(`/saved/ert%3A1/calendar.ics${query}`, { maxRedirects: 0 });
    expect(calendar.status()).toBe(404);
  }
});

test("a signed-in person saves an event, finds it, adds it to the calendar and removes it", async ({ page, playwright, baseURL }) => {
  await signUp(page);

  // A few days ahead, so the email reminder can still be turned on.
  const day = localDay;
  const search = `/?q=Cesena&from=${day(3)}&to=${day(5)}`;
  await page.goto(search);
  const card = page.locator(".event-card").first();
  const title = (await card.locator("h3").textContent()) ?? "";
  // The heart is on the card: saving does not open the event.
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

  // The saved copy shows the event's photo, like the card it came from.
  await expect(saved.locator(".photo-frame img")).toHaveAttribute("src", "/source-pictures/e2e/0123456789abcdef0123456789abcdef.webp");

  await saved.getByRole("button", { name: "Remind me" }).click();
  const reminders = page.getByRole("dialog", { name: "Remind me" });
  await expect(reminders.getByText(title)).toBeVisible();
  // The person decides when: the same day at 9, instead of the evening before.
  await reminders.getByText("The same day").click();
  await reminders.getByRole("combobox", { name: "Time of the reminder" }).selectOption("09:00");
  const icsLink = reminders.getByRole("link", { name: /Phone calendar/ });
  const icsPath = (await icsLink.getAttribute("href")) ?? "";
  // As an iPhone does it: the file is opened where the person is not signed in, so without any cookie.
  const signedOut = await playwright.request.newContext({ baseURL });
  const ics = await signedOut.get(icsPath, { maxRedirects: 0 });
  expect(ics.status()).toBe(200);
  expect(ics.headers()["content-type"]).toContain("text/calendar");
  expect(await ics.text()).toContain("TRIGGER:PT9H");
  await expect(reminders.getByRole("link", { name: /^Outlook/ })).toHaveAttribute("href", /outlook\.live\.com/);

  // Tapped on the drawn switch itself (the real checkbox is invisible), not on the text beside it.
  const reminder = reminders.getByRole("switch", { name: /Email reminder/ });
  // The switch moves at once: the reload must wait for the server to have kept it.
  const kept = page.waitForResponse((response) => response.url().includes("/saved") && response.request().method() === "POST");
  await reminders.locator(".switch__control").click();
  await expect(reminder).toBeChecked();
  await kept;
  await page.reload();
  await expect(page.locator("article", { hasText: title }).getByText(/^Email on .* at 09:00$/)).toBeVisible();

  // Changing the hour moves the email, without turning it off and on.
  await page.locator("article", { hasText: title }).getByRole("button", { name: "Remind me" }).click();
  const moved = page.waitForResponse((response) => response.url().includes("/saved") && response.request().method() === "POST");
  await reminders.getByRole("combobox", { name: "Time of the reminder" }).selectOption("11:00");
  await moved;
  await page.reload();
  await expect(page.locator("article", { hasText: title }).getByText(/^Email on .* at 11:00$/)).toBeVisible();

  await page.locator("article", { hasText: title }).getByRole("button", { name: "Remove from saved" }).click();
  await expect(page.getByText("You haven't saved any events yet.")).toBeVisible();
  // Removed: the link it had opens nothing any more.
  expect((await signedOut.get(icsPath, { maxRedirects: 0 })).status()).toBe(404);
  await signedOut.dispose();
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
  // The count of events; the spinner while the map loads is a status too.
  const mapCount = page.getByRole("status").filter({ hasText: /event/ });
  // Signed in, the map has no limit: at least as many events as the list.
  const count = Number((await mapCount.textContent())?.match(/\d+/)?.[0]);
  expect(count).toBeGreaterThanOrEqual(listed);
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();

  // The two shows in one theatre never split: their pin lists them, and a row opens that event's card.
  await page.getByRole("button", { name: "2 events at the same place" }).click();
  await expect(page.locator(".event-sheet h2")).toHaveText("2 events at the same place");
  await page.locator(".event-sheet").getByRole("button", { name: /Theatre show 1/ }).click();
  await expect(page.locator(".event-sheet article h3")).toHaveText("Theatre show 1");
  // Closing the event goes back to the list, and closing the list to the map.
  const closePanel = page.locator(".event-sheet").getByRole("button", { name: "Close" });
  await closePanel.click();
  await expect(page.locator(".event-sheet article")).toHaveCount(0);
  await expect(page.locator(".event-sheet h2")).toBeVisible();
  await closePanel.click();
  await expect(page.locator(".event-sheet")).toHaveCount(0);

  // Pins never overlap: events too close at this zoom are one group pin. Tapping a group zooms in and splits it.
  const firstPins = await page.locator(".event-pin").count();
  expect(firstPins).toBeLessThan(count);
  await page.getByRole("button", { name: /events close together/ }).first().click();
  await expect.poll(() => page.locator(".event-pin").count()).toBeGreaterThan(firstPins);

  // A single event's pin opens its card with directions.
  const pin = await pinInView(page);
  const title = await pin.getAttribute("aria-label");
  await pin.click();
  await expect(page.locator(".event-sheet h3")).toHaveText(title ?? "");
  await expect(page.locator(".event-sheet").getByRole("link", { name: "Directions" })).toBeVisible();
  await expect(page.locator(".event-sheet").getByText("Tap to see all the details")).toBeVisible();
  // Tapping "Tap to see all the details" itself opens the whole event too, as the rest of the card does.
  // (a real tap where the words are: the words let it through to the card's link, so Playwright's click() would refuse)
  const words = (await page.locator(".event-sheet").getByText("Tap to see all the details").boundingBox())!;
  await page.mouse.click(words.x + words.width / 2, words.y + words.height / 2);
  await expect(page.getByRole("dialog", { name: title ?? "" })).toBeVisible();
  await page.goBack();
  await expect(page.locator(".event-sheet h3")).toHaveText(title ?? "");
  // Tapping the event in the panel opens it whole, as in the list; closing it goes back to the map and its panel.
  await page.locator(".event-sheet").getByRole("link", { name: title ?? "" }).click();
  const event = page.getByRole("dialog", { name: title ?? "" });
  await expect(event.getByText(/^Information adapted from/)).toBeVisible();
  await event.getByRole("button", { name: "Back to events" }).click();
  await expect(event).toBeHidden();
  // The heart is next to Directions, away from Close.
  await expect(page.locator(".event-sheet").getByRole("button", { name: "Save" })).toBeVisible();
  await page.locator(".event-sheet").getByRole("button", { name: "Close" }).click();
  await expect(page.locator(".event-sheet")).toHaveCount(0);

  // The distance filter keeps only the nearer events (the test events are ~1 km apart from Cesena outwards).
  await page.getByRole("group", { name: "Distance" }).getByRole("button", { name: "5 km" }).click();
  await expect(mapCount).toHaveText(/events? within 5 km/);
  const within = Number((await mapCount.textContent())?.match(/\d+/)?.[0]);
  expect(within).toBeGreaterThan(0);
  expect(within).toBeLessThan(count);
  await expect.poll(() => eventsOnPins(page)).toBe(within);
  await page.getByRole("button", { name: "40 km" }).click();
  await expect.poll(() => eventsOnPins(page)).toBe(count);
  // Tapping the chosen distance again removes the filter.
  await expect(page.getByRole("button", { name: "40 km" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "40 km" }).click();
  await expect(page.getByRole("button", { name: "40 km" })).toHaveAttribute("aria-pressed", "false");
  await expect(mapCount).toHaveText(`${count} events on the map`);
});

test("on a computer, a pin opens the whole event at once, and a button brings back the starting view", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await signIn(page);

  await page.goto("/map?q=Cesena");
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  const startingPins = await page.locator(".event-pin").count();
  await page.getByRole("button", { name: /events close together/ }).first().click();
  await expect.poll(() => page.locator(".event-pin").count()).toBeGreaterThan(startingPins);

  const pin = await pinInView(page);
  const title = (await pin.getAttribute("aria-label")) ?? "";
  await pin.click();
  const event = page.getByRole("dialog", { name: title });
  await expect(event.getByText(/^Information adapted from/)).toBeVisible();
  await expect(page.locator(".event-sheet")).toHaveCount(0);
  await event.getByRole("button", { name: "Back to events" }).click();
  await expect(event).toBeHidden();

  await page.getByRole("button", { name: "Back to the starting view" }).click();
  await expect.poll(() => page.locator(".event-pin").count()).toBe(startingPins);
});

/** A single event's pin inside the visible part of the map (the others are drawn, but clipped by its frame). */
async function pinInView(page: Page) {
  const frame = (await page.locator(".map-frame").boundingBox())!;
  for (const pin of await page.locator(".event-pin:not([aria-label*='events'])").all()) {
    const box = await pin.boundingBox();
    if (box && box.y > frame.y && box.y + box.height < frame.y + frame.height && box.x > frame.x && box.x + box.width < frame.x + frame.width) return pin;
  }
  throw new Error("No single pin in view");
}

/** How many events the pins stand for: one per single pin, the badge's number for a group. */
async function eventsOnPins(page: Page) {
  // All at one moment: read one by one, a pin that joins a group meanwhile would be waited for in vain.
  const labels = await page.locator(".event-pin").evaluateAll((pins) => pins.map((pin) => pin.getAttribute("aria-label") ?? ""));
  // Only a group says how many ("4 events close together"): a number in the title of a single event is not a count.
  return labels.reduce((sum, label) => sum + Number(/^(\d+) events/.exec(label)?.[1] ?? 1), 0);
}

/** The session of the first sign-in, reused: signing in again and again would hit the limit of attempts per minute. */
let session: Awaited<ReturnType<ReturnType<Page["context"]>["cookies"]>> | null = null;

async function signIn(page: Page) {
  if (session) {
    await page.context().addCookies(session);
    return;
  }
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/$/);
  session = await page.context().cookies();
}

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

for (const { screen, width } of [
  { screen: "phone", width: 412 },
  { screen: "computer", width: 1366 },
])
  test(`events at one spot always open as a list, also after another event was opened (${screen})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await signIn(page);
    await page.goto("/map?lat=46.0&lon=8.95");
    const spot = page.getByRole("button", { name: "4 events at the same place" });
    const list = page.locator(".event-sheet").filter({ has: page.getByRole("heading", { name: /^4 events/ }) });
    const close = async (title: string) => {
      if (screen === "computer") await page.getByRole("dialog", { name: title }).getByRole("button", { name: "Back to events" }).click();
      else await page.locator(".event-sheet", { hasText: title }).filter({ visible: true }).getByRole("button", { name: "Close" }).click();
    };

    // Another event first, then the group: its list used to stay hidden.
    await page.getByRole("button", { name: "Near the spot" }).click();
    await close("Near the spot");
    await spot.dblclick();
    await expect(list).toBeVisible();

    // Closing one of its events goes back to the list; closed, it opens again.
    await list.getByRole("button", { name: /At the spot 2/ }).click();
    await close("At the spot 2");
    await expect(list).toBeVisible();
    await list.getByRole("button", { name: "Close" }).click();
    await expect(list).toHaveCount(0);
    await spot.click();
    await expect(list).toBeVisible();
  });

test("on a computer, the buttons of saved events side by side line up, whatever the title, and the reminders open in their own window", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await signIn(page);

  await page.goto(`/?q=Cesena&from=${localDay(3)}&to=${localDay(5)}`);
  for (const index of [0, 1]) {
    const answered = page.waitForResponse((response) => response.url().includes("/saved") && response.request().method() === "POST");
    await page.locator(".event-card").nth(index).getByRole("button", { name: "Save" }).click();
    await answered;
  }

  await page.goto("/saved");
  const cards = page.locator(".event-card");
  await expect(cards).toHaveCount(2);
  await cards.nth(0).locator("h2").evaluate((title) => (title.textContent = "A very long title ".repeat(8)));
  // The height in the layout: the entrance animation still scales the cards.
  const height = () => cards.nth(0).evaluate((card) => (card as unknown as { offsetHeight: number }).offsetHeight);
  const before = await height();
  await cards.nth(0).getByRole("button", { name: "Remind me" }).click();
  await expect(page.getByRole("dialog", { name: "Remind me" })).toBeVisible();
  expect(await height()).toBe(before);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Remind me" })).toBeHidden();

  for (const button of [cards.getByRole("link", { name: "Directions" }), cards.getByRole("button", { name: "Remind me" })]) {
    await expect(async () => {
      const [first, second] = [await button.nth(0).boundingBox(), await button.nth(1).boundingBox()];
      expect(Math.abs(first!.y - second!.y)).toBeLessThan(1);
    }).toPass({ timeout: 5000 });
  }
});
