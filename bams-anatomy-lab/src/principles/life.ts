import * as THREE from "three";
import type { Life, ViewerScene } from "@/components/ZAnatomyLessonViewer";
import type { LessonStructure } from "@/lesson/types";
import { LARGE, SMALL } from "@/transit/lines";
import type { Act, Body, Drive } from "./sim";

/* Metres of the model: x to the patient's left, y up, z forward. */
type P = [number, number, number];
const MOUTH: P[] = [[0, 1.541, .078], [0, 1.5475, .058], [0, 1.547, .036], [0, 1.538, .0175], [0, 1.515, .0115], [0, 1.492, .0035]];
const TUBE: P[] = [[0, 1.4747, .0037], [.0005, 1.446, -.0028], [.001, 1.4033, -.0137], [0, 1.3622, -.0247], [.001, 1.3252, -.0292], [.0019, 1.2864, -.0233], [.0002, 1.2444, -.0083], [.0025, 1.2235, .0022], [.0085, 1.204, .0118]];
const BAG: P[] = [[.022, 1.196, .018], [.045, 1.192, .026], [.064, 1.178, .037], [.067, 1.158, .046], [.058, 1.139, .055], [.038, 1.126, .061], [.015, 1.125, .058], [-.008, 1.131, .05], [-.021, 1.135, .042]];
const DUO: P[] = [[-.0300, 1.1420, .0380], [-.0540, 1.1240, .0250], [-.0560, 1.1060, .0180], [-.0560, 1.0900, .0220], [-.0575, 1.0740, .0140], [-.0480, 1.0560, .0260], [-.0250, 1.0510, .0360], [0, 1.0580, .0410], [.0180, 1.0760, .0420], [.0350, 1.0880, .0400]];
const UP: P[] = [[.0427, 1.150, .028], [.0377, 1.165, .0091], [.036, 1.19, -.002], [.034, 1.217, -.0003], [.0279, 1.2391, -.0038], [.021, 1.2637, -.024], [.0163, 1.2822, -.0337], [.0082, 1.3127, -.0426], [.004, 1.3305, -.0451], [.0095, 1.3533, -.0207], [.0157, 1.3692, .0013], [.018, 1.3929, -.0023], [.0169, 1.413, -.0031], [.0166, 1.438, .0004], [.0231, 1.4582, .0021], [.0248, 1.5003, .0016], [.0258, 1.545, .0007], [.02, 1.571, -.012], [.004, 1.574, -.016]];
const curve = (points: number[][]) => { const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...(p as P))), false, "centripetal"); c.arcLengthDivisions = 1400; return c; };
const ROAD = curve([...MOUTH, ...TUBE, ...BAG, ...DUO, ...SMALL, ...LARGE]), BIG = curve(LARGE), STOMACH = curve(BAG), RISE = curve(UP);
const mirror = UP.slice(8).reverse().map(([x, y, z]) => [-x, y, z] as P), LEFT_DOWN = UP.slice(0, 8).reverse();
const TO: Record<string, THREE.Curve<THREE.Vector3>> = {
  fundus: curve([...mirror, ...LEFT_DOWN.slice(0, 5), [.05, 1.205, .02]]), brake: curve([...mirror, ...LEFT_DOWN, [.03, 1.128, .055], [.005, 1.128, .055]]),
  colon: curve([...mirror, ...LEFT_DOWN, [.03, 1.125, .045], [.02, 1.108, .058], [0, 1.098, .066]]),
};
const JUICE: { from: P; to: P; color: string }[] = [
  { from: [.058, 1.545, .012], to: [.008, 1.545, .055], color: "#8fd0ec" }, { from: [-.058, 1.545, .012], to: [-.008, 1.545, .055], color: "#8fd0ec" }, { from: [.03, 1.512, .04], to: [.004, 1.54, .062], color: "#8fd0ec" },
  { from: [.09, 1.17, .045], to: [.06, 1.155, .048], color: "#e2574c" }, { from: [.05, 1.21, .03], to: [.055, 1.175, .038], color: "#e2574c" },
  { from: [-.045, 1.14, .058], to: [-.054, 1.095, .022], color: "#9aa828" }, { from: [.05, 1.128, .012], to: [-.05, 1.09, .022], color: "#f0b24a" }, { from: [.03, 1.01, .05], to: [.02, .99, .05], color: "#5fb29a" },
];
const TINT = JUICE.map((item) => new THREE.Color(item.color));
const COLON = ["colon", "rectum"], ORGANS = ["tongue", "salivary-glands", "oesophagus", "stomach", "duodenum", "small-intestine", "colon", "rectum", "liver", "pancreas", "gallbladder"];
const long = (act: Act) => act === "fundus" || act === "colon" || act === "brake";
const chance = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const bell = (x: number, wide: number) => Math.exp(-(x / wide) * (x / wide));
type Skin = { mesh: THREE.Mesh; rest: Float32Array; u: Float32Array; mid: Float32Array };

