import { expect, test } from "@playwright/test";

// Cards show the source's picture (or a placeholder icon); the open event shows it in large, its credit behind an "i".

test("cards show the event picture, and the open event credits it", async ({ page }) => {
  await page.goto("/?q=Cesena");
  const card = page.locator(".event-card").first();
  await expect(card.locator(".photo-frame, .photo-placeholder").first()).toBeVisible();

  const picture = card.locator("img.event-photo").first();
  await expect(picture).toHaveAttribute("src", /^https:\/\//);
  await expect(card.locator(".photo-frame").first()).toHaveAttribute("data-state", "loaded");

  const title = (await card.locator("h3").textContent()) ?? "";
  await card.getByRole("link", { name: title }).click();
  const event = page.getByRole("dialog", { name: title });
  await expect(event.locator("img.event-photo")).toBeVisible();
  // The credit waits behind the "i" on the photo, so the page is not filled with licences.
  await expect(event.getByText(/^Photo:/)).toHaveCount(0);
  await event.getByRole("button", { name: "About the photo" }).click();
  await expect(page.getByRole("dialog").filter({ hasText: /^Photo:/ })).toBeVisible();
});
