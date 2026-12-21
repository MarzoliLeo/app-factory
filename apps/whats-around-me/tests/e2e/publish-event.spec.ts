import { expect, test, type Page } from "@playwright/test";

import { localDay } from "./local-day.mjs";
import { signUp } from "./sign-up";

// Two people, each with their own browser: the organiser and the reviewer (the account the test mode lets review).
let organiser: Page;
let reviewer: Page;

test.describe.configure({ mode: "serial" });

test.beforeAll(async ({ browser }) => {
  // Each from their own network address, as in reality: from a single one the app accepts three sign-ups a minute.
  const from = (address: string) => browser.newContext({ extraHTTPHeaders: { "cf-connecting-ip": address } });
  organiser = await (await from("192.0.2.1")).newPage();
  reviewer = await (await from("192.0.2.2")).newPage();
  await signUp(organiser, "organiser@example.com");
  await signUp(reviewer, "reviewer@example.com");
});

const searchTonight = `/?lat=44.1390&lon=12.2460&from=${localDay(0)}&to=${localDay(0)}`;

async function findPlace(page: Page) {
  await page.getByLabel("Where", { exact: true }).fill("sala di prova cesena");
  await page.getByRole("button", { name: "Find" }).click();
  await page.getByRole("button", { name: /Sala di prova/ }).click();
  await expect(page.getByText("Place found")).toBeVisible();
}

test("publishing asks to sign in first, and the review is closed to everyone but the reviewer", async ({ page }) => {
  await page.goto("/my-events");
  await expect(page.getByRole("heading", { name: "Publish your event" })).toBeVisible();
  // Signed out: sign in first, and no action goes through.
  await page.goto("/review");
  await expect(page).toHaveURL(/\/sign-in\?redirectTo=%2Freview/);
  const approve = { form: { intent: "approve", id: "x", seenAt: "0" } };
  expect((await page.request.post("/review", approve)).status()).toBe(401);
  // Signed in, but not a reviewer: the page does not exist, and neither do its actions.
  expect((await organiser.goto("/review"))?.status()).toBe(404);
  expect((await organiser.request.post("/review", approve)).status()).toBe(404);
});

test("with the poster, a few fields are enough", async () => {
  await organiser.goto("/my-events/new");
  await organiser.waitForLoadState("networkidle");
  // Sent too early: each missing field says what it needs.
  await organiser.getByRole("button", { name: "Send for review" }).click();
  await expect(organiser.getByText("The poster is missing.")).toBeVisible();
  await expect(organiser.getByText("Choose the type of event.")).toBeVisible();
  await expect(organiser.getByText("We need your confirmation to publish it.")).toBeVisible();

  const poster = await organiser.screenshot();
  await organiser.getByLabel("Upload the poster").setInputFiles({ name: "poster.png", mimeType: "image/png", buffer: poster });
  await expect(organiser.getByRole("button", { name: "Change" })).toBeVisible();
  await organiser.getByLabel("Title").fill("Festa con la locandina");
  await organiser.getByText("Festival", { exact: true }).click();
  await organiser.getByLabel("Day", { exact: true }).fill(localDay(0));
  await organiser.getByLabel("Starts").fill("21:00");
  await findPlace(organiser);
  await organiser.getByLabel("Organiser").fill("Sala di prova");
  await organiser.getByText(/I declare that I have the rights/).click();
  await organiser.getByRole("button", { name: "Send for review" }).click();

  await expect(organiser.getByText(/Got it/)).toBeVisible();
  await expect(organiser.getByText("In review")).toBeVisible();
});

test("nobody sees it, picture included, until the reviewer approves it", async ({ page }) => {
  await page.goto(searchTonight);
  await expect(page.getByText("Fair of day 0").first()).toBeVisible();
  await expect(page.getByText("Festa con la locandina")).toHaveCount(0);
  const picture = await organiser.locator("article img").first().getAttribute("src");
  expect((await organiser.request.get(picture!)).status()).toBe(200);
  expect((await page.request.get(picture!)).status()).toBe(404);

  // Reached only by its address: nothing in the app leads there, not even for the reviewer.
  for (const path of ["/account", "/my-events"]) {
    await reviewer.goto(path);
    await expect(reviewer.locator("a[href*='/review']")).toHaveCount(0);
  }
  await reviewer.goto("/review");
  await reviewer.waitForLoadState("networkidle");
  await reviewer.locator("article", { hasText: "Festa con la locandina" }).getByRole("button", { name: "Approve" }).click();
  await expect(reviewer.getByText("Approved: it's online.")).toBeVisible();

  await page.goto(searchTonight);
  await expect(page.getByText("Festa con la locandina").first()).toBeVisible();
  expect((await page.request.get(picture!)).status()).toBe(200);
  await organiser.goto("/dev/mailbox");
  await expect(organiser.locator("article", { hasText: "Online: Festa con la locandina" })).toBeVisible();
});

test("the open event shows the whole poster and who published it", async ({ page }) => {
  await organiser.goto("/my-events");
  const link = await organiser.getByRole("link", { name: "See it in the app" }).getAttribute("href");
  await page.goto(link!);
  await expect(page.getByRole("img", { name: "Poster of Festa con la locandina" })).toBeAttached();
  await expect(page.getByText(/Published by/).first()).toBeAttached();
});

test("without a poster the description is required; a rejected event comes back with the reason", async () => {
  await organiser.goto("/my-events/new");
  await organiser.waitForLoadState("networkidle");
  await organiser.getByRole("button", { name: "From scratch" }).click();
  // Asked once: the organiser of the last event is already there.
  await expect(organiser.getByLabel("Organiser")).toHaveValue("Sala di prova");
  await organiser.getByLabel("Title").fill("Serata senza locandina");
  await organiser.getByText("Music", { exact: true }).click();
  await organiser.getByLabel("Day", { exact: true }).fill(localDay(1));
  await findPlace(organiser);
  await organiser.getByText(/I declare that I have the rights/).click();
  await organiser.getByRole("button", { name: "Send for review" }).click();
  await expect(organiser.getByText("Describe the event in a few lines.")).toBeVisible();
  await organiser.getByLabel("Description").fill("Un concerto di prova.");
  await organiser.getByRole("button", { name: "Send for review" }).click();
  await expect(organiser.getByText(/Got it/)).toBeVisible();

  await reviewer.goto("/review");
  await reviewer.waitForLoadState("networkidle");
  const card = reviewer.locator("article", { hasText: "Serata senza locandina" });
  await card.getByRole("button", { name: "Send back" }).click();
  await card.getByLabel(/Reason/).fill("Manca il nome della band");
  await card.getByRole("button", { name: "Send the reason" }).click();
  await expect(reviewer.getByText(/Done\./)).toBeVisible();

  await organiser.goto("/my-events");
  await expect(organiser.getByText("Needs a change")).toBeVisible();
  await expect(organiser.getByText("Manca il nome della band")).toBeVisible();
});

test("a deleted event leaves the search at once", async ({ page }) => {
  await organiser.goto("/my-events");
  await organiser.waitForLoadState("networkidle");
  await organiser.getByRole("button", { name: "Delete: Festa con la locandina" }).click();
  await organiser.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(organiser.getByText("Event deleted.")).toBeVisible();
  await expect(organiser.getByText("Festa con la locandina")).toHaveCount(0);
  await page.goto(searchTonight);
  await expect(page.getByText("Fair of day 0").first()).toBeVisible();
  await expect(page.getByText("Festa con la locandina")).toHaveCount(0);
});
