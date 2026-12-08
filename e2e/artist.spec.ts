import { expect, test, type Page } from "@playwright/test";

/* Artist chapter (/[lang]/artist): flat structure — carousel home + /artist/<slug> project pages. */
const errorsOf = (page: Page) => {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  return errs;
};
const CATEGORIES = ["set-photography", "personal-work", "portraits", "products"];
const counter = (page: Page, n: number, total = 21) => page.getByText(`${String(n).padStart(2, "0")} / ${total}`, { exact: false }).first();

/** slugs (date-desc) from the visually-hidden nav */
async function homeSlugs(page: Page) {
  await page.goto("/artist");
  const hrefs = await page.locator('nav[aria-label="Projecten"] a').evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
  return hrefs.map((h) => h.split("/").pop()!);
}
const openHome = async (page: Page, url = "/artist") => {
  await page.goto(url);
  await expect(page.locator('[data-transition="front-card"]').first()).toBeVisible();
  await page.waitForTimeout(1500); // intro animation + input lock
};

for (const lang of ["nl", "en", "fr"] as const) {
  test(`${lang}: home → project, no console errors`, async ({ page }) => {
    const errs = errorsOf(page);
    const pre = lang === "nl" ? "" : `/${lang}`; // Dutch has no URL prefix
    await page.goto(`${pre}/artist`);
    await expect(page.locator(".artist")).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
    const first = page.locator(`a[href^="${pre}/artist/"]`).first();
    await expect(first).toBeAttached();
    await page.goto((await first.getAttribute("href"))!);
    await expect(page).toHaveURL(new RegExp(`^https?://[^/]+${pre}/artist/[a-z0-9-]+$`));
    await expect(page.locator("h1")).toHaveCount(1);
    expect(errs).toEqual([]);
  });
}

test("home: 21 sr-only project links, no category links", async ({ page }) => {
  const slugs = await homeSlugs(page);
  expect(slugs).toHaveLength(21);
  expect(new Set(slugs).size).toBe(21);
  expect(slugs.slice(0, 2)).toEqual(["alive", "morning-star"]);
  for (const c of CATEGORIES) expect(slugs).not.toContain(c);
});

test("front card click opens the project", async ({ page }) => {
  const errs = errorsOf(page);
  await openHome(page);
  const front = page.locator('[data-transition="front-card"]').first();
  await front.click();
  await expect(page).toHaveURL(/\/artist\/alive$/);
  await expect(page.locator("h1")).toContainText(/alive/i);
  expect(errs).toEqual([]);
});

test("keyboard: ArrowDown → 02 / 21, Enter opens 2nd project", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard navigation is desktop only");
  const slugs = await homeSlugs(page);
  await openHome(page);
  await expect(counter(page, 1)).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await expect(counter(page, 2)).toBeVisible();
  await page.waitForTimeout(1000);
  await page.keyboard.press("ArrowUp");
  await expect(counter(page, 1)).toBeVisible();
  await page.waitForTimeout(1000);
  await page.keyboard.press("ArrowDown");
  await expect(counter(page, 2)).toBeVisible();
  await page.waitForTimeout(1000);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`/artist/${slugs[1]}$`));
  await expect(page.locator("h1")).toBeVisible();
});

test("wheel: one gesture = one step", async ({ page, isMobile }) => {
  test.skip(isMobile, "wheel is desktop only");
  await openHome(page);
  await page.mouse.move(720, 450);
  await page.mouse.wheel(0, 120);
  await expect(counter(page, 2)).toBeVisible();
  await page.waitForTimeout(1000);
  await page.mouse.wheel(0, 120);
  await expect(counter(page, 3)).toBeVisible();
  await page.waitForTimeout(1000);
  await page.mouse.wheel(0, -120);
  await expect(counter(page, 2)).toBeVisible();
  // a burst of ticks within the lock counts once
  await page.waitForTimeout(1000);
  // (dispatched in-page 30 ms apart: page.mouse.wheel waits for the renderer per tick, which under
  // headless software rendering can exceed the snap window and turn the burst into separate gestures)
  await page.evaluate(async () => {
    for (let i = 0; i < 4; i++) {
      window.dispatchEvent(new WheelEvent("wheel", { deltaY: 40, clientX: 720, clientY: 450, bubbles: true, cancelable: true }));
      await new Promise((r) => setTimeout(r, 30));
    }
  });
  await page.waitForTimeout(1200);
  await expect(counter(page, 3)).toBeVisible();
});

