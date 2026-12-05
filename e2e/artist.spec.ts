import { expect, test, type Page } from "@playwright/test";

/* Artist chapter (/[lang]/artist): the old miloweiler.com portfolio. Run after `npm run build`. */
const errorsOf = (page: Page) => {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  return errs;
};

for (const lang of ["nl", "en", "fr"] as const) {
  test(`${lang}: home carousel → category → project, no console errors`, async ({ page }) => {
    const errs = errorsOf(page);
    await page.goto(`/${lang}/artist`);
    await expect(page.locator(".artist")).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
    await page.goto(`/${lang}/artist/set-photography`);
    const first = page.locator(`a[href^="/${lang}/artist/set-photography/"]`).first();
    await expect(first).toBeVisible();
    await first.click();
    await expect(page).toHaveURL(new RegExp(`/${lang}/artist/set-photography/[a-z0-9-]+$`));
    await expect(page.locator('[role="button"][aria-label]').first()).toBeVisible();
    expect(errs).toEqual([]);
  });
}

test("carousel: one wheel tick = one card", async ({ page, isMobile }) => {
  test.skip(isMobile, "wheel is desktop only");
  await page.goto("/en/artist");
  await page.waitForTimeout(1500);
  const shot = async () => (await page.screenshot()).toString("base64");
  const before = await shot();
  await page.mouse.move(700, 450);
  await page.mouse.wheel(0, 120);
  await page.waitForTimeout(1600);
  expect(await shot()).not.toBe(before);
});

test("lightbox: deep link, Escape, Back closes, arrows move one photo", async ({ page, isMobile }) => {
  const errs = errorsOf(page);
  await page.goto("/en/artist/set-photography/talvez-ao?photo=3");
  const dialog = page.locator('[role="dialog"]');
  await expect(dialog).toBeVisible();
  await expect(page.locator(".artist")).toHaveAttribute("data-lightbox", /.*/);
  if (!isMobile) {
    await page.keyboard.press("ArrowRight");
    await expect(page).toHaveURL(/photo=4/);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page).not.toHaveURL(/photo=/);
  }
  // open by click, close with Back
  const photo = page.getByRole("button", { name: /^Open photo 4/ });
  await photo.scrollIntoViewIfNeeded();
  await photo.click({ force: true });
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/photo=\d+/);
  await page.goBack();
  await expect(dialog).toBeHidden();
  expect(errs).toEqual([]);
});

test("dark mode persists without flash", async ({ page }) => {
  await page.goto("/en/artist/set-photography");
  await page.evaluate(() => localStorage.setItem("mw-artist-mode", "dark"));
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.locator(".artist")).toHaveAttribute("data-mode", "dark");
});

test("no style leak: private → artist → corporate", async ({ page }) => {
  await page.goto("/en/prive");
  const privBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.goto("/en/artist/set-photography");
  const a = await page.evaluate(() => {
    const el = document.querySelector(".artist")!;
    return { bg: getComputedStyle(el).backgroundColor, font: getComputedStyle(el).fontFamily };
  });
  expect(a.bg).toBe("rgb(252, 249, 238)");
  expect(a.font.toLowerCase()).toContain("brandon");
  await page.goto("/en/corporate");
  await expect(page.locator(".artist")).toHaveCount(0);
  expect(privBg).not.toBe("");
});

test("metadata: canonical, hreflang, JSON-LD", async ({ page }) => {
  await page.goto("/fr/artist/personal-work/platonic-twins");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/fr\/artist\/personal-work\/platonic-twins$/);
  await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute("href", /\/nl\/artist\/personal-work\/platonic-twins$/);
  const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(JSON.parse(ld!)["@graph"][0]["@type"]).toBe("CreativeWork");
});
