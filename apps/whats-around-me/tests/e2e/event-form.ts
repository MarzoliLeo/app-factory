import { expect, type Page } from "@playwright/test";

/** Goes on to the next question, whose title says that the one before was fine. */
export async function goOn(page: Page, question: string): Promise<void> {
  await page.locator("button[type=submit]", { hasText: "Next" }).click();
  await expect(page.getByRole("heading", { name: question })).toBeVisible();
}

/** "When": today only, with a single tap. */
export async function chooseToday(page: Page, startTime?: string): Promise<void> {
  await page.getByRole("grid").getByRole("button", { name: /Today/ }).click();
  if (startTime) await page.getByLabel("Starts").selectOption(startTime);
}

/** "Where": the search starts by itself on leaving the field; with a single answer there is nothing to choose. */
export async function findPlace(page: Page): Promise<void> {
  const address = page.getByLabel("Address", { exact: true });
  await address.fill("sala di prova cesena");
  await address.press("Tab");
  await expect(page.getByText("Place found")).toBeVisible();
  await expect(address).toHaveValue("Via Roma 12, Cesena");
}

/** The first three questions of a new event, up to the details. */
export async function answerUpToDetails(page: Page, { title, kind }: { title: string; kind: string }): Promise<void> {
  await page.getByRole("textbox", { name: "Title" }).fill(title);
  await page.getByText(kind, { exact: true }).click();
  await goOn(page, "When does it start?");
  await chooseToday(page);
  await goOn(page, "Where is it?");
  await findPlace(page);
  await goOn(page, "Tell the details");
}
