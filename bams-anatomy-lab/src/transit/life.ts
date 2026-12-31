import * as THREE from "three";
import type { Life, ViewerScene } from "@/components/ZAnatomyLessonViewer";
import type { LessonStructure } from "@/lesson/types";
import { LARGE, SMALL } from "./lines";
import type { Act, Drive, Gut } from "./sim";

/* Metres of the model: x to the patient's left, y up, z forward. */
type P = [number, number, number];
const DUO: P[] = [[-.0300, 1.1420, .0380], [-.0540, 1.1240, .0250], [-.0560, 1.1060, .0180], [-.0560, 1.0900, .0220], [-.0575, 1.0740, .0140], [-.0480, 1.0560, .0260], [-.0250, 1.0510, .0360], [0, 1.0580, .0410], [.0180, 1.0760, .0420], [.0350, 1.0880, .0400]];
const curve = (points: number[][]) => { const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...(p as P))), false, "centripetal"); c.arcLengthDivisions = 900; return c; };
const LITTLE = curve([...DUO, ...SMALL]), BIG = curve(LARGE), GATE = new THREE.Vector3(-.0743, .9665, .0185);
const N = { little: 520, big: 240 };
const COLON = ["caecum", "ascending-colon", "transverse-colon", "descending-colon", "sigmoid-colon", "rectum"], LITTLES = ["duodenum", "small-intestine", "terminal-ileum"];
const small = (act: Act) => act === "mix" || act === "push" || act === "clean", large = (act: Act) => act === "haustra" || act === "mass";
const frame = (act: Act): { ids: string[]; side: [number, number, number] } => act === "door" ? { ids: ["ileocaecal", "terminal-ileum", "caecum"], side: [.5, .1, 1] } : large(act) ? { ids: COLON, side: [.12, .05, 1] } : small(act) ? { ids: ["duodenum", "small-intestine"], side: [-.05, .05, 1] } : { ids: [...COLON, "duodenum"], side: [-.02, .05, 1] };
const chance = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const bell = (x: number, wide: number) => Math.exp(-(x / wide) * (x / wide));
type Skin = { mesh: THREE.Mesh; rest: Float32Array; u: Float32Array; mid: Float32Array; big: boolean };

