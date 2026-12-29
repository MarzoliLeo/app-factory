import type { Page } from "@playwright/test";

/** How long the sheet takes to come up: a tap on its way is read as a drag, which closes it. */
const SHEET_OPENS_MS = 500;

/** Today only, in the calendar that opens from "When": two taps on the same day make a one-day range. */
export async function chooseToday(page: Page, startTime?: string): Promise<void> {
  await page.getByRole("button", { name: /^When/ }).click();
  await page.waitForTimeout(SHEET_OPENS_MS);
  const today = page.getByRole("grid").getByRole("button", { name: /Today/ });
  await today.click();
  await today.click();
  if (startTime) await page.getByLabel("Starts").selectOption(startTime);
  await page.getByRole("button", { name: "Done" }).click();
}
