import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { Lesson, LessonStructure } from "@/lesson/types";
import { reducedMotion } from "@/lib/feel";

type Book = Map<string, LessonStructure>;
export type ViewName = "front" | "right" | "left" | "back";

export type ViewerHandle = {
  view: (name: ViewName) => void;
  zoom: (factor: number) => void;
  reset: () => void;
};

export type ViewerScene = {
  /** explore: look around. ask: name the green structure. find: click the right one. */
  mode: "explore" | "ask" | "find";
  focus: string[];
  answered: boolean;
  wrongId: string | null;
  hidden: string[];
  names: boolean;
};

export type LoadState = { phase: "loading" | "ready" | "error"; percent: number; ids: string[]; message?: string };

/** Makes an organ move. It may cut the loaded model into new parts and gets a turn before every picture. */
export type Life = {
  build: (model: THREE.Group) => THREE.Object3D[];
  look: (id: string, scene: ViewerScene) => { color: string; opacity: number; glow: number };
  /** Returns true when something moved. */
  tick: (delta: number) => boolean;
  /** Which parts fill the screen now, and from which side. The whole model when left out. */
  view?: () => { ids: string[]; side: [number, number, number] };
  /** Firm parts that hide what is behind them, instead of glass. */
  solid?: boolean;
};

type Props = {
  /** Only for lessons where the model lives. Read once, when the viewer opens. */
  life?: Life;
  lesson: Lesson;
  scene: ViewerScene;
  /** Space covered by text, in pixels. The model is centred in what is left. */
  inset: { left: number; top: number; bottom: number };
  move: boolean;
  paused: boolean;
  onPick: (id: string) => void;
  onLoad: (state: LoadState) => void;
  ref?: Ref<ViewerHandle>;
};

type Part = {
  id: string;
  meshes: THREE.Mesh[];
  material: THREE.MeshPhysicalMaterial;
  ghost: { value: number };
  box: THREE.Box3;
  anchor: THREE.Vector3;
  tag: HTMLDivElement;
  opacity: number;
  glow: number;
  want: { color: THREE.Color; opacity: number; glow: number };
};

const ASKED = "#1d9a6c";
const WRONG = "#d92d20";
const VIEWS: Record<ViewName, [number, number, number]> = {
  front: [0, 0.06, 1], back: [0, 0.06, -1], right: [-1, 0.06, 0.001], left: [1, 0.06, 0.001],
};

/** Turns around the body like a person walking around it, so the head always stays up. */
function around(from: THREE.Vector3, to: THREE.Vector3, k: number) {
  const a = new THREE.Spherical().setFromVector3(from);
  const b = new THREE.Spherical().setFromVector3(to);
  let turn = b.theta - a.theta;
  if (turn > Math.PI) turn -= Math.PI * 2;
  if (turn < -Math.PI) turn += Math.PI * 2;
  return new THREE.Vector3().setFromSphericalCoords(1, a.phi + (b.phi - a.phi) * k, a.theta + turn * k);
}
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Colour and transparency of one structure for the current moment of the lesson. */
function look(id: string, scene: ViewerScene, book: Book, veil: number) {
  const item = book.get(id);
  const natural = item?.color ?? "#d9a08f";
  const rest = item?.rest ?? 1;
  const focused = scene.focus.includes(id);
  const front = Boolean(item?.front);
  const ghost = Math.min(id.endsWith("taenia") ? 0.07 : front ? 0.16 : 0.24, rest / 2) * veil;
  const pieces = scene.focus.some((other) => book.get(other)?.piece);

  if (scene.hidden.includes(id)) return { color: natural, opacity: 0, glow: 0 };
  if (item?.onDemand && !focused && !scene.focus.some((other) => book.get(other)?.onDemand && book.get(other)?.group === item.group)) return { color: natural, opacity: 0, glow: 0 };
  // Either the whole organ or its pieces, never both in the same place.
  if (item?.piece && !pieces) return { color: natural, opacity: 0, glow: 0 };
  if ((item?.whole || item?.swap) && pieces) return { color: natural, opacity: 0, glow: 0 };
  if (scene.wrongId === id) return { color: WRONG, opacity: 1, glow: 0.35 };
  if (!scene.focus.length) return { color: natural, opacity: rest, glow: 0 };
  if (scene.mode === "find" && !scene.answered) {
    if (rest < 1) return { color: natural, opacity: focused ? Math.max(0.34, rest) : Math.min(rest, 0.1), glow: 0 };
    if (item?.layer && scene.focus.some((other) => (book.get(other)?.layer ?? 99) > item.layer!)) return { color: natural, opacity: ghost, glow: 0 };
    const deep = scene.focus.some((other) => !book.get(other)?.front);
    return { color: natural, opacity: deep && front ? ghost : 1, glow: 0 };
  }
  if (!focused) return { color: natural, opacity: ghost, glow: 0 };
  if (scene.mode === "ask" && !scene.answered) return { color: ASKED, opacity: 1, glow: 0.22 };
  return { color: natural, opacity: scene.focus.length > 1 && (rest < 1 || item?.whole) ? Math.min(0.32, rest + 0.12) : 1, glow: 0.12 };
}

