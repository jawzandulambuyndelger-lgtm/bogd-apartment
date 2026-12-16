"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { AdaptiveDpr, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { ACESFilmicToneMapping, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, InstancedMesh, MathUtils, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, PCFShadowMap, RepeatWrapping, SphereGeometry, Spherical, SRGBColorSpace, Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { buildExterior, noise, type PartBatch, type Surface } from "./model";
import type { ExteriorSceneProps, ExteriorView } from "./types";
import { BUILDING_BLOCKS, getFloorBounds } from "@/lib/building";
import { FloorInteractions } from "./floor-interactions";

const INITIAL: [number, number, number] = [72, 34, 98];
const TARGET: [number, number, number] = [0, 24, 0];
const VIEWS: Record<ExteriorView, [number, number, number]> = {
  perspective: INITIAL, front: [0, 29, 109], rear: [0, 29, -109],
  left: [-109, 29, 0], right: [109, 29, 0], top: [0, 137, 5.7],
};

function surfaceTexture(base: string, speckles: string, repeat: number, strength: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d")!;
  context.fillStyle = base;
  context.fillRect(0, 0, 128, 128);
  context.fillStyle = speckles;
  for (let i = 0; i < 2600; i++) {
    context.globalAlpha = noise(i + 9) * strength;
    context.fillRect(noise(i + 1) * 128, noise(i + 4) * 128, 1 + noise(i) * 1.3, 1 + noise(i + 3));
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function useSurfaces() {
  const surfaces = useMemo(() => {
    const asphalt = surfaceTexture("#444a4b", "#858a87", 16, .22);
    const paving = surfaceTexture("#b9b8ad", "#f2eee3", 10, .45);
    const grass = surfaceTexture("#607a43", "#a9b775", 15, .55);
    const stone = surfaceTexture("#3d4242", "#a4a19a", 7, .42);
    const matte = (color: string, roughness = .75) => new MeshStandardMaterial({ color, roughness });
    const glazing = (color: string, roughness = .17) => new MeshStandardMaterial({ color, roughness, metalness: .58, envMapIntensity: 1.7 });
    return {
      ivory: matte("#e9e9e3", .62), slab: matte("#f4f2e9", .68), charcoal: matte("#353b40", .56),
      stone: new MeshStandardMaterial({ map: stone, roughness: .86 }), frame: new MeshStandardMaterial({ color: "#303b42", roughness: .38, metalness: .68 }),
      glass: glazing("#577f91"), glassLight: glazing("#93b7c3", .22), glassDark: glazing("#233c4b", .16),
      balustrade: new MeshPhysicalMaterial({ color: "#6e9aab", roughness: .12, metalness: .24, transparent: true, opacity: .63, depthWrite: false, envMapIntensity: 1.3 }),
      gold: new MeshStandardMaterial({ color: "#b29a6f", roughness: .37, metalness: .7 }), roof: matte("#737b79"),
      paving: new MeshStandardMaterial({ map: paving, roughness: .88 }), asphalt: new MeshStandardMaterial({ map: asphalt, roughness: .96 }),
      line: matte("#e8e4d7"), grass: new MeshStandardMaterial({ map: grass, roughness: 1 }), bark: matte("#75624d"),
      leaves: matte("#4d6c3e"), leavesLight: matte("#70834e"), pine: matte("#355d46"),
      carWhite: new MeshPhysicalMaterial({ color: "#e4e6e2", metalness: .32, roughness: .24, clearcoat: 1 }),
      carBlue: new MeshPhysicalMaterial({ color: "#244e66", metalness: .5, roughness: .24, clearcoat: 1 }),
      carSilver: new MeshPhysicalMaterial({ color: "#929b9d", metalness: .62, roughness: .26, clearcoat: 1 }), tyre: matte("#242728"),
      lamp: new MeshStandardMaterial({ color: "#fff0c8", emissive: "#ffe1a0", emissiveIntensity: .6, roughness: .4 }),
    } satisfies Record<Surface, MeshStandardMaterial>;
  }, []);
  useEffect(() => () => {
    Object.values(surfaces).forEach((material) => { material.map?.dispose(); material.dispose(); });
  }, [surfaces]);
  return surfaces;
}

function InstanceBatch({ batch, geometry, material }: { batch: PartBatch; geometry: BufferGeometry; material: MeshStandardMaterial }) {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const object = new Object3D();
    batch.parts.forEach((part, index) => {
      object.position.set(...part.position); object.scale.set(...part.scale); object.rotation.set(...part.rotation); object.updateMatrix();
      mesh.current!.setMatrixAt(index, object.matrix);
    });
    mesh.current!.instanceMatrix.needsUpdate = true;
    mesh.current!.computeBoundingSphere();
  }, [batch]);
  return <instancedMesh ref={mesh} args={[geometry, material, batch.parts.length]} castShadow={["ivory", "slab", "charcoal", "stone", "bark", "leaves", "leavesLight", "pine", "carWhite", "carBlue", "carSilver"].includes(batch.surface)} receiveShadow frustumCulled />;
}

