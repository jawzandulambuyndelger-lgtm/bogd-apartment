import { expect, test, type Page } from "@playwright/test";
import { PerspectiveCamera, Vector3 } from "three";
import { BUILDING_BLOCKS, FLOOR_NUMBERS, getFloorBounds, type BlockId, type FloorNumber } from "../src/lib/building";

test.use({ trace: "off" });
test.setTimeout(240_000);

async function open(page: Page) {
  await page.route("https://www.google.com/maps**", (route) => route.abort());
  await page.goto("/");
  const viewer = page.locator(".building-viewer");
  await viewer.scrollIntoViewIfNeeded();
  await expect(viewer).toHaveAttribute("data-scene-state", "ready", { timeout: 60_000 });
  return viewer;
}

async function floorPoint(page: Page, block: BlockId, floor: FloorNumber) {
  const data = await page.locator(".building-viewer").evaluate((element) => ({ ...((element as HTMLElement).dataset) }));
  const box = (await page.locator(".building-viewer canvas").boundingBox())!;
  const camera = new PerspectiveCamera(36, box.width / box.height, .5, 800);
  camera.position.fromArray(data.cameraPosition!.split(",").map(Number));
  camera.lookAt(new Vector3(...data.cameraTarget!.split(",").map(Number) as [number, number, number]));
  camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  const spec = BUILDING_BLOCKS[block];
  // Sample an exposed face of each actual block proxy, outside the header controls.
  const world = block === "A" ? new Vector3(-2.5, getFloorBounds(floor).center, spec.z + spec.depth / 2 + 1.86) : new Vector3(spec.x + spec.width / 2 + 1.86, getFloorBounds(floor).center, spec.z);
  const projected = world.project(camera);
  return { x: box.x + (projected.x + 1) * box.width / 2, y: box.y + (1 - projected.y) * box.height / 2 };
}

async function reset(page: Page) {
  const viewer = page.locator(".building-viewer");
  await viewer.getByRole("button", { name: "Эхний харагдац", exact: true }).click();
  await expect(viewer).toHaveAttribute("data-selected-floor", "");
  await expect.poll(async () => viewer.getAttribute("data-camera-position"), { timeout: 15_000 }).toBe("72.000,34.000,98.000");
}

test("mouse raycasting resolves each of the 32 individual block/floor regions", async ({ page, isMobile }, testInfo) => {
  test.skip(isMobile, "Mouse hover is desktop-only; mobile taps and all 32 choices are tested separately.");
  const viewer = await open(page);
  for (const block of ["A", "B"] as const) {
    for (const floor of FLOOR_NUMBERS) {
      const point = await floorPoint(page, block, floor);
      await page.mouse.move(point.x, point.y);
      await expect(viewer, `${block} floor ${floor}`).toHaveAttribute("data-hovered-floor", String(floor));
      await expect(viewer).toHaveAttribute("data-hovered-block", block);
      await expect(viewer).toHaveAttribute("data-selected-floor", "");
    }
  }
  const point = await floorPoint(page, "A", 8);
  await page.mouse.move(point.x, point.y);
  await expect(viewer.locator(".viewer-floor-label")).toContainText("8-р давхар");
  await viewer.screenshot({ path: testInfo.outputPath("hover-only-floor-8.png") });
  await page.mouse.move(5, 150);
  await expect(viewer).toHaveAttribute("data-hovered-floor", "");
  await expect(page.locator(".floor-information-panel")).toHaveCount(0);
});