export function ZAnatomyLessonViewer({ life, lesson, scene, inset, move, paused, onPick, onLoad, ref }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const engine = useRef<ReturnType<typeof createEngine> | null>(null);
  const latest = useRef({ onPick, onLoad });
  latest.current = { onPick, onLoad };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let made: ReturnType<typeof createEngine>;
    try {
      made = createEngine(host, lesson, {
        onPick: (id) => latest.current.onPick(id),
        onLoad: (state) => latest.current.onLoad(state),
      }, life);
    } catch (error) {
      // No 3D graphics on this device. The lesson and the questions still work without the model.
      console.warn("3D graphics are not available", error);
      host.replaceChildren();
      latest.current.onLoad({ phase: "error", percent: 0, ids: [], message: "no-3d" });
      return;
    }
    engine.current = made;
    return () => { made.dispose(); engine.current = null; };
  }, []);

  useEffect(() => { engine.current?.setInset(inset); }, [inset.left, inset.top, inset.bottom]);
  useEffect(() => { engine.current?.setScene(scene); }, [scene]);
  useEffect(() => { engine.current?.setMove(move); }, [move]);
  useEffect(() => { engine.current?.setPaused(paused); }, [paused]);
  useImperativeHandle(ref, () => ({
    view: (name) => engine.current?.view(name),
    zoom: (factor) => engine.current?.zoom(factor),
    reset: () => engine.current?.reset(),
  }), []);

  return <div ref={hostRef} className="viewer" tabIndex={0} role="application"
    aria-label="3D model of the abdomen. Drag to turn, scroll to zoom, arrow keys also turn it." />;
}

