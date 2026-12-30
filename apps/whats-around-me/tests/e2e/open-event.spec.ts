import { expect, test, type Page } from "@playwright/test";

// An event opens over the list, in a window of its own. The address remembers it, so Back closes it.

test("tapping a card opens the whole event, without searching again, and Back closes it", async ({ page }) => {
  await page.goto("/?q=Cesena");
  const title = await firstTitle(page);
  const requests: string[] = [];
  page.on("request", (request) => {
    // The reviews are the one thing asked for when it opens.
    if (request.url().includes(".data") && !request.url().includes("/event-reviews")) requests.push(request.url());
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

test("the window and the picture of an event have one size, whatever the event says", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const heightOf = async (selector: string) => Math.round((await page.locator(selector).first().boundingBox())?.height ?? 0);
  const sizes: number[][] = [];
  // With its own photo, with several, with an abstract image and a long text, and with no picture at all.
  for (const [id, title] of [["day-0", "Fair of day 0"], ["day-3", "Fair of day 3"], ["running-2", "Exhibition already on 2"], ["day-1", "Fair of day 1"]]) {
    await page.goto(`/?q=Cesena&event=e2e%3A${id}#event/e2e%3A${id}`);
    await expect(page.getByRole("dialog", { name: title })).toBeVisible();
    await page.waitForTimeout(500); // the window finishes opening
    sizes.push([await heightOf(".event-details"), await heightOf(".event-details .photo-frame, .event-details .photo-placeholder")]);
  }
  for (const size of sizes) expect(size).toEqual(sizes[0]);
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

test("a shared event opens on this website, also for a visitor whose list stops before it", async ({ page }) => {
  // An event already running comes after all the dated ones: beyond the ten an anonymous visitor sees.
  await page.goto("/?q=Cesena");
  await expect(page.locator(".event-card").first()).toBeVisible();
  await expect(page.locator(".event-card", { hasText: "Exhibition already on 2" })).toHaveCount(0);

  await page.goto("/?q=Cesena&event=e2e%3Arunning-2#event/e2e%3Arunning-2");
  await expect(page.getByRole("dialog", { name: "Exhibition already on 2" })).toBeVisible();
});

test("the arrow in the corner brings a long list back to the search", async ({ page }) => {
  await page.goto("/?q=Cesena");
  const arrow = page.getByRole("button", { name: "Back to top" });
  // Hidden it only fades out (and cannot be reached): its frame says whether it is shown.
  const frame = page.locator(".back-to-top");
  await expect(page.locator(".event-card").first()).toBeVisible();
  // The arrow answers only once React has started.
  await page.waitForLoadState("networkidle");
  await expect(frame).toHaveAttribute("data-shown", "false");
  await page.evaluate("window.scrollTo(0, 2500)");
  await expect(frame).toHaveAttribute("data-shown", "true");
  await arrow.click();
  await expect.poll(() => page.evaluate("window.scrollY")).toBe(0);
});

test("a long description shows its first lines, and Show more opens the rest", async ({ page }) => {
  await page.goto("/?q=Cesena&event=e2e%3Arunning-1#event/e2e%3Arunning-1");
  const event = page.getByRole("dialog", { name: "Exhibition already on 1" });
  const text = event.getByText(/^Una mostra di prova/);
  const closed = (await text.boundingBox())!.height;
  await event.getByRole("button", { name: "Show more" }).click();
  await expect.poll(async () => (await text.boundingBox())!.height).toBeGreaterThan(closed * 2);
  await event.getByRole("button", { name: "Show less" }).click();
  await expect.poll(async () => (await text.boundingBox())!.height).toBeLessThan(closed + 2);
});

test("an event says whether it is free or paid only when the source says so", async ({ page }) => {
  await page.goto("/?q=Cesena&event=e2e%3Aday-0#event/e2e%3Aday-0");
  const paid = page.getByRole("dialog", { name: "Fair of day 0" });
  await expect(paid.getByText("Paid entry")).toBeVisible();
  await expect(paid.getByText("Intero € 10; ridotto € 8")).toBeVisible();

  await page.goto("/?q=Cesena&event=e2e%3Aday-2#event/e2e%3Aday-2");
  const unknown = page.getByRole("dialog", { name: "Fair of day 2" });
  await expect(unknown.getByRole("link", { name: "Directions" })).toBeVisible();
  await expect(unknown.getByText(/entry/)).toHaveCount(0);
});

test("opening an event is counted once, without the person", async ({ page }) => {
  const counted: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/engagement")) counted.push(request.postData() ?? "");
  });
  await page.goto("/?q=Cesena");
  const title = await firstTitle(page);
  const event = page.getByRole("dialog", { name: title });
  for (let time = 0; time < 2; time++) {
    await page.getByRole("link", { name: title }).click();
    await expect(event).toBeVisible();
    await event.getByRole("button", { name: "Back to events" }).click();
    await expect(event).toBeHidden();
  }
  await expect.poll(() => counted.length).toBe(1);
  expect(Object.keys(JSON.parse(counted[0]))).toEqual(["eventId", "action"]);
  expect(JSON.parse(counted[0]).action).toBe("opened");
});
