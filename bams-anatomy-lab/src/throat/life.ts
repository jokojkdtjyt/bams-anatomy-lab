import * as THREE from "three";
import type { Life, ViewerScene } from "@/components/ZAnatomyLessonViewer";
import type { LessonStructure } from "@/lesson/types";
import { chew, moment, step, type Body, type Drive, type Road, type Stage } from "./sim";

/* Metres of the model: x to the patient's left, y up, z forward. */
const TMJ = new THREE.Vector3(0, 1.572, .009);
const PALATE = new THREE.Vector3(0, 1.553, .044);
const LID = new THREE.Vector3(0, 1.485, .024);
const TOP = 1.476, END = 1.194;
const COUNT = 46;
const line = (points: number[][]) => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...(p as [number, number, number]))), false, "centripetal");
const MOUTH = line([[0, 1.541, .078], [0, 1.5475, .058], [0, 1.547, .036], [0, 1.538, .0175], [0, 1.515, .0115], [0, 1.492, .0035], [0, 1.476, .0015]]);
const NOSE = line([[0, 1.541, .02], [0, 1.557, .014], [0, 1.572, .024], [0, 1.576, .05]]);
const AIRWAY = line([[0, 1.512, .012], [0, 1.498, .014], [0, 1.481, .0135], [0, 1.462, .0105], [0, 1.43, .006], [0, 1.39, -.004]]);
const BELOW = line([[.012, 1.196, .016], [.03, 1.18, .026], [.052, 1.158, .036]]);
const chance = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const bell = (x: number, wide: number) => Math.exp(-(x / wide) * (x / wide));
const FRAMES: Record<Stage, { ids: string[]; side: [number, number, number] }> = {
  jaw: { ids: ["mandible", "maxilla", "temporalis"], side: [-1, .06, .42] },
  throat: { ids: ["maxilla", "mandible", "larynx"], side: [1, .05, .16] },
  tube: { ids: ["larynx", "upper-oesophagus", "lower-oesophagus", "los", "stomach"], side: [.8, .06, .62] },
};
/** The lower gate from near by, and the floor of the mouth from below the mandible. */
const CLOSE: Record<NonNullable<Drive["close"]>, { ids: string[]; side: [number, number, number]; margin?: number }> = {
  gate: { ids: ["los"], side: [.8, .06, .62], margin: .7 },
  floor: { ids: ["mandible", "submandibular"], side: [-1, -.95, -.1] },
};
/** How solid each part is while nothing is selected. */
const SOLID: Record<string, number> = { pharynx: .62, uos: .92, "upper-oesophagus": .6, "lower-oesophagus": .6, los: .85, stomach: .42, diaphragm: .1, trachea: .42, pons: .9, medulla: .9, trigeminal: .9, vagus: .7, lips: .9, larynx: .8 };

type Skin = { mesh: THREE.Mesh; rest: Float32Array; weight: Float32Array };

