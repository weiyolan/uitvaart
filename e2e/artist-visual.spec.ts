import { expect, test, type Page } from "@playwright/test";

/* Visual regression for the stable parts of the artist chapter (NOT the carousel). Sanity photos are masked.
   Baselines: `E2E_BASE_URL=... npx playwright test e2e/artist-visual.spec.ts --update-snapshots`. */
test.use({ reducedMotion: "reduce" });
const SHOT = { animations: "disabled", maxDiffPixelRatio: 0.02 } as const;
const URL = "/nl/artist/talvez-ao";

async function load(page: Page) {
  await page.goto(URL);
  await expect(page.locator("h1")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
}
const images = (page: Page) => page.locator(".artist img, .artist video, .artist canvas");

test("project header + nav", async ({ page, isMobile }) => {
  await load(page);
  await expect(page).toHaveScreenshot("project-top.png", {
    ...SHOT,
    clip: { x: 0, y: 0, width: isMobile ? 390 : 1440, height: isMobile ? 360 : 420 },
    mask: [images(page)],
  });
});

test("desktop navigation", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop navigation only");
  await load(page);
  await expect(page.locator('nav[data-transition="nav"]')).toHaveScreenshot("nav-desktop.png", { ...SHOT, mask: [images(page)] });
});

test("mobile menu open", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile menu only");
  await load(page);
  await page.getByRole("button", { name: /menu/i }).click();
  const toggle = page.getByRole("button", { name: /menu/i });
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await page.waitForTimeout(1200); // staggered item fade-in
  await expect(page).toHaveScreenshot("menu-mobile-open.png", { ...SHOT, mask: [images(page)] });
});

test("footer", async ({ page }) => {
  await load(page);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(1000);
  const footer = page.locator("div.force-dark.bg-linear-to-b").last();
  await expect(footer).toBeVisible();
  await expect(footer).toHaveScreenshot("footer.png", { ...SHOT, mask: [images(page)] });
});
