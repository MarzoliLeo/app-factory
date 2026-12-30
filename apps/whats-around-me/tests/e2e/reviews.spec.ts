import { expect, test, type Page } from "@playwright/test";

import { signUp } from "./sign-up";

// Seven invented reviews (seed-events.mjs) of an exhibition that has already started.
const EVENT = "/?q=Cesena&event=e2e%3Arunning-1#event/e2e%3Arunning-1";
const open = (page: Page) => page.getByRole("dialog", { name: "Exhibition already on 1" });

/** The stars beside the kind of the event open the reviews, in the same window. */
async function openReviews(page: Page, stars: RegExp) {
  await page.waitForLoadState("networkidle");
  await page.getByRole("dialog").getByRole("button", { name: stars }).click();
  const panel = page.getByRole("region", { name: "Reviews" });
  await expect(panel).toBeVisible();
  return panel;
}

test("anyone reads them: every one is counted, the positive ones come first", async ({ page }) => {
  await page.goto(EVENT);
  await page.waitForLoadState("networkidle");
  // Once its opening animation has ended.
  await expect.poll(async () => (await open(page).boundingBox())?.x).toBe(0);
  const window = await open(page).boundingBox();
  const panel = await openReviews(page, /^3\.7 stars out of 5, 7 reviews$/);
  expect(await open(page).boundingBox()).toEqual(window);
  await expect(panel.getByText("3.7", { exact: true })).toBeVisible();
  await expect(panel.getByRole("listitem", { name: "1 star: 1" })).toBeAttached();
  await expect(panel.locator("article")).toHaveCount(7);
  expect(await panel.locator("article").evaluateAll((all) => all.map((one) => one.querySelector("p")!.textContent))).toEqual(["Marta", "Paolo R.", "Sam", "Giulia", "Nadia", "Luca", "Ivo"]);
  await panel.getByRole("button", { name: "Most recent" }).click();
  await expect(panel.locator("article").first()).toContainText("Ivo");
  await expect(panel.getByRole("link", { name: "Write a review" })).toHaveAttribute("href", /^\/sign-in\?redirectTo=/);

  // Escape closes the reviews and not the event, and the keyboard is back on the stars.
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(open(page).getByRole("button", { name: /7 reviews/ })).toBeFocused();
});

test("an event that has not started and has none says so, and why nobody can write one yet", async ({ page }) => {
  await page.goto("/?q=Cesena&event=e2e%3Aday-5#event/e2e%3Aday-5");
  await expect(page.getByRole("dialog", { name: "Fair of day 5" })).toBeVisible();
  const panel = await openReviews(page, /^No reviews yet$/);
  await expect(panel.getByText("No reviews yet")).toBeVisible();
  await expect(panel.getByText("You can write one once the event has started.")).toBeVisible();
  await expect(panel.getByText("Write a review")).toHaveCount(0);
  await panel.getByRole("button", { name: "Back to the event" }).click();
  await expect(panel).toBeHidden();
});

test("someone with an account writes one, changes it, and deletes it", async ({ browser }) => {
  test.slow(); // a sign-up and many pages
  // From a network address of its own: from a single one the app accepts three sign-ups a minute.
  const page = await (await browser.newContext({ extraHTTPHeaders: { "cf-connecting-ip": "192.0.2.8" } })).newPage();
  expect((await page.request.post("/event-reviews", { form: { intent: "write", event: "e2e:running-1", stars: "5", authorName: "X" } })).status()).toBe(401);
  await signUp(page, "critic@example.com");
  await page.goto(EVENT);
  const event = await openReviews(page, /7 reviews/);
  await event.getByRole("button", { name: "Write a review" }).click();
  const form = page.getByRole("dialog", { name: "How was it?" });
  const send = form.getByRole("button", { name: "Publish the review" });
  await expect(send).toBeDisabled();
  await form.getByRole("radio", { name: "5 stars" }).check({ force: true });
  await expect(form.getByText("Fantastic!")).toBeVisible();
  await expect(form.locator(".star-spark")).toHaveCount(16);
  await send.click();
  await expect(form.getByText(/Write a name of 2 to 40/)).toBeVisible();
  await form.getByLabel("What did you like most? (optional)").fill("Ci torno di sicuro.");
  await form.getByLabel("Name to show").fill("Dora");
  await send.click();
  await expect(form.getByText("Thank you, it's online")).toBeVisible();
  await form.getByRole("button", { name: "Done" }).click();
  await expect(form).toBeHidden();
  await expect(event.getByText("8 reviews")).toBeVisible();
  await expect(event.getByText("Ci torno di sicuro.")).toBeVisible();

  await event.getByRole("button", { name: "Edit" }).click();
  await expect(form.getByLabel("Name to show")).toHaveValue("Dora");
  await form.getByRole("radio", { name: "4 stars" }).check({ force: true });
  await send.click();
  await expect(form.getByText("Thank you, it's online")).toBeVisible();
  await form.getByRole("button", { name: "Done" }).click();
  await expect(form).toBeHidden();
  await expect(event.getByRole("listitem", { name: "4 stars: 3" })).toBeAttached();

  await event.getByRole("button", { name: "Delete" }).click();
  await expect(event.getByText("7 reviews")).toBeVisible();
});
