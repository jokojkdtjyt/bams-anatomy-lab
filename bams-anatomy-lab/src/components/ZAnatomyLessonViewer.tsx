import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { MeshBVH, acceleratedRaycast } from "three-mesh-bvh";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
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
  /** Lights up what the text is talking about, without choosing it. */
  peek: (ids: string[] | null) => void;
};

export type ViewerScene = {
  /** explore: look around. ask: name the green structure. find: click the right one. */
  mode: "explore" | "ask" | "find";
  focus: string[];
  answered: boolean;
  wrongId: string | null;
  hidden: string[];
  names: boolean;
  /** Parts pulled away from each other, each with its name. */
  apart?: string[];
};

export type LoadState = { phase: "loading" | "ready" | "error"; percent: number; ids: string[]; message?: string };

/** Makes an organ move. It may cut the loaded model into new parts and gets a turn before every picture. */
export type Life = {
  build: (model: THREE.Group) => THREE.Object3D[];
  look: (id: string, scene: ViewerScene) => { color: string; opacity: number; glow: number };
  /** Returns true when something moved. */
  tick: (delta: number) => boolean;
  /** Which parts fill the screen now, and from which side. The whole model when left out. */
  view?: () => { ids: string[]; side: [number, number, number]; /** How much room to leave around the parts. */ margin?: number };
  /** Firm parts that hide what is behind them, instead of glass. */
  solid?: boolean;
  /** Address of its own model, when it is not the lesson's. */
  model?: string;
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
  object: THREE.Object3D;
  /** Where the part stands when nothing is detached. */
  seat: THREE.Vector3;
  /** How far it is pulled away now, and how far it should go. */
  away: THREE.Vector3;
  /** 1, or more while a small part is detached. */
  size: number;
  goal: THREE.Vector3;
  /** Place of the name while the part is detached. */
  under: THREE.Vector3;
  /** In a moving model: the point the name is about, in the units of the model, and the side where the name stands. */
  live?: () => THREE.Vector3;
  side?: "left" | "right";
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

/** Finding what lies under the finger is a search through every triangle. A tree, built the first time a part is near the finger, makes it quick. */
function quickTouch(mesh: THREE.Mesh) {
  mesh.raycast = function (ray, hits) {
    const shape = this.geometry as THREE.BufferGeometry & { boundsTree?: MeshBVH };
    if (!shape.boundsTree) {
      if (!shape.boundingSphere) shape.computeBoundingSphere();
      if (!ray.ray.intersectsSphere(shape.boundingSphere!.clone().applyMatrix4(this.matrixWorld))) return;
      shape.boundsTree = new MeshBVH(shape);
    }
    acceleratedRaycast.call(this, ray, hits);
  };
}

/** In a lesson made of several scenes: the one that holds what is studied, or the first one. */
const sceneOf = (focus: string[], book: Book) => focus.map((id) => book.get(id)?.scene).find(Boolean) ?? book.values().next().value?.scene;

/** Colour and transparency of one structure for the current moment of the lesson. */
function look(id: string, scene: ViewerScene, book: Book, veil: number, own?: string[]): { color: string; opacity: number; glow: number } {
  const item = book.get(id);
  const natural = item?.color ?? "#d9a08f";
  const rest = item?.rest ?? 1;
  const focused = scene.focus.includes(id);
  const front = Boolean(item?.front);
  const ghost = Math.min(id.endsWith("taenia") ? 0.07 : front ? 0.16 : 0.24, rest / 2) * veil;
  const pieces = scene.focus.some((other) => book.get(other)?.piece);

  if (scene.hidden.includes(id)) return { color: natural, opacity: 0, glow: 0 };
  if (item?.scene && !focused && item.scene !== sceneOf(scene.focus, book)) return { color: natural, opacity: 0, glow: 0 };
  if (item?.word && !focused) return { color: natural, opacity: 0, glow: 0 };
  if (scene.apart) {
    if (!scene.apart.includes(id)) return { color: natural, opacity: 0, glow: 0 };
    const one = scene.focus.length === 1 && scene.apart.includes(scene.focus[0]);
    return { color: natural, opacity: one && !focused ? 0.3 : 1, glow: one && focused ? 0.16 : 0.05 };
  }
  if (item?.onDemand && !focused && !scene.focus.some((other) => book.get(other)?.onDemand && book.get(other)?.group === item.group)) return { color: natural, opacity: 0, glow: 0 };
  // Either the whole organ or its pieces, never both in the same place.
  if (item?.piece && !pieces) return { color: natural, opacity: 0, glow: 0 };
  if ((item?.whole || item?.swap) && pieces) return { color: natural, opacity: 0, glow: 0 };
  if (scene.wrongId === id) return { color: WRONG, opacity: 1, glow: 0.35 };
  if (!scene.focus.length) return { color: natural, opacity: rest, glow: 0 };
  if (scene.mode === "find" && !scene.answered) {
    if (own) return { color: natural, opacity: own.includes(id) ? 1 : 0, glow: 0 };
    if (rest < 1) return { color: natural, opacity: focused ? Math.max(0.34, rest) : Math.min(rest, 0.1), glow: 0 };
    if (item?.layer && scene.focus.some((other) => (book.get(other)?.layer ?? 99) > item.layer!)) return { color: natural, opacity: ghost, glow: 0 };
    const deep = scene.focus.some((other) => !book.get(other)?.front);
    return { color: natural, opacity: deep && front ? ghost : 1, glow: 0 };
  }
  if (!focused && own && !own.includes(id)) return { color: natural, opacity: 0, glow: 0 };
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
    peek: (ids) => engine.current?.peek(ids),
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
  const leads = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  leads.setAttribute("class", "leads");
  tags.appendChild(leads);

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
  /** In a living lesson: the asked part, when the close view of this moment would leave it out. */
  let also: string[] = [];
  /** What the text points at, and where the camera was before it went to look. */
  let peeked: string[] = [];
  let before: Pose | null = null;
  let waiting = 0;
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
    if (lesson.scenes) return box;
    // Long vessels run far into the pelvis. Frame the part that belongs to this region.
    const region = home.clone().expandByScalar(size() * 0.06);
    const seen = region.intersectsBox(box) ? box.intersect(region) : box;
    also.forEach((id) => { const part = parts.get(id); if (part && part.box.getSize(new THREE.Vector3()).length() < size()) seen.union(part.box); });
    return seen;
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
    const side = (ids.length === 1 ? book.get(ids[0])?.side : ids.length ? section?.side : lesson.side) ?? (ids.length ? lesson.scenes?.[sceneOf(ids, book) ?? ""] : undefined);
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
    also = life && ids.length && current.mode !== "explore" ? current.focus : [];
    framed = ids;
    touched = false;
    const direction = options.keepSide ? (tween?.to.direction.clone() ?? pose().direction) : scene ? new THREE.Vector3(...scene.side).normalize() : naturalSide(ids);
    fly(fit(ids, direction, scene ? scene.margin ?? 0.94 : ids.length ? 1.22 : 1.1), options.duration);
  };

  /** Pages drawn as a plate of their own: the other organs leave, so that nothing floats in front. */
  const plate = () => lesson.sections.find((item) => item.alone && current.focus.length && current.focus.every((id) => item.ids.includes(id)) && current.focus.some((id) => book.get(id)?.onDemand));

  const style = () => {
    const own = plate()?.ids;
    parts.forEach((part) => {
      const plain = !life || current.apart || book.get(part.id)?.word;
      let next = plain ? look(part.id, current, book, lesson.veil ?? 1, own) : life.look(part.id, current);
      if (peeked.length) next = peeked.includes(part.id) ? { color: ASKED, opacity: 1, glow: 0.3 } : { ...next, opacity: Math.min(next.opacity, current.apart ? 0.3 : 0.13) };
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

  /** A living organ holds still while its parts are pulled out. Remembers how it stood. */
  let lifted: (() => void) | null = null;
  const lift = () => {
    if (!life || lifted) return;
    const back: (() => void)[] = [];
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      // Food, drops and signals belong to the movement: they wait out of sight.
      if (mesh.isMesh && !mesh.userData.part && mesh.visible) { mesh.visible = false; back.push(() => { mesh.visible = true; }); }
    });
    parts.forEach(({ object, seat }) => {
      const { matrixAutoUpdate: auto } = object, matrix = object.matrix.clone(), position = object.position.clone(), scale = object.scale.clone();
      object.matrixAutoUpdate = true;
      object.position.copy(seat); object.scale.setScalar(1); object.updateMatrixWorld(true);
      back.push(() => { object.position.copy(position); object.scale.copy(scale); object.matrixAutoUpdate = auto; if (!auto) object.matrix.copy(matrix); object.matrixWorldNeedsUpdate = true; });
    });
    lifted = () => { back.forEach((one) => one()); lifted = null; dirty = true; };
  };

  /** Pulls the parts out, or lets them back in. Returns false once they stand still. */
  const slide = (delta: number) => {
    // A living organ moves its own parts.
    if (life && !lifted) return false;
    const step = reducedMotion() ? 1 : 1 - Math.exp(-delta * 5);
    let moving = false;
    parts.forEach((part) => {
      const gap = part.away.distanceTo(part.goal) + Math.abs(part.object.scale.x - part.size) * size() * 0.1;
      if (!gap) return;
      moving = true;
      if (gap < size() * 0.0005) { part.away.copy(part.goal); part.object.scale.setScalar(part.size); }
      else { part.away.lerp(part.goal, step); part.object.scale.setScalar(THREE.MathUtils.lerp(part.object.scale.x, part.size, step)); }
      part.object.position.copy(part.seat).add(part.away);
      part.object.updateMatrixWorld(true);
    });
    return moving;
  };

  /** Spreads the parts over the screen, as seen from here, until no part and no name covers another. */
  const spread = (ids: string[]) => {
    const list = ids.map((id) => parts.get(id)).filter((part): part is Part => Boolean(part));
    if (!list.length) return;
    tags.classList.add("apart");
    const natural = ids.length === lesson.home.length && ids.every((id) => lesson.home.includes(id)) ? naturalSide([]) : pose().direction;
    const direction = natural.clone();
    const right = new THREE.Vector3(0, 1, 0).cross(direction).normalize();
    const up = direction.clone().cross(right).normalize();
    const reach = (box: THREE.Vector3, axis: THREE.Vector3) => Math.abs(axis.x) * box.x + Math.abs(axis.y) * box.y + Math.abs(axis.z) * box.z;
    const freeW = Math.max(200, host.clientWidth - inset.left - 40);
    const freeH = Math.max(140, host.clientHeight - inset.top - inset.bottom - 20);
    const seats = list.map((part) => {
      const half = part.box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
      const middle = part.box.getCenter(new THREE.Vector3());
      return { part, middle, w: reach(half, right), h: reach(half, up), x: middle.dot(right), y: middle.dot(up), grow: 1 };
    });
    // A node or a ganglion would be a dot next to a liver: small parts are enlarged.
    const long = seats.map((seat) => Math.max(seat.w, seat.h)).sort((a, b) => a - b);
    const usual = long[Math.floor(long.length / 2)];
    seats.forEach((seat) => {
      seat.grow = THREE.MathUtils.clamp(0.75 * usual / Math.max(seat.w, seat.h), 1, 4);
      seat.w *= seat.grow;
      seat.h *= seat.grow;
    });
    const names = seats.map((seat) => ({ w: seat.part.tag.offsetWidth || 110, h: (seat.part.tag.offsetHeight || 26) + 4 }));
    const air = freeW < 500 ? 7 : 14;
    type Spot = { x: number; y: number; w: number; h: number };
    /** Rows, like specimens on a tray. In each row the parts keep their order from left to right. */
    const tray = (order: number[], scale: number) => {
      const cell = (index: number) => ({ w: Math.max(seats[index].w * 2, names[index].w * scale) + air * scale, h: seats[index].h * 2 + names[index].h * scale + air * scale });
      const rows: number[][] = [[]];
      let used = 0;
      for (const index of order) {
        const { w } = cell(index);
        if (used && used + w > freeW * scale) { rows.push([]); used = 0; }
        rows[rows.length - 1].push(index);
        used += w;
      }
      const spots: Spot[] = [];
      let top = 0;
      for (const row of rows) {
        const tall = Math.max(...row.map((index) => cell(index).h));
        const wide = row.reduce((sum, index) => sum + cell(index).w, 0);
        const gap = Math.max(0, Math.min((freeW * scale - wide) / (row.length + 1), 60 * scale));
        let x = -(wide + gap * (row.length - 1)) / 2;
        for (const index of [...row].sort((a, b) => seats[a].x - seats[b].x)) {
          const { w, h } = cell(index);
          spots[index] = { x: x + w / 2, y: top - tall / 2, w: w / 2, h: h / 2 };
          x += w + gap;
        }
        top -= tall;
      }
      return { spots, fits: -top <= freeH * scale && order.every((index) => cell(index).w <= freeW * scale) };
    };
    /** The closest view in which everything fits. */
    const closest = (order: number[]) => {
      // On a phone a long list of names may need less room than it asks for.
      while (!tray(order, 1).fits && names[0].h > 12) names.forEach((name) => { name.w *= 0.9; name.h *= 0.9; });
      let low = 1e-5, high = 1;
      for (let i = 0; i < 26; i++) { const middle = Math.sqrt(low * high); if (tray(order, middle).fits) high = middle; else low = middle; }
      return { scale: high, spots: tray(order, high).spots };
    };
    const byPlace = closest(seats.map((_, index) => index).sort((a, b) => seats[b].y - seats[a].y));
    const bySize = closest(seats.map((_, index) => index).sort((a, b) => seats[b].h - seats[a].h));
    // The order of the body is kept, unless it wastes too much room.
    const { scale, spots } = byPlace.scale < bySize.scale * 1.25 ? byPlace : bySize;
    const x0 = (Math.max(...spots.map((s) => s.x + s.w)) + Math.min(...spots.map((s) => s.x - s.w))) / 2;
    const y0 = (Math.max(...spots.map((s) => s.y + s.h)) + Math.min(...spots.map((s) => s.y - s.h))) / 2;
    // All of them come to the same depth, so nothing looks larger or smaller than it is.
    seats.forEach((seat, index) => {
      const spot = spots[index];
      const label = names[index].h * scale;
      const x = spot.x - x0, y = spot.y + label / 2 - y0;
      const place = new THREE.Vector3().addScaledVector(right, x).addScaledVector(up, y);
      // The part grows around its own origin, so its middle has to be brought back to its place.
      const origin = seat.part.object.parent!.localToWorld(seat.part.seat.clone());
      seat.part.goal.copy(place).sub(origin).addScaledVector(seat.middle.clone().sub(origin), -seat.grow);
      seat.part.size = seat.grow;
      seat.part.under.copy(place).addScaledVector(up, -seat.h - label / 2);
    });
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    touched = false;
    controls.maxDistance = Math.max(size() * 5.5, (scale * host.clientHeight) / (2 * tan) * 1.3);
    fly({ target: new THREE.Vector3(), direction, distance: (scale * host.clientHeight) / (2 * tan) }, 1100);
  };

  /** Only goes closer when the part is too small to see from here, or out of the picture. */
  const approach = () => {
    const box = boxOf(peeked);
    const shown = box.getSize(new THREE.Vector3()).length();
    const now = tween?.to ?? pose();
    const tall = 2 * now.distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const spot = box.getCenter(new THREE.Vector3()).project(camera);
    const x = (spot.x * 0.5 + 0.5) * host.clientWidth;
    const y = (-spot.y * 0.5 + 0.5) * host.clientHeight;
    // In a living lesson the picture is close: something cut by its edge also comes to the middle.
    const air = life ? THREE.MathUtils.clamp(shown / tall * host.clientHeight * 0.3, 20, host.clientHeight * 0.16) : 20;
    const inside = x > inset.left + air + 10 && x < host.clientWidth - air - 10 && y > inset.top + air && y < host.clientHeight - inset.bottom - air;
    // Something at the back is also looked at from its own side.
    const side = peeked.length === 1 && book.get(peeked[0])?.side ? new THREE.Vector3(...book.get(peeked[0])!.side!).normalize() : null;
    const behind = side && side.dot(now.direction) < -0.15;
    if (inside && shown > tall * 0.16 && !behind) return;
    before ??= now;
    const to = fit(peeked, behind ? side : now.direction, 2);
    // Never steps back for something small: it comes to the middle, at the same size or larger.
    if (shown < tall * 0.45) to.distance = Math.min(to.distance, now.distance);
    fly(to, 900);
  };
  const peek = (ids: string[] | null) => {
    const next = (ids ?? []).filter((id) => parts.has(id));
    if (next.join() === peeked.join()) return;
    window.clearTimeout(waiting);
    peeked = next;
    style();
    if (current.apart) return;
    if (next.length) waiting = window.setTimeout(approach, 420);
    else if (before) waiting = window.setTimeout(() => { if (before && !touched) fly(before, 800); before = null; }, 500);
  };

  const point = new THREE.Vector3();
  /** Names in two columns beside the model, each with a line to its part. Returns the parts named this way. */
  const beside = (width: number, height: number) => {
    leads.replaceChildren();
    const named = new Set<Part>();
    if (!current.names || current.mode !== "explore" || peeked.length || current.apart || width < 700) return named;
    const corner = new THREE.Vector3(), across = [Infinity, -Infinity];
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? home.max.x : home.min.x, i & 2 ? home.max.y : home.min.y, i & 4 ? home.max.z : home.min.z).project(camera);
      const x = (corner.x * 0.5 + 0.5) * width; across[0] = Math.min(across[0], x); across[1] = Math.max(across[1], x);
    }
    for (const side of ["left", "right"] as const) {
      const list = [...parts.values()].filter((part) => part.side === side && part.live && part.want.opacity > 0.28).map((part) => {
        point.copy(part.live!()); root.localToWorld(point); point.project(camera);
        return { part, x: (point.x * 0.5 + 0.5) * width, y: (-point.y * 0.5 + 0.5) * height, at: 0, w: part.tag.offsetWidth || 120 };
      }).sort((a, b) => a.y - b.y);
      const top = inset.top + 14, bottom = height - inset.bottom - 14, step = Math.min(38, (bottom - top) / Math.max(1, list.length));
      list.forEach((item, i) => { item.at = Math.max(item.y, i ? list[i - 1].at + step : top); });
      for (let i = list.length - 1; i >= 0; i--) list[i].at = Math.min(list[i].at, i < list.length - 1 ? list[i + 1].at - step : bottom);
      for (const { part, x, y, at, w } of list) {
        const left = side === "left";
        const middle = left ? Math.max(inset.left + w / 2 + 6, across[0] - 22 - w / 2) : Math.min(width - w / 2 - 10, across[1] + 22 + w / 2);
        part.tag.style.transform = `translate(${Math.round(middle)}px, ${Math.round(at)}px) translate(-50%, -50%)`;
        part.tag.classList.add("on");
        const from = left ? middle + w / 2 : middle - w / 2, bend = left ? Math.min(from + 18, x) : Math.max(from - 18, x);
        const line = document.createElementNS("http://www.w3.org/2000/svg", "path"), dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        line.setAttribute("d", `M${from} ${at} L${bend} ${at} L${x} ${y}`);
        dot.setAttribute("cx", String(x)); dot.setAttribute("cy", String(y)); dot.setAttribute("r", "3");
        leads.append(line, dot); named.add(part);
      }
    }
    return named;
  };
  const drawTags = () => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    const aside = beside(width, height);
    const taken: { x: number; y: number; w: number }[] = [];
    const single = current.focus.length === 1 ? current.focus[0] : null;
    const rank = (part: Part) => (part.id === hoverId || part.id === single || peeked.includes(part.id) ? 0 : current.focus.includes(part.id) ? 1 : 2);
    [...parts.values()].sort((a, b) => rank(a) - rank(b)).forEach((part) => {
      if (aside.has(part)) return;
      const exploring = current.mode === "explore";
      const asked = current.answered && current.focus.includes(part.id);
      const apart = current.apart?.includes(part.id);
      const wanted = part.want.opacity > 0.28 && (peeked.length ? peeked.includes(part.id) || apart : asked || apart || (exploring && (current.names || part.id === hoverId)));
      if (part.live && !apart) root.localToWorld(point.copy(part.live())); else point.copy(apart ? part.under : part.anchor);
      point.project(camera);
      let x = (point.x * 0.5 + 0.5) * width;
      let y = (-point.y * 0.5 + 0.5) * height;
      const w = part.tag.offsetWidth || 120;
      if (peeked.includes(part.id) && !current.apart) {
        // A small part must not hide under its own name.
        const reach = part.box.getSize(new THREE.Vector3()).length() / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / camera.position.distanceTo(part.anchor) * height / 2;
        if (reach < 120) y -= Math.min(reach * 0.8, 56) + 24;
        // A long nerve may have its middle outside the picture. Its name stays inside.
        x = THREE.MathUtils.clamp(x, inset.left + w / 2 + 4, width - w / 2 - 4);
        y = THREE.MathUtils.clamp(y, inset.top + 16, height - inset.bottom - 16);
      }
      // The names the text points at step aside for each other, so that all of them can be read.
      let drop = 0;
      const clear = () => !taken.some((box) => Math.abs(box.y - y - drop) < 30 && Math.abs(box.x - x) < (box.w + w) / 2 + 6);
      if (wanted && peeked.includes(part.id) && !apart) for (const step of [0, 32, -32, 64, -64, 96, -96, 128, -128]) { drop = step; if (clear()) break; }
      const free = apart || clear();
      const inside = point.z < 1 && x > inset.left - 20 && x < width && y > 0 && y < height;
      const show = wanted && free && inside;
      if (show) taken.push({ x, y: y + drop, w });
      part.tag.style.transform = `translate(${Math.round(x)}px, ${Math.round(y + drop)}px) translate(-50%, -50%)`;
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
    if (slide(delta)) dirty = true;
    else if (lifted && !current.apart) lifted();
    if (life && !lifted && !home.isEmpty() && life.tick(delta)) dirty = true;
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
    if (!touched && !home.isEmpty()) { if (current.apart) spread(current.apart); else frame(framed, { keepSide: true, duration: 0 }); }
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
    const living = life && current.mode === "find", plated = !life && current.mode === "find" && Boolean(plate());
    let first: string | null = null;
    // A small part inside a living organ is hard to hit, so its own surroundings count more generously.
    if (living) for (const r of [10, 15, 20]) for (let i = 0; i < 8; i++) around.push([Math.cos(i * Math.PI / 4) * r, Math.sin(i * Math.PI / 4) * r]);
    for (const [dx, dy] of around) {
      const hits = hitsAt(x + dx, y + dy);
      const veil = current.focus[0];
      if (current.mode === "find" && (book.get(veil)?.rest ?? 1) < 1 && hits[0]?.id === veil) return veil;
      if (living) {
        // A living organ is glass: what shows through it can be touched too, and the asked part wins over the glass in front of it.
        // A part just touched by mistake turns red and solid for a moment. It must not block the next click.
        const seen = hits.filter((part) => part.want.opacity > 0.25), wall = seen.findIndex((part) => part.want.opacity > 0.75 && part.id !== current.wrongId);
        const near = wall < 0 ? seen : seen.slice(0, wall + 1);
        if (near.some((part) => part.id === veil)) return veil;
        first ??= near[0]?.id ?? null;
        continue;
      }
      const solid = hits.find((part) => part.want.opacity > 0.5);
      // On a plate the folds are thin: a click just beside the asked one counts.
      if (plated) { if (solid?.id === veil) return veil; first ??= solid?.id ?? null; continue; }
      if (solid) return solid.id;
      ghost ??= hits.find((part) => (book.get(part.id)?.rest ?? 1) >= 1)?.id ?? null;
    }
    if (living || plated) return first;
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
  const reset = () => { if (life?.view) style(); if (current.apart) spread(current.apart); else frame(current.focus); };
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
    const scene = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buffer, "")).scene;
    if (life?.model) return scene;
    // The files are compressed: each part is stored in its own small units. Back to metres, so that every box and distance stays true.
    scene.updateMatrixWorld(true);
    const meshes: THREE.Mesh[] = [];
    scene.traverse((child) => { if ((child as THREE.Mesh).isMesh) meshes.push(child as THREE.Mesh); });
    for (const mesh of meshes) {
      const shape = mesh.geometry, points = shape.getAttribute("position");
      if (points.array instanceof Float32Array && !("isInterleavedBufferAttribute" in points) && mesh.matrixWorld.equals(new THREE.Matrix4())) continue;
      for (const name of ["position", "normal"]) {
        const old = shape.getAttribute(name);
        if (!old) continue;
        const plain = new Float32Array(old.count * 3);
        for (let i = 0; i < old.count; i++) { plain[i * 3] = old.getX(i); plain[i * 3 + 1] = old.getY(i); plain[i * 3 + 2] = old.getZ(i); }
        shape.setAttribute(name, new THREE.BufferAttribute(plain, 3));
      }
      shape.applyMatrix4(mesh.matrixWorld);
      shape.computeBoundingBox(); shape.computeBoundingSphere();
    }
    scene.traverse((child) => { child.position.set(0, 0, 0); child.quaternion.identity(); child.scale.set(1, 1, 1); child.updateMatrix(); });
    scene.updateMatrixWorld(true);
    return scene;
  };

  const addPart = (id: string, object: THREE.Object3D) => {
    const found: THREE.Mesh[] = [];
    object.traverse((child) => { if ((child as THREE.Mesh).isMesh) found.push(child as THREE.Mesh); });
    if (!found.length) return;
    const material = new THREE.MeshPhysicalMaterial({
      color: look(id, current, book, lesson.veil ?? 1).color, roughness: 0.52, clearcoat: 0.35, clearcoatRoughness: 0.45,
      vertexColors: Boolean(found[0].geometry.getAttribute("color")), transparent: true, opacity: 0, side: life && !life.solid ? THREE.FrontSide : THREE.DoubleSide, forceSinglePass: true,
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
    if (!life) found.forEach(quickTouch);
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
    parts.set(id, { id, meshes: found, material, ghost, box, anchor, tag, object, seat: object.position.clone(), away: new THREE.Vector3(), size: 1, goal: new THREE.Vector3(), under: anchor.clone(), live: object.userData.live, side: object.userData.side, opacity: 0, glow: 0, want: { color: new THREE.Color(), opacity: 0, glow: 0 } });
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
    controls.maxDistance = size() * (lesson.scenes ? 10 : 5.5);
    controls.maxTargetRadius = lesson.scenes ? Infinity : size() * 0.5;
    place(fit(current.focus, naturalSide(current.focus), 1.45));
    frame(current.focus, { duration: 1500 });
    style();
  };

  const load = async () => {
    try {
      const base = new URL(import.meta.env.BASE_URL, window.location.href);
      const model = await fetchModel(new URL(life?.model ?? `models/${lesson.id}.glb`, base).href);
      if (abort.signal.aborted) return;
      root.add(model);
      root.updateMatrixWorld(true);
      // Parts that are only named in the texts do not take part in the movement.
      const quiet = life ? model.children.filter((child) => book.get(child.name)?.word) : [];
      if (life) model.remove(...quiet);
      // Where each part really lies, before the living organ first opens or closes it.
      const rest = new Map(model.children.map((child) => [child, child.position.clone()]));
      const objects = life ? [...life.build(model), ...quiet] : [...model.children];
      if (quiet.length) { model.add(...quiet); root.updateMatrixWorld(true); }
      objects.forEach((object) => { if (book.has(object.name)) addPart(object.name, object); else object.visible = false; });
      if (life) parts.forEach((part) => { const place = rest.get(part.object); if (place) part.seat.copy(place); });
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
      if (current.apart) { const to = tween?.to ?? pose(); fly({ ...to, target: new THREE.Vector3(), direction: new THREE.Vector3(...VIEWS[name]).normalize() }, 1000); return; }
      fly(fit(framed, new THREE.Vector3(...VIEWS[name]).normalize(), framed.length ? 1.22 : 1.1), 1000);
    },
    zoom,
    reset,
    peek,
    setMove: (on: boolean) => {
      controls.mouseButtons.LEFT = on ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
      controls.mouseButtons.RIGHT = on ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN;
      controls.touches.ONE = on ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    },
    setPaused: (value: boolean) => { paused = value; dirty = true; },
    setInset: (value: typeof inset) => {
      inset = value;
      applyInset();
      if (!touched && !home.isEmpty()) { if (current.apart) spread(current.apart); else frame(framed, { keepSide: true, duration: 0 }); }
      dirty = true;
    },
    setScene: (next: ViewerScene) => {
      const old = current;
      current = next;
      window.clearTimeout(waiting);
      peeked = [];
      before = null;
      hoverId = null;
      canvas.style.cursor = "";
      const changed = next.focus.join() !== old.focus.join() || next.mode !== old.mode;
      if (next.apart?.join() !== old.apart?.join()) {
        parts.forEach((part) => { part.goal.set(0, 0, 0); part.size = 1; });
        if (next.apart) { lift(); spread(next.apart); }
        else { tags.classList.remove("apart"); controls.maxDistance = size() * (lesson.scenes ? 10 : 5.5); frame(next.focus, { keepSide: next.focus.join() === old.focus.join() }); }
      } else if (next.apart) { /* A detached part is looked at where it stands. */ } else if (next.mode === "find") {
        // Never fly to the answer: come back to the whole model, then go in once it is found.
        if (next.answered && !old.answered) frame(next.focus, { keepSide });
        else if (changed || (!next.answered && old.answered)) frame(lesson.scenes ? lesson.structures.filter((item) => !item.word && item.scene === sceneOf(next.focus, book)).map((item) => item.id) : plate()?.ids ?? []);
      } else if (changed) frame(next.focus, { keepSide });
      style();
    },
    dispose: () => {
      abort.abort();
      window.clearTimeout(waiting);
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
