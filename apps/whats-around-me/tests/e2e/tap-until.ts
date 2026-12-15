import { expect, type Locator } from "@playwright/test";

/**
 * Taps a button until what it opens is there, as a person would. Right after a page loads, a tap can come before
 * React has started: nothing happens, and one taps again.
 */
export async function tapUntil(button: Locator, shown: Locator): Promise<void> {
  await expect(async () => {
    if (!(await shown.isVisible())) await button.click({ timeout: 1_000 });
    await expect(shown).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
}
