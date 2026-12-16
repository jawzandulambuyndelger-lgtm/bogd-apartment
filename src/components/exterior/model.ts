/**
 * Conceptual exterior reconstructed from the supplied single perspective render.
 * Front massing/materials follow the reference; unseen elevations, roofs, and site
 * details are designed interpretations, not approved construction specifications.
 * All repeated details are collected into GPU instance batches.
 */
import { BUILDING_BLOCKS, FLOOR_COUNT, FLOOR_HEIGHT, GROUND_FLOOR_HEIGHT, ROOF_HEIGHT } from "@/lib/building";
export { FLOOR_COUNT, ROOF_HEIGHT } from "@/lib/building";
export type Surface = "ivory" | "slab" | "charcoal" | "stone" | "frame" | "glass" | "glassLight" | "glassDark" | "balustrade" | "gold" | "roof" | "paving" | "asphalt" | "line" | "grass" | "bark" | "leaves" | "leavesLight" | "pine" | "carWhite" | "carBlue" | "carSilver" | "tyre" | "lamp";
export type Shape = "box" | "sphere" | "cylinder" | "cone";
export type Part = { position: [number, number, number]; scale: [number, number, number]; rotation: [number, number, number] };
export type PartBatch = { surface: Surface; shape: Shape; parts: Part[] };

const GROUND = GROUND_FLOOR_HEIGHT;
const PITCH = FLOOR_HEIGHT;

