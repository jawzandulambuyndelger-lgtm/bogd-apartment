"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { Component, useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ArrowDownToLine, ArrowLeft, Box, Building2, ChevronDown, Image as ImageIcon, Info, Layers3, LoaderCircle, Maximize2, Minus, PanelLeft, PanelRight, Plus, RotateCcw, Rotate3D } from "lucide-react";
import { projectImages, type Language } from "@/lib/project";
import { FLOOR_NUMBERS, isFloorNumber, sameFloor, type FloorSelection } from "@/lib/building";
import type { FloorExplorer } from "./use-floor-explorer";
import type { CameraAction, CameraRequest, CameraTelemetry, ExteriorSceneProps, ExteriorView } from "./types";
import "./viewer.css";

const LazyScene = dynamic<ExteriorSceneProps>(() => import("./exterior-scene").then((module) => module.ExteriorScene), { ssr: false });
const viewOptions = [
  { view: "front", icon: Building2, mn: "Урд тал", en: "Front elevation" },
  { view: "rear", icon: Building2, mn: "Ар тал", en: "Rear elevation" },
  { view: "left", icon: PanelLeft, mn: "Зүүн тал", en: "Left elevation" },
  { view: "right", icon: PanelRight, mn: "Баруун тал", en: "Right elevation" },
  { view: "top", icon: Layers3, mn: "Дээрээс", en: "Top view" },
] as const;

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch { return false; }
}