export function makeTransit(structures: LessonStructure[], body: Gut, read: () => Drive): Life {
  const book = new Map(structures.map((item) => [item.id, item])), mesh = new Map<string, THREE.Mesh>(), skins: Skin[] = [];
  const COUNT = { chyme: 170, faeces: 80 };
  let chyme: THREE.InstancedMesh, faeces: THREE.InstancedMesh, last = "", moved = true;
  const at = Float32Array.from({ length: COUNT.chyme }, (_, i) => .03 + .94 * chance(i, 7)), far = Float32Array.from({ length: COUNT.faeces }, (_, i) => .02 + .82 * chance(i, 8));
  /** Grains that are on their way through the door: 0 no, above 0 how far. */
  const through = new Float32Array(COUNT.chyme);
  const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Vector3(), matrix = new THREE.Matrix4(), scale = new THREE.Vector3(), still = new THREE.Quaternion();
  const measure = (item: THREE.Mesh, big: boolean): Skin => {
    const line = big ? BIG : LITTLE, n = big ? N.big : N.little, points = line.getSpacedPoints(n), position = item.geometry.getAttribute("position");
    const rest = Float32Array.from(position.array), u = new Float32Array(position.count), mid = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i); let best = 0, d = 9;
      points.forEach((p, k) => { const x = p.distanceToSquared(v); if (x < d) { d = x; best = k; } });
      u[i] = best / n; points[best].toArray(mid, i * 3);
    }
    return { mesh: item, rest, u, mid, big };
  };
  /** The last loop of the real ileum becomes its own part, in place of the short tube used in the anatomy lessons. */
  const split = () => {
    const all = mesh.get("small-intestine"), end = mesh.get("terminal-ileum");
    if (!all || !end) return;
    const { u } = measure(all, false), index = all.geometry.index, list = index ? Array.from(index.array) : Array.from({ length: u.length }, (_, i) => i), first: number[] = [], final: number[] = [];
    for (let i = 0; i < list.length; i += 3) (u[list[i]] > .938 && u[list[i + 1]] > .938 && u[list[i + 2]] > .938 ? final : first).push(list[i], list[i + 1], list[i + 2]);
    const position = all.geometry.getAttribute("position");
    const only = (faces: number[]) => { const seat = new Map<number, number>(), points: number[] = [], next = faces.map((k) => { if (!seat.has(k)) { seat.set(k, seat.size); points.push(position.getX(k), position.getY(k), position.getZ(k)); } return seat.get(k)!; }); const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.Float32BufferAttribute(points, 3)); out.setIndex(next); out.computeVertexNormals(); return out; };
    end.geometry = only(final); all.geometry = only(first); end.position.copy(all.position); end.quaternion.copy(all.quaternion); end.scale.copy(all.scale);
  };
  const spread = () => { for (let i = 0; i < COUNT.chyme; i++) { at[i] = .03 + .94 * chance(i, 7); through[i] = 0; } for (let i = 0; i < COUNT.faeces; i++) far[i] = .02 + .82 * chance(i, 8); };
  let was: Act = "rest";
  /** How wide the gut is at u, from .3 (squeezed) to 1.1. */
  const width = (big: boolean, u: number, act: Act) => {
    const t = body.clock;
    if (!big) {
      if (act === "mix") { const c = Math.cos(u * 64 * Math.PI), beat = Math.sin(t * 2.4); return 1 - .52 * Math.pow(Math.max(0, beat > 0 ? c : -c), 5) * Math.abs(beat) ** .7; }
      if (act === "push") { let k = 1; for (let i = 0; i < 4; i++) { const d = u - ((t * .05 + i / 4) % 1.04); k -= .58 * bell(d, .007); k += .1 * bell(d - .02, .014); } return k; }
      if (act === "clean") { const d = u - body.ring; return 1 - .66 * bell(d, .011) - .3 * bell(d + .024, .009) + .12 * bell(d - .03, .02); }
      if (act === "door" && u > .93) return 1 - .28 * (read().caecum ? .15 : 1) * Math.max(0, Math.sin(u * 420 - t * 4));
      return 1;
    }
    if (act === "haustra") { const c = Math.cos(u * 26 * Math.PI), beat = Math.sin(t * .75); return u > .9 ? 1 : 1 - .3 * Math.pow(Math.max(0, beat > 0 ? c : -c), 4) * Math.abs(beat); }
    if (act === "mass") { const d = u - body.mass; return 1 - .5 * bell(d, .035) + .1 * bell(d - .07, .05); }
    if (act === "door") return u < .13 && read().caecum ? 1.13 : 1;
    return 1;
  };
  const squeeze = (act: Act) => {
    const need = act !== "rest";
    if (!need && !moved) return;
    moved = need;
    skins.forEach((skin) => {
      if (skin.big ? small(act) : large(act)) return;
      const position = skin.mesh.geometry.getAttribute("position") as THREE.BufferAttribute, list = position.array as Float32Array;
      for (let i = 0; i < skin.u.length; i++) { const k = width(skin.big, skin.u[i], act); for (let j = i * 3; j < i * 3 + 3; j++) list[j] = skin.mid[j] + (skin.rest[j] - skin.mid[j]) * k; }
      position.needsUpdate = true; skin.mesh.geometry.computeVertexNormals();
    });
  };
  const run = (drive: Drive, dt: number) => {
    const { act } = drive; body.clock += dt;
    if (act !== was) { was = act; spread(); }
    const open = act === "door" ? (drive.caecum ? 0 : drive.stomach ? 1 : .45) : act === "clean" || drive.stomach ? .8 : .45;
    body.gate += (open - body.gate) * Math.min(1, dt * 2.5);
    if (act === "clean") { body.ring += dt * .062; if (body.ring > 1.02) { body.ring = 0; body.swept++; } } else body.ring = 0;
    if (act === "mass") { body.mass += dt * .13; if (body.mass > .92 || body.mass < .2) body.mass = .22; } else body.mass = 0;
    for (let i = 0; i < COUNT.chyme; i++) {
      if (through[i] > 0) { through[i] += dt * .7; if (through[i] >= 1) { through[i] = 0; at[i] = act === "door" ? .9 + .06 * chance(i, 3) : 0; body.passes++; } continue; }
      let u = at[i];
      if (act === "mix") u += dt * (.0035 + .016 * Math.sin(body.clock * 2.4 + u * 64 * Math.PI + chance(i, 2) * 2));
      else if (act === "push") { u += dt * .012; for (let k = 0; k < 4; k++) { const d = u - ((body.clock * .05 + k / 4) % 1.04); if (d > -.012 && d < .014) u += Math.min(.014 - d, dt * .09); } }
      else if (act === "clean") { if (u < body.ring + .012 && u > body.ring - .05) u = body.ring + .012 + chance(i, 4) * .018; }
      else if (act === "door") { if (u < .86) u = .86 + .12 * chance(i, 5); u += dt * (drive.caecum ? .003 : .02) * (.5 + chance(i, 6)); }
      else u += dt * .004;
      if (u >= .985) { if (body.gate > .2 && chance(i, Math.floor(body.clock * 3)) < body.gate * .22) through[i] = .001; u = Math.min(u, .985 - .02 * chance(i, 9)); }
      at[i] = Math.max(.005, u);
    }
    for (let i = 0; i < COUNT.faeces; i++) {
      let u = far[i];
      if (act === "haustra") u += dt * (.001 + .012 * Math.sin(body.clock * .75 + u * 26 * Math.PI + chance(i, 2) * 2));
      else if (act === "mass") { if (u < body.mass + .02 && u > body.mass - .12) u = body.mass + .02 + .05 * chance(i, 3); if (u > .97) u = .02 + .3 * chance(i, Math.floor(body.clock)); }
      else if (act === "door" && drive.caecum) u += (.015 + .1 * chance(i, 4) - u) * Math.min(1, dt * (i % 2 ? 1.2 : 0));
      far[i] = THREE.MathUtils.clamp(u, .01, act === "mass" ? .98 : .86);
    }
  };
  const draw = (drive: Drive) => {
    const { act } = drive;
    squeeze(act);
    const put = (set: THREE.InstancedMesh, i: number, line: THREE.Curve<THREE.Vector3>, u: number, spread: number, size: number, big: boolean) => {
      line.getPointAt(THREE.MathUtils.clamp(u, 0, 1), v);
      const k = width(big, u, act), a = chance(i, 1) * 6.283, r = spread * Math.sqrt(chance(i, 2)) * Math.max(.1, k * 1.2 - .25);
      v.add(w.set(Math.cos(a) * r, Math.sin(a) * r, (chance(i, 3) - .5) * r * 1.6));
      set.setMatrixAt(i, matrix.compose(v, still, scale.setScalar(size * Math.min(1, .55 + .5 * k))));
    };
    for (let i = 0; i < COUNT.chyme; i++) {
      if (large(act)) { chyme.setMatrixAt(i, matrix.makeScale(0, 0, 0)); continue; }
      if (through[i] > 0) { LITTLE.getPointAt(.985, v); BIG.getPointAt(.03 + .04 * chance(i, 4), q); const s = through[i]; v.lerp(GATE, Math.min(1, s * 2)); if (s > .5) v.lerp(q, s * 2 - 1); chyme.setMatrixAt(i, matrix.compose(v, still, scale.setScalar(.0021))); continue; }
      put(chyme, i, LITTLE, at[i], .0062, .0021 + .0009 * chance(i, 5), false);
    }
    for (let i = 0; i < COUNT.faeces; i++) small(act) ? faeces.setMatrixAt(i, matrix.makeScale(0, 0, 0)) : put(faeces, i, BIG, far[i], .013, .0046 + .0022 * chance(i, 5), true);
    chyme.instanceMatrix.needsUpdate = faeces.instanceMatrix.needsUpdate = true;
    const door = mesh.get("ileocaecal");
    if (door) { const k = .72 + .62 * body.gate; door.matrixAutoUpdate = false; door.matrix.makeTranslation(GATE.x, GATE.y, GATE.z).multiply(matrix.makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-GATE.x, -GATE.y, -GATE.z)); door.matrixWorldNeedsUpdate = true; }
  };
  return {
    solid: true,
    view: () => frame(read().act),
    build(model) {
      [...model.children].forEach((item) => { if ((item as THREE.Mesh).isMesh) mesh.set(item.name, item as THREE.Mesh); });
      const parts = [...mesh.values()], ball = new THREE.SphereGeometry(1, 9, 7);
      split();
      [...LITTLES, ...COLON].forEach((id) => { const item = mesh.get(id); if (item) skins.push(measure(item, COLON.includes(id))); });
      const make = (color: string, count: number) => { const set = new THREE.InstancedMesh(ball, new THREE.MeshPhysicalMaterial({ color, roughness: .55, clearcoat: .2 }), count); set.frustumCulled = false; set.renderOrder = 5; model.add(set); return set; };
      chyme = make("#d9a441", COUNT.chyme); faeces = make("#8a5a2f", COUNT.faeces);
      draw(read());
      return parts;
    },
    look(id, scene: ViewerScene) {
      const { act } = read(), natural = book.get(id)?.color ?? "#d99a8b";
      const rest = id === "stomach" ? .2 : id === "ileocaecal" ? .95 : LITTLES.includes(id) ? (large(act) ? .06 : act === "door" ? (id === "terminal-ileum" ? .5 : .1) : id === "terminal-ileum" ? .5 : .46) : small(act) ? .07 : act === "door" ? (id === "caecum" || id === "ascending-colon" ? .42 : .08) : .5;
      if (scene.wrongId === id) return { color: "#d92d20", opacity: .9, glow: .35 };
      if (scene.mode === "find" && !scene.answered) return { color: natural, opacity: Math.max(.36, rest), glow: 0 };
      if (!scene.focus.some((item) => mesh.has(item))) return { color: natural, opacity: rest, glow: 0 };
      if (!scene.focus.includes(id)) return { color: natural, opacity: Math.min(.14, rest), glow: 0 };
      if (scene.mode === "ask" && !scene.answered) return { color: "#1d9a6c", opacity: .95, glow: .22 };
      return { color: natural, opacity: Math.max(.56, rest), glow: .16 };
    },
    tick(delta) {
      const drive = read();
      if (!drive.paused) { run(drive, delta); draw(drive); last = ""; return true; }
      const key = drive.act + drive.caecum + drive.stomach;
      if (key === last) return false;
      last = key;
      for (let i = 0; i < 90; i++) run(drive, .05);
      if (drive.act === "clean") { body.ring = .5; run(drive, .01); } if (drive.act === "mass") { body.mass = .5; run(drive, .01); }
      draw(drive);
      return true;
    },
  };
}
