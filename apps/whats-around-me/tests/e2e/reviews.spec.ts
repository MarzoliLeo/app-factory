import { expect, test, type Page } from "@playwright/test";

import { signUp } from "./sign-up";

// Seven invented reviews (seed-events.mjs) of an exhibition that has already started.
const EVENT = "/?q=Cesena&event=e2e%3Arunning-1#event/e2e%3Arunning-1";
const open = (page: Page) => page.getByRole("dialog", { name: "Exhibition already on 1" });

test("anyone reads them: every one is counted, the positive ones come first", async ({ page }) => {
  await page.goto(EVENT);
  const event = open(page);
  await expect(event.getByRole("heading", { name: "Reviews" })).toBeVisible();
  await expect(event.getByText("3.7", { exact: true })).toBeVisible();
  await expect(event.getByText("7 reviews")).toBeVisible();
  await expect(event.getByRole("listitem", { name: "1 star: 1" })).toBeAttached();
  await expect(event.locator("article")).toHaveCount(3);
  await page.waitForLoadState("networkidle");

  await event.getByRole("button", { name: "Read them all (7)" }).click();
  await expect(event.locator("article")).toHaveCount(7);
  expect(await event.locator("article").evaluateAll((all) => all.map((one) => one.querySelector("p")!.textContent))).toEqual(["Marta", "Paolo R.", "Sam", "Giulia", "Nadia", "Luca", "Ivo"]);
  await event.getByRole("button", { name: "Most recent" }).click();
  await expect(event.locator("article").first()).toContainText("Ivo");
  await expect(event.getByRole("link", { name: "Write a review" })).toHaveAttribute("href", /^\/sign-in\?redirectTo=/);
});

test("an event that has not started and has none says nothing about them", async ({ page }) => {
  const answered = page.waitForResponse((response) => response.url().includes("/event-reviews"));
  await page.goto("/?q=Cesena&event=e2e%3Aday-5#event/e2e%3Aday-5");
  expect((await answered).status()).toBe(200);
  await expect(page.getByRole("dialog", { name: "Fair of day 5" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Reviews" })).toHaveCount(0);
});

test("someone with an account writes one, changes it, and deletes it", async ({ browser }) => {
  test.slow(); // a sign-up and many pages
  // From a network address of its own: from a single one the app accepts three sign-ups a minute.
  const page = await (await browser.newContext({ extraHTTPHeaders: { "cf-connecting-ip": "192.0.2.8" } })).newPage();
  expect((await page.request.post("/event-reviews", { form: { intent: "write", event: "e2e:running-1", stars: "5", authorName: "X" } })).status()).toBe(401);
  await signUp(page, "critic@example.com");
  await page.goto(EVENT);
  const event = open(page);
  await expect(event.getByRole("button", { name: "Write a review" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await event.getByRole("button", { name: "Write a review" }).click();
  const form = page.getByRole("dialog", { name: "How was it?" });
  await form.getByRole("button", { name: "Publish the review" }).click();
  await expect(form.getByText("Choose from 1 to 5 stars.")).toBeVisible();
  await expect(form.getByText(/Write a name of 2 to 40/)).toBeVisible();

  await form.getByRole("radio", { name: "5 stars" }).check({ force: true });
  await expect(form.getByText("Wonderful")).toBeVisible();
  await form.getByLabel("Tell us about it (optional)").fill("Ci torno di sicuro.");
  await form.getByLabel("Name to show").fill("Dora");
  await form.getByRole("button", { name: "Publish the review" }).click();
  await expect(form).toBeHidden();
  await expect(event.getByText("8 reviews")).toBeVisible();
  await expect(event.getByText("Ci torno di sicuro.")).toBeVisible();

  await event.getByRole("button", { name: "Edit" }).click();
  await expect(form.getByLabel("Name to show")).toHaveValue("Dora");
  await form.getByRole("radio", { name: "4 stars" }).check({ force: true });
  await form.getByRole("button", { name: "Publish the review" }).click();
  await expect(form).toBeHidden();
  await expect(event.getByRole("listitem", { name: "4 stars: 3" })).toBeAttached();

  await event.getByRole("button", { name: "Delete" }).click();
  await expect(event.getByText("7 reviews")).toBeVisible();
});
