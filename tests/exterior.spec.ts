import { expect, test, type Page } from "@playwright/test";

test.setTimeout(120_000);
// Continuous trace screenshots force GPU readbacks during every drag. Capture
// deliberate elevation screenshots instead, without distorting WebGL performance.
test.use({ trace: "off" });

async function openViewer(page: Page) {
  await page.route("https://www.google.com/maps**", (route) => route.abort());
  await page.goto("/");
  const viewer = page.locator(".building-viewer");
  await viewer.scrollIntoViewIfNeeded();
  await expect(viewer).toHaveAttribute("data-scene-state", "ready", { timeout: 60_000 });
  await expect(viewer.locator("canvas")).toBeVisible();
  return viewer;
}

async function camera(page: Page) {
  return page.locator(".building-viewer").evaluate((element) => {
    const data = (element as HTMLElement).dataset;
    return { position: data.cameraPosition!.split(",").map(Number), distance: Number(data.cameraDistance), azimuth: Number(data.cameraAzimuth), polar: Number(data.cameraPolar) };
  });
}

test("the original slot hosts a real scene; all elevations and roof render; original remains accessible", async ({ page }, testInfo) => {
  const viewer = await openViewer(page);
  const box = await viewer.boundingBox();
  expect(box).not.toBeNull();
  const aspect = box!.height / box!.width;
  expect(aspect).toBeCloseTo(testInfo.project.name === "mobile" ? 1 : 1.06, 1);
  await expect(page.locator(".about-grid > .about-copy")).toContainText("Бүрэн цутгамал хийцлэлтэй, 16 давхар, 2 блок бүхий нийт 210 айлын орон сууц.");
  await expect(page.locator(".apartment-card")).toHaveCount(7);
  await viewer.screenshot({ path: testInfo.outputPath("perspective.png") });

  const checks = [
    { name: "Урд тал", view: "front", axis: 2, sign: 1 },
    { name: "Ар тал", view: "rear", axis: 2, sign: -1 },
    { name: "Зүүн тал", view: "left", axis: 0, sign: -1 },
    { name: "Баруун тал", view: "right", axis: 0, sign: 1 },
    { name: "Дээрээс", view: "top", axis: 1, sign: 1 },
  ];
  for (const check of checks) {
    await viewer.getByRole("button", { name: check.name, exact: true }).click();
    await expect.poll(async () => (await camera(page)).position[check.axis] * check.sign).toBeGreaterThan(100);
    await expect(viewer).toHaveAttribute("data-view", check.view);
    await viewer.screenshot({ path: testInfo.outputPath(`${check.view}.png`) });
  }
  await viewer.getByRole("button", { name: "Загварын тухай", exact: true }).click();
  await expect(viewer.locator("#exterior-concept")).toContainText("Батлагдсан ажлын зураг биш");
  await viewer.getByRole("button", { name: "Загварын тухай", exact: true }).click();
  await viewer.getByRole("button", { name: "Эх зураг харах", exact: true }).click();
  await expect(viewer).toHaveAttribute("data-display", "original");
  await expect(viewer.locator(".viewer-original-label")).toBeVisible();
  await expect(viewer.locator(".building-viewer-poster")).toHaveAttribute("src", /01-bogd-building-render/);
  await viewer.getByRole("button", { name: "3D харагдац", exact: true }).click();
  await expect(viewer).toHaveClass(/is-interactive/);
  await viewer.getByRole("button", { name: "Эхний харагдац", exact: true }).click();
  await expect.poll(async () => (await camera(page)).position[0]).toBeCloseTo(72, 0);

  // Exercise the non-reduced-motion path as well. A software GPU can skip
  // intermediate presentation frames, so assert the actual final camera position.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await viewer.getByRole("button", { name: "Ар тал", exact: true }).click();
  await expect.poll(async () => (await camera(page)).position[2], { timeout: 15_000 }).toBeLessThan(-100);
});

