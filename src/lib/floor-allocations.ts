import { apartments } from "./project";
import { FLOOR_NUMBERS, type BlockId, type FloorNumber, type FloorSelection } from "./building";

export type VerifiedFloorAllocation = {
  verified: true;
  /** Existing layout IDs are catalogue IDs, not building-block assignments. */
  layoutIds: readonly string[];
  /** Reference to the source used to verify this distribution. */
  source: string;
};
export type FloorAllocationConfig = Readonly<Record<BlockId, Readonly<Partial<Record<FloorNumber, VerifiedFloorAllocation>>>>>;

/**
 * Intentionally empty: no verified floor-by-floor distribution was supplied.
 * Add an entry under a block and floor only after checking its source document.
 * A verified distribution is not a statement of current sales availability.
 */
export const VERIFIED_FLOOR_ALLOCATIONS: FloorAllocationConfig = { A: {}, B: {} };

export const floorCatalogue = {
  A: FLOOR_NUMBERS.map((number) => ({ number, block: "A" as const })),
  B: FLOOR_NUMBERS.map((number) => ({ number, block: "B" as const })),
};

export function getFloorLayoutOptions(selection: FloorSelection, config: FloorAllocationConfig = VERIFIED_FLOOR_ALLOCATIONS) {
  const allocation = config[selection.block][selection.floor];
  if (!allocation) return { verified: false as const, plans: apartments, source: null };
  if (!allocation.source.trim()) throw new Error("A verified floor allocation needs a source reference.");
  const plans = [...new Set(allocation.layoutIds)].map((id) => {
    const plan = apartments.find((apartment) => apartment.id === id);
    if (!plan) throw new Error(`Unknown floorplan catalogue ID: ${id}`);
    return plan;
  });
  return { verified: true as const, plans, source: allocation.source };
}
