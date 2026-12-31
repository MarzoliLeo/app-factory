import { expect, test, type Page } from "@playwright/test";

import { answerUpToDetails, chooseToday, findPlace, goOn } from "./event-form";
import { localDay } from "./local-day.mjs";
import { signUp } from "./sign-up";

// Three people, each with their own browser: two organisers and the reviewer (the account the test mode lets review).
let organiser: Page;
let reviewer: Page;
/** Another organiser, with their month still to use. */
let writer: Page;

test.describe.configure({ mode: "serial" });

test.beforeAll(async ({ browser }) => {
  // Each from their own network address, as in reality: from a single one the app accepts three sign-ups a minute.
  const from = (address: string) => browser.newContext({ extraHTTPHeaders: { "cf-connecting-ip": address } });
  organiser = await (await from("192.0.2.1")).newPage();
  reviewer = await (await from("192.0.2.2")).newPage();
  writer = await (await from("192.0.2.3")).newPage();
  await signUp(organiser, "organiser@example.com");
  await signUp(writer, "writer@example.com");
  await signUp(reviewer, "reviewer@example.com");
});

/** From the reviewer's queue to the event itself. */
async function openToReview(title: string) {
  await reviewer.getByRole("region", { name: /^To approve/ }).getByRole("button", { name: title }).click();
  return reviewer.getByRole("article").filter({ has: reviewer.getByRole("heading", { name: title }) });
}

const searchTonight = `/?lat=44.1390&lon=12.2460&from=${localDay(0)}&to=${localDay(0)}`;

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

test("every field that is missing says what it needs, and an upright picture becomes the poster", async () => {
  await organiser.goto("/my-events/new");
  await organiser.waitForLoadState("networkidle");
  // What happens without a photo is said before sending, for who asks.
  await organiser.getByRole("button", { name: "What if I have no photo?" }).click();
  await expect(organiser.getByText(/The event will show one of our abstract images/)).toBeVisible();
  await organiser.keyboard.press("Escape");
  // Going on too early: each question says what it needs, and only that one.
  const next = organiser.locator("button[type=submit]", { hasText: "Next" });
  await next.click();
  await expect(organiser.getByText("Write a title of 3 to 150 characters.")).toBeVisible();
  await expect(organiser.getByText("Choose the type of event.")).toBeVisible();
  await expect(organiser.getByRole("heading", { name: "Show the event" })).toBeVisible();

  // Upright, like a poster: the open event will show it whole.
  await organiser.setViewportSize({ width: 600, height: 900 });
  const poster = await organiser.screenshot();
  await organiser.setViewportSize({ width: 1280, height: 720 });
  await organiser.getByLabel("Upload photos or the poster").setInputFiles({ name: "poster.png", mimeType: "image/png", buffer: poster });
  await expect(organiser.getByRole("button", { name: "What if I have no photo?" })).toHaveCount(0);
  // Two more; the last one taken away again, and the poster stays the cover.
  await organiser.setViewportSize({ width: 900, height: 600 });
  const photo = { name: "photo.png", mimeType: "image/png", buffer: await organiser.screenshot() };
  await organiser.setViewportSize({ width: 1280, height: 720 });
  await organiser.getByLabel("Upload photos or the poster").setInputFiles([photo, photo]);
  await expect(organiser.getByRole("button", { name: "Use photo 3 as the cover" })).toBeVisible();
  await organiser.getByRole("button", { name: "Remove photo 3" }).click();
  await expect(organiser.getByRole("button", { name: /as the cover/ })).toHaveCount(1);
  await organiser.getByRole("textbox", { name: "Title" }).fill("Festa con la locandina");
  await organiser.getByText("Festival", { exact: true }).click();
  await goOn(organiser, "When does it start?");
  await next.click();
  await expect(organiser.getByText("Choose a day from today on.")).toBeVisible();
  await chooseToday(organiser, "21:00");
  await expect(organiser.getByRole("status").filter({ hasText: "21:00" })).toBeVisible();
  await goOn(organiser, "Where is it?");
  await next.click();
  await expect(organiser.getByText("Type the place and choose the right one from the list.")).toBeVisible();
  await findPlace(organiser);
  await goOn(organiser, "Tell the details");
  // Beside the question, the answers so far; the browser's "back" is the question before.
  const soFar = organiser.getByRole("complementary", { name: "So far" });
  await expect(soFar.getByText("Festival, 2 photos")).toBeVisible();
  await organiser.goBack();
  await expect(organiser.getByRole("heading", { name: "Where is it?" })).toBeVisible();
  await goOn(organiser, "Tell the details");
  await organiser.getByRole("button", { name: "Send for review" }).click();
  await expect(organiser.getByText("Describe the event in a few lines.")).toBeVisible();
  await expect(organiser.getByText("We need your confirmation to publish it.")).toBeVisible();
  await organiser.getByLabel("Description").fill("Una festa di prova.");
  await organiser.getByRole("textbox", { name: "Organiser" }).fill("Sala di prova");
  await organiser.getByText(/I declare that I have the rights/).click();
  await organiser.getByRole("button", { name: "Send for review" }).click();

  await expect(organiser.getByText(/Got it/)).toBeVisible();
  await expect(organiser.getByText("In review")).toBeVisible();
  // The reviewers hear of it at once, not at the next hour.
  await organiser.goto("/dev/mailbox");
  await expect(organiser.locator("article", { hasText: "Nuovo evento da approvare: Festa con la locandina" })).toBeVisible();
});

