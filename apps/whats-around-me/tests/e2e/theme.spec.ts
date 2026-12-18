import { expect, test } from "@playwright/test";

import { tapUntil } from "./tap-until";

test("the theme picked in the account menu shows at once and is there from the first moment after a reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const root = page.locator("html");
  const toDark = page.getByRole("button", { name: "Dark theme" });
  await tapUntil(page.getByRole("button", { name: "Account and language" }), toDark);
  await toDark.click();
  await expect(root).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(18, 16, 16)");

  // The server already writes it in the HTML: no flash of the other theme.
  const html = await (await page.request.get("/")).text();
  expect(html).toMatch(/<html[^>]*data-theme="dark"/);

  await page.reload();
  const toLight = page.getByRole("button", { name: "Light theme" });
  await tapUntil(page.getByRole("button", { name: "Account and language" }), toLight);
  await toLight.click();
  await expect(root).toHaveAttribute("data-theme", "light");
});