test("double flow: a passed card leaves to the top right, on top; tune panel only with ?tune", async ({ page, isMobile }) => {
  test.skip(isMobile, "wheel is desktop only");
  await openHome(page);
  await expect(page.locator("[data-flow-tuner]")).toHaveCount(0);
  const box = (sel: string) => page.locator(sel).first().evaluate((el) => { const b = el.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, z: Number((el as HTMLElement).style.zIndex), o: Number((el as HTMLElement).style.opacity) }; });
  const vw = page.viewportSize()!;
  const front = await box('[data-transition="front-card"]');
  expect(Math.abs(front.x - vw.width / 2)).toBeLessThan(4);
  await page.locator('[data-transition="front-card"]').first().evaluate((el) => (el.id = "leaving"));
  await page.mouse.move(720, 450);
  await page.mouse.wheel(0, 120);
  await expect(counter(page, 2)).toBeVisible();
  await expect.poll(async () => (await box("#leaving")).o).toBe(0);
  const gone = await box("#leaving");
  expect(gone.x).toBeGreaterThan(front.x + 100);
  expect(gone.y).toBeLessThan(front.y - 60);
  expect(gone.z).toBeGreaterThan((await box('[data-transition="front-card"]')).z);
  await page.goto("/artist?tune");
  await expect(page.locator("[data-flow-tuner]")).toBeVisible();
  await page.locator("[data-flow-tuner]").getByRole("button", { name: "close" }).click();
  await expect(page.locator("[data-flow-tuner]")).toHaveCount(0);
});

test("touch: short swipe = one card, long flick scrolls several (momentum)", async ({ page, isMobile }) => {
  test.skip(!isMobile, "touch is phone only");
  await openHome(page);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", y: number) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: 200, y }] });
  const swipe = async (from: number, to: number, step: number, pause: number) => {
    await touch("touchStart", from);
    for (let y = from; y >= to; y -= step) { await touch("touchMove", y); await page.waitForTimeout(pause); }
    await touch("touchEnd", to);
  };
  // slow, short drag (~0.5 card) → exactly the next card
  await swipe(600, 540, 10, 40);
  await expect(counter(page, 2)).toBeVisible();
  await page.waitForTimeout(1500);
  // fast, long flick → lands several cards further
  await swipe(700, 200, 50, 5);
  await page.waitForTimeout(2500);
  const n = Number((await page.locator('[data-transition="bottom-bar"]').innerText()).match(/(\d+)\s*\/\s*\d+/)?.[1]);
  expect(n).toBeGreaterThan(4);
});

test("rail: click neighbours (incl. wrap-around) jumps to that project", async ({ page, isMobile }) => {
  test.skip(isMobile, "rail is desktop only");
  const slugs = await homeSlugs(page);
  const rail = page.locator('[data-transition="rail"] button');
  await openHome(page);
  expect(await rail.count()).toBe(21);
  // the rail only shows a window of ~±3 projects around the active one (far ones are visibility:hidden)
  await expect(rail.nth(14)).toBeHidden();
  await rail.nth(20).click(); // wraps backwards (active 1 → 21)
  await expect(counter(page, 21)).toBeVisible();
  await expect(rail.nth(20)).toHaveAttribute("aria-current", "true");
  await page.waitForTimeout(1200);
  await rail.nth(18).click(); // two before
  await expect(counter(page, 19)).toBeVisible();
  await page.waitForTimeout(1200);
  await rail.nth(20).click();
  await expect(counter(page, 21)).toBeVisible();
  await page.waitForTimeout(1500);
  await page.locator('[data-transition="front-card"]').first().click();
  await expect(page).toHaveURL(new RegExp(`/artist/${slugs[20]}$`));
});

test("?p=<slug> opens on that project and strips the query", async ({ page }) => {
  await openHome(page, "/artist?p=sunflower");
  await expect(counter(page, 16)).toBeVisible();
  await expect(page).not.toHaveURL(/\?p=/);
  expect(new URL(page.url()).pathname).toBe("/artist");
  await page.locator('[data-transition="front-card"]').first().click();
  await expect(page).toHaveURL(/\/artist\/sunflower$/);
});

