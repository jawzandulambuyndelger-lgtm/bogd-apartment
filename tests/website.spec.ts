import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const plans = [
  ["40.80", 2, "02-floorplan-40-80m2-2room.webp"],
  ["41.86", 2, "03-floorplan-41-86m2-2room.webp"],
  ["45.47", 2, "08-floorplan-81-28m2-3room.webp"],
  ["51.21", 2, "04-floorplan-45-47m2-2room.webp"],
  ["53.35", 2, "06-floorplan-53-35m2-2room.webp"],
  ["79.14", 3, "07-floorplan-79-14m2-3room.webp"],
  ["81.28", 3, "05-floorplan-51-21m2-2room.webp"],
] as const;

test.beforeEach(async ({ page }) => {
  // External map availability must not determine local application test results.
  await page.route("https://www.google.com/maps**", (route) => route.abort());
  await page.goto("/");
});

test("all sections, original assets, floorplan mappings, and contact links are correct", async ({ page, request }) => {
  await expect(page).toHaveTitle(/BOGD APARTMENT/);
  await expect(page.locator("html")).toHaveAttribute("lang", "mn");
  await expect(page.locator("h1")).toHaveCount(1);
  for (const id of ["home", "about", "apartments", "floorplans", "location", "payment", "contact"]) {
    await expect(page.locator(`#${id}`)).toHaveCount(1);
  }
  for (const [area, rooms, file] of plans) {
    const card = page.locator(`.apartment-card[data-area="${area}"]`);
    await expect(card).toHaveAttribute("data-rooms", String(rooms));
    await expect(card.locator("img")).toHaveAttribute("src", new RegExp(file.replace(".webp", "")));
    const response = await request.get(`/images/bogd/${file}`);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/webp");
  }
  for (const file of ["01-bogd-building-render.webp", "09-project-promotion-poster.webp"]) {
    expect((await request.get(`/images/bogd/${file}`)).status()).toBe(200);
  }
  await expect(page.locator("#gallery")).toHaveCount(0);
  await expect(page.locator(".payment-note")).toHaveCount(0);
  await expect(page.locator(".travel-note")).toHaveCount(0);
  await expect(page.locator(".map-note")).toHaveCount(0);
  await expect(page.locator(".handover-note")).toHaveCount(0);
  await expect(page.locator("#construction")).toHaveCount(0);
  await expect(page.locator(".about-intro-note")).toHaveCount(0);
  await expect(page.locator(".hero-tagline")).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("Own Your Piece of Luxury");
  await expect(page.locator("body")).not.toContainText("Q2");
  const linkOrder = await page.locator(".desktop-nav a").evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute("href")));
  expect(linkOrder).toEqual(["#home", "#about", "#apartments", "#location", "#payment", "#contact"]);
  const sectionOrder = await page.locator("main > section").evaluateAll((sections) => sections.map((section) => section.id).filter(Boolean));
  expect(sectionOrder).toEqual(["home", "about", "apartments", "location", "payment", "contact"]);
  const hashes = await page.locator('a[href^="#"]').evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute("href")).filter((hash) => hash && !document.getElementById(hash.slice(1))));
  expect(hashes).toEqual([]);
  const numbers = ["99109264", "99057949", "80034422"];
  for (const number of numbers) await expect(page.locator(`.contact-section a[href="tel:+976${number}"]`)).toHaveCount(1);
  await expect(page.locator(".contact-facebook")).toHaveAttribute("href", "https://www.facebook.com/Bogdapartment");
  await expect(page.locator(".location-map iframe")).toHaveAttribute("src", /google\.com\/maps\?q=/);
  await expect(page.locator(".map-link")).toHaveAttribute("href", /maps\/search\/\?api=1&query=/);
  await expect(page.locator(".handover-stat")).toContainText("2027");
});

