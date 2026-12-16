"use client";

import { useCallback, useMemo, useState } from "react";
import type { BlockId, FloorFocusRequest, FloorNumber, FloorSelection } from "@/lib/building";

export function useFloorExplorer() {
  const [activeBlock, setActiveBlock] = useState<BlockId>("A");
  const [selectedFloors, setSelectedFloors] = useState<Record<BlockId, FloorNumber | null>>({ A: null, B: null });
  const [focus, setFocus] = useState<FloorFocusRequest>({ sequence: 0, mode: "full", block: "A" });
  const selection = useMemo<FloorSelection | null>(() => {
    const floor = selectedFloors[activeBlock];
    return floor === null ? null : { block: activeBlock, floor };
  }, [activeBlock, selectedFloors]);

  const reset = useCallback(() => {
    setSelectedFloors({ A: null, B: null });
    setFocus((previous) => ({ sequence: previous.sequence + 1, mode: "full", block: previous.block }));
  }, []);
  const selectFloor = useCallback((next: FloorSelection) => {
    const deselect = activeBlock === next.block && selectedFloors[next.block] === next.floor;
    setActiveBlock(next.block);
    setSelectedFloors((previous) => ({ ...previous, [next.block]: deselect ? null : next.floor }));
    setFocus((previous) => ({ sequence: previous.sequence + 1, mode: deselect ? "full" : "floor", block: next.block, floor: deselect ? undefined : next.floor }));
  }, [activeBlock, selectedFloors]);
  const switchBlock = useCallback((block: BlockId) => {
    if (block === activeBlock) return;
    setActiveBlock(block);
    const floor = selectedFloors[block];
    setFocus((previous) => ({ sequence: previous.sequence + 1, mode: floor === null ? "block" : "floor", block, floor: floor ?? undefined }));
  }, [activeBlock, selectedFloors]);

  return { activeBlock, selection, focus, selectFloor, switchBlock, reset };
}

export type FloorExplorer = ReturnType<typeof useFloorExplorer>;
