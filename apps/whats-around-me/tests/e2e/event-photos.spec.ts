import { expect, test } from "@playwright/test";

// Cards show our illustrative image (or a placeholder icon) with words on it that say so; the sources' photos are not shown.

test("an illustrative image says on itself that it is not a photo of the event, on the card and in the open event", async ({ page }) => {
  await page.goto("/?q=Cesena");
  const card = page.locator(".event-card").first();
  const picture = card.locator("img.event-photo").first();
  await expect(picture).toHaveAttribute("src", "/illustrations/fair/fair-01.webp");
  await expect(card.locator(".photo-frame").first()).toHaveAttribute("data-state", "loaded");
  await expect(card.getByText("Illustrative image", { exact: true })).toBeVisible();
  await expect(card.getByRole("button", { name: "Illustrative image" })).toHaveCount(0);

  await page.waitForLoadState("networkidle");
  const title = (await card.locator("h3").textContent()) ?? "";
  await card.getByRole("link", { name: title }).click();
  const event = page.getByRole("dialog", { name: title });
  await expect(event.locator("img.event-photo")).toBeVisible();
  await expect(event.getByText("Illustrative image, not a photo of the event")).toBeVisible();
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
