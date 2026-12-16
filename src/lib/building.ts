/** Shared dimensions of the existing conceptual model, not construction drawings. */
export const FLOOR_COUNT = 16;
export const GROUND_FLOOR_HEIGHT = 3.8;
export const FLOOR_HEIGHT = 3.12;
export const ROOF_HEIGHT = GROUND_FLOOR_HEIGHT + (FLOOR_COUNT - 1) * FLOOR_HEIGHT;
export const FLOOR_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16] as const;
export type FloorNumber = typeof FLOOR_NUMBERS[number];
export type BlockId = "A" | "B";
export type FloorSelection = { block: BlockId; floor: FloorNumber };

export const BUILDING_BLOCKS = {
  A: { id: "A", x: -8.1, z: 3, width: 16.4, depth: 18.2 },
  B: { id: "B", x: 8.15, z: -3.4, width: 14.8, depth: 17.2 },
} as const;

export function isFloorNumber(value: number): value is FloorNumber {
  return Number.isInteger(value) && value >= 1 && value <= FLOOR_COUNT;
}

export function getFloorBounds(floor: FloorNumber) {
  const bottom = floor === 1 ? .35 : GROUND_FLOOR_HEIGHT + (floor - 2) * FLOOR_HEIGHT;
  const top = floor === 1 ? GROUND_FLOOR_HEIGHT : GROUND_FLOOR_HEIGHT + (floor - 1) * FLOOR_HEIGHT;
  return { bottom, top, center: (bottom + top) / 2, height: top - bottom };
}

export function sameFloor(a: FloorSelection | null, b: FloorSelection | null) {
  return a?.block === b?.block && a?.floor === b?.floor;
}

export type FloorFocusRequest = {
  sequence: number;
  mode: "full" | "block" | "floor";
  block: BlockId;
  floor?: FloorNumber;
};