test("both blocks expose all 16 floors without invented allocation; all seven original plans open", async ({ page, isMobile }, testInfo) => {
  const viewer = await open(page);
  const initial = (await viewer.boundingBox())!;
  const panel = page.locator(".floor-information-panel");
  for (const block of ["A", "B"] as const) {
    await viewer.getByRole("button", { name: `Блок ${block}`, exact: true }).click();
    for (const floor of FLOOR_NUMBERS) {
      await viewer.getByRole("combobox", { name: "Давхар сонгох" }).selectOption(String(floor));
      await expect(viewer).toHaveAttribute("data-selected-block", block);
      await expect(viewer).toHaveAttribute("data-selected-floor", String(floor));
      await expect(panel).toHaveAttribute("data-block", block);
      await expect(panel).toHaveAttribute("data-floor", String(floor));
      await expect(panel).toHaveAttribute("data-allocation", "project-options");
      await expect(panel.locator(".floor-plan-choice")).toHaveCount(7);
      await expect(panel.getByRole("heading", { name: "Төслийн план сонголтууд", exact: true })).toBeVisible();
      await expect(panel.locator(".floor-allocation-note")).toContainText("баталгаажаагүй");
    }
  }
  await expect.poll(async () => Number(await viewer.getAttribute("data-camera-distance")), { timeout: 15_000 }).toBeLessThanOrEqual(60.01);
  await expect.poll(async () => Number((await viewer.getAttribute("data-camera-target"))!.split(",")[1]), { timeout: 15_000 }).toBeCloseTo(getFloorBounds(16).center, 1);
  const final = (await viewer.boundingBox())!;
  expect(final.width).toBeCloseTo(initial.width, 0);
  expect(final.height).toBeCloseTo(initial.height, 0);
  if (!isMobile) {
    const pane = (await panel.boundingBox())!;
    expect(pane.x).toBeGreaterThan(final.x + final.width);
    expect(pane.height).toBeLessThanOrEqual(final.height + 2);
  }
  await page.locator(".about-grid").screenshot({ path: testInfo.outputPath("floor-panel.png") });
  for (const area of ["40.80", "41.86", "45.47", "51.21", "53.35", "79.14", "81.28"]) {
    await panel.locator(`.floor-plan-choice[data-area="${area}"]`).click();
    const modal = page.locator("dialog.lightbox");
    await expect(modal).toBeVisible();
    await expect(modal.locator("h2")).toContainText(area);
    await expect(modal.locator(".lightbox-image")).toHaveCSS("object-fit", "contain");
    if (area === "45.47") await expect(modal.locator(".lightbox-image")).toHaveAttribute("src", /08-floorplan-81-28m2-3room/);
    if (area === "51.21") await expect(modal.locator(".lightbox-image")).toHaveAttribute("src", /04-floorplan-45-47m2-2room/);
    if (area === "81.28") await expect(modal.locator(".lightbox-image")).toHaveAttribute("src", /05-floorplan-51-21m2-2room/);
    await page.keyboard.press("Escape");
    await expect(modal).not.toBeVisible();
  }
  // Block-specific selections are remembered independently, without conflating
  // existing floorplan catalogue IDs with building block IDs.
  await viewer.getByRole("button", { name: "Блок A", exact: true }).click();
  await expect(panel).toHaveAttribute("data-floor", "16");
  await viewer.getByRole("combobox", { name: "Давхар сонгох" }).selectOption("5");
  await viewer.getByRole("button", { name: "Блок B", exact: true }).click();
  await expect(panel).toHaveAttribute("data-floor", "16");
  await viewer.getByRole("button", { name: "Блок A", exact: true }).click();
  await expect(panel).toHaveAttribute("data-floor", "5");
  await panel.getByRole("button", { name: "Барилгыг бүхэлд нь", exact: true }).click();
  await expect(panel).toHaveCount(0);
  await expect(page.locator(".about-copy")).toContainText("Бүрэн цутгамал хийцлэлтэй, 16 давхар, 2 блок");
  await expect(viewer).toHaveAttribute("data-selected-floor", "");
  await expect(page.locator(".apartment-card")).toHaveCount(7);
  for (const width of isMobile ? [320, 375, 390] : [768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await viewer.scrollIntoViewIfNeeded();
    const bounds = (await viewer.boundingBox())!;
    await expect(viewer.getByRole("combobox", { name: "Давхар сонгох" })).toHaveCSS("font-size", "16px");
    for (const control of await viewer.locator(".viewer-top-actions button, .viewer-floor-controls button, .viewer-floor-controls select").all()) {
      const rect = (await control.boundingBox())!;
      expect(rect.x).toBeGreaterThanOrEqual(bounds.x - 1);
      expect(rect.x + rect.width).toBeLessThanOrEqual(bounds.x + bounds.width + 1);
    }
  }
});

test("click and touch select a floor; selection locks, taps toggle it, and orbit drag does not select", async ({ page, isMobile }, testInfo) => {
  const viewer = await open(page);
  const point = await floorPoint(page, "A", 8);
  if (isMobile) await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
  await expect(viewer).toHaveAttribute("data-selected-floor", "8");
  await expect(viewer).toHaveAttribute("data-selected-block", "A");
  await expect(page.locator(".floor-information-panel")).toHaveAttribute("data-floor", "8");
  await expect.poll(async () => Number(await viewer.getAttribute("data-camera-distance")), { timeout: 15_000 }).toBeLessThanOrEqual(60.01);
  await page.mouse.move(3, 140);
  await expect(viewer).toHaveAttribute("data-selected-floor", "8");
  await page.locator(".about-grid").screenshot({ path: testInfo.outputPath("locked-floor-8.png") });
  const again = await floorPoint(page, "A", 8);
  if (isMobile) await page.touchscreen.tap(again.x, again.y);
  else await page.mouse.click(again.x, again.y);
  await expect(viewer).toHaveAttribute("data-selected-floor", "");
  await reset(page);
  const secondBlock = await floorPoint(page, "B", 5);
  if (isMobile) await page.touchscreen.tap(secondBlock.x, secondBlock.y);
  else await page.mouse.click(secondBlock.x, secondBlock.y);
  await expect(viewer).toHaveAttribute("data-active-block", "B");
  await expect(viewer).toHaveAttribute("data-selected-block", "B");
  await expect(viewer).toHaveAttribute("data-selected-floor", "5");
  await reset(page);
  const canvas = (await viewer.locator("canvas").boundingBox())!;
  const start = { x: canvas.x + canvas.width * .32, y: canvas.y + canvas.height * .45 };
  const end = { x: canvas.x + canvas.width * .7, y: start.y };
  const before = Number(await viewer.getAttribute("data-camera-azimuth"));
  if (isMobile) {
    const touch = await page.context().newCDPSession(page);
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ ...start, id: 1 }] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ ...end, id: 1 }] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } else {
    await page.mouse.move(start.x, start.y); await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 3 }); await page.mouse.up();
  }
  await expect.poll(async () => Math.abs(Number(await viewer.getAttribute("data-camera-azimuth")) - before), { timeout: 15_000 }).toBeGreaterThan(.2);
  await expect(viewer).toHaveAttribute("data-selected-floor", "");
  await expect(page.locator(".floor-information-panel")).toHaveCount(0);
});
