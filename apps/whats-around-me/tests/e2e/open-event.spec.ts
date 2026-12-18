import { expect, test, type Page } from "@playwright/test";

// An event opens over the list, in a window of its own. The address remembers it, so Back closes it.

test("tapping a card opens the whole event, without searching again, and Back closes it", async ({ page }) => {
  await page.goto("/?q=Cesena");
  const title = await firstTitle(page);
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes(".data")) requests.push(request.url());
  });

  await page.getByRole("link", { name: title }).click();
  const event = page.getByRole("dialog", { name: title });
  await expect(event).toBeVisible();
  await expect(event.getByRole("link", { name: "Directions" })).toBeVisible();
  await expect(event.getByText("from where you are")).toBeVisible();
  await expect(event.getByText(/^Information adapted from/)).toBeVisible();

  await page.goBack();
  await expect(event).toBeHidden();
  await expect(page).toHaveURL(/\/\?q=Cesena$/);
  expect(requests).toEqual([]);
});

test("an open event survives a reload, and its own button closes it", async ({ page }) => {
  await page.goto("/?q=Cesena");
  const title = await firstTitle(page);
  await page.getByRole("link", { name: title }).click();
  const event = page.getByRole("dialog", { name: title });
  await expect(event).toBeVisible();

  await page.reload();
  await expect(event).toBeVisible();
  await event.getByRole("button", { name: "Back to events" }).click();
  await expect(event).toBeHidden();
  await expect(page).toHaveURL(/\/\?q=Cesena$/);
});

test("an event opened from a pasted address closes on the list", async ({ page }) => {
  await page.goto("/?q=Cesena");
  const title = await firstTitle(page);
  await page.getByRole("link", { name: title }).click();
  await expect(page).toHaveURL(/#event\//);
  const address = page.url();

  const other = await page.context().newPage();
  await other.goto(address);
  const event = other.getByRole("dialog", { name: title });
  await event.getByRole("button", { name: "Back to events" }).click();
  await expect(event).toBeHidden();
  await expect(other).toHaveURL(/\/\?q=Cesena$/);
});

test("closing an event leaves the list as it was, without drawing it again", async ({ page }) => {
  // Searched by hand: the bar moves with a view transition, which must not play again when the event closes.
  await page.goto("/");
  const search = page.getByRole("searchbox");
  await search.fill("Cesena");
  await expect(page.getByRole("button", { name: "Clear" })).toBeVisible(); // the page is ready
  await search.press("Enter");
  const title = await firstTitle(page);
  const card = await page.locator(".event-card").first().elementHandle();
  await page.getByRole("link", { name: title }).click();
  const event = page.getByRole("dialog", { name: title });
  await expect(event).toBeVisible();

  await page.evaluate(`addEventListener("animationstart", (started) => {
    if (started.animationName.includes("view-transition")) document.body.dataset.pageMoved = "yes";
  })`);
  await event.getByRole("button", { name: "Back to events" }).click();
  await expect(event).toBeHidden();
  // The very same card is still on the page, and the page under the event did not fade or move.
  expect(await card?.evaluate((element) => element.isConnected)).toBe(true);
  await expect(page.locator("body[data-page-moved]")).toHaveCount(0);
});

async function firstTitle(page: Page): Promise<string> {
  return (await page.locator(".event-card h3").first().textContent()) ?? "";
}
