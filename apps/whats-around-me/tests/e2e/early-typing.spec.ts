import { expect, test, type Page } from "@playwright/test";

import { tapUntil } from "./tap-until";

// On a slow connection the page is visible, and can be typed in, before its JavaScript arrives.

test("a place typed before the page is ready stays in the search bar", async ({ page }) => {
  const javaScriptArrives = await openWithoutJavaScript(page, "/");
  const search = page.getByRole("searchbox");
  await search.fill("Cesena");
  javaScriptArrives();

  // The button to clear the text comes from React: the page is ready, and it knows about the text.
  await expect(page.getByRole("button", { name: "Clear" })).toBeVisible();
  await expect(search).toHaveValue("Cesena");
});

for (const path of ["/sign-up", "/sign-in"]) {
  test(`email and password typed before ${path} is ready stay there`, async ({ page }) => {
    const javaScriptArrives = await openWithoutJavaScript(page, path);
    await page.getByLabel("Email").fill("early@example.com");
    const password = page.getByLabel("Password", { exact: true });
    await password.fill("typed-before-react");
    javaScriptArrives();

    // "Show password" works only once the page is ready.
    await tapUntil(page.getByRole("button", { name: "Show password" }), page.getByRole("button", { name: "Hide password" }));
    await expect(page.getByLabel("Email")).toHaveValue("early@example.com");
    await expect(password).toHaveValue("typed-before-react");
  });
}

/** Opens the page and holds back the script that starts React, until the returned function is called. */
async function openWithoutJavaScript(page: Page, path: string): Promise<() => void> {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route(/entry\.client/, async (route) => {
    await released;
    await route.continue();
  });
  await page.goto(path, { waitUntil: "commit" });
  return release;
}