test("orbit covers 360 degrees, tilt and zoom work, including real mobile drag and pinch", async ({ page, isMobile }) => {
  const viewer = await openViewer(page);
  const surface = viewer.locator("canvas");
  const box = (await surface.boundingBox())!;
  const y = box.y + box.height * .45;
  const left = box.x + box.width * .2, right = box.x + box.width * .8;
  const touch = isMobile ? await page.context().newCDPSession(page) : null;
  let total = 0, previous = (await camera(page)).azimuth;
  for (let turn = 0; turn < 4; turn++) {
    if (touch) {
      await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: left, y, id: 1 }] });
      for (let step = 1; step <= 3; step++) await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: left + (right - left) * step / 3, y, id: 1 }] });
      await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } else {
      await page.mouse.move(left, y); await page.mouse.down();
      await page.mouse.move(right, y, { steps: 3 }); await page.mouse.up();
    }
    await expect.poll(async () => Math.abs((await camera(page)).azimuth - previous), { message: `Orbit drag ${turn + 1}`, timeout: 15_000 }).toBeGreaterThan(.2);
    const next = (await camera(page)).azimuth;
    const delta = Math.atan2(Math.sin(next - previous), Math.cos(next - previous));
    total += Math.abs(delta); previous = next;
  }
  expect(total).toBeGreaterThan(Math.PI * 2);
  await expect(viewer).toHaveAttribute("data-view", "free");
  const before = await camera(page);
  await viewer.getByRole("button", { name: "Ойртуулах", exact: true }).click();
  await expect.poll(async () => (await camera(page)).distance).toBeLessThan(before.distance - 5);
  await viewer.getByRole("button", { name: "Холдуулах", exact: true }).click();
  await expect.poll(async () => (await camera(page)).distance).toBeGreaterThan(before.distance - 3);
  await viewer.focus(); await page.keyboard.press("ArrowUp");
  await expect.poll(async () => (await camera(page)).polar).toBeLessThan(before.polar - .05);
  if (touch) {
    const center = box.x + box.width * .5;
    const beforePinch = (await camera(page)).distance;
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: center - 25, y, id: 1 }, { x: center + 25, y, id: 2 }] });
    for (let step = 1; step <= 5; step++) await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: center - 25 - step * 6, y, id: 1 }, { x: center + 25 + step * 6, y, id: 2 }] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(async () => (await camera(page)).distance).toBeLessThan(beforePinch - 5);
  } else {
    const beforeWheel = (await camera(page)).distance;
    await page.mouse.move(box.x + box.width / 2, y); await page.mouse.wheel(0, -180);
    await expect.poll(async () => (await camera(page)).distance).toBeLessThan(beforeWheel - 1);
  }
  await viewer.focus(); await page.keyboard.press("Home");
  await expect(viewer).toHaveAttribute("data-selected-floor", "");
  await expect.poll(async () => (await camera(page)).position[0]).toBeCloseTo(72, 0);
  await expect.poll(async () => (await camera(page)).position[1]).toBeCloseTo(34, 0);
  // A lost context must recover to the actual original image, with an explicit retry.
  await surface.evaluate((canvas) => (canvas as HTMLCanvasElement).getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext());
  await expect(viewer).toHaveAttribute("data-scene-state", "unavailable");
  await expect(viewer.locator("canvas")).toHaveCount(0);
  await expect(viewer.locator(".building-viewer-poster")).toBeVisible();
  await viewer.getByRole("button", { name: "3D дахин оролдох", exact: true }).click();
  await expect(viewer).toHaveAttribute("data-scene-state", "ready", { timeout: 60_000 });
});

test("the engine loads lazily and unsupported WebGL preserves the image, dimensions, and original zoom", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
      if (type === "webgl" || type === "webgl2" || type === "experimental-webgl") return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.route("https://www.google.com/maps**", (route) => route.abort());
  await page.goto("/");
  const viewer = page.locator(".building-viewer");
  await expect(viewer.locator("canvas")).toHaveCount(0);
  await viewer.scrollIntoViewIfNeeded();
  await expect(viewer).toHaveAttribute("data-scene-state", "unavailable");
  await expect(viewer.locator(".building-viewer-poster")).toBeVisible();
  await viewer.getByRole("button", { name: "Эх зураг томруулж үзэх", exact: true }).click();
  await expect(page.locator("dialog.lightbox")).toBeVisible();
  await expect(page.locator("dialog.lightbox img")).toHaveAttribute("src", /01-bogd-building-render/);
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog.lightbox")).not.toBeVisible();
});