function createEngine(host: HTMLDivElement, lesson: Lesson, events: { onPick: (id: string) => void; onLoad: (state: LoadState) => void }, life?: Life) {
  const abort = new AbortController();
  const book: Book = new Map(lesson.structures.map((item) => [item.id, item]));
  const world = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.005, 20);
  camera.position.set(0, 0.03, 1.4);

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0xffffff, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  host.appendChild(canvas);

  const tags = document.createElement("div");
  tags.className = "viewer-tags";
  host.appendChild(tags);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = pmrem.fromScene(new RoomEnvironment(), 0.04);
  world.environment = room.texture;
  world.environmentIntensity = 0.55;
  const key = new THREE.DirectionalLight(0xfff6ee, 2.1);
  const rim = new THREE.DirectionalLight(0xd8efe4, 1.1);
  key.position.set(-0.7, 1, 1.4);
  rim.position.set(1, 0.4, -1.2);
  // The lights follow the camera, so no side of the model is ever in the dark.
  camera.add(key, rim);
  world.add(camera);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.rotateSpeed = 0.7;
  controls.zoomSpeed = 0.8;
  controls.zoomToCursor = true;
  controls.minDistance = 0.12;
  controls.maxDistance = 2.6;
  controls.maxTargetRadius = 0.25;

  const root = new THREE.Group();
  world.add(root);
  const parts = new Map<string, Part>();
  const home = new THREE.Box3();
  let inset = { left: 0, top: 0, bottom: 0 };
  let current: ViewerScene = { mode: "explore", focus: [], answered: false, wrongId: null, hidden: [], names: false };
  let hoverId: string | null = null;
  /** A structure touched in the model is approached from where the student is already looking. */
  let keepSide = false;
  let framed: string[] = [];
  let touched = false;
  let dirty = true;
  let paused = false;
  let raf = 0;
  let last = performance.now();

  type Pose = { target: THREE.Vector3; direction: THREE.Vector3; distance: number };
  let tween: { from: Pose; to: Pose; start: number; duration: number } | null = null;

  const pose = (): Pose => {
    const offset = camera.position.clone().sub(controls.target);
    return { target: controls.target.clone(), distance: offset.length(), direction: offset.normalize() };
  };
  const place = (value: Pose) => {
    controls.target.copy(value.target);
    camera.position.copy(value.target).addScaledVector(value.direction, value.distance);
  };
  const fly = (to: Pose, duration = 1000) => {
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = true;
    if (reducedMotion() || !duration) { tween = null; place(to); } else tween = { from: pose(), to, start: performance.now(), duration };
    dirty = true;
  };

  const size = () => home.getSize(new THREE.Vector3()).length();
  const boxOf = (ids: string[]) => {
    const box = new THREE.Box3();
    ids.forEach((id) => { const part = parts.get(id); if (part) box.union(part.box); });
    if (box.isEmpty()) return home.clone();
    // Long vessels run far into the pelvis. Frame the part that belongs to this region.
    const region = home.clone().expandByScalar(size() * 0.06);
    return region.intersectsBox(box) ? box.intersect(region) : box;
  };

  /** Distance at which a box fills the free part of the screen from a given side. */
  const fit = (ids: string[], direction: THREE.Vector3, margin: number): Pose => {
    const box = boxOf(ids);
    const center = box.getCenter(new THREE.Vector3());
    const whole = home.getSize(new THREE.Vector3());
    const half = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
    const right = new THREE.Vector3(0, 1, 0).cross(direction).normalize();
    const up = direction.clone().cross(right).normalize();
    const reach = (axis: THREE.Vector3) => Math.abs(axis.x) * half.x + Math.abs(axis.y) * half.y + Math.abs(axis.z) * half.z;
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const freeH = Math.max(0.3, (height - inset.top - inset.bottom) / height);
    const freeW = Math.max(0.3, (width - inset.left) / width);
    // Small structures keep some of their surroundings in view.
    const least = ids.length ? whole.y * 0.19 : 0;
    const distance = Math.max(
      Math.max(reach(up), least) / (tan * freeH),
      Math.max(reach(right), least) / (tan * camera.aspect * freeW),
    ) * margin + reach(direction);
    return { target: center, direction, distance: Math.min(distance, controls.maxDistance) };
  };

  const naturalSide = (ids: string[]) => {
    const section = lesson.sections.find((item) => item.side && item.ids.join() === ids.join());
    const side = ids.length === 1 ? book.get(ids[0])?.side : ids.length ? section?.side : lesson.side;
    if (side) return new THREE.Vector3(...side).normalize();
    const center = boxOf(ids).getCenter(new THREE.Vector3());
    const wide = home.getSize(new THREE.Vector3()).x / 2 || 1;
    const turn = ids.length ? THREE.MathUtils.clamp(center.x / wide, -1, 1) * 0.42 : 0;
    return new THREE.Vector3(Math.sin(turn), 0.08, Math.cos(turn)).normalize();
  };

  const frame = (ids: string[], options: { keepSide?: boolean; duration?: number } = {}) => {
    if (home.isEmpty()) return;
    // A living organ is always shown whole: what happens next door matters too.
    const scene = life?.view?.();
    if (life) ids = scene?.ids ?? [];
    framed = ids;
    touched = false;
    const direction = options.keepSide ? (tween?.to.direction.clone() ?? pose().direction) : scene ? new THREE.Vector3(...scene.side).normalize() : naturalSide(ids);
    fly(fit(ids, direction, scene ? 0.94 : ids.length ? 1.22 : 1.1), options.duration);
  };

  const style = () => {
    parts.forEach((part) => {
      const next = life?.look(part.id, current) ?? look(part.id, current, book, lesson.veil ?? 1);
      part.want.color.set(next.color);
      part.want.opacity = next.opacity;
      part.want.glow = next.glow + (hoverId === part.id && next.opacity > 0.5 ? 0.12 : 0);
    });
    dirty = true;
  };

  /** Fades every colour and transparency toward its goal. Returns false once settled. */
  const blend = (delta: number) => {
    const step = reducedMotion() ? 1 : 1 - Math.exp(-delta * 7);
    let moving = false;
    parts.forEach((part) => {
      const { want, material } = part;
      const gap = Math.abs(want.opacity - part.opacity) + Math.abs(want.glow - part.glow)
        + Math.abs(want.color.r - material.color.r) + Math.abs(want.color.g - material.color.g) + Math.abs(want.color.b - material.color.b);
      const amount = gap < 0.006 ? 1 : step;
      if (gap > 0) moving = true;
      part.opacity += (want.opacity - part.opacity) * amount;
      part.glow += (want.glow - part.glow) * amount;
      material.color.lerp(want.color, amount);
      material.emissive.copy(material.color);
      material.emissiveIntensity = part.glow;
      material.opacity = part.opacity;
      part.ghost.value = 1 - THREE.MathUtils.smoothstep(part.opacity, 0.35, 0.95);
      material.depthWrite = (!life || Boolean(life.solid)) && part.opacity > 0.6;
      part.meshes.forEach((mesh) => {
        mesh.visible = part.opacity > 0.012;
        mesh.renderOrder = part.opacity > 0.6 ? 0 : 1;
      });
    });
    return moving;
  };

  const point = new THREE.Vector3();
  const drawTags = () => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    const taken: { x: number; y: number; w: number }[] = [];
    const single = current.focus.length === 1 ? current.focus[0] : null;
    const rank = (part: Part) => (part.id === hoverId || part.id === single ? 0 : current.focus.includes(part.id) ? 1 : 2);
    [...parts.values()].sort((a, b) => rank(a) - rank(b)).forEach((part) => {
      const exploring = current.mode === "explore";
      const asked = current.answered && current.focus.includes(part.id);
      const wanted = part.want.opacity > 0.28 && (asked || (exploring && (current.names || part.id === hoverId)));
      point.copy(part.anchor).project(camera);
      const x = (point.x * 0.5 + 0.5) * width;
      const y = (-point.y * 0.5 + 0.5) * height;
      const w = part.tag.offsetWidth || 120;
      const free = !taken.some((box) => Math.abs(box.y - y) < 30 && Math.abs(box.x - x) < (box.w + w) / 2 + 6);
      const inside = point.z < 1 && x > inset.left - 20 && x < width && y > 0 && y < height;
      const show = wanted && free && inside;
      if (show) taken.push({ x, y, w });
      part.tag.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -50%)`;
      part.tag.classList.toggle("on", show);
    });
  };

  const loop = () => {
    raf = requestAnimationFrame(loop);
    const now = performance.now();
    const delta = Math.min(life?.solid ? 0.25 : 0.05, (now - last) / 1000);
    last = now;
    if (paused) return;
    if (tween) {
      const t = Math.min(1, (now - tween.start) / tween.duration);
      const k = ease(t);
            place({
        target: tween.from.target.clone().lerp(tween.to.target, k),
        direction: around(tween.from.direction, tween.to.direction, k),
        distance: Math.exp(THREE.MathUtils.lerp(Math.log(tween.from.distance), Math.log(tween.to.distance), k)),
      });
      if (t >= 1) tween = null;
      dirty = true;
    }
    if (controls.update()) dirty = true;
    if (blend(delta)) dirty = true;
    if (life && !home.isEmpty() && life.tick(delta)) dirty = true;
    if (!dirty) return;
    dirty = false;
    renderer.render(world, camera);
    drawTags();
  };

  const applyInset = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    camera.aspect = width / height;
    camera.setViewOffset(width, height, -inset.left / 2, -(inset.top - inset.bottom) / 2, width, height);
    camera.updateProjectionMatrix();
  };
  const resize = () => {
    renderer.setSize(Math.max(1, host.clientWidth), Math.max(1, host.clientHeight), false);
    applyInset();
    if (!touched && !home.isEmpty()) frame(framed, { keepSide: true, duration: 0 });
    dirty = true;
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);

  // Picking
  const ray = new THREE.Raycaster();
  const hitsAt = (x: number, y: number) => {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1), camera);
    return ray.intersectObjects([...parts.values()].flatMap((part) => part.meshes), false)
      .filter((hit) => hit.object.visible).map((hit) => parts.get(hit.object.userData.part as string)!);
  };
  /** Thin vessels are hard to touch, so the nearest structure around the finger also counts. */
  const pickAt = (x: number, y: number, reach: number) => {
    const around: [number, number][] = [[0, 0]];
    for (const r of [reach / 2, reach]) for (let i = 0; i < 8; i++) around.push([Math.cos(i * Math.PI / 4) * r, Math.sin(i * Math.PI / 4) * r]);
    let ghost: string | null = null;
    for (const [dx, dy] of around) {
      const hits = hitsAt(x + dx, y + dy);
      const veil = current.focus[0];
      if (current.mode === "find" && (book.get(veil)?.rest ?? 1) < 1 && hits[0]?.id === veil) return veil;
      const solid = hits.find((part) => part.want.opacity > 0.5);
      if (solid) return solid.id;
      ghost ??= hits.find((part) => (book.get(part.id)?.rest ?? 1) >= 1)?.id ?? null;
    }
    return current.mode === "explore" ? ghost : null;
  };

  let down: { x: number; y: number } | null = null;
  const onDown = (event: PointerEvent) => { down = event.isPrimary && event.button === 0 ? { x: event.clientX, y: event.clientY } : null; };
  const onUp = (event: PointerEvent) => {
    const start = down;
    down = null;
    if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6 || current.mode === "ask") return;
    const id = pickAt(event.clientX, event.clientY, event.pointerType === "touch" ? 16 : 6);
    if (!id) return;
    keepSide = true;
    events.onPick(id);
    window.setTimeout(() => { keepSide = false; }, 200);
  };
  const setHover = (id: string | null) => {
    if (id === hoverId) return;
    hoverId = id;
    canvas.style.cursor = id ? "pointer" : "";
    style();
  };
  let hoverAt = 0;
  const onMoveOver = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || event.buttons || tween || current.mode === "ask" || current.answered) return;
    if (performance.now() - hoverAt < 50) return;
    hoverAt = performance.now();
    setHover(pickAt(event.clientX, event.clientY, 4));
  };
  const onLeave = () => setHover(null);
  const turnBy = (yaw: number, pitch: number) => {
    const to = pose();
    const angle = new THREE.Spherical().setFromVector3(to.direction);
    angle.theta += yaw;
    angle.phi = THREE.MathUtils.clamp(angle.phi + pitch, 0.2, Math.PI - 0.2);
    to.direction.setFromSpherical(angle);
    fly(to, 350);
  };
  const zoom = (factor: number) => {
    const to = tween ? { ...tween.to } : pose();
    to.distance = THREE.MathUtils.clamp(to.distance / factor, controls.minDistance, controls.maxDistance);
    touched = true;
    fly(to, 380);
  };
  const reset = () => { if (life?.view) style(); frame(current.focus); };
  const onKey = (event: KeyboardEvent) => {
    const act: Record<string, () => void> = {
      ArrowLeft: () => turnBy(-0.35, 0), ArrowRight: () => turnBy(0.35, 0),
      ArrowUp: () => turnBy(0, -0.25), ArrowDown: () => turnBy(0, 0.25),
      "+": () => zoom(1.35), "=": () => zoom(1.35), "-": () => zoom(1 / 1.35), "0": reset,
    };
    if (!act[event.key]) return;
    event.preventDefault();
    act[event.key]();
  };
  controls.addEventListener("start", () => { tween = null; touched = true; });
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointermove", onMoveOver);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("dblclick", () => zoom(1.7));
  host.addEventListener("keydown", onKey);

  // Loading
  const fetchModel = async (url: string) => {
    const response = await fetch(url, { signal: abort.signal });
    if (!response.ok) throw new Error("Model request failed (" + response.status + ")");
    const total = Number(response.headers.get("content-length"));
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let loaded = 0;
    const reader = response.body!.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.length;
      events.onLoad({ phase: "loading", percent: total ? Math.min(100, Math.round((loaded / total) * 100)) : 0, ids: [] });
    }
    const buffer = await new Blob(chunks).arrayBuffer();
    return (await new GLTFLoader().parseAsync(buffer, "")).scene;
  };

  const addPart = (id: string, object: THREE.Object3D) => {
    const found: THREE.Mesh[] = [];
    object.traverse((child) => { if ((child as THREE.Mesh).isMesh) found.push(child as THREE.Mesh); });
    if (!found.length) return;
    const material = new THREE.MeshPhysicalMaterial({
      color: look(id, current, book, lesson.veil ?? 1).color, roughness: 0.52, clearcoat: 0.35, clearcoatRoughness: 0.45,
      transparent: true, opacity: 0, side: life && !life.solid ? THREE.FrontSide : THREE.DoubleSide, forceSinglePass: true,
    });
    // A part of a moving organ is a slice of one shared surface, cut exactly at its borders.
    const range = object.userData.range as [number, number] | undefined;
    if (range) material.defines = { ...material.defines, SLICE: "" };
    const ghost = { value: 1 };
    // See-through structures keep a visible edge, like glass, instead of turning to fog.
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGhost = ghost;
      shader.uniforms.uRange = { value: range ?? [0, 0] };
      shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>
        #ifdef SLICE
        attribute float place;
        varying float vPlace;
        #endif`).replace("#include <begin_vertex>", `#include <begin_vertex>
        #ifdef SLICE
        vPlace = place;
        #endif`);
      shader.fragmentShader = shader.fragmentShader.replace("void main() {", `
        #ifdef SLICE
        uniform vec2 uRange;
        varying float vPlace;
        #endif
        void main() {
        #ifdef SLICE
        if (vPlace < uRange.x || vPlace >= uRange.y) discard;
        #endif`);
      shader.fragmentShader = "uniform float uGhost;\n" + shader.fragmentShader.replace("#include <opaque_fragment>", `
        float edge = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0);
        diffuseColor.a = min(1.0, diffuseColor.a * mix(1.0, mix(0.6, 2.8, edge), uGhost));
        #include <opaque_fragment>`);
    };
    found.forEach((mesh) => { mesh.material = material; mesh.userData.part = id; mesh.visible = false; });
    const box = (object.userData.box as THREE.Box3 | undefined)?.clone() ?? new THREE.Box3().setFromObject(object, true);
    // The name sits on the surface itself: the vertex nearest to the middle.
    const middle = box.getCenter(new THREE.Vector3());
    const anchor = middle.clone();
    let best = Infinity;
    const vertex = new THREE.Vector3();
    found.forEach((mesh) => {
      const positions = mesh.geometry.getAttribute("position");
      for (let i = 0; i < positions.count; i++) {
        vertex.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
        const d = vertex.distanceToSquared(middle);
        if (d < best) { best = d; anchor.copy(vertex); }
      }
    });
    const tag = document.createElement("div");
    tag.className = "viewer-tag";
    tag.textContent = book.get(id)?.label ?? id;
    tags.appendChild(tag);
    parts.set(id, { id, meshes: found, material, ghost, box, anchor, tag, opacity: 0, glow: 0, want: { color: new THREE.Color(), opacity: 0, glow: 0 } });
  };

  const settle = () => {
    lesson.home.forEach((id) => { const part = parts.get(id); if (part) home.union(part.box); });
    if (home.isEmpty()) parts.forEach((part) => home.union(part.box));
    const shift = home.getCenter(new THREE.Vector3()).negate();
    root.position.add(shift);
    root.updateMatrixWorld(true);
    home.translate(shift);
    parts.forEach((part) => { part.box.translate(shift); part.anchor.add(shift); });
    // A mouth is much smaller than an abdomen: every distance follows the size of the lesson.
    controls.minDistance = size() * 0.22;
    controls.maxDistance = size() * 5.5;
    controls.maxTargetRadius = size() * 0.5;
    place(fit(current.focus, naturalSide(current.focus), 1.45));
    frame(current.focus, { duration: 1500 });
    style();
  };

  const load = async () => {
    try {
      const base = new URL(import.meta.env.BASE_URL, window.location.href);
      const model = await fetchModel(new URL(`models/${lesson.id}.glb`, base).href);
      if (abort.signal.aborted) return;
      root.add(model);
      root.updateMatrixWorld(true);
      const objects = life ? life.build(model) : [...model.children];
      objects.forEach((object) => { if (book.has(object.name)) addPart(object.name, object); else object.visible = false; });
      settle();
      events.onLoad({ phase: "ready", percent: 100, ids: [...parts.keys()] });
    } catch (error) {
      if (abort.signal.aborted) return;
      console.error("The 3D model did not load", error);
      events.onLoad({ phase: "error", percent: 0, ids: [], message: error instanceof Error ? error.message : String(error) });
    }
  };

  resize();
  loop();
  void load();

  return {
    view: (name: ViewName) => {
      if (home.isEmpty()) return;
      touched = false;
      fly(fit(framed, new THREE.Vector3(...VIEWS[name]).normalize(), framed.length ? 1.22 : 1.1), 1000);
    },
    zoom,
    reset,
    setMove: (on: boolean) => {
      controls.mouseButtons.LEFT = on ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
      controls.mouseButtons.RIGHT = on ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN;
      controls.touches.ONE = on ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    },
    setPaused: (value: boolean) => { paused = value; dirty = true; },
    setInset: (value: typeof inset) => {
      inset = value;
      applyInset();
      if (!touched && !home.isEmpty()) frame(framed, { keepSide: true, duration: 0 });
      dirty = true;
    },
    setScene: (next: ViewerScene) => {
      const before = current;
      current = next;
      hoverId = null;
      canvas.style.cursor = "";
      const changed = next.focus.join() !== before.focus.join() || next.mode !== before.mode;
      if (next.mode === "find") {
        // Never fly to the answer: come back to the whole model, then go in once it is found.
        if (next.answered && !before.answered) frame(next.focus, { keepSide });
        else if (changed || (!next.answered && before.answered)) frame([]);
      } else if (changed) frame(next.focus, { keepSide });
      style();
    },
    dispose: () => {
      abort.abort();
      cancelAnimationFrame(raf);
      observer.disconnect();
      controls.dispose();
      host.removeEventListener("keydown", onKey);
      parts.forEach((part) => { part.material.dispose(); part.meshes.forEach((mesh) => mesh.geometry.dispose()); });
      room.dispose();
      pmrem.dispose();
      renderer.dispose();
      canvas.remove();
      tags.remove();
    },
  };
}
