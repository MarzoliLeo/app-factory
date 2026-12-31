import { expect, test, type Page } from "@playwright/test";

import { answerUpToDetails, chooseToday, goOn } from "./event-form";
import { localDay } from "./local-day.mjs";
import { signUp } from "./sign-up";

// The limits of each plan, and Pro with the simulated payments of the test mode (SimulatedGateway): never Stripe.

const cesena = "/?lat=44.1390&lon=12.2460";
const piacenza = "/?lat=45.0700&lon=9.7300";
const cards = (page: Page) => page.locator("article.event-card");

test("without an account: one place, then a countdown over the last search and an invitation to sign up", async ({ page }) => {
  await page.goto(cesena);
  await expect(page.getByRole("heading", { name: /events near/ })).toBeVisible();
  await expect(cards(page)).toHaveCount(10);
  await page.goto(piacenza);
  const limit = page.getByRole("dialog", { name: "You can search another place in" });
  await expect(limit.getByRole("timer", { name: /5 h|4 h 59/ })).toBeVisible();
  await expect(limit.getByText("With a free account you search 5 places every 5 hours")).toBeVisible();
  await expect(limit.getByRole("link", { name: "Create a free account" })).toHaveAttribute("href", "/sign-up");
  await expect(limit.getByRole("link", { name: "Go Pro" })).toHaveAttribute("href", "/sign-up?redirectTo=%2Fplans");
  await expect(page.locator("article.event-card")).toHaveCount(0);
  await limit.getByRole("button", { name: /^Back to/ }).click();
  await expect(limit).toBeHidden();
  await expect(cards(page)).toHaveCount(10);
  // Searched from the bar: the last results stay under the window, and closing it leaves everything as it was.
  await page.getByRole("searchbox").fill("Piacenza");
  await page.getByRole("searchbox").press("Enter");
  await expect(limit).toBeVisible();
  await expect(cards(page)).toHaveCount(10);
  await page.keyboard.press("Escape");
  await expect(limit).toBeHidden();
  await expect(page.getByRole("searchbox")).not.toHaveValue("Piacenza");
  await expect(cards(page)).toHaveCount(10);
  // Other dates of the same place cost nothing.
  await page.goto(`${cesena}&from=${localDay(0)}&to=${localDay(0)}`);
  await expect(cards(page).first()).toBeVisible();
  // A shared event of another place opens, alone.
  await page.goto(`${piacenza}&event=e2e:many-7`);
  await expect(cards(page)).toHaveCount(1);
});