export function makeThroat(structures: LessonStructure[], body: Body, read: () => Drive): Life {
  const book = new Map(structures.map((item) => [item.id, item]));
  const mesh = new Map<string, THREE.Mesh>();
  const jawed: Skin[] = [], tubes: Skin[] = [];
  let walls: Skin | null = null;
  let grains: THREE.InstancedMesh | null = null;
  const centre: THREE.Vector2[] = [];
  let idle = 0, last = "", wasLoose = true;
  const v = new THREE.Vector3(), t = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const jaw = new THREE.Matrix4(), matrix = new THREE.Matrix4(), scale = new THREE.Vector3(), still = new THREE.Quaternion();

  /** A turn around a point, then a shift. */
  const about = (pivot: THREE.Vector3, x: number, y: number, shift: THREE.Vector3, out: THREE.Matrix4) => {
    q.setFromEuler(e.set(x, y, 0));
    p.copy(pivot).applyQuaternion(q).negate().add(pivot).add(shift);
    return out.compose(p, q, scale.set(1, 1, 1));
  };
  const pose = (id: string, m: THREE.Matrix4) => { const item = mesh.get(id); if (item) { item.matrixAutoUpdate = false; item.matrix.copy(m); item.matrixWorldNeedsUpdate = true; } };
  const skin = (id: string, weigh: (point: THREE.Vector3) => number): Skin => {
    const item = mesh.get(id)!, position = item.geometry.getAttribute("position");
    const rest = Float32Array.from(position.array), weight = new Float32Array(position.count);
    for (let i = 0; i < position.count; i++) weight[i] = weigh(v.fromBufferAttribute(position, i));
    return { mesh: item, rest, weight };
  };
  const write = ({ mesh: item, rest, weight }: Skin, move: (point: THREE.Vector3, w: number) => void) => {
    const position = item.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < weight.length; i++) { v.fromArray(rest, i * 3); if (weight[i]) move(v, weight[i]); v.toArray(position.array, i * 3); }
    position.needsUpdate = true;
    item.geometry.computeVertexNormals();
  };
  const middle = (y: number, out: THREE.Vector2) => {
    const x = THREE.MathUtils.clamp((TOP - y) / (TOP - END), 0, 1) * (centre.length - 1), i = Math.min(centre.length - 2, Math.floor(x));
    return out.lerpVectors(centre[i], centre[i + 1], x - i);
  };
  const c = new THREE.Vector2();
  const onRoad = (road: Road, at: number, out: THREE.Vector3) => {
    if (road === "nose") return NOSE.getPointAt(THREE.MathUtils.clamp(at, 0, 1), out);
    if (road === "airway") return AIRWAY.getPointAt(THREE.MathUtils.clamp(at, 0, 1), out);
    if (at <= 1) return MOUTH.getPointAt(Math.max(0, at), out);
    if (at >= 2) return BELOW.getPointAt(Math.min(1, (at - 2) / .35), out);
    const y = TOP - (at - 1) * (TOP - END);
    middle(y, c);
    return out.set(c.x, y, c.y);
  };

  const draw = (drive: Drive) => {
    const eating = drive.act === "chew", going = drive.act === "swallow";
    const bite = eating ? chew(((body.cycle % 1) + 1) % 1) : { open: 0, glide: 0, bite: "open" as const };
    const glide = drive.bite === "glide" ? Math.sin(performance.now() / 260) : bite.glide;
    const now = moment(going ? body.t : -9, going ? drive.faults : []);
    // Jaw
    about(TMJ, bite.open * .2, glide * .035, t.set(glide * .0025, 0, glide * .001), jaw);
    pose("mandible", jaw);
    // Muscles only follow a jaw that moves.
    const loose = bite.open > .001 || Math.abs(glide) > .001;
    if (loose || wasLoose) jawed.forEach((item) => write(item, (point, w) => { p.copy(point).applyMatrix4(jaw); point.lerp(p, w); }));
    wasLoose = loose;
    about(TMJ, bite.open * .13 - now.tongue * .035, glide * .02, t.set(glide * .003, now.tongue * .0025, -now.tongue * .004), matrix);
    pose("tongue", matrix);
    // Palate, larynx, epiglottis
    pose("soft-palate", about(PALATE, now.palate * .52, 0, t.set(0, 0, 0), matrix));
    const up = t.set(0, now.larynx * .011, now.larynx * .006).clone();
    pose("larynx", about(LID, 0, 0, up, matrix));
    pose("hyoid", about(LID, 0, 0, up, matrix));
    pose("epiglottis", about(LID, -now.larynx * 1.15, 0, up, matrix));
    const windpipe = mesh.get("trachea");
    if (windpipe) { windpipe.scale.y = 1 + (now.larynx * .011) / .1; windpipe.position.y = -1.36 * (windpipe.scale.y - 1); }
    const gate = mesh.get("uos");
    if (gate) { const wide = 1 + .3 * now.uos - .06; gate.scale.set(wide, 1, wide); gate.position.set(0, now.larynx * .005, .003 * (1 - wide)); }
    // The wall of the pharynx squeezes just behind the food
    if (walls) {
      const y = going && now.road === "food" && now.at > .3 && now.at < 1.05 ? onRoad("food", now.at, p).y + .016 : -9;
      write(walls, (point) => { point.z += .0065 * bell(point.y - y, .014); });
    }
    // The oesophagus is flat at rest, wide around the food and shut behind it
    const reflux = body.reflux ? 1.78 + .1 * Math.sin(body.reflux * 1.4) : 0;
    tubes.forEach((tube) => write(tube, (point) => {
      const s = 1 + (TOP - point.y) / (TOP - END);
      let k = .62;
      if (going && now.road === "food") {
        k += .62 * bell(s - now.at, .045);
        if (now.wave > 0) k *= 1 - .62 * bell(s - now.wave, .035);
        if (now.stuck && now.at > 1.5) k += .4 * THREE.MathUtils.smoothstep(s, 1.45, 1.8) * (1 - THREE.MathUtils.smoothstep(s, 1.88, 1.93)) * Math.min(1, (body.t - 8) / 2);
      }
      if (reflux && s > reflux) k += .3;
      const door = THREE.MathUtils.smoothstep(s, 1.89, 1.93);
      if (door) k = THREE.MathUtils.lerp(k, drive.faults.includes("weak") && !going ? .95 : .4 + .75 * now.los, door);
      middle(point.y, c);
      point.x = c.x + (point.x - c.x) * k; point.z = c.y + (point.z - c.y) * k;
    }));
    // Food
    if (!grains) return;
    const chewed = eating ? body.crushed : 1;
    const shown = eating || (going && now.at < 2.34) || Boolean(reflux);
    for (let i = 0; i < COUNT; i++) {
      if (!shown) { grains.setMatrixAt(i, matrix.makeScale(0, 0, 0)); continue; }
      const a = chance(i, 1) * Math.PI * 2, b = Math.acos(2 * chance(i, 2) - 1), r = Math.cbrt(chance(i, 3));
      let size = .0019 + .0011 * chance(i, 4);
      if (eating) {
        // Pieces lie between the teeth and on the tongue. They get smaller with every bite.
        const between = i % 2 === 0;
        v.set(between ? -.021 - .004 * chance(i, 5) : -.012 + .02 * chance(i, 5), between ? 1.533 : 1.5445, between ? .046 + .026 * chance(i, 6) : .04 + .028 * chance(i, 6));
        v.y -= bite.open * (between ? .005 : .008) * (v.z / .06);
        v.x += glide * .003;
        size *= 1.55 - .8 * chewed;
      } else if (reflux) {
        const s = Math.min(2.1, reflux + .36 * chance(i, 5));
        onRoad("food", s, v); v.x += Math.cos(a) * .0032; v.z += Math.sin(a) * .0032;
      } else {
        const inTube = now.road === "food" && now.at > .95 && now.at < 2;
        const long = inTube ? .0085 : .006, thick = inTube ? .0046 : .0056;
        onRoad(now.road, now.at + (now.road === "food" ? 0 : (chance(i, 6) - .5) * .5), v);
        v.x += Math.sin(b) * Math.cos(a) * r * thick; v.z += Math.sin(b) * Math.sin(a) * r * thick; v.y += Math.cos(b) * r * long;
        if (drive.stage === "tube") size *= 1.5;
        if (now.stuck && now.at > 1.5) v.y += (i / COUNT) * .03 * Math.min(1, Math.max(0, (body.t - 8) / 3));
      }
      grains.setMatrixAt(i, matrix.compose(v, still, scale.setScalar(size)));
    }
    grains.instanceMatrix.needsUpdate = true;
  };

  return {
    solid: true,
    view: () => { const { stage, close } = read(); return close ? CLOSE[close] : FRAMES[stage]; },
    build(model) {
      [...model.children].forEach((item) => { if ((item as THREE.Mesh).isMesh) mesh.set(item.name, item as THREE.Mesh); });
      const all = ["upper-oesophagus", "lower-oesophagus", "los"].flatMap((id) => { const a = mesh.get(id)!.geometry.getAttribute("position"); return Array.from({ length: a.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(a, i)); });
      for (let i = 0; i <= 28; i++) {
        const y = TOP - (i / 28) * (TOP - END), near = all.filter((point) => Math.abs(point.y - y) < .012);
        const box = new THREE.Box3().setFromPoints(near.length ? near : all);
        centre.push(new THREE.Vector2((box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2));
      }
      for (let round = 0; round < 3; round++) centre.forEach((point, i) => { if (i && i < centre.length - 1) point.add(centre[i - 1]).add(centre[i + 1]).divideScalar(3); });
      const smooth = THREE.MathUtils.smoothstep;
      jawed.push(skin("masseter", (a) => 1 - smooth(a.y, 1.52, 1.566)), skin("medial-pterygoid", (a) => 1 - smooth(a.y, 1.535, 1.572)), skin("lateral-pterygoid", (a) => 1 - smooth(a.z, .012, .03)),
        skin("temporalis", (a) => 1 - smooth(a.y, 1.555, 1.59)), skin("depressors", (a) => smooth(a.z, .03, .062)), skin("lips", (a) => 1 - smooth(a.y, 1.53, 1.537)),
        skin("sublingual", () => 1), skin("submandibular", () => .8));
      tubes.push(skin("upper-oesophagus", () => 1), skin("lower-oesophagus", () => 1), skin("los", () => 1));
      walls = skin("pharynx", () => 1);
      grains = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshPhysicalMaterial({ roughness: .5, clearcoat: .3 }), COUNT);
      grains.frustumCulled = false;
      const color = new THREE.Color();
      for (let i = 0; i < COUNT; i++) grains.setColorAt(i, color.set(["#d9a441", "#c98a3a", "#e3b75c", "#b8772f"][i % 4]));
      const parts = [...mesh.values()];
      model.add(grains);
      draw(read());
      return parts;
    },
    look(id, scene: ViewerScene) {
      const natural = book.get(id)?.color ?? "#d99a8b", rest = SOLID[id] ?? 1;
      const { stage } = read();
      // From the outside only the chewing side matters, from the inside the brain stem is a landmark.
      const out = stage === "jaw" ? ["pons", "medulla", "vagus", "diaphragm", "stomach"].includes(id) : ["temporalis", "masseter", "parotid"].includes(id);
      const focused = scene.focus.includes(id);
      if (scene.wrongId === id) return { color: "#d92d20", opacity: .95, glow: .35 };
      if (scene.mode === "find" && !scene.answered) return { color: natural, opacity: Math.max(.3, rest), glow: 0 };
      if (!scene.focus.some((item) => book.has(item))) return { color: natural, opacity: out ? (stage === "jaw" ? .12 : 0) : rest, glow: 0 };
      if (!focused) return { color: natural, opacity: out && stage !== "jaw" ? 0 : Math.min(.2, rest), glow: 0 };
      if (scene.mode === "ask" && !scene.answered) return { color: "#1d9a6c", opacity: 1, glow: .22 };
      return { color: natural, opacity: rest < .7 ? .75 : 1, glow: .14 };
    },
    tick(delta) {
      const drive = read();
      step(body, drive, delta);
      const key = JSON.stringify(drive);
      const held = drive.act === "swallow" && drive.holdAt !== undefined && body.t >= drive.holdAt;
      const busy = key !== last || (drive.act !== "rest" && !held) || body.reflux > 0;
      last = key;
      if (busy) idle = 0; else idle += delta;
      if (idle > .4) return false;
      draw(drive);
      return true;
    },
  };
}
