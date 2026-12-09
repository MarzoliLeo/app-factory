import { expect, test } from "@playwright/test";

// These tests reach the real event sources and geocoders, so they need an internet connection.

test("picking dates before a place keeps them for the search", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose dates" }).click();
  await page.getByRole("button", { name: "Next 7 days" }).click();
  await expect(page.getByRole("button", { name: "Remove dates" })).toBeVisible();

  await page.getByRole("searchbox", { name: "Where are you?" }).fill("Cesena");
  await page.getByRole("button", { name: "Search" }).click();

  await expect(page).toHaveURL(/q=Cesena&from=\d{4}-\d{2}-\d{2}&to=\d{4}-\d{2}-\d{2}/);
  await expect(page.getByRole("heading", { name: /^Near Cesena · / })).toBeVisible();
});

test("removing the dates searches again over the default window", async ({ page }) => {
  await page.goto("/?q=Cesena&from=2099-01-01&to=2099-01-02");
  await page.getByRole("button", { name: "Remove dates" }).click();
  await expect(page).toHaveURL(/\/\?q=Cesena$/);
  await expect(page.getByRole("heading", { name: "Near Cesena", exact: true })).toBeVisible();
});
