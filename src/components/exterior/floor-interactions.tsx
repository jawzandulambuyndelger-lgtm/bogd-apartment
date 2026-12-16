"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { BoxGeometry, DoubleSide, EdgesGeometry, Group, LineBasicMaterial, MathUtils, MeshBasicMaterial } from "three";
import { BUILDING_BLOCKS, FLOOR_NUMBERS, getFloorBounds, sameFloor, type FloorSelection } from "@/lib/building";
import type { ExteriorSceneProps } from "./types";

/** Only 32 invisible box raycasts; the existing instanced facade is untouched. */
export function FloorInteractions({ active, selection, hoveredFloor, onFloorHover, onFloorSelect }: Pick<ExteriorSceneProps, "active" | "selection" | "hoveredFloor" | "onFloorHover" | "onFloorSelect">) {
  const { gl, events } = useThree();
  const callbacks = useRef({ onFloorHover, onFloorSelect });
  const gesture = useRef({ pointers: new Map<number, { x: number; y: number }>(), blocked: false });
  const geometry = useMemo(() => new BoxGeometry(), []);
  const material = useMemo(() => new MeshBasicMaterial({ visible: false, side: DoubleSide }), []);
  useLayoutEffect(() => { callbacks.current = { onFloorHover, onFloorSelect }; }, [onFloorHover, onFloorSelect]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);

  useEffect(() => {
    const element = (events.connected || gl.domElement) as HTMLElement;
    const state = gesture.current;
    const down = (event: PointerEvent) => {
      const state = gesture.current;
      if (!state.pointers.size) state.blocked = event.button !== 0;
      state.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (state.pointers.size > 1) state.blocked = true;
    };
    const move = (event: PointerEvent) => {
      const start = gesture.current.pointers.get(event.pointerId);
      if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) {
        gesture.current.blocked = true;
        callbacks.current.onFloorHover(null);
      }
    };
    const up = (event: PointerEvent) => { gesture.current.pointers.delete(event.pointerId); };
    const cancel = (event: PointerEvent) => { gesture.current.blocked = true; up(event); callbacks.current.onFloorHover(null); };
    const leave = () => callbacks.current.onFloorHover(null);
    element.addEventListener("pointerdown", down, true);
    element.addEventListener("pointermove", move, true);
    element.addEventListener("pointerup", up, true);
    element.addEventListener("pointercancel", cancel, true);
    element.addEventListener("pointerleave", leave);
    return () => {
      element.removeEventListener("pointerdown", down, true);
      element.removeEventListener("pointermove", move, true);
      element.removeEventListener("pointerup", up, true);
      element.removeEventListener("pointercancel", cancel, true);
      element.removeEventListener("pointerleave", leave);
      state.pointers.clear();
    };
  }, [events.connected, gl]);

  function hover(event: ThreeEvent<PointerEvent>, floor: FloorSelection) {
    if (!active) return;
    event.stopPropagation();
    if (gesture.current.pointers.size && gesture.current.blocked) return;
    callbacks.current.onFloorHover(floor);
  }
  function select(event: ThreeEvent<MouseEvent>, floor: FloorSelection) {
    if (!active) return;
    event.stopPropagation();
    if (!gesture.current.blocked && event.delta <= 5) callbacks.current.onFloorSelect(floor);
  }

  return <group name="32 independent block-and-floor interaction regions">
    {Object.values(BUILDING_BLOCKS).flatMap((block) => FLOOR_NUMBERS.map((floor) => {
      const bounds = getFloorBounds(floor);
      const target = { block: block.id, floor };
      return <mesh key={`${block.id}-${floor}`} name={`floor-${block.id}-${floor}`} userData={target} geometry={geometry} material={material} position={[block.x, bounds.center, block.z]} scale={[block.width + 3.7, bounds.height - .025, block.depth + 3.7]} onPointerMove={(event) => hover(event, target)} onPointerOver={(event) => hover(event, target)} onPointerOut={() => callbacks.current.onFloorHover(null)} onClick={(event) => select(event, target)} />;
    }))}
    <FloorHighlight selection={selection} locked />
    <FloorHighlight selection={sameFloor(selection, hoveredFloor) ? null : hoveredFloor} locked={false} />
  </group>;
}

function FloorHighlight({ selection, locked }: { selection: FloorSelection | null; locked: boolean }) {
  const group = useRef<Group>(null);
  const targetOpacity = useRef(0);
  const currentOpacity = useRef(0);
  const { invalidate } = useThree();
  const geometry = useMemo(() => new BoxGeometry(), []);
  const edges = useMemo(() => new EdgesGeometry(geometry), [geometry]);
  const fill = useRef<MeshBasicMaterial>(null);
  const line = useRef<LineBasicMaterial>(null);
  const reducedMotion = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)"), []);
  useEffect(() => () => { geometry.dispose(); edges.dispose(); }, [geometry, edges]);
  useLayoutEffect(() => {
    targetOpacity.current = selection ? 1 : 0;
    if (selection && group.current) {
      const block = BUILDING_BLOCKS[selection.block], floor = getFloorBounds(selection.floor);
      group.current.position.set(block.x, floor.center, block.z);
      group.current.scale.set(block.width + 3.85, floor.height - .09, block.depth + 3.85);
      group.current.visible = true;
    }
    invalidate();
  }, [selection, invalidate]);
  useFrame((_, delta) => {
    const target = targetOpacity.current;
    if (Math.abs(currentOpacity.current - target) < .001) return;
    const value = reducedMotion.matches ? target : MathUtils.damp(currentOpacity.current, target, 15, Math.min(delta, .05));
    currentOpacity.current = Math.abs(value - target) < .001 ? target : value;
    if (fill.current) fill.current.opacity = currentOpacity.current * (locked ? .12 : .055);
    if (line.current) line.current.opacity = currentOpacity.current * (locked ? .98 : .65);
    if (group.current) group.current.visible = currentOpacity.current > .001;
    invalidate();
  });
  return <group ref={group} visible={false} name={locked ? "selected-floor-highlight" : "hovered-floor-highlight"}>
    <mesh geometry={geometry} renderOrder={12}><meshBasicMaterial ref={fill} color="#d6b477" transparent opacity={0} depthWrite={false} side={DoubleSide} /></mesh>
    <lineSegments geometry={edges} renderOrder={13}><lineBasicMaterial ref={line} color="#d6b477" transparent opacity={0} depthWrite={false} /></lineSegments>
  </group>;
}