test("nobody sees it, picture included, until the reviewer approves it", async ({ page }) => {
  await page.goto(searchTonight);
  await expect(page.getByText("Fair of day 0").first()).toBeVisible();
  await expect(page.getByText("Festa con la locandina")).toHaveCount(0);
  await organiser.goto("/my-events");
  const picture = await organiser.locator("article img").first().getAttribute("src");
  expect((await organiser.request.get(picture!)).status()).toBe(200);
  expect((await page.request.get(picture!)).status()).toBe(404);

  // The account menu leads there, for the reviewer only.
  const toReview = (person: Page) => person.getByRole("dialog", { name: "Account and language" }).getByRole("link", { name: "Events to approve" });
  await organiser.getByRole("button", { name: "Account and language" }).click();
  await expect(organiser.getByRole("link", { name: "Account", exact: true })).toBeVisible();
  await expect(toReview(organiser)).toHaveCount(0);
  await organiser.keyboard.press("Escape");
  await reviewer.goto("/my-events");
  await reviewer.waitForLoadState("networkidle");
  await reviewer.getByRole("button", { name: "Account and language" }).click();
  await toReview(reviewer).click();
  await expect(reviewer).toHaveURL(/\/review$/);
  await expect(reviewer).toHaveTitle("What's around me?");
  await reviewer.waitForLoadState("networkidle");
  const poster = await openToReview("Festa con la locandina");
  // Its photos side by side, in the room of one.
  await expect(poster.getByRole("group", { name: "2 photos" })).toBeVisible();
  await poster.getByRole("button", { name: "Approve" }).click();
  await expect(reviewer.getByText("Approved: it's online.")).toBeVisible();

  await page.goto(searchTonight);
  await expect(page.getByText("Festa con la locandina").first()).toBeVisible();
  expect((await page.request.get(picture!)).status()).toBe(200);
  await organiser.goto("/dev/mailbox");
  await expect(organiser.locator("article", { hasText: "Online: Festa con la locandina" })).toBeVisible();
});

