import { expect, test } from "@playwright/test";

// Cards show our illustrative image (or a placeholder icon), always with an "i" that says so; the sources' photos are not shown.

test("the i on an illustrative image says that it is not a photo of the event, on the card and in the open event", async ({ page }) => {
  await page.goto("/?q=Cesena");
  await page.waitForLoadState("networkidle"); // the "i" answers only once React has started
  const card = page.locator(".event-card").first();
  await expect(card.locator(".photo-frame, .photo-placeholder").first()).toBeVisible();

  const picture = card.locator("img.event-photo").first();
  await expect(picture).toHaveAttribute("src", "/illustrations/fair/fair-01.webp");
  await expect(card.locator(".photo-frame").first()).toHaveAttribute("data-state", "loaded");
  const note = page.getByText("it is not a photo of this event");
  await card.getByRole("button", { name: "Illustrative image" }).click();
  await expect(note).toBeVisible();
  // It explains the picture without opening the event under it.
  await expect(page).toHaveURL(/\/\?q=Cesena$/);
  await page.keyboard.press("Escape");
  await expect(note).toHaveCount(0);

  const title = (await card.locator("h3").textContent()) ?? "";
  await card.getByRole("link", { name: title }).click();
  const event = page.getByRole("dialog", { name: title });
  await expect(event.locator("img.event-photo")).toBeVisible();
  await event.getByRole("button", { name: "Illustrative image" }).click();
  await expect(note).toBeVisible();
  await page.keyboard.press("Escape");
  // The source's photo and its credit are gone.
  await expect(event.getByRole("button", { name: "About the photo" })).toHaveCount(0);
  await expect(page.locator('img[src^="https://"]')).toHaveCount(0);
});

test("only the listed illustrative images are served", async ({ request }) => {
  const image = await request.get("/illustrations/fair/fair-01.webp");
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toBe("image/webp");
  expect(image.headers()["cache-control"]).toContain("immutable");
  expect((await request.get("/illustrations/fair/fair-99.webp")).status()).toBe(404);
  expect((await request.get("/illustrations/fair/..%2F..%2Fsecret.webp")).status()).toBe(404);
});