test("browser back from a project (after browsing photos) returns to the same card", async ({ page }) => {
  const slugs = await homeSlugs(page);
  await openHome(page);
  for (let i = 0; i < 4; i++) { await page.keyboard.press("ArrowDown"); await page.waitForTimeout(250); }
  await expect(counter(page, 5)).toBeVisible();
  await page.waitForTimeout(1500);
  await page.locator('[data-transition="front-card"]').first().click();
  await expect(page).toHaveURL(new RegExp(`/artist/${slugs[4]}$`));
  // browse: open a photo in the lightbox (pushes ?photo=), then browser back twice
  await page.waitForTimeout(800);
  const photo = page.getByRole("button", { name: /^Open foto 2(:|$)/ });
  await photo.scrollIntoViewIfNeeded();
  await photo.click({ force: true });
  await expect(page).toHaveURL(/photo=2/);
  await page.goBack(); // closes the lightbox → project page
  await expect(page).toHaveURL(new RegExp(`/artist/${slugs[4]}$`));
  await page.goBack(); // → carousel
  await expect(page).toHaveURL(/\/artist$/);
  await expect(counter(page, 5)).toBeVisible({ timeout: 4000 });
});

test("browser back (client-side) from a project returns to the same card", async ({ page }) => {
  await openHome(page, "/artist?p=sunflower");
  await page.locator('[data-transition="front-card"]').first().click();
  await expect(page).toHaveURL(/\/artist\/sunflower$/);
  await page.waitForTimeout(800);
  await page.goBack();
  await expect(page).toHaveURL(/\/artist$/);
  await expect(counter(page, 16)).toBeVisible({ timeout: 4000 });
});

test("back link: href carries ?p=<slug>, hard load of it opens on that card", async ({ page }) => {
  await page.goto("/artist/talvez-ao");
  await expect(page.locator("h1")).toContainText(/talvez/i);
  const back = page.getByRole("link", { name: "Alle projecten" }).first();
  await expect(back).toHaveAttribute("href", "/artist?p=talvez-ao");
  await page.goto((await back.getAttribute("href"))!);
  await expect(counter(page, 9)).toBeVisible(); // talvez-ao is 9th
  await expect(page).not.toHaveURL(/\?p=/);
});

test("back link round trip (client-side nav) returns to the same card", async ({ page }) => {
  await page.goto("/artist/talvez-ao");
  await page.waitForTimeout(1000);
  await page.getByRole("link", { name: "Alle projecten" }).first().click();
  await expect(page).toHaveURL(/\/artist(\?p=talvez-ao)?$/);
  await expect(counter(page, 9)).toBeVisible({ timeout: 4000 });
  await expect(page).not.toHaveURL(/\?p=/);
});

test("prev/next cross the old category boundary and wrap", async ({ page, isMobile }) => {
  test.skip(isMobile, "prev/next links are hidden on phone (md:flex)");
  const slugs = await homeSlugs(page);
  const prev = page.getByRole("link", { name: "Vorige" });
  const next = page.getByRole("link", { name: "Volgende" });
  const hrefOf = (s: string) => `/artist/${s}`;
  // middle: neighbours in date-desc order
  await page.goto(hrefOf(slugs[3]));
  await expect(prev).toHaveAttribute("href", hrefOf(slugs[2]));
  await expect(next).toHaveAttribute("href", hrefOf(slugs[4]));
  // wrap
  await page.goto(hrefOf(slugs[0]));
  await expect(prev).toHaveAttribute("href", hrefOf(slugs[20]));
  await page.goto(hrefOf(slugs[20]));
  await expect(next).toHaveAttribute("href", hrefOf(slugs[0]));
  // walk by clicking: next from first lands on second, prev goes back
  await page.goto(hrefOf(slugs[0]));
  await next.click();
  await expect(page).toHaveURL(new RegExp(`${slugs[1]}$`));
  await page.getByRole("link", { name: "Vorige" }).click();
  await expect(page).toHaveURL(new RegExp(`${slugs[0]}$`));
});

test.describe("redirects (308)", () => {
  const cases: [string, string][] = [
    ["/artist/set-photography", "/artist"],
    ["/nl/artist/personal-work", "/artist"],
    ["/artist/portraits", "/artist"],
    ["/nl/artist/products", "/artist"],
    ["/artist/set-photography/talvez-ao", "/artist/talvez-ao"],
    ["/en/artist/personal-work/platonic-twins", "/en/artist/platonic-twins"],
    ["/nl/artist/set-photography/talvez-ao?photo=3", "/artist/talvez-ao?photo=3"],
    // Dutch has no prefix: old /nl links → the same page without it.
    ["/nl", "/"],
    ["/nl/prive", "/prive"],
    ["/nl/artist/talvez-ao?photo=3", "/artist/talvez-ao?photo=3"],
    ["/nl/diensten/uitvaart", "/diensten/uitvaart"],
    ["/fr/artist/products/alive?x=1&y=2", "/fr/artist/alive?x=1&y=2"],
  ];
  for (const [from, to] of cases) {
    test(`${from} → ${to}`, async ({ request }) => {
      const res = await request.get(from, { maxRedirects: 0 });
      expect(res.status()).toBe(308);
      const loc = res.headers()["location"];
      expect(loc.replace(/^https?:\/\/[^/]+/, "")).toBe(to);
    });
  }
});