test("the page of the sources exists only for the reviewer, from the account menu", async () => {
  expect((await organiser.goto("/admin/sources"))?.status()).toBe(404);
  await organiser.goto("/my-events");
  await organiser.waitForLoadState("networkidle");
  await organiser.getByRole("button", { name: "Account and language" }).click();
  await expect(organiser.getByRole("link", { name: "Account", exact: true })).toBeVisible();
  await expect(organiser.getByRole("link", { name: "Source monitoring" })).toHaveCount(0);

  await reviewer.goto("/my-events");
  await reviewer.waitForLoadState("networkidle");
  await reviewer.getByRole("button", { name: "Account and language" }).click();
  await reviewer.getByRole("link", { name: "Source monitoring" }).click();
  await expect(reviewer.getByRole("heading", { name: "Source monitoring" })).toBeVisible();
  await expect(reviewer.getByRole("button", { name: /Emilia-Romagna .* of 330 towns/ })).toHaveAttribute("aria-pressed", "true");
  await reviewer.getByRole("button", { name: /Lombardy/ }).click();
  await expect(reviewer.getByRole("heading", { name: "By province" })).toBeVisible();
  await expect(reviewer.getByText("On hold").first()).toBeVisible();
});

test("the open event shows its photos whole, the poster first, and who published it", async ({ page }) => {
  await organiser.goto("/my-events");
  const link = await organiser.getByRole("link", { name: "See it in the app" }).getAttribute("href");
  await page.goto(link!);
  await expect(page.getByRole("group", { name: "2 photos" }).locator("img")).toHaveCount(2);
  await expect(page.getByText(/Published by/).first()).toBeAttached();
});

test("an event for adults: hidden details for everyone else, open after a birth date of an adult", async ({ page, browser }) => {
  test.slow(); // an organiser, the reviewer and two more people signing up: many pages in one test
  await organiser.goto("/my-events");
  await organiser.waitForLoadState("networkidle");
  await organiser.getByRole("link", { name: "New event" }).click();
  await organiser.waitForLoadState("networkidle");
  const photo = await organiser.screenshot();
  await organiser.getByLabel("Upload photos or the poster").setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: photo });
  await answerUpToDetails(organiser, { title: "Serata riservata", kind: "Other" });
  await organiser.getByLabel("Description").fill("Un testo riservato.");
  await organiser.getByText("Adults only (18+)").click();
  await organiser.getByText(/I declare that I have the rights/).click();
  await organiser.getByRole("button", { name: "Send for review" }).click();
  await expect(organiser.getByText(/Got it/)).toBeVisible();
  const picture = (await organiser.locator("article", { hasText: "Serata riservata" }).locator("img").first().getAttribute("src"))!;

  // The author's tick reaches the reviewer already set.
  await reviewer.goto("/review");
  await reviewer.waitForLoadState("networkidle");
  const card = await openToReview("Serata riservata");
  await expect(card.getByRole("checkbox", { name: "Adults only (18+)" })).toBeChecked();
  await card.getByRole("button", { name: "Approve" }).click();
  await expect(reviewer.getByText("Approved: it's online.")).toBeVisible();

  // Signed out: the event is there, but nothing about it is in the page, nor is its picture served.
  await page.goto(searchTonight);
  await page.waitForLoadState("networkidle");
  expect(await page.content()).not.toMatch(/riservat/);
  expect((await page.request.get(picture)).status()).toBe(404);
  await page.getByRole("link", { name: "Event for adults" }).click();
  const closed = page.getByRole("dialog", { name: "Event for adults" });
  await expect(closed.getByRole("link", { name: "Sign in" })).toBeVisible();

  // Someone under 18: told so, also after trying again.
  const from = (address: string) => browser.newContext({ extraHTTPHeaders: { "cf-connecting-ip": address } });
  const young = await (await from("192.0.2.3")).newPage();
  await signUp(young, "young@example.com");
  await giveBirthDate(young, localDay(-365 * 15));
  await expect(young.getByText("Only people aged 18 or over can see it.")).toBeVisible();
  expect((await young.request.post("/birth-date", { form: { birthDate: "1990-01-01" } })).status()).toBe(200);
  await young.reload();
  await expect(young.getByText("Only people aged 18 or over can see it.")).toBeVisible();
  expect((await young.request.get(picture)).status()).toBe(404);

  // An adult: the same event opens, with its title, text and picture.
  const adult = await (await from("192.0.2.4")).newPage();
  await signUp(adult, "adult@example.com");
  await giveBirthDate(adult, "1990-01-01");
  const open = adult.getByRole("dialog", { name: "Serata riservata" });
  await expect(open.getByText("Un testo riservato.")).toBeVisible();
  expect((await adult.request.get(picture)).status()).toBe(200);
});