export function noise(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function buildExterior() {
  const batches = new Map<string, PartBatch>();
  function part(surface: Surface, shape: Shape, position: Part["position"], scale: Part["scale"], rotation: Part["rotation"] = [0, 0, 0]) {
    const key = `${shape}:${surface}`;
    if (!batches.has(key)) batches.set(key, { surface, shape, parts: [] });
    batches.get(key)!.parts.push({ position, scale, rotation });
  }
  function box(surface: Surface, x: number, y: number, z: number, w: number, h: number, d: number, angle = 0) {
    part(surface, "box", [x, y, z], [w, h, d], [0, angle, 0]);
  }

  function tower(cx: number, cz: number, width: number, depth: number, towerIndex: number) {
    const roof = ROOF_HEIGHT + .35;
    box("stone", cx, GROUND / 2 + .35, cz, width + .12, GROUND, depth + .12);
    box("ivory", cx, GROUND + (roof - GROUND) / 2, cz, width, roof - GROUND, depth);
    box("paving", cx, .16, cz, width + 2.4, .32, depth + 2.4);
    // Each facade has its own bays, recessed glazing, piers, and projecting balconies.
    function facade(length: number, distance: number, angle: number, face: number) {
      const sin = Math.sin(angle), cos = Math.cos(angle);
      function f(surface: Surface, x: number, y: number, outward: number, w: number, h: number, d: number) {
        box(surface, cx + x * cos + outward * sin, y, cz - x * sin + outward * cos, w, h, d, angle);
      }
      const count = Math.round(length / 3.15);
      const bay = length / count;
      const accent = face % 2 === 0 ? Math.floor(count / 2) : 1;
      f("charcoal", (accent + .5) * bay - length / 2, (roof + GROUND) / 2 + .7, distance + .1, bay + .22, roof - GROUND + 1.4, .35);
      // Stone plinth, shop-height ground glazing, and ventilated stone joints.
      for (let k = 0; k < count; k++) {
        const x = (k + .5) * bay - length / 2;
        f("frame", x, 2.03, distance + .1, bay - .5, 2.95, .15);
        f("glassDark", x, 2.05, distance + .2, bay - .67, 2.74, .07);
        for (let mullion = -1; mullion <= 1; mullion++) f("frame", x + mullion * (bay - .65) / 3, 2.06, distance + .25, .055, 2.77, .05);
        f("stone", (k + 1) * bay - length / 2, 2, distance + .2, .4, 3.6, .25);
        for (let joint = 1; joint < 7; joint++) f("charcoal", x, joint * .52, distance + .075, bay, .018, .02);
      }
      for (let floor = 0; floor < FLOOR_COUNT - 1; floor++) {
        const base = GROUND + floor * PITCH;
        f("slab", 0, base + .12, distance + .15, length + .12, .23, .36);
        for (let k = 0; k < count; k++) {
          const x = (k + .5) * bay - length / 2;
          const isAccent = k === accent;
          const windowWidth = bay - (isAccent ? 1.16 : .67);
          const windowHeight = isAccent ? 2.5 : 2.26;
          const cy = base + 1.57;
          f("frame", x, cy, distance + .24, windowWidth + .18, windowHeight + .18, .16);
          const pane = (windowWidth - .09) / 2;
          const seed = towerIndex * 1300 + face * 330 + floor * count + k;
          const surface: Surface = noise(seed) > .84 ? "glassLight" : noise(seed) < .22 ? "glassDark" : "glass";
          f(surface, x - (pane + .05) / 2, cy, distance + .34, pane, windowHeight, .055);
          f(surface, x + (pane + .05) / 2, cy, distance + .34, pane, windowHeight, .055);
          f("frame", x, cy, distance + .39, .055, windowHeight, .06);
          f("frame", x, cy + .45, distance + .39, windowWidth, .045, .06);
          f("slab", x, cy - windowHeight / 2 - .12, distance + .36, windowWidth + .2, .12, .32);
          if (!isAccent) f("ivory", x + bay / 2, base + PITCH / 2, distance + .15, .34, PITCH, .3);
          // Balconies wrap both ends, with additional rear balconies and open depth.
          const balcony = !isAccent && (k === 0 || k === count - 1 || (face % 2 === 0 && k === 1));
          if (balcony) {
            const bw = bay - .06;
            f("slab", x, base + .15, distance + .93, bw, .21, 1.7);
            f("ivory", x, base + .55, distance + 1.75, bw + .02, .66, .18);
            f("balustrade", x, base + 1.07, distance + 1.76, bw - .13, .39, .055);
            f("frame", x, base + 1.29, distance + 1.77, bw + .02, .045, .065);
            for (const edge of [-1, 1]) {
              f("frame", x + edge * (bw / 2 - .05), base + .84, distance + 1.73, .045, .9, .06);
              f("balustrade", x + edge * (bw / 2 - .05), base + .96, distance + .98, .055, .57, 1.43);
              f("frame", x + edge * (bw / 2 - .05), base + 1.29, distance + .98, .05, .045, 1.55);
            }
            // An occasional real planter adds life without inventing interiors.
            if (floor % 5 === 2 && k === 0) {
              f("charcoal", x - .6, base + .43, distance + 1.05, .48, .4, .48);
              const px = cx + (x - .6) * cos + (distance + 1.05) * sin;
              const pz = cz - (x - .6) * sin + (distance + 1.05) * cos;
              part("leaves", "sphere", [px, base + .78, pz], [.65, .65, .65]);
            }
          }
        }
      }
      f("slab", 0, roof + .05, distance + .22, length + .65, .3, .7);
      f("ivory", 0, roof + .65, distance + .15, length + .18, 1.06, .25);
      // Ground-floor entrance, a suspended canopy, steps, and warm metal details.
      if (face === 0 || face === 2) {
        f("frame", .1, 1.73, distance + .3, 2.4, 2.85, .26);
        f("glass", -.5, 1.73, distance + .49, 1.08, 2.7, .07);
        f("glass", .67, 1.73, distance + .49, 1.08, 2.7, .07);
        f("gold", .02, 1.6, distance + .59, .035, .66, .05);
        f("gold", .18, 1.6, distance + .59, .035, .66, .05);
        f("charcoal", .1, 3.35, distance + 1.05, 4.7, .19, 2.4);
        f("gold", .1, 3.28, distance + 2.2, 4.6, .035, .04);
        for (let stair = 0; stair < 3; stair++) f("paving", .1, .06 + stair * .09, distance + 2 - stair * .38, 4.7, .12, 1.2);
        for (const edge of [-1, 1]) {
          f("lamp", edge * 1.72, 2.5, distance + .38, .08, .68, .06);
          f("frame", edge * 2.18, 1.06, distance + 1.2, .045, 1.2, .045);
          f("frame", edge * 2.18, 1.65, distance + 1.2, .05, .05, 1.8);
        }
      }
    }
    facade(width, depth / 2, 0, 0);
    facade(width, depth / 2, Math.PI, 2);
    facade(depth, width / 2, Math.PI / 2, 1);
    facade(depth, width / 2, -Math.PI / 2, 3);
    // Finished flat roof: parapet ring, roof membrane, access pavilion, skylights,
    // screened service enclosure, flashings, and the reference's white roof frame.
    box("roof", cx, roof + .22, cz, width - .45, .16, depth - .45);
    box("charcoal", cx + width * .17, roof + 1.65, cz - 1.5, 4.6, 2.8, 5.2);
    box("slab", cx + width * .17, roof + 3.09, cz - 1.5, 5, .2, 5.6);
    box("frame", cx + width * .17, roof + 1.38, cz + 1.13, 1.05, 2.1, .06);
    box("glassDark", cx - 3.6, roof + .49, cz - 2.2, 2.9, .24, 4.1);
    box("frame", cx - 3.6, roof + .65, cz - 2.2, .055, .12, 4.15);
    for (let louver = 0; louver < 7; louver++) box("charcoal", cx + 3.7, roof + .55 + louver * .16, cz - 5.9, 3, .065, 2.3);
    for (const x of [-1, 1]) box("ivory", cx + x * 2.4, roof + 1.55, cz + depth / 2 - 2, .35, 2.6, .35);
    box("slab", cx, roof + 2.98, cz + depth / 2 - 2, 5.3, .23, 3.1);
    for (const side of [-1, 1]) box("frame", cx + side * (width / 2 - .13), roof + 1.22, cz, .15, .08, depth + .15);
  }

  // Two staggered, closely connected 16-storey blocks, as in the source image.
  Object.values(BUILDING_BLOCKS).forEach((block, index) => tower(block.x, block.z, block.width, block.depth, index));
  box("charcoal", .1, 24.9, -.1, 2.1, 49.2, 11.6);
  for (let floor = 1; floor < FLOOR_COUNT; floor++) box("glassDark", .1, GROUND + (floor - .45) * PITCH, 5.8, 1.7, 2.35, .1);

  // A complete, intentionally conceptual site, with a continuous two-way drive.
  box("grass", 0, -.38, 0, 112, .6, 112);
  box("asphalt", 0, -.045, 0, 86, .18, 78);
  box("paving", 0, .04, 1, 47, .24, 41);
  box("grass", 0, .19, 1, 43, .22, 37);
  box("paving", 0, .28, 1, 39.5, .26, 34.8);
  // Paths connect both entrances to the parking and perimeter pavements.
  box("paving", -8, .13, 24, 4.2, .24, 15);
  box("paving", 8, .13, -25, 4.2, .24, 15);
  for (const side of [-1, 1]) {
    box("paving", side * 44.2, .03, 0, 2, .24, 82);
    box("paving", 0, .03, side * 40.2, 90.5, .24, 2);
    box("grass", side * 49.1, -.02, 0, 7.6, .4, 96);
    box("grass", 0, -.02, side * 46.5, 104, .4, 8);
    for (let j = -8; j <= 8; j++) box("paving", j * 5, .17, side * 40.2, .035, .015, 2);
  }

  function car(x: number, z: number, angle: number, index: number) {
    const c = Math.cos(angle), s = Math.sin(angle);
    function p(surface: Surface, dx: number, y: number, dz: number, w: number, h: number, d: number) {
      box(surface, x + dx * c + dz * s, y, z - dx * s + dz * c, w, h, d, angle);
    }
    const paint: Surface = index % 4 === 0 ? "carBlue" : index % 3 === 0 ? "carSilver" : "carWhite";
    p(paint, 0, .76, 0, 1.92, .68, 4.3);
    p(paint, 0, 1.25, -.18, 1.65, .66, 2.23);
    p("glassDark", 0, 1.32, 1, 1.52, .48, .075);
    p("glassDark", 0, 1.32, -1.32, 1.52, .42, .075);
    for (const side of [-1, 1]) {
      p("glassDark", side * .84, 1.35, -.15, .045, .44, 1.94);
      p(paint, side * .88, 1.32, -.18, .07, .52, .075);
      for (const end of [-1, 1]) {
        part("tyre", "cylinder", [x + side * .91 * c + end * 1.35 * s, .52, z - side * .91 * s + end * 1.35 * c], [.78, .23, .78], [0, 0, Math.PI / 2 + angle]);
        p("carSilver", side * .99, .53, end * 1.35, .045, .42, .42);
      }
      p("lamp", side * .63, .85, 2.17, .45, .14, .03);
      p("gold", side * .66, .85, -2.17, .35, .14, .03);
      p("frame", side * .57, .6, 2.19, .23, .12, .02);
    }
  }
  let carIndex = 0;
  for (const side of [-1, 1]) {
    for (let bay = 0; bay < 12; bay++) {
      const x = -32 + bay * 5.5;
      box("line", x - 2.3, .058, side * 32, .09, .018, 5.3);
      box("line", x, .058, side * 34.65, 4.6, .018, .09);
      box("paving", x, .14, side * 34.2, 1.6, .2, .22);
      if (bay % 4 !== 1 && Math.abs(x) > 3) car(x + .15, side * 31.7, side > 0 ? Math.PI : 0, carIndex++);
    }
    for (let line = -5; line <= 5; line++) box("line", line * 6, .058, side * 23.5, 2.1, .018, .09);
    for (let stripe = 0; stripe < 7; stripe++) box("line", -7.9 + stripe * .62, .06, side * 23.5, .34, .018, 4.2);
  }

  function tree(x: number, z: number, seed: number, pine: boolean) {
    const height = 4.4 + noise(seed) * 3.1;
    part("bark", "cylinder", [x, height * .32, z], [.27, height * .64, .27]);
    if (pine) {
      for (let tier = 0; tier < 4; tier++) part("pine", "cone", [x, height * (.38 + tier * .16), z], [height * (.57 - tier * .095), height * .43, height * (.57 - tier * .095)]);
    } else {
      for (let cluster = 0; cluster < 7; cluster++) {
        const a = cluster * 2.399;
        const radius = cluster ? height * .17 : 0;
        part(cluster % 3 ? "leaves" : "leavesLight", "sphere", [x + Math.cos(a) * radius, height * .7 + noise(seed + cluster) * height * .23, z + Math.sin(a) * radius], [height * .5, height * .46, height * .47]);
      }
    }
    box("paving", x, .13, z, 2.3, .3, 2.3);
    box("grass", x, .31, z, 2.05, .08, 2.05);
  }
  for (const side of [-1, 1]) {
    for (let index = 0; index < 11; index++) {
      tree(-43 + index * 8.6, side * 46, index + (side + 1) * 20, index % 3 === 0);
      if (index > 0 && index < 10) tree(side * 49, -42 + index * 8.3, 45 + index, index % 2 === 0);
    }
    for (let index = 0; index < 8; index++) {
      const x = -18.4 + index * 5.2;
      if (Math.abs(x + 8) > 3) tree(x, side * 18.8, 101 + index, true);
      part("leaves", "sphere", [x, .73, side * 17.5], [2, 1.05, 1.3]);
    }
    for (let index = 0; index < 6; index++) {
      const x = -35 + index * 14;
      part("frame", "cylinder", [x, 2.8, side * 39], [.12, 5.4, .12]);
      box("frame", x + .55, 5.48, side * 39, 1.23, .12, .2);
      box("lamp", x + .95, 5.41, side * 39, .7, .04, .35);
      box("stone", x, .36, side * 39, .4, .5, .4);
    }
  }
  // Benches, low garden lights, and planting beds complete the pedestrian scale.
  for (const x of [-22.3, 22.3]) for (const z of [-11, -3, 5, 13]) {
    box("bark", x, .75, z, .65, .12, 2.4);
    for (const end of [-1, 1]) box("frame", x, .45, z + end * .85, .5, .54, .12);
    box("bark", x - Math.sign(x) * .32, 1.12, z, .1, .55, 2.4);
    box("frame", x, .52, z + 2.3, .14, .9, .14);
    box("lamp", x, .96, z + 2.3, .18, .12, .18);
  }
  return [...batches.values()];
}