test("sitemap: artist urls only, all 200, no categories", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  const artist = paths.filter((p) => /^\/artist(\/|$)/.test(p));
  expect(artist).toContain("/artist");
  expect(artist.filter((p) => p !== "/artist")).toHaveLength(21);
  for (const p of paths) for (const c of CATEGORIES) expect(p).not.toContain(`/artist/${c}`);
  for (const p of paths.filter((p) => /\/artist(\/|$)/.test(p))) {
    const res = await request.get(p);
    expect(res.status(), p).toBe(200);
  }
});

test("project page: BreadcrumbList has 3 items", async ({ page }) => {
  await page.goto("/artist/talvez-ao");
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const nodes = blocks.flatMap((b) => {
    const j = JSON.parse(b);
    return j["@graph"] ?? [j];
  });
  const crumb = nodes.find((n) => n["@type"] === "BreadcrumbList");
  expect(crumb).toBeTruthy();
  expect(crumb.itemListElement).toHaveLength(3);
  expect(crumb.itemListElement.map((i: { position: number }) => i.position)).toEqual([1, 2, 3]);
});

test("home JSON-LD: CollectionPage with 21 ListItems", async ({ page }) => {
  await page.goto("/artist");
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const nodes = blocks.flatMap((b) => {
    const j = JSON.parse(b);
    return j["@graph"] ?? [j];
  });
  const col = nodes.find((n) => n["@type"] === "CollectionPage");
  expect(col).toBeTruthy();
  expect(col.mainEntity["@type"]).toBe("ItemList");
  expect(col.mainEntity.itemListElement).toHaveLength(21);
  expect(col.mainEntity.itemListElement[0]["@type"]).toBe("ListItem");
});

test("perf: first load of /artist requests ≤ 7 large sanity images", async ({ page }) => {
  const big: string[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.hostname === "cdn.sanity.io" && u.pathname.includes("/images/") && Number(u.searchParams.get("w") ?? 0) >= 1000) big.push(r.url());
  });
  await page.goto("/artist");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2500);
  expect(big.length, big.join("\n")).toBeLessThanOrEqual(7);
});

test("lightbox: deep link, Escape, Back closes, arrows move one photo", async ({ page, isMobile }) => {
  const errs = errorsOf(page);
  await page.goto("/en/artist/talvez-ao?photo=3");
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
  const photo = page.getByRole("button", { name: /^Open photo 4/ });
  await photo.scrollIntoViewIfNeeded();
  await photo.click({ force: true });
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/photo=\d+/);
  await page.goBack();
  await expect(dialog).toBeHidden();
  expect(errs).toEqual([]);
});

test("always dark (museum room), even with an old light preference", async ({ page }) => {
  await page.goto("/en/artist/talvez-ao");
  await page.evaluate(() => localStorage.setItem("mw-artist-mode", "light"));
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.locator(".artist")).toHaveAttribute("data-mode", "dark");
  await expect(page.getByRole("button", { name: /dark mode/i })).toHaveCount(0);
});

test("no style leak: private → artist → corporate", async ({ page }) => {
  await page.goto("/en/prive");
  const privBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.goto("/en/artist/talvez-ao");
  const a = await page.evaluate(() => {
    const el = document.querySelector(".artist")!;
    return { bg: getComputedStyle(el).backgroundColor, font: getComputedStyle(el).fontFamily };
  });
  expect(a.bg).toBe("rgb(10, 10, 10)"); // always dark (museum black)
  expect(a.font.toLowerCase()).toContain("brandon");
  await page.goto("/en/corporate");
  await expect(page.locator(".artist")).toHaveCount(0);
  expect(privBg).not.toBe("");
});

test("metadata: canonical, hreflang, JSON-LD", async ({ page }) => {
  await page.goto("/fr/artist/platonic-twins");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/fr\/artist\/platonic-twins$/);
  await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute("href", /\/artist\/platonic-twins$/);
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const types = blocks.flatMap((b) => {
    const j = JSON.parse(b);
    return (j["@graph"] ?? [j]).map((n: { "@type": string }) => n["@type"]);
  });
  expect(types).toContain("CreativeWork");
});

