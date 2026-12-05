import { expect, test } from "@playwright/test";

/* SEO surface: sitemap.xml, robots.txt, llms.txt and per-page share/hreflang tags. */

test("sitemap: one <url> per locale with hreflang + x-default, lastmod, images", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const p of ["/prive", "/artist", "/en", "/fr", "/en/prive", "/fr/corporate", "/en/artist", "/fr/diensten/uitvaart"]) {
    expect(xml).toMatch(new RegExp(`<loc>[^<]*${p.replace(/\//g, "\\/")}</loc>`));
  }
  expect(xml).toContain('hreflang="x-default"');
  expect(xml).toMatch(/\/corporate\/work\/[^<]+<\/loc>/);
  expect(xml).toMatch(/\/artist\/[^<]+<\/loc>/);
  expect(xml).toContain("<image:loc>");
  const urls = (xml.match(/<url>/g) ?? []).length;
  expect((xml.match(/<lastmod>/g) ?? []).length).toBe(urls);
  expect(xml).not.toContain("/studio");
});

test("robots: private paths blocked, AI bots addressed, sitemap linked", async ({ request }) => {
  const txt = await (await request.get("/robots.txt")).text();
  expect(txt).toContain("Disallow: /studio");
  for (const bot of ["GPTBot", "ClaudeBot", "PerplexityBot", "OAI-SearchBot", "Google-Extended"]) expect(txt).toContain(`User-Agent: ${bot}`);
  expect(txt).toMatch(/Sitemap: .*\/sitemap\.xml/);
});

test("llms.txt: markdown map with every section", async ({ request }) => {
  const res = await request.get("/llms.txt");
  expect(res.status()).toBe(200);
  const md = await res.text();
  expect(md.startsWith("# Milo Weiler")).toBe(true);
  for (const h of ["## Main pages", "## Private services", "## Corporate work", "## Artist projects"]) expect(md).toContain(h);
  expect(md).toMatch(/\]\(https?:\/\/[^)]+\/en\/artist\/[^)]+\)/);
});

for (const path of ["/", "/en/prive", "/fr/diensten/uitvaart", "/en/corporate", "/artist"]) {
  test(`share tags: ${path}`, async ({ page }) => {
    await page.goto(path);
    const meta = (sel: string) => page.locator(sel).first().getAttribute("content");
    expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toMatch(path === "/" ? /^https?:\/\/[^/]+\/?$/ : new RegExp(`[^/]${path}$`));
    expect(await page.locator('link[rel="alternate"][hreflang="x-default"]').count()).toBe(1);
    expect(await meta('meta[property="og:title"]')).toBeTruthy();
    const desc = await meta('meta[name="description"]');
    expect(desc).toBeTruthy();
    expect(desc!.length).toBeLessThanOrEqual(161);
    expect(desc).not.toContain("\n");
    expect(await meta('meta[property="og:image"]')).toContain("fm=jpg");
    expect(await meta('meta[property="og:site_name"]')).toBe("Milo Weiler");
    expect(await meta('meta[property="og:locale"]')).toMatch(/^(nl_BE|en_GB|fr_BE)$/);
    expect(await meta('meta[name="twitter:card"]')).toBe("summary_large_image");
  });
}

/* Dutch has no URL prefix: no page may link to /nl… (that would cost a 308 hop). */
for (const path of ["/", "/prive", "/diensten/uitvaart", "/corporate", "/artist", "/artist/talvez-ao", "/en/artist", "/fr/prive"]) {
  test(`no /nl links: ${path}`, async ({ page }) => {
    await page.goto(path);
    const bad = await page.$$eval("a[href], link[href]", (els) =>
      els.map((e) => e.getAttribute("href") ?? "").filter((h) => /^(https?:\/\/[^/]+)?\/nl(\/|$|\?|#)/.test(h)),
    );
    expect(bad).toEqual([]);
  });
}