test("room filters, apartment details, image zoom, keyboard navigation, and focus restoration work", async ({ page }) => {
  const filters = page.locator(".apartment-filters");
  await filters.getByRole("button", { name: /2 өрөө/ }).click();
  await expect(page.locator(".apartment-card")).toHaveCount(5);
  await filters.getByRole("button", { name: /3 өрөө/ }).click();
  await expect(page.locator(".apartment-card")).toHaveCount(2);
  await expect(page.locator(".apartment-card").first()).toHaveAttribute("data-area", "79.14");
  const details = page.locator('.apartment-card[data-area="79.14"] .apartment-detail-button');
  await details.click();
  const modal = page.locator("dialog.lightbox");
  await expect(modal).toBeVisible();
  await expect(modal.locator("h2")).toContainText("79.14");
  await modal.locator(".lightbox-tools").getByRole("button", { name: "Зураг томруулах", exact: true }).click();
  await expect(modal.locator(".lightbox-image-viewport")).toHaveClass(/is-zoomed/);
  await page.keyboard.press("ArrowRight");
  await expect(modal.locator("h2")).toContainText("81.28");
  await expect(modal.locator(".details-room-count")).toContainText("3");
  await expect(modal.locator(".lightbox-image")).toHaveAttribute("src", /05-floorplan-51-21m2-2room/);
  await expect(modal.getByRole("link", { name: "Эх зураг татах" })).toHaveAttribute("href", "/images/bogd/05-floorplan-51-21m2-2room.webp");
  await expect(modal.locator(".lightbox-image-viewport")).not.toHaveClass(/is-zoomed/);
  await page.keyboard.press("Escape");
  await expect(modal).not.toBeVisible();
  await expect(details).toBeFocused();
  await filters.getByRole("button", { name: /Бүгд/ }).click();
  await expect(page.locator(".apartment-card")).toHaveCount(7);
  await page.getByRole("button", { name: "Эх зураг томруулж үзэх", exact: true }).click();
  await expect(modal).toBeVisible();
  await expect(modal.locator("h2")).toContainText("Архитектурын дүрслэл");
  await expect(modal.getByRole("link", { name: "Эх зураг татах" })).toHaveAttribute("href", "/images/bogd/01-bogd-building-render.webp");
  await modal.getByRole("button", { name: "Хаах", exact: true }).click();
  await expect(modal).not.toBeVisible();
});

test("language preference, responsive navigation, sticky header, and scroll progress work", async ({ page, isMobile }) => {
  await page.locator("header").getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator(".hero-subtitle")).toContainText("A new perspective");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  if (isMobile) {
    const trigger = page.getByRole("button", { name: "Open menu" });
    await trigger.click();
    const menu = page.locator("#mobile-menu");
    await expect(menu).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(menu).not.toBeVisible();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await menu.getByRole("link", { name: /Floor plans/ }).click();
    await expect(menu).not.toBeVisible();
  } else {
    await page.locator(".desktop-nav").getByRole("link", { name: "Floor plans", exact: true }).click();
  }
  await expect(page).toHaveURL(/#apartments/);
  await expect(page.locator("header")).toHaveClass(/is-scrolled/);
  await expect.poll(async () => page.locator(".scroll-progress").evaluate((element) => getComputedStyle(element).transform)).not.toBe("matrix(0, 0, 0, 1, 0, 0)");
});

test("scroll reveals work with motion enabled and remain visible with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  const story = page.locator(".about-heading-row > .reveal").first();
  await expect(story).toHaveClass(/reveal-ready/);
  await story.scrollIntoViewIfNeeded();
  await expect(story).toHaveClass(/revealed/);
  await expect(story).toHaveCSS("opacity", "1", { timeout: 15_000 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
  await expect(page.locator(".hero-media")).toHaveCSS("transform", "none");
  await expect(page.locator(".hero h1")).toHaveCSS("animation-name", "none");
});

test("layouts fit phone, tablet, laptop, and desktop widths; imagery loads; accessibility has no serious violations", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const width of testInfo.project.name === "desktop" ? [768, 1024, 1366, 1440, 1732, 1920] : [320, 375, 390, 600]) {
    await page.setViewportSize({ width, height: width === 1366 ? 768 : 900 });
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(1);
    const heroClearance = await page.evaluate(() => {
      const hero = document.querySelector(".hero")!.getBoundingClientRect();
      const stats = document.querySelector(".hero-bottom")!.getBoundingClientRect();
      return hero.bottom - stats.bottom;
    });
    expect(heroClearance, `hero statistics clearance at ${width}px`).toBeGreaterThanOrEqual(24);
    const cards = page.locator(".apartment-card");
    await expect(cards).toHaveCount(7);
  }
  await page.setViewportSize(testInfo.project.name === "desktop" ? { width: 1440, height: 1000 } : { width: 390, height: 844 });
  for (const image of await page.locator("img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(async () => image.evaluate((element) => (element as HTMLImageElement).complete && (element as HTMLImageElement).naturalWidth > 0)).toBe(true);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `test-results/${testInfo.project.name}-homepage.png`, fullPage: true });
  const accessibility = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(accessibility.violations.filter((violation) => ["serious", "critical"].includes(violation.impact ?? "")).map((violation) => ({ id: violation.id, targets: violation.nodes.map((node) => node.target) }))).toEqual([]);
  expect(errors).toEqual([]);
});