function Architecture() {
  const batches = useMemo(() => buildExterior(), []);
  const materials = useSurfaces();
    const geometries = useMemo(() => ({ box: new BoxGeometry(), sphere: new SphereGeometry(.5, 12, 9), cylinder: new CylinderGeometry(.5, .5, 1, 10), cone: new ConeGeometry(.5, 1, 16) }), []);
  useEffect(() => () => Object.values(geometries).forEach((geometry) => geometry.dispose()), [geometries]);
  return <group name="BOGD — two complete 16-floor blocks" dispose={null}>{batches.map((batch) => <InstanceBatch key={`${batch.shape}:${batch.surface}`} batch={batch} geometry={geometries[batch.shape]} material={materials[batch.surface]} />)}</group>;
}

function Mountains() {
  const geometry = useMemo(() => {
    const angular = 160, rings = 10;
    const positions: number[] = [], colors: number[] = [], indices: number[] = [];
    const color = new Color();
    for (let ring = 0; ring <= rings; ring++) {
      for (let step = 0; step <= angular; step++) {
        const theta = step / angular * Math.PI * 2;
        const radius = 115 + ring * 22;
        const ridge = Math.pow(Math.abs(Math.sin(theta * 4 + .4) * .6 + Math.sin(theta * 9 + .2) * .25 + Math.sin(theta * 19) * .15), .8);
        const altitude = ring === 0 ? -1.5 : Math.sin(ring / rings * Math.PI) * (18 + ridge * 52) + Math.sin(theta * 29 + ring * 1.7) * 3.2;
        positions.push(Math.cos(theta) * radius, altitude - 2, Math.sin(theta) * radius);
        color.set(altitude > 39 ? "#a1a38f" : altitude > 24 ? "#858e76" : "#6d825f");
        color.multiplyScalar(.84 + noise(step + ring * angular) * .27);
        colors.push(color.r, color.g, color.b);
        if (ring < rings && step < angular) {
          const a = ring * (angular + 1) + step, b = a + angular + 1;
          indices.push(a, a + 1, b, a + 1, b + 1, b);
        }
      }
    }
    const terrain = new BufferGeometry();
    terrain.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
    terrain.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
    terrain.setIndex(indices); terrain.computeVertexNormals();
    return terrain;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <><mesh geometry={geometry}><meshStandardMaterial vertexColors roughness={1} /></mesh><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.72, 0]} receiveShadow><circleGeometry args={[350, 96]} /><meshStandardMaterial color="#81916b" roughness={1} /></mesh></>;
}