test.describe("photo first", () => {
  test("first screen is the cover photo (≥70 % of the viewport) with the title label", async ({ page }) => {
    await page.goto("/artist/sunflower");
    const hero = page.locator("[data-project-hero]");
    await expect(hero.locator("img").first()).toBeVisible();
    const vp = page.viewportSize()!;
    const box = (await hero.boundingBox())!;
    expect(box.y).toBeLessThanOrEqual(1);
    expect((box.width * Math.min(box.height, vp.height)) / (vp.width * vp.height)).toBeGreaterThanOrEqual(0.7);
    await expect(hero.locator("h1")).toHaveText(/sunflower/i);
    await expect(page.locator("h1")).toHaveCount(1);
  });

  test("hero click opens the lightbox at photo 1", async ({ page }) => {
    await page.goto("/artist/sunflower");
    await page.waitForTimeout(800);
    await page.getByRole("button", { name: /^Open foto 1(:|$)/ }).click();
    await expect(page.locator('[role="dialog"]')).toBeVisible();
    await expect(page).toHaveURL(/photo=1/);
  });

  test("phone: no hamburger, one-column photos at full width", async ({ page, isMobile }) => {
    test.skip(!isMobile, "phone only");
    await page.goto("/artist/sunflower");
    await expect(page.getByRole("button", { name: /menu/i })).toHaveCount(0);
    const photos = page.locator("[data-photo-stack] > div");
    await expect(photos.first()).toBeAttached();
    const w = page.viewportSize()!.width;
    for (const i of [0, 1]) expect(Math.round((await photos.nth(i).boundingBox())!.width)).toBe(w);
  });

  test("phone: contact icon opens the card", async ({ page, isMobile }) => {
    test.skip(!isMobile, "phone only");
    await page.goto("/artist/sunflower");
    const icon = page.getByRole("button", { name: "Contact" });
    await expect(icon).toHaveAttribute("title", "Contact"); // the phone icon (after hydration), not the desktop pill
    await expect(icon).toBeVisible();
    expect((await icon.boundingBox())!.width).toBeGreaterThanOrEqual(44);
    await icon.click();
    const card = page.locator("dialog.aw-contact");
    await expect(card).toBeVisible();
    await expect(card.getByRole("link", { name: "EN", exact: true })).toHaveAttribute("href", "/en/artist/sunflower");
  });

  test("about: description after the photos, Lees meer expands it", async ({ page }) => {
    await page.goto("/artist/sunflower");
    const about = page.locator("section[aria-labelledby=aw-about]");
    const photos = page.locator("[data-thumb-index]").last();
    expect((await about.boundingBox())!.y).toBeGreaterThan((await photos.boundingBox())!.y);
    const text = page.locator("#aw-about-text");
    const more = page.getByRole("button", { name: "Lees meer" });
    await more.scrollIntoViewIfNeeded();
    const closed = (await text.boundingBox())!.height;
    await more.click();
    await expect(page.getByRole("button", { name: "Lees minder" })).toHaveAttribute("aria-expanded", "true");
    expect((await text.boundingBox())!.height).toBeGreaterThan(closed);
  });

  test("next project card links to the next project (date order, wraps)", async ({ page }) => {
    const slugs = await homeSlugs(page);
    await page.goto(`/artist/${slugs[3]}`);
    await expect(page.locator("[data-next-project]")).toHaveAttribute("href", `/artist/${slugs[4]}`);
    await page.goto(`/artist/${slugs[slugs.length - 1]}`);
    await expect(page.locator("[data-next-project]")).toHaveAttribute("href", `/artist/${slugs[0]}`);
  });
});

test("no Home / Privé / Corporate links anywhere on /artist", async ({ page }) => {
  for (const url of ["/artist", "/artist/sunflower"]) {
    await page.goto(url);
    await page.waitForTimeout(600);
    for (const name of ["Home", "Privé", "Corporate"]) await expect(page.getByRole("link", { name, exact: true })).toHaveCount(0);
  }
  await expect(page.getByRole("link", { name: "Alle projecten" })).toHaveCount(1);
});

test("language switch only inside the contact card", async ({ page }) => {
  await page.goto("/artist/sunflower");
  await page.waitForTimeout(600);
  const en = page.getByRole("link", { name: "EN", exact: true });
  await expect(en).toBeHidden();
  await page.getByRole("button", { name: "Contact" }).click();
  await expect(page.locator("dialog.aw-contact").getByRole("link", { name: "EN", exact: true })).toHaveAttribute("href", "/en/artist/sunflower");
});