export function BuildingViewer({ language, onOpenOriginal, explorer }: { language: Language; onOpenOriginal: () => void; explorer: FloorExplorer }) {
  const mn = language === "mn";
  const { selectFloor } = explorer;
  const container = useRef<HTMLDivElement>(null);
  const [load, setLoad] = useState(false);
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "preparing" | "ready" | "unavailable">("idle");
  const [original, setOriginal] = useState(false);
  const [information, setInformation] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [view, setView] = useState<ExteriorView | "free">("perspective");
  const [request, setRequest] = useState<CameraRequest>({ action: "perspective", sequence: 0 });
  const [hover, setHover] = useState<{ floor: FloorSelection | null; sequence: number }>({ floor: null, sequence: 0 });
  const hoveredFloor = hover.sequence === explorer.focus.sequence ? hover.floor : null;
  const floorLabel = hoveredFloor ?? explorer.selection;
  const ready = status === "ready";
  const showScene = load && status !== "unavailable";
  const interactive = ready && !original;

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let disposed = false;
    let scheduled = 0;
    const preload = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      preload.disconnect();
      setStatus("loading");
      // Let the existing editorial reveal finish before creating a WebGL context
      // and compiling shaders; the original photo stays visible throughout.
      scheduled = window.requestAnimationFrame(async () => {
        const reveal = element.closest(".reveal");
        while (!disposed) {
          const animations = reveal?.getAnimations().filter((animation) => animation.playState === "running") ?? [];
          if (!animations.length) break;
          await Promise.allSettled(animations.map((animation) => animation.finished));
        }
        if (disposed) return;
        if (webglAvailable()) setLoad(true);
        else setStatus("unavailable");
      });
    }, { rootMargin: "180px" });
    const visibility = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: .01 });
    preload.observe(element); visibility.observe(element);
    return () => { disposed = true; window.cancelAnimationFrame(scheduled); preload.disconnect(); visibility.disconnect(); };
  }, [attempt]);

  const onReady = useCallback(() => setStatus((previous) => previous === "unavailable" ? previous : "ready"), []);
  const onPreparing = useCallback(() => setStatus((previous) => previous === "unavailable" ? previous : "preparing"), []);
  const onError = useCallback(() => { setStatus("unavailable"); setLoad(false); }, []);
  const onInteract = useCallback(() => setView("free"), []);
  const onCameraChange = useCallback((camera: CameraTelemetry) => {
    const element = container.current;
    if (!element) return;
    element.dataset.cameraPosition = camera.position;
    element.dataset.cameraTarget = camera.target;
    element.dataset.cameraDistance = camera.distance.toFixed(3);
    element.dataset.cameraAzimuth = camera.azimuth.toFixed(4);
    element.dataset.cameraPolar = camera.polar.toFixed(4);
  }, []);
  const onFloorHover = useCallback((floor: FloorSelection | null) => {
    setHover((previous) => previous.sequence === explorer.focus.sequence && sameFloor(previous.floor, floor) ? previous : { floor, sequence: explorer.focus.sequence });
  }, [explorer.focus.sequence]);
  const onFloorSelect = useCallback((floor: FloorSelection) => {
    setView("free");
    selectFloor(floor);
  }, [selectFloor]);

  useEffect(() => {
    if (!load || !visible || ready || status === "unavailable") return;
    const timeout = window.setTimeout(onError, 60_000);
    return () => window.clearTimeout(timeout);
  }, [load, visible, ready, status, onError]);

  function command(action: CameraAction) {
    if (!interactive) return;
    onFloorHover(null);
    if (action === "perspective") explorer.reset();
    if (["front", "rear", "left", "right", "top", "perspective"].includes(action)) setView(action as ExteriorView);
    else if (!action.startsWith("zoom")) setView("free");
    setRequest((previous) => ({ action, sequence: previous.sequence + 1 }));
  }
  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || !interactive) return;
    const action: Record<string, CameraAction> = { ArrowLeft: "orbit-left", ArrowRight: "orbit-right", ArrowUp: "tilt-up", ArrowDown: "tilt-down", "+": "zoom-in", "=": "zoom-in", "-": "zoom-out", Home: "perspective" };
    if (action[event.key]) { event.preventDefault(); command(action[event.key]); }
  }
  function retry() {
    setStatus("idle");
    setOriginal(false);
    setView("perspective");
    setRequest((previous) => ({ action: "perspective", sequence: previous.sequence + 1 }));
    setAttempt((previous) => previous + 1);
  }

  return <div ref={container} id="exterior-building-viewer" className={`building-viewer about-image ${interactive ? "is-interactive" : "shows-original"} ${hoveredFloor ? "has-floor-hover" : ""}`} data-scene-state={status} data-view={view} data-display={original ? "original" : "3d"} data-active-block={explorer.activeBlock} data-selected-block={explorer.selection?.block ?? ""} data-selected-floor={explorer.selection?.floor ?? ""} data-hovered-block={hoveredFloor?.block ?? ""} data-hovered-floor={hoveredFloor?.floor ?? ""} role="region" aria-label={mn ? "BOGD APARTMENT — 360° барилгын 3D харагдац" : "BOGD APARTMENT — 360° exterior viewer"} aria-describedby={interactive ? "exterior-instructions exterior-concept" : "exterior-concept"} tabIndex={0} onKeyDown={keyboard}>
    <Image src={projectImages.building} alt={mn ? "BOGD APARTMENT барилгын эх архитектурын дүрслэл" : "Original BOGD APARTMENT exterior rendering"} aria-hidden={interactive} fill sizes="(max-width: 760px) 100vw, 55vw" className="building-viewer-poster" />
    {showScene && <div className={`building-viewer-scene ${interactive ? "is-ready" : ""}`} aria-hidden={!interactive}><SceneBoundary key={attempt} onError={onError}><LazyScene active={visible && !original} request={request} onReady={onReady} onPreparing={onPreparing} onError={onError} onInteract={onInteract} onCameraChange={onCameraChange} selection={explorer.selection} hoveredFloor={hoveredFloor} focus={explorer.focus} onFloorHover={onFloorHover} onFloorSelect={onFloorSelect} /></SceneBoundary></div>}
    <div className="building-viewer-top"><div className="viewer-wordmark"><span>BOGD APARTMENT</span><strong><Rotate3D size={12} />360° VIEW</strong></div>{interactive && <div className="viewer-floor-controls"><div className="viewer-block-picker" role="group" aria-label={mn ? "Блок сонгох" : "Select building block"}>{(["A", "B"] as const).map((block) => <button type="button" key={block} aria-label={mn ? `Блок ${block}` : `Block ${block}`} aria-pressed={explorer.activeBlock === block} onClick={() => { onFloorHover(null); explorer.switchBlock(block); }}><span className="viewer-block-word">{mn ? "Блок" : "Block"} </span>{block}</button>)}</div><label className="viewer-floor-picker"><Layers3 size={13} /><span className="sr-only">{mn ? "Давхар сонгох" : "Select floor"}</span><span className="viewer-floor-value" aria-hidden="true">{explorer.selection ? String(explorer.selection.floor).padStart(2, "0") : (mn ? "Давхар" : "Floor")}</span><ChevronDown className="viewer-floor-chevron" size={10} aria-hidden="true" /><select aria-label={mn ? "Давхар сонгох" : "Select floor"} value={explorer.selection?.floor ?? ""} onChange={(event) => { const floor = Number(event.target.value); if (isFloorNumber(floor)) onFloorSelect({ block: explorer.activeBlock, floor }); else explorer.reset(); }}><option value="">{mn ? "Давхар" : "Floor"}</option>{[...FLOOR_NUMBERS].reverse().map((floor) => <option value={floor} key={floor}>{String(floor).padStart(2, "0")} {mn ? "давхар" : "floor"}</option>)}</select></label></div>}<div className="viewer-top-actions"><button type="button" className="viewer-button" title={mn ? "Загварын тухай" : "About the reconstruction"} aria-label={mn ? "Загварын тухай" : "About the reconstruction"} aria-expanded={information} aria-controls="exterior-concept" onClick={() => setInformation(!information)}><Info size={15} /></button><button type="button" className="viewer-button" title={mn ? "Эх зураг томруулж үзэх" : "Open original rendering"} aria-label={mn ? "Эх зураг томруулж үзэх" : "Open original rendering"} onClick={onOpenOriginal}><Maximize2 size={15} /></button>{ready && <button type="button" className="viewer-button viewer-source-toggle" title={original ? (mn ? "3D харагдац" : "Show 3D model") : (mn ? "Эх зураг харах" : "Show original image")} aria-label={original ? (mn ? "3D харагдац" : "Show 3D model") : (mn ? "Эх зураг харах" : "Show original image")} aria-pressed={original} onClick={() => setOriginal(!original)}>{original ? <Box size={16} /> : <ImageIcon size={16} />}</button>}</div></div>
    {interactive && floorLabel && <div className={`viewer-floor-label ${explorer.selection && sameFloor(explorer.selection, floorLabel) ? "is-locked" : ""}`} aria-live="polite"><span className="floor-label-dot" />{mn ? "Блок" : "Block"} {floorLabel.block}<span>·</span>{mn ? `${floorLabel.floor}-р давхар` : `Floor ${floorLabel.floor}`}{explorer.selection && sameFloor(explorer.selection, floorLabel) && <small>{mn ? "Сонгосон" : "Selected"}</small>}</div>}
    {interactive && explorer.selection && <button type="button" className="viewer-full-building" onClick={explorer.reset}><ArrowLeft size={13} />{mn ? "Бүтэн барилга" : "Full building"}</button>}
    <div id="exterior-concept" className="viewer-concept" hidden={!information}><strong>{mn ? "КОНЦЕПЦ 3D ЗАГВАР" : "CONCEPTUAL EXTERIOR"}</strong><p>{mn ? "Эх зурагт харагдахгүй хажуу, арын фасад, дээвэр болон орчныг бүтээлчээр нөхөн загварчилсан. Батлагдсан ажлын зураг биш." : "Unseen side and rear elevations, roof details, and landscaping are creative reconstructions, not approved construction drawings."}</p><p>{mn ? "Гар: ← → эргүүлэх · ↑ ↓ өнцөг · + / − zoom · Home эхлэх. Давхар дээр товшиж план сонголтуудыг үзнэ үү." : "Keyboard: ← → orbit · ↑ ↓ tilt · + / − zoom · Home reset. Click a floor to explore layout options."}</p></div>
    {status !== "ready" && <div className="viewer-loading" role="status" aria-live="polite">{status === "unavailable" ? <><ImageIcon size={21} /><span>{mn ? "Эх архитектурын дүрслэл" : "Original architectural rendering"}</span><small>{mn ? "Энэ төхөөрөмжид 3D харагдац одоогоор боломжгүй." : "The 3D view is currently unavailable on this device."}</small><button type="button" onClick={retry}>{mn ? "3D дахин оролдох" : "Retry 3D view"}<RotateCcw size={12} /></button></> : <><LoaderCircle className="viewer-spinner" size={24} /><span>{mn ? "3D орчныг ачаалж байна" : "Preparing your 3D experience"}</span><progress max={3} value={status === "idle" ? 0 : status === "loading" ? 1 : 2} aria-label={mn ? "3D ачаалалтын явц" : "3D loading progress"} /><small>{status === "preparing" ? (mn ? "Материал, гэрэлтүүлгийг бэлдэж байна · 2/3" : "Preparing materials and lighting · 2/3") : (mn ? "3D хөдөлгүүрийг ачаалж байна · 1/3" : "Loading the 3D engine · 1/3")}</small></>}</div>}
    {interactive && <div className="viewer-bottom"><p id="exterior-instructions"><Rotate3D size={12} />{mn ? "Барилгыг чирж эргүүлж хараарай" : "Drag to explore every angle"}<span>{mn ? "· Хоёр хуруугаар zoom" : "· Pinch to zoom"}</span></p><div className="viewer-control-row"><div className="viewer-view-buttons" role="group" aria-label={mn ? "Харах өнцөг" : "Camera views"}>{viewOptions.map((option) => <button key={option.view} type="button" className={`viewer-button ${option.view === "rear" ? "rear-view-button" : ""}`} title={option[language]} aria-label={option[language]} aria-pressed={view === option.view} onClick={() => command(option.view)}><option.icon size={16} /><span className="viewer-tooltip">{option[language]}</span></button>)}</div><div className="viewer-zoom-buttons" role="group" aria-label={mn ? "Камерын удирдлага" : "Camera controls"}><button type="button" className="viewer-button" title={mn ? "Холдуулах" : "Zoom out"} aria-label={mn ? "Холдуулах" : "Zoom out"} onClick={() => command("zoom-out")}><Minus size={16} /></button><button type="button" className="viewer-button" title={mn ? "Ойртуулах" : "Zoom in"} aria-label={mn ? "Ойртуулах" : "Zoom in"} onClick={() => command("zoom-in")}><Plus size={16} /></button><button type="button" className="viewer-button" title={mn ? "Эхний харагдац" : "Reset camera"} aria-label={mn ? "Эхний харагдац" : "Reset camera"} onClick={() => command("perspective")}><RotateCcw size={16} /></button></div></div></div>}
    {ready && original && <div className="viewer-original-label"><ImageIcon size={13} /><span>{mn ? "ЭХ АРХИТЕКТУРЫН ДҮРСЛЭЛ" : "ORIGINAL ARCHITECTURAL RENDERING"}</span><a href="/images/bogd/01-bogd-building-render.webp" download aria-label={mn ? "Эх зураг татах" : "Download original rendering"}><ArrowDownToLine size={16} /></a></div>}
    <span className="sr-only" role="status" aria-live="polite">{ready ? (mn ? "3D харагдац бэлэн боллоо." : "The 3D exterior is ready.") : ""}</span>
  </div>;
}
