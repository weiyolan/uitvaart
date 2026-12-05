import { expect, test } from "@playwright/test";

/* Selection screen with 3 panels: Privé · Artist · Corporate. */
test("three panels in order, each a real link", async ({ page }) => {
  await page.goto("/nl");
  const links = page.locator(".swx a.sw-p");
  await expect(links).toHaveCount(3);
  expect(await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(["/nl/prive", "/nl/artist", "/nl/corporate"]);
  await expect(page.locator(".sw-or")).toHaveCount(2);
});

test("click artist → artist chapter, then 'last visited' on that panel", async ({ page }) => {
  await page.goto("/en");
  await page.locator(".sw-artist .sw-txt").click();
  await expect(page).toHaveURL(/\/en\/artist$/, { timeout: 10_000 });
  await page.goto("/en");
  await expect(page.locator(".sw-artist .sw-last")).toBeVisible();
});

test("hover widens the hot panel (desktop)", async ({ page, isMobile }) => {
  test.skip(isMobile, "no hover on phones");
  await page.goto("/en");
  await page.locator(".sw-corporate .sw-txt").hover();
  await expect(page.locator(".swx")).toHaveAttribute("data-hot", "corporate");
});
