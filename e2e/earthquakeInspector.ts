import type { Page } from "@playwright/test";

export const reportButtons = (page: Page) => page.locator("#recent-earthquakes li > button");

async function openDisclosure(page: Page, title: string) {
  const summary = page.locator("summary").filter({ hasText: title });
  if (!(await summary.evaluate((node) => (node.parentElement as HTMLDetailsElement).open))) {
    await summary.click();
  }
}

export const openEarthquakeTools = (page: Page) => openDisclosure(page, "Timeline and controls");
export const openNearbyEarthquakes = (page: Page) => openDisclosure(page, "Nearby earthquakes");

export async function openFullReport(page: Page) {
  await page.getByRole("button", { name: "Open full report", exact: true }).press("Enter");
}