test("who goes Pro without an account signs up, and ends on the plans", async ({ browser }) => {
  const page = await (await browser.newContext({ extraHTTPHeaders: { "cf-connecting-ip": "192.0.2.31" } })).newPage();
  await page.goto(cesena);
  await page.getByRole("link", { name: "Go Pro" }).click();
  await expect(page).toHaveURL(/\/sign-up\?redirectTo=%2Fplans$/);
  // Changing side keeps the way.
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/sign-in\?redirectTo=%2Fplans$/);
  await page.getByRole("link", { name: "Create an account" }).click();
  await expect(page.getByRole("heading", { name: "Join in a minute" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Email").fill("go-pro@example.com");
  await page.getByLabel("Password", { exact: true }).fill("correct-horse-battery");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await page.goto("/dev/mailbox");
  await page.locator("article", { hasText: "go-pro@example.com" }).getByRole("link", { name: /verify-email/ }).first().click();
  await expect(page).toHaveURL(/\/plans$/);
  await expect(page.getByRole("link", { name: "Your plan" })).toBeVisible();
});

test("nobody subscribes or features an event without the right to", async ({ page }) => {
  expect((await page.request.post("/plans", { form: { intent: "subscribe" } })).status()).toBe(401);
  expect((await page.request.post("/plans", { form: { intent: "manage" } })).status()).toBe(401);
  expect((await page.request.post("/my-events", { form: { intent: "feature", id: "x" } })).status()).toBe(401);
  expect((await page.request.post("/stripe/webhook", { data: "{}" })).status()).toBe(400);
  await page.goto("/plans/done?started=1");
  await expect(page).toHaveURL(/\/sign-in\?redirectTo=/);
});

test("free sees 40 events, starts the trial, sees them all, then cancels", async ({ browser }) => {
  // From its own network address: from a single one the app accepts three sign-ups a minute.
  const page = await (await browser.newContext({ extraHTTPHeaders: { "cf-connecting-ip": "192.0.2.10" } })).newPage();
  await signUp(page, "plans@example.com");
  await page.goto(piacenza);
  await expect(page.getByRole("heading", { name: /150 events near/ })).toBeVisible();
  await expect(page.getByText("110 more events around here")).toBeVisible();
  await page.getByRole("link", { name: "See them all with Pro" }).click();

  await expect(page.getByRole("heading", { name: "Choose your plan" })).toBeVisible();
  await expect(page.getByText(/Free for 7 days, then CHF 20 a month\. It renews by itself until you cancel/)).toBeVisible();
  await expect(page.getByText("Payments are being tested")).toBeVisible();
  // Nothing starts without accepting the terms.
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Try it free for 7 days" }).click();
  await expect(page.getByText("We need your confirmation to continue.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Terms of use" }).first()).toHaveAttribute("href", "/terms");
  await page.getByText(/I have read and accept the/).click({ position: { x: 5, y: 5 } });
  await page.getByRole("button", { name: "Try it free for 7 days" }).click();
  await expect(page).toHaveURL(/\/account\?started=1/);
  await expect(page.getByRole("status").filter({ hasText: "Pro is active" })).toBeVisible();
  await expect(page.getByText(/Free trial until .+, then CHF 20 a month/)).toBeVisible();

  await page.goto(piacenza);
  await expect(page.getByRole("heading", { name: /150 events near/ })).toBeVisible();
  await expect(page.getByText(/more events around here/)).toHaveCount(0);

  await page.goto("/account");
  await page.getByRole("button", { name: /Manage subscription/ }).click();
  await expect(page.getByText(/Cancelled: it stays active until/)).toBeVisible();
});

test("a new event: its place is chosen in the list of the field, and Pro features it before it is online", async ({ browser }) => {
  test.slow(); // sign-up, trial and the whole form: many pages in one test
  const page = await (await browser.newContext({ extraHTTPHeaders: { "cf-connecting-ip": "192.0.2.11" } })).newPage();
  await signUp(page, "featuring@example.com");
  // Free: the form says that Pro can do it.
  await page.goto("/my-events/new");
  await page.waitForLoadState("networkidle");
  await answerUpToDetails(page, { title: "Mercatino gratuito", kind: "Festival" });
  await expect(page.getByRole("region", { name: "Feature this event" }).getByRole("link", { name: "Feature it with Pro" })).toBeVisible();
  await page.goto("/plans");
  await page.waitForLoadState("networkidle");
  // Nothing starts without accepting the terms.
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Try it free for 7 days" }).click();
  await expect(page.getByText("We need your confirmation to continue.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Terms of use" }).first()).toHaveAttribute("href", "/terms");
  await page.getByText(/I have read and accept the/).click({ position: { x: 5, y: 5 } });
  await page.getByRole("button", { name: "Try it free for 7 days" }).click();
  await expect(page).toHaveURL(/\/account\?started=1/);

  await page.goto("/my-events/new");
  await page.waitForLoadState("networkidle");
  // What was written before going to the plans is still there.
  await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue("Mercatino gratuito");
  await page.getByRole("button", { name: "Start over" }).click();
  // The empty form takes the place of the written one.
  await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue("");
  await page.getByRole("textbox", { name: "Title" }).fill("Mercatino in evidenza");
  await page.getByText("Festival", { exact: true }).click();
  await goOn(page, "When does it start?");
  await chooseToday(page);
  await goOn(page, "Where is it?");

  const where = page.getByRole("combobox", { name: "Address" });
  await where.fill("two places");
  await where.press("Enter");
  await expect(page.getByRole("option")).toHaveCount(2);
  await where.press("Escape");
  await expect(page.getByRole("option")).toHaveCount(0);
  await where.press("ArrowDown");
  await where.press("ArrowDown");
  await expect(page.getByRole("option", { name: /Teatro di prova/ })).toHaveAttribute("aria-selected", "true");
  await where.press("Enter");
  await expect(where).toHaveValue("Piazza Guidazzi 8, Cesena");
  await expect(page.getByText("Place found")).toBeVisible();

  await goOn(page, "Tell the details");
  await page.getByLabel("Description").fill("Un mercatino di prova.");
  await page.getByRole("textbox", { name: "Organiser" }).fill("Sala di prova");
  await page.getByText("Feature this event").click();
  await page.getByText(/I declare that I have the rights/).click();
  await page.getByRole("button", { name: "Send for review" }).click();
  await expect(page.getByText(/from then on it will be featured/)).toBeVisible();
  await expect(page.getByText("Featured as soon as it is online")).toBeVisible();
  // The trial includes one: the next form says so.
  await page.goto("/my-events/new");
  await page.waitForLoadState("networkidle");
  await answerUpToDetails(page, { title: "Un altro mercatino", kind: "Festival" });
  await expect(page.getByText("The free trial includes one featured event.", { exact: false })).toBeVisible();
});

