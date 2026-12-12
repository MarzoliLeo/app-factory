import { expect, test } from "@playwright/test";

// Cards show the source's picture (or a placeholder icon); the open card shows it in large with its credit.

test("cards show the event picture, and the open card credits it", async ({ page }) => {
  await page.goto("/?q=Cesena");
  const card = page.locator(".event-card").first();
  await expect(card.locator(".photo-frame, .photo-placeholder").first()).toBeVisible();

  const picture = card.locator("img.event-photo").first();
  test.skip((await picture.count()) === 0, "The first event near Cesena has no picture today");
  await expect(picture).toHaveAttribute("src", /^https:\/\//);
  await expect(card.locator(".photo-frame").first()).toHaveAttribute("data-state", "loaded");

  await card.locator("summary").click();
  await expect(card.locator("figure img.event-photo")).toBeVisible();
  await expect(card.locator("figcaption")).toContainText("Photo:");
});