async function giveBirthDate(page: Page, birthDate: string) {
  await page.goto(searchTonight);
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "Event for adults" }).click();
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText("Enter your date of birth.")).toBeVisible();
  await page.getByLabel("Date of birth").fill(birthDate);
  await page.getByRole("button", { name: "Confirm" }).click();
}

test("a rejected event comes back with the reason, and the reviewer saw the phone number", async () => {
  // Nothing is left of those already sent.
  await organiser.goto("/my-events");
  await organiser.waitForLoadState("networkidle");
  await expect(organiser.getByRole("region", { name: "Event to finish" })).toHaveCount(0);
  await organiser.goto("/my-events/new");
  await organiser.waitForLoadState("networkidle");
  const photo = await organiser.screenshot();
  await organiser.getByLabel("Upload photos or the poster").setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: photo });
  await answerUpToDetails(organiser, { title: "Serata senza locandina", kind: "Music" });
  // Asked once: the organiser of the last event is already there.
  await expect(organiser.getByRole("textbox", { name: "Organiser" })).toHaveValue("Sala di prova");
  await organiser.getByLabel("Description").fill("Un concerto di prova.");
  await organiser.getByLabel("Phone").fill("+41 79 123 45 67");
  await organiser.getByText(/I declare that I have the rights/).click();
  await organiser.getByRole("button", { name: "Send for review" }).click();
  await expect(organiser.getByText(/Got it/)).toBeVisible();

  await reviewer.goto("/review");
  await reviewer.waitForLoadState("networkidle");
  const card = await openToReview("Serata senza locandina");
  await expect(card.getByText("+41 79 123 45 67")).toBeVisible();
  await card.getByRole("button", { name: "Send back" }).click();
  await card.getByLabel(/Reason/).fill("Manca il nome della band");
  await card.getByRole("button", { name: "Send the reason" }).click();
  await expect(reviewer.getByText(/Done\./)).toBeVisible();

  await organiser.goto("/my-events");
  await expect(organiser.getByText("Needs a change")).toBeVisible();
  await expect(organiser.getByText("Manca il nome della band")).toBeVisible();
});

test("an event left half written waits in this browser, and one sent back is changed question by question", async () => {
  await organiser.goto("/my-events/new");
  await organiser.waitForLoadState("networkidle");
  const photo = await organiser.screenshot();
  await organiser.getByLabel("Upload photos or the poster").setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: photo });
  await organiser.getByRole("textbox", { name: "Title" }).fill("Evento a metà");
  await organiser.getByText("Music", { exact: true }).click();
  await goOn(organiser, "When does it start?");
  await chooseToday(organiser, "20:30");
  await organiser.getByRole("button", { name: "Save and exit" }).click();
  await expect(organiser).toHaveURL(/\/my-events$/);
  await organiser.reload();
  const draft = organiser.getByRole("region", { name: "Event to finish" });
  await expect(draft.getByText("Evento a metà")).toBeVisible();
  await draft.getByRole("link", { name: "Resume" }).click();
  // The same question, with its answer; and the picture is still there.
  await expect(organiser.getByRole("heading", { name: "When does it start?" })).toBeVisible();
  await expect(organiser.getByRole("status").filter({ hasText: "20:30" })).toBeVisible();
  await organiser.getByRole("button", { name: "Photos and title" }).click();
  await expect(organiser.getByRole("textbox", { name: "Title" })).toHaveValue("Evento a metà");
  await expect(organiser.getByRole("button", { name: "Remove photo 1" })).toBeVisible();
  await organiser.getByRole("button", { name: "Start over" }).click();
  await expect(organiser.getByRole("textbox", { name: "Title" })).toHaveValue("");
  await organiser.goto("/my-events");
  await organiser.waitForLoadState("networkidle");
  await expect(draft).toHaveCount(0);

  // The one sent back: straight to the last question, the others are already answered.
  await organiser.locator("article", { hasText: "Serata senza locandina" }).getByRole("link", { name: "Edit" }).click();
  await expect(organiser.getByRole("textbox", { name: "Title" })).toHaveValue("Serata senza locandina");
  await organiser.getByRole("button", { name: "Details and organiser" }).first().click();
  await organiser.getByLabel("Description").fill("Un concerto della band di prova.");
  await organiser.getByText(/I declare that I have the rights/).click();
  await organiser.getByRole("button", { name: "Send for review" }).click();
  await expect(organiser.getByText(/Got it/)).toBeVisible();
});

