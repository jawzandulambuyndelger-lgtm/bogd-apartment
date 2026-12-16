import type { FloorFocusRequest, FloorSelection } from "@/lib/building";

export type ExteriorView = "perspective" | "front" | "rear" | "left" | "right" | "top";
export type CameraAction = ExteriorView | "zoom-in" | "zoom-out" | "orbit-left" | "orbit-right" | "tilt-up" | "tilt-down";
export type CameraRequest = { action: CameraAction; sequence: number };
export type CameraTelemetry = { position: string; target: string; distance: number; azimuth: number; polar: number };
export type ExteriorSceneProps = {
  active: boolean;
  request: CameraRequest;
  onReady: () => void;
  onPreparing: () => void;
  onError: () => void;
  onInteract: () => void;
  onCameraChange: (camera: CameraTelemetry) => void;
  selection: FloorSelection | null;
  hoveredFloor: FloorSelection | null;
  focus: FloorFocusRequest;
  onFloorHover: (floor: FloorSelection | null) => void;
  onFloorSelect: (floor: FloorSelection) => void;
};
