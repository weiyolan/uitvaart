import { expect, test, type Page } from "@playwright/test";

/* Milo's contact details come from ONE place (Studio → Op elke pagina → Bedrijfsgegevens):
   every footer / contact window shows the same phone, e-mail and Instagram, and the
   artist chapter has no footer, only the Contact window. */
async function links(page: Page, scope: string) {
  const el = page.locator(scope).first();
  const href = (sel: string) => el.locator(sel).first().getAttribute("href");
  return { tel: await href('a[href^="tel:"]'), mail: await href('a[href^="mailto:"]') };
}

test("same phone + e-mail in the private, service and corporate footers and the artist window", async ({ page }) => {
  await page.goto("/nl/prive");
  const prive = await links(page, "footer.foot");
  expect(prive.tel).toMatch(/^tel:\+\d{8,}$/);
  expect(prive.mail).toMatch(/^mailto:.+@.+/);

  await page.goto("/nl/diensten/uitvaart");
  expect(await links(page, "footer.foot")).toEqual(prive);

  await page.goto("/en/corporate");
  expect(await links(page, "footer")).toEqual(prive);

  await page.goto("/fr/artist/talvez-ao");
  await page.getByRole("button", { name: "Contact" }).click();
  expect(await links(page, "dialog.aw-contact")).toEqual(prive);
});

test("private footer: VAT labelled per language, copyright from the Studio name + current year", async ({ page }) => {
  await page.goto("/fr/prive");
  const foot = page.locator("footer.foot");
  await expect(foot).toContainText(/TVA BE/);
  await expect(foot).toContainText(`© ${new Date().getFullYear()} Milo Weiler. Tous droits réservés.`);
});

test("artist: no footer; Contact opens a dialog with VAT, closes with Escape and outside click", async ({ page, isMobile }) => {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push(e.message));
  for (const url of ["/en/artist", "/en/artist/talvez-ao"]) {
    await page.goto(url);
    await expect(page.locator(".artist footer")).toHaveCount(0);
  }
  const button = page.getByRole("button", { name: "Contact" });
  const dialog = page.getByRole("dialog");
  await button.click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(/VAT BE/);
  await expect(dialog.locator('a[href^="https://wa.me/"]')).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(button).toBeFocused();

  await button.click();
  await expect(dialog).toBeVisible();
  // a click beside the card (on the backdrop)
  await page.mouse.click(isMobile ? 195 : 200, isMobile ? 120 : 600);
  await expect(dialog).toBeHidden();
  expect(errs).toEqual([]);
});