function DaylightSky() {
  const uniforms = useMemo(() => ({
    zenith: { value: new Color("#6ba9d5") }, horizon: { value: new Color("#d9e8ef") },
  }), []);
  return <mesh scale={490} renderOrder={-100}><sphereGeometry args={[1, 32, 16]} /><shaderMaterial side={BackSide} depthWrite={false} toneMapped={false} uniforms={uniforms} vertexShader={`varying vec3 direction;
    void main() { direction = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
    fragmentShader={`uniform vec3 zenith; uniform vec3 horizon; varying vec3 direction;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float noise(vec2 p) { vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
    void main() { vec3 d=normalize(direction); float height=clamp(d.y*2.7+.23,0.0,1.0);
      vec3 sky=mix(horizon,zenith,pow(height,.65));
      vec2 uv=d.xz/max(d.y+.3,.1)*1.8;
      float clouds=noise(uv)*.6+noise(uv*2.2)*.28+noise(uv*4.5)*.12;
      float cloud=smoothstep(.6,.81,clouds)*smoothstep(.02,.23,d.y)*.65;
      sky=mix(sky,vec3(.96,.97,.98),cloud); gl_FragColor=vec4(sky,1.0);
      #include <colorspace_fragment>
    }`} /></mesh>;
}

function CameraRig({ request, focus, active, onInteract, onCameraChange }: Pick<ExteriorSceneProps, "request" | "focus" | "active" | "onInteract" | "onCameraChange">) {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera, invalidate, performance: { regress } } = useThree();
  const transition = useRef<{ from: Spherical; to: Spherical; fromTarget: Vector3; toTarget: Vector3; startedAt: number; duration: number } | null>(null);
  const lastRequest = useRef(0);
  const lastFocus = useRef(0);
  const published = useRef(false);
  const damping = useRef(true);
  const callbacks = useRef({ onInteract, onCameraChange });
  useLayoutEffect(() => { callbacks.current = { onInteract, onCameraChange }; }, [onInteract, onCameraChange]);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      damping.current = !preference.matches;
      if (controls.current) controls.current.enableDamping = damping.current;
    };
    update(); preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  const publish = () => {
    const control = controls.current;
    if (!control) return;
    callbacks.current.onCameraChange({ position: camera.position.toArray().map((n) => n.toFixed(3)).join(","), target: control.target.toArray().map((n) => n.toFixed(3)).join(","), distance: control.getDistance(), azimuth: control.getAzimuthalAngle(), polar: control.getPolarAngle() });
  };

  useEffect(() => {
    const control = controls.current;
    if (!control) return;
    const focusChanged = lastFocus.current !== focus.sequence;
    if (lastRequest.current === request.sequence && !focusChanged) return;
    lastRequest.current = request.sequence;
    lastFocus.current = focus.sequence;
    const from = new Spherical().setFromVector3(camera.position.clone().sub(control.target));
    const to = from.clone();
    let target = control.target.clone();
    const action = request.action;
    if (focusChanged && focus.mode !== "full") {
      const block = BUILDING_BLOCKS[focus.block];
      const height = focus.mode === "floor" && focus.floor ? getFloorBounds(focus.floor).center : 24;
      target = new Vector3(block.x, height, block.z);
      to.radius = focus.mode === "floor" ? Math.max(43, Math.min(from.radius * .72, 60)) : 112;
      to.phi = MathUtils.clamp(from.phi, .55, Math.PI * .48);
    } else if (focusChanged || action in VIEWS) {
      target = new Vector3(...TARGET);
      to.setFromVector3(new Vector3(...VIEWS[focusChanged ? "perspective" : action as ExteriorView]).sub(target));
      to.theta = from.theta + MathUtils.euclideanModulo(to.theta - from.theta + Math.PI, Math.PI * 2) - Math.PI;
    } else if (action === "zoom-in" || action === "zoom-out") {
      to.radius = MathUtils.clamp(from.radius * (action === "zoom-in" ? .82 : 1.22), 43, 175);
    } else if (action === "orbit-left" || action === "orbit-right") {
      to.theta += action === "orbit-left" ? -.25 : .25;
    } else to.phi = MathUtils.clamp(from.phi + (action === "tilt-up" ? -.16 : .16), .05, Math.PI * .49);
    transition.current = { from, to, fromTarget: control.target.clone(), toTarget: target, startedAt: window.performance.now(), duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? .01 : .75 };
    control.enableDamping = false;
    regress();
    invalidate();
  }, [request, focus, camera, invalidate, regress]);

  useEffect(() => { if (active) invalidate(); }, [active, invalidate]);
  useFrame(() => {
    if (!published.current) { publish(); published.current = true; }
    const move = transition.current, control = controls.current;
    if (!move || !control) return;
    const t = Math.min((window.performance.now() - move.startedAt) / (move.duration * 1000), 1), smooth = t * t * (3 - 2 * t);
    const orbit = new Spherical(MathUtils.lerp(move.from.radius, move.to.radius, smooth), MathUtils.lerp(move.from.phi, move.to.phi, smooth), MathUtils.lerp(move.from.theta, move.to.theta, smooth));
    control.target.lerpVectors(move.fromTarget, move.toTarget, smooth);
    camera.position.setFromSpherical(orbit).add(control.target);
    control.update(); publish();
    if (t === 1) { transition.current = null; control.enableDamping = damping.current; }
    else invalidate();
  });
  return <OrbitControls ref={controls} makeDefault regress target={TARGET} enableDamping={false} dampingFactor={.12} rotateSpeed={.65} zoomSpeed={.75} panSpeed={.55} minDistance={43} maxDistance={175} minPolarAngle={.05} maxPolarAngle={Math.PI * .49} enabled={active} onStart={() => {
    transition.current = null;
    if (controls.current) controls.current.enableDamping = damping.current;
    callbacks.current.onInteract(); regress();
  }} onChange={() => { publish(); invalidate(); }} />;
}

function Ready({ onReady, onPreparing, onError }: Pick<ExteriorSceneProps, "onReady" | "onPreparing" | "onError">) {
  const { gl, scene, camera, invalidate } = useThree();
  const frameRendered = useRef(false);
  const compiled = useRef(false);
  useEffect(() => {
    let cancelled = false;
    const canvas = gl.domElement;
    const lost = (event: Event) => { event.preventDefault(); onError(); };
    canvas.addEventListener("webglcontextlost", lost);
    onPreparing();
    gl.compileAsync(scene, camera).then(() => { if (!cancelled) { compiled.current = true; invalidate(); } }).catch(() => { if (!cancelled) onError(); });
    return () => { cancelled = true; canvas.removeEventListener("webglcontextlost", lost); };
  }, [gl, scene, camera, invalidate, onPreparing, onError]);
  useFrame(() => {
    if (compiled.current && !frameRendered.current) {
      frameRendered.current = true;
      requestAnimationFrame(() => { gl.shadowMap.autoUpdate = false; onReady(); });
    }
  });
  return null;
}

export function ExteriorScene(props: ExteriorSceneProps) {
  return <Canvas className="exterior-canvas" aria-label="BOGD APARTMENT — interactive exterior 3D model" role="img" shadows={{ type: PCFShadowMap }} dpr={[1, 1.6]} frameloop={props.active ? "demand" : "never"} performance={{ min: .65, debounce: 350 }} camera={{ position: INITIAL, fov: 36, near: .5, far: 800 }} gl={{ antialias: true, alpha: false, powerPreference: "high-performance", toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.05 }}>
    <color attach="background" args={["#bed6e0"]} />
    <fog attach="fog" args={["#bed1d7", 230, 650]} />
    <DaylightSky />
    <ambientLight intensity={.44} />
    <hemisphereLight args={["#d9edff", "#b2aa87", 1.1]} />
    <directionalLight position={[-45, 85, 55]} color="#fff3d8" intensity={3.1} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-65} shadow-camera-right={65} shadow-camera-top={72} shadow-camera-bottom={-65} shadow-camera-near={1} shadow-camera-far={210} shadow-normalBias={.12} shadow-bias={-.00015} shadow-radius={3} />
    <Environment resolution={64} frames={1}>
      <mesh scale={350}><sphereGeometry args={[1, 24, 16]} /><meshBasicMaterial color="#9ebccc" side={BackSide} /></mesh>
      <Lightformer form="rect" position={[-40, 45, 35]} scale={[90, 50, 1]} intensity={3} color="#e4f2ff" target={[0, 20, 0]} />
      <Lightformer form="rect" position={[45, 35, -45]} scale={[70, 50, 1]} intensity={2} color="#b6cfdc" target={[0, 20, 0]} />
      <Lightformer form="rect" position={[0, 100, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[120, 120, 1]} intensity={1.5} color="#f6f1e4" />
    </Environment>
    <Mountains />
    <Architecture />
    <FloorInteractions active={props.active} selection={props.selection} hoveredFloor={props.hoveredFloor} onFloorHover={props.onFloorHover} onFloorSelect={props.onFloorSelect} />
    <CameraRig {...props} />
    <Ready onPreparing={props.onPreparing} onReady={props.onReady} onError={props.onError} />
    <AdaptiveDpr />
  </Canvas>;
}