test("the sources panel says that the featured events are paid", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Sources" }).click();
  await expect(page.getByText("Events with the star are paid promotions")).toBeVisible();
});

test("a town page opens without costing a place, in its own language, and changes with it", async ({ page }) => {
  const answer = await page.goto("/it/cesena");
  expect(answer?.status()).toBe(200);
  await expect(page).toHaveTitle("Eventi a Cesena | What's around me?");
  await expect(page.locator("html")).toHaveAttribute("lang", "it");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://whatsaroundme.app-factory.ch/it/cesena");
  await expect(cards(page)).toHaveCount(10);
  await page.getByRole("link", { name: "Oggi" }).last().click();
  await expect(page.getByRole("heading", { name: "Eventi a Cesena oggi" })).toBeVisible();
  // The one place is still there, and the app goes on in Italian.
  await page.goto(piacenza);
  await expect(page.getByRole("heading", { name: /eventi vicino a/ })).toBeVisible();
  await page.goto("/it/cesena/mostre");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Account e lingua" }).click();
  await page.getByRole("button", { name: "en", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/cesena\/exhibitions$/);
  await expect(page.getByRole("heading", { name: "Exhibitions in Cesena" })).toBeVisible();
  expect((await page.goto("/it/atlantide"))?.status()).toBe(404);
});

test("the search engines find the list of pages", async ({ page }) => {
  const sitemap = await page.request.get("/sitemap.xml");
  expect(sitemap.headers()["content-type"]).toContain("application/xml");
  expect(await sitemap.text()).toContain("/it/cesena</loc>");
  expect(await (await page.request.get("/robots.txt")).text()).toContain("sitemap.xml");
});

test("a promotional code gives a month of Pro without paying, once", async ({ browser }) => {
  const page = await (await browser.newContext({ extraHTTPHeaders: { "cf-connecting-ip": "192.0.2.30" } })).newPage();
  await signUp(page, "promo@example.com");
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "Redeem a promotional code" }).click();
  await page.getByLabel("Code").fill("not-the-code");
  await page.getByRole("button", { name: "Redeem" }).click();
  await expect(page.getByText("This code is not valid.")).toBeVisible();
  await page.getByLabel("Code").fill("test code");
  await page.getByRole("button", { name: "Redeem" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Code redeemed" })).toBeVisible();
  await expect(page.getByText(/Free until .+ You pay nothing/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Redeem a promotional code" })).toHaveCount(0);
  await page.goto(piacenza);
  await expect(page.getByRole("heading", { name: /150 events near/ })).toBeVisible();
  await expect(page.getByText(/more events around here/)).toHaveCount(0);
});

test("the legal pages open for everyone, in both languages", async ({ page }) => {
  expect((await page.request.post("/account", { form: { intent: "redeem-code", code: "TEST-CODE" } })).status()).toBe(401);
  await page.goto("/sign-up");
  await expect(page.getByRole("link", { name: "Terms of use" })).toHaveAttribute("href", "/terms");
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Privacy", level: 1 })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "Terms of use" }).click();
  await expect(page.getByRole("heading", { name: "Terms of use", level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Account and language" }).click();
  await page.getByRole("button", { name: "it", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Condizioni d'uso", level: 1 })).toBeVisible();
});