test("an event over the month's limit is refused, and the reason is on screen", async () => {
  await organiser.goto("/my-events/new");
  await organiser.waitForLoadState("networkidle");
  await answerUpToDetails(organiser, { title: "Uno di troppo", kind: "Music" });
  await organiser.getByLabel("Description").fill("Il quarto del mese.");
  await organiser.getByText(/I declare that I have the rights/).click();
  await organiser.getByRole("button", { name: "Send for review" }).click();
  await expect(organiser.getByText(/You have sent all of this month's events/)).toBeVisible();
});

test("a draft with a photo is sent after coming back to it, and a failed send loses nothing", async () => {
  await writer.goto("/my-events/new");
  await writer.waitForLoadState("networkidle");
  const photo = await writer.screenshot();
  await writer.getByLabel("Upload photos or the poster").setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: photo });
  await writer.getByRole("textbox", { name: "Title" }).fill("concerto ripreso");
  await writer.getByText("Music", { exact: true }).click();
  await writer.getByRole("button", { name: "Save and exit" }).click();
  await expect(writer).toHaveURL(/\/my-events$/);
  // The content of the photo, not the file: Safari cannot send a file read back from here.
  const kept = await writer.evaluate(
    () =>
      new Promise((done) => {
        const opening = (globalThis as unknown as { indexedDB: { open: (name: string) => any } }).indexedDB.open("event-draft");
        opening.onsuccess = () => {
          const asking = opening.result.transaction("drafts").objectStore("drafts").get("current");
          asking.onsuccess = () => done(asking.result.files.map((file: { bytes?: unknown }) => file.bytes instanceof ArrayBuffer));
        };
      }),
  );
  expect(kept).toEqual([true]);

  await writer.reload();
  await writer.getByRole("link", { name: "Resume" }).click();
  await expect(writer.getByRole("button", { name: "Remove photo 1" })).toBeVisible();
  await goOn(writer, "When does it start?");
  await chooseToday(writer);
  await goOn(writer, "Where is it?");
  await findPlace(writer);
  await goOn(writer, "Tell the details");
  await writer.getByLabel("Description").fill("una sera di prova.");
  await writer.getByRole("textbox", { name: "Organiser" }).fill("Sala di prova");
  await writer.getByText(/I declare that I have the rights/).click();
  // The network fails: the form stays, with a notice.
  await writer.route("**/my-events/new.data*", (route) => route.abort());
  await writer.getByRole("button", { name: "Send for review" }).click();
  await expect(writer.getByText(/It wasn't sent, but what you wrote is still here/)).toBeVisible();
  await writer.unroute("**/my-events/new.data*");
  await writer.getByRole("button", { name: "Send for review" }).click();
  await expect(writer.getByText(/Got it/)).toBeVisible();
  // Written small, it starts with a capital like every other event; and the photo is there.
  const sent = writer.getByRole("article").filter({ has: writer.getByRole("heading", { name: "Concerto ripreso" }) });
  expect((await writer.request.get((await sent.locator("img").getAttribute("src"))!)).status()).toBe(200);
});

test("an event without a photo has the same abstract image for its author, the reviewer and everybody", async ({ page }) => {
  // The images are in the bucket of the real app: here any picture stands for them.
  const picture = await page.screenshot();
  for (const browser of [writer, reviewer, page]) await browser.route("**/illustrations/**", (route) => route.fulfill({ contentType: "image/png", body: picture }));
  await writer.goto("/my-events/new");
  await writer.waitForLoadState("networkidle");
  await answerUpToDetails(writer, { title: "mercatino senza foto", kind: "Fair" });
  await writer.getByLabel("Description").fill("un mercatino di prova.");
  await writer.getByText(/I declare that I have the rights/).click();
  await writer.getByRole("button", { name: "Send for review" }).click();
  await expect(writer.getByText(/Got it/)).toBeVisible();
  const mine = await writer.getByRole("article").filter({ hasText: "Mercatino senza foto" }).locator("img").getAttribute("src");
  expect(mine).toMatch(/^\/illustrations\/fair\/paper-\d+\.webp$/);

  await reviewer.goto("/review");
  await reviewer.waitForLoadState("networkidle");
  // Found by the words of its title among all the others.
  await reviewer.getByRole("searchbox", { name: "Search by title, place or organiser" }).fill("senza foto");
  await expect(reviewer.getByRole("region", { name: "To approve (1)" })).toBeVisible();
  const card = await openToReview("Mercatino senza foto");
  await expect(card.locator("img")).toHaveAttribute("src", mine!);
  await expect(card.getByText("Un mercatino di prova.")).toBeVisible();
  await card.getByRole("button", { name: "Approve" }).click();
  await expect(reviewer.getByText("Approved: it's online.")).toBeVisible();

  await page.goto(searchTonight);
  await expect(page.getByRole("article").filter({ hasText: "Mercatino senza foto" }).locator("img").first()).toHaveAttribute("src", mine!);
  // Taken offline from the other column.
  await reviewer.getByRole("region", { name: /^Online/ }).getByRole("button", { name: "Mercatino senza foto" }).click();
  await reviewer.getByRole("button", { name: "Take offline" }).click();
  await reviewer.getByLabel(/Reason/).fill("Prova finita");
  await reviewer.getByRole("button", { name: "Send the reason" }).click();
  await expect(reviewer.getByText(/Done\./)).toBeVisible();
  await page.reload();
  await expect(page.getByText("Fair of day 0").first()).toBeVisible();
  await expect(page.getByText("Mercatino senza foto")).toHaveCount(0);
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

test("a reported review stays online, and the reviewer decides", async () => {
  await organiser.goto("/?q=Cesena&event=e2e%3Arunning-1#event/e2e%3Arunning-1");
  await organiser.waitForLoadState("networkidle");
  await organiser.getByRole("button", { name: /7 reviews/ }).click();
  await organiser.getByRole("article").filter({ hasText: "Le sale al primo piano" }).getByRole("button", { name: /^Report the review by [A-Z]/ }).click();
  await expect(organiser.getByText("Reported: we'll check it.")).toBeVisible();
  await organiser.reload();
  await organiser.waitForLoadState("networkidle");
  await organiser.getByRole("button", { name: /7 reviews/ }).click();
  await expect(organiser.getByRole("article").filter({ hasText: "Le sale al primo piano" })).toBeVisible();

  await reviewer.goto("/review");
  await reviewer.waitForLoadState("networkidle");
  await expect(reviewer.getByRole("heading", { name: "Reported reviews (1)" })).toBeVisible();
  await reviewer.getByRole("button", { name: "Keep it" }).click();
  await expect(reviewer.getByRole("heading", { name: /Reported reviews/ })).toHaveCount(0);
});
