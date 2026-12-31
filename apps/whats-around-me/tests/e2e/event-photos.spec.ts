import { expect, test } from "@playwright/test";

// Cards show the event's own photo when we keep a copy of it, otherwise an abstract image that says so, otherwise a
// placeholder; never a file of the source's server.

const PHOTO = "/source-pictures/e2e/0123456789abcdef0123456789abcdef.webp";

test("the event's photo is on the card, and whole with its author in the open event", async ({ page }) => {
  await page.goto("/?q=Cesena");
  const card = page.locator(".event-card").first();
  await expect(card.locator("img.event-photo").first()).toHaveAttribute("src", PHOTO);
  await expect(card.locator(".photo-frame").first()).toHaveAttribute("data-state", "loaded");
  // It is a real photo: nothing says otherwise.
  await expect(card.getByText("Illustrative image")).toHaveCount(0);

  await page.waitForLoadState("networkidle");
  const title = (await card.locator("h3").textContent()) ?? "";
  await card.getByRole("link", { name: title }).click();
  const event = page.getByRole("dialog", { name: title });
  await expect(event.locator("img.event-photo")).toBeVisible();
  await event.getByRole("button", { name: "Whose photo it is" }).locator("svg").click();
  const credit = event.getByRole("button", { name: "Photo: Archivio di prova" });
  await expect(credit.getByText("Photo: Archivio di prova")).toBeVisible();
  await credit.click();
  await expect(credit).toHaveCount(0);
  // Whole, with a tap: the fixture is 3:2, and nothing is cut off.
  await event.getByRole("button", { name: "See the whole photo" }).click();
  const whole = page.getByRole("dialog", { name: "See the whole photo" });
  await expect.poll(async () => { const box = await whole.locator("img").boundingBox(); return box && Math.round((box.width / box.height) * 10); }).toBe(15);
  await whole.getByRole("button", { name: "Close" }).click();
  await expect(whole).toBeHidden();
  await expect(event).toBeVisible();
});

test("an event with several photos shows them all, one at a time", async ({ page }) => {
  await page.goto("/?q=Cesena");
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "Fair of day 3" }).click();
  const gallery = page.getByRole("dialog", { name: "Fair of day 3" }).getByRole("group", { name: "3 photos" });
  await expect(gallery.locator("img")).toHaveCount(3);
  await expect(gallery.getByText("Photo 1 of 3")).toBeAttached();
  const strip = gallery.locator("div").first();
  await strip.evaluate((element) => element.scrollTo({ left: element.clientWidth * 2, behavior: "instant" }));
  await expect(gallery.getByText("Photo 3 of 3")).toBeAttached();
});

test("a photo that is only on the source's server is not shown", async ({ page }) => {
  await page.goto("/?q=Cesena");
  await expect(page.locator(".event-card").filter({ hasText: "Fair of day 1" }).first().locator(".photo-placeholder").first()).toBeVisible();
  await expect(page.locator('img[src^="https://"]')).toHaveCount(0);
});

test("an event without a photo shows an abstract image, and says that it is one", async ({ page }) => {
  await page.goto("/?q=Cesena&event=e2e%3Arunning-2#event/e2e%3Arunning-2");
  const event = page.getByRole("dialog", { name: "Exhibition already on 2" });
  await expect(event.locator("img.event-photo")).toHaveAttribute("src", "/illustrations/fair/paper-01.webp");
  await expect(event.locator(".photo-frame")).toHaveAttribute("data-state", "loaded");
  await expect(event.getByText("Illustrative image")).toBeVisible();
});

test("only the listed pictures are served", async ({ request }) => {
  const photo = await request.get(PHOTO);
  expect(photo.status()).toBe(200);
  expect(photo.headers()["content-type"]).toBe("image/webp");
  expect(photo.headers()["cache-control"]).toBe("public, max-age=3600");
  for (const path of ["/source-pictures/e2e/ffffffffffffffffffffffffffffffff.webp", "/source-pictures/e2e/..%2F..%2Fsecret.webp", "/illustrations/fair/fair-01.webp", "/illustrations/fair/..%2F..%2Fsecret.webp"]) {
    expect((await request.get(path)).status()).toBe(404);
  }
});