export function makePrinciples(structures: LessonStructure[], body: Body, read: () => Drive): Life {
  const book = new Map(structures.map((item) => [item.id, item])), mesh = new Map<string, THREE.Mesh>();
  let stomach: Skin | null = null, bowels: Skin[] = [], grains: THREE.InstancedMesh, sparks: THREE.InstancedMesh, last = "", colonMoved = false, was: Act = "rest";
  const GRAINS = 150, SPARKS = 26;
  const v = new THREE.Vector3(), w = new THREE.Vector3(), matrix = new THREE.Matrix4(), scale = new THREE.Vector3(), still = new THREE.Quaternion(), gold = new THREE.Color("#d9a441"), brown = new THREE.Color("#7b4d25"), tint = new THREE.Color();
  const measure = (id: string, line: THREE.Curve<THREE.Vector3>, n: number): Skin | null => {
    const item = mesh.get(id); if (!item) return null;
    const points = line.getSpacedPoints(n), position = item.geometry.getAttribute("position"), rest = Float32Array.from(position.array), u = new Float32Array(position.count), mid = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) { v.fromBufferAttribute(position, i); let best = 0, d = 9; points.forEach((p, k) => { const x = p.distanceToSquared(v); if (x < d) { d = x; best = k; } }); u[i] = best / n; points[best].toArray(mid, i * 3); }
    return { mesh: item, rest, u, mid };
  };
  const shape = (skin: Skin, width: (u: number) => number) => {
    const position = skin.mesh.geometry.getAttribute("position") as THREE.BufferAttribute, list = position.array as Float32Array;
    for (let i = 0; i < skin.u.length; i++) { const k = width(skin.u[i]); for (let j = i * 3; j < i * 3 + 3; j++) list[j] = skin.mid[j] + (skin.rest[j] - skin.mid[j]) * k; }
    position.needsUpdate = true; skin.mesh.geometry.computeVertexNormals();
  };
  const run = (drive: Drive, dt: number) => {
    const { act } = drive; body.clock += dt;
    if (act !== was) { was = act; body.road = 0; body.effect = 0; body.spark = 0; }
    if (act === "meal") { body.road += dt * .052; if (body.road > 1.06) { body.road = 0; body.laps++; } }
    if (long(act)) body.spark += dt * .3;
    const there = long(act) && !drive.cut && body.spark > .95 ? 1 : 0;
    body.effect += (there - body.effect) * Math.min(1, dt * 1.6);
  };
  const draw = (drive: Drive) => {
    const { act } = drive, e = body.effect;
    if (stomach) shape(stomach, (u) => {
      const full = act === "colon" ? .1 : act === "fundus" ? .04 : 0, bag = bell(u - .22, .26), amp = .3 * (act === "brake" ? 1 - .92 * e : 1);
      return 1 + bag * (full + (act === "fundus" ? .2 * e : 0)) - amp * (u > .42 ? Math.min(1, (u - .42) * 4) * bell(((u - .42) / .58) - ((body.clock * .17) % 1.15), .11) : 0);
    });
    const pushing = act === "colon" && e > .05;
    if (pushing || colonMoved) { const at = .22 + ((body.clock * .13) % .72); bowels.forEach((skin) => shape(skin, (u) => pushing ? 1 - e * (.5 * bell(u - at, .035) - .1 * bell(u - at - .07, .05)) : 1)); }
    colonMoved = pushing;
    for (let i = 0; i < GRAINS; i++) {
      const a = chance(i, 1) * 6.283, r = Math.sqrt(chance(i, 2));
      if (act === "juices") {
        const lane = i % JUICE.length, j = JUICE[lane], s = (body.clock * .32 + chance(i, 5)) % 1;
        v.set(...j.from).lerp(w.set(...j.to), s); v.x += Math.cos(a) * r * .006; v.y += Math.sin(a) * r * .006 + .006 * Math.sin(s * 3.14); v.z += (chance(i, 3) - .5) * .01;
        grains.setMatrixAt(i, matrix.compose(v, still, scale.setScalar(.0027 * Math.min(1, s * 8, (1 - s) * 8)))); grains.setColorAt(i, TINT[lane]); continue;
      }
      let u = act === "meal" ? body.road - .045 * chance(i, 5) : chance(i, 5);
      if (act === "brake") { u = i % 3 ? -1 : .235 + .03 * chance(i, 5); } else if (long(act)) u = i % 2 ? -1 : .142 + .05 * chance(i, 5);
      if (u < 0 || u > 1) { grains.setMatrixAt(i, matrix.makeScale(0, 0, 0)); continue; }
      ROAD.getPointAt(u, v); const wide = u < .15 ? .004 : u < .2 ? .016 : u < .7 ? .006 : .013;
      v.x += Math.cos(a) * r * wide; v.y += Math.sin(a) * r * wide; v.z += (chance(i, 3) - .5) * wide * 1.4;
      grains.setMatrixAt(i, matrix.compose(v, still, scale.setScalar((u > .72 ? .0042 : .0028) * (.8 + .5 * chance(i, 6)))));
      grains.setColorAt(i, act === "brake" ? tint.set("#e2574c") : tint.copy(gold).lerp(brown, THREE.MathUtils.clamp((u - .62) * 5, 0, 1)));
    }
    for (let i = 0; i < SPARKS; i++) {
      const s = body.spark - i * .035, rising = i % 26; let show = long(act) && s > 0;
      const t = ((s % 1.35) + 1.35) % 1.35;
      if (show && t < .5) RISE.getPointAt(act === "brake" ? t * 2 : t * 2, v); else if (show && t < 1) TO[act].getPointAt((t - .5) * 2, v); else show = false;
      if (show && drive.cut && (t >= .5 || t * 2 > .42)) show = false;
      sparks.setMatrixAt(i, show ? matrix.compose(v, still, scale.setScalar(.0076 * (1 - rising * .026))) : matrix.makeScale(0, 0, 0)); sparks.setColorAt(i, tint.set(t < .5 ? "#ffb400" : "#17a673"));
    }
    [grains, sparks].forEach((set) => { set.instanceMatrix.needsUpdate = true; if (set.instanceColor) set.instanceColor.needsUpdate = true; });
  };
  return {
    solid: true,
    view: () => { const { act } = read(); return long(act) ? { ids: ["brainstem", "stomach", act === "colon" ? "colon" : "duodenum"], side: [.32, .05, 1] } : act === "juices" ? { ids: ["salivary-glands", "stomach", "pancreas", "small-intestine"], side: [-.1, .04, 1] } : { ids: ["tongue", "oesophagus", "stomach", "colon", "rectum"], side: [.1, .04, 1] }; },
    build(model) {
      [...model.children].forEach((item) => { if ((item as THREE.Mesh).isMesh) mesh.set(item.name, item as THREE.Mesh); });
      const parts = [...mesh.values()], ball = new THREE.SphereGeometry(1, 9, 7);
      stomach = measure("stomach", STOMACH, 90); bowels = COLON.map((id) => measure(id, BIG, 220)).filter((item): item is Skin => Boolean(item));
      const make = (count: number, glow: boolean) => { const set = new THREE.InstancedMesh(ball, glow ? new THREE.MeshBasicMaterial({ color: "#ffffff" }) : new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: .55, clearcoat: .2 }), count); set.frustumCulled = false; set.renderOrder = 5; model.add(set); return set; };
      grains = make(GRAINS, false); sparks = make(SPARKS, true);
      draw(read());
      return parts;
    },
    look(id, scene: ViewerScene) {
      const { act } = read(), natural = book.get(id)?.color ?? "#d99a8b", nerve = id === "vagus" || id === "sympathetic" || id === "brainstem";
      const rest = long(act) ? (nerve ? (id === "sympathetic" ? .12 : .95) : id === "liver" ? .03 : id === "stomach" ? .5 : (act === "colon" && COLON.includes(id)) || (act === "brake" && id === "duodenum") ? .5 : .08) : nerve ? (id === "sympathetic" ? .1 : .22) : id === "liver" ? .16 : id === "stomach" ? .5 : ["pancreas", "gallbladder", "salivary-glands"].includes(id) ? .8 : id === "small-intestine" ? .4 : .46;
      if (scene.wrongId === id) return { color: "#d92d20", opacity: .9, glow: .35 };
      if (scene.mode === "find" && !scene.answered) return { color: natural, opacity: Math.max(.4, rest), glow: 0 };
      if (!scene.focus.some((item) => mesh.has(item))) return { color: natural, opacity: rest, glow: 0 };
      if (!scene.focus.includes(id)) return { color: natural, opacity: Math.min(ORGANS.includes(id) ? .16 : .3, rest), glow: 0 };
      if (scene.mode === "ask" && !scene.answered) return { color: "#1d9a6c", opacity: .95, glow: .22 };
      return { color: natural, opacity: Math.max(.6, rest), glow: .14 };
    },
    tick(delta) {
      const drive = read();
      if (!drive.paused) { run(drive, delta); draw(drive); last = ""; return true; }
      const key = drive.act + drive.cut;
      if (key === last) return false;
      last = key; for (let i = 0; i < 110; i++) run(drive, .05);
      if (drive.act === "meal") body.road = .5;
      draw(drive); return true;
    },
  };
}
