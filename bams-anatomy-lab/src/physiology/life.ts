import * as THREE from "three";
import type { Life, ViewerScene } from "@/components/ZAnatomyLessonViewer";
import type { LessonStructure } from "@/lesson/types";
import { makeAxis, nearest, PARTS, pointAt, radiusAt, SAMPLES, smooth } from "./shape";
import { step, type Body, type Drive, type Meal } from "./sim";

const CARDIA = new THREE.Vector3(.013, 1.2, .012);
const PYLORUS = new THREE.Vector3(-.021, 1.132, .05);
const COUNT = 150;
const FOOD: Record<Meal, string[]> = { water: ["#3f97c4", "#62b2d8"], solid: ["#a8683f", "#c98d4e", "#7d8f4a", "#b9543f"], fat: ["#efc64d", "#f4d87c"] };
/** The same scattered numbers every time. */
const chance = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const bell = (x: number, wide: number) => Math.exp(-(x / wide) * (x / wide));

type Skin = { geometry: THREE.BufferGeometry; place: Float32Array; hold: Float32Array; centre: Float32Array; offset: Float32Array };
type Bit = { s: number; home: number; angle: number; r: number; size: number; out: boolean; gone: boolean };

/** Turns the still stomach of the model into one that relaxes, contracts and empties. */
export function makeLife(structures: LessonStructure[], body: Body, read: () => Drive): Life {
  const book = new Map(structures.map((item) => [item.id, item]));
  const axis = makeAxis();
  const skins: Skin[] = [];
  const bits: Bit[] = [];
  const ring = new Float32Array(SAMPLES * 2 + 1).fill(1);
  let grains: THREE.InstancedMesh | null = null;
  let stone: THREE.Mesh | null = null;
  let served: Meal | null = null;
  let serving = -1;
  let settled = 0;
  let clock = 0;
  const v = new THREE.Vector3(), c = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(), b = new THREE.Vector3();
  const matrix = new THREE.Matrix4(), still = new THREE.Quaternion(), scale = new THREE.Vector3();

  /** How wide the tube is at every place, 1 being its shape in the model. */
  const shape = () => {
    for (let i = 0; i < ring.length; i++) {
      const s = i / SAMPLES;
      let k = 1 + (body.width - 1) * (1 - THREE.MathUtils.smoothstep(s, .4, .7));
      for (const wave of body.waves) {
        const deep = wave.power * (.24 + .5 * THREE.MathUtils.smoothstep(wave.at, .46, .8)) * THREE.MathUtils.smoothstep(wave.at, .42, .5) * (1 - THREE.MathUtils.smoothstep(wave.at, .98, 1.04));
        k *= 1 - deep * bell(s - wave.at, .062);
      }
      ring[i] = k * (1 - (1 - body.gate) * .7 * bell(s - 1, .04));
    }
  };
  const wide = (s: number) => {
    const x = THREE.MathUtils.clamp(s, 0, 2) * SAMPLES, i = Math.min(ring.length - 2, Math.floor(x));
    return ring[i] + (ring[i + 1] - ring[i]) * (x - i);
  };
  const bend = () => {
    for (const { geometry, place, hold, centre, offset } of skins) {
      const position = geometry.getAttribute("position") as THREE.BufferAttribute;
      const list = position.array as Float32Array;
      for (let i = 0; i < place.length; i++) {
        const k = 1 + (wide(place[i]) - 1) * hold[i];
        for (let a = i * 3; a < i * 3 + 3; a++) list[a] = centre[a] + offset[a] * k;
      }
      position.needsUpdate = true;
      geometry.computeVertexNormals();
    }
  };

  const skin = (geometry: THREE.BufferGeometry, range: [number, number], holdOf: (p: THREE.Vector3, s: number, gap: number) => number, even = 0) => {
    const position = geometry.getAttribute("position");
    const place = new Float32Array(position.count), hold = new Float32Array(position.count);
    const centre = new Float32Array(position.count * 3), offset = new Float32Array(position.count * 3);
    const part = { points: axis.points.slice(range[0] * SAMPLES, range[1] * SAMPLES + 1), radius: [] };
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i);
      const s = nearest(part, v) + range[0];
      pointAt(axis, s, c);
      place[i] = s;
      hold[i] = holdOf(v, s, v.distanceTo(c));
    }
    // On the inner curve neighbours can belong to distant places of the line. Even them out, or the wall would fold.
    const index = geometry.getIndex()!.array;
    // The rims at the pylorus keep their place, so stomach and duodenum stay joined.
    const free = place.map((s) => (range[0] ? THREE.MathUtils.smoothstep(s, 1.08, 1.16) + .3 : 1.1 - THREE.MathUtils.smoothstep(s, .84, .92)));
    // Both rims at the pylorus sit exactly at 1.
    const sides = new Map<string, number>();
    for (let f = 0; f < index.length; f += 3) for (let k = 0; k < 3; k++) {
      const a = index[f + k], b = index[f + (k + 1) % 3], key = a < b ? a + "_" + b : b + "_" + a;
      sides.set(key, (sides.get(key) ?? 0) + 1);
    }
    if (even) sides.forEach((count, key) => {
      if (count === 1) key.split("_").map(Number).forEach((i) => { if (v.fromBufferAttribute(position, i).distanceTo(PYLORUS) < .022) { place[i] = 1; free[i] = 0; } });
    });
    for (let round = 0; round < even; round++) {
      const sum = new Float32Array(place.length), many = new Float32Array(place.length);
      for (let f = 0; f < index.length; f += 3) for (let k = 0; k < 3; k++) {
        const a = index[f + k], b = index[f + (k + 1) % 3];
        sum[a] += place[b]; many[a]++; sum[b] += place[a]; many[b]++;
      }
      for (let i = 0; i < place.length; i++) if (many[i]) place[i] += (sum[i] / many[i] - place[i]) * .6 * Math.min(1, free[i]);
    }
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i);
      pointAt(axis, place[i], c);
      c.toArray(centre, i * 3);
      v.sub(c).toArray(offset, i * 3);
      // The inner curve has little room to fold: it moves less than the outer one.
      if (!range[0]) {
        pointAt(axis, Math.min(1, place[i] + .12), t).add(pointAt(axis, Math.max(0, place[i] - .12), n)).multiplyScalar(.5).sub(c).normalize();
        hold[i] *= 1 - .7 * Math.max(0, t.dot(v.normalize())) * bell(place[i] - .5, .2);
      }
    }
    skins.push({ geometry, place, hold, centre, offset });
    return place;
  };

  /** Where something floating inside the tube is. */
  const inside = (s: number, angle: number, r: number, out: THREE.Vector3) => {
    pointAt(axis, s, out);
    pointAt(axis, Math.min(2, s + .02), t).sub(pointAt(axis, Math.max(0, s - .02), n)).normalize();
    b.set(0, 0, 1).cross(t).normalize();
    n.crossVectors(t, b);
    const reach = radiusAt(axis, s) * wide(s) * r;
    return out.addScaledVector(b, Math.cos(angle) * reach).addScaledVector(n, Math.sin(angle) * reach);
  };

  const serve = (meal: Meal | null) => {
    served = meal;
    bits.length = 0;
    if (!meal || !grains) { if (grains) grains.count = 0; return; }
    const color = new THREE.Color();
    for (let i = 0; i < COUNT; i++) {
      const home = .14 + .76 * Math.pow(chance(i, 1), .85);
      const size = meal === "water" ? .0032 : meal === "fat" ? .0024 + .0026 * chance(i, 4) : .0024 + .0036 * chance(i, 4);
      bits.push({ s: .06 + home * .3, home, angle: chance(i, 2) * Math.PI * 2, r: .7 * Math.sqrt(chance(i, 3)), size, out: false, gone: false });
      grains.setColorAt(i, color.set(FOOD[meal][i % FOOD[meal].length]));
    }
    grains.instanceColor!.needsUpdate = true;
    (grains.material as THREE.MeshPhysicalMaterial).opacity = meal === "water" ? .9 : 1;
    grains.count = COUNT;
  };

  const feed = (drive: Drive, dt: number) => {
    if (drive.meal !== served || body.serving !== serving) { serving = body.serving; serve(drive.meal); }
    if (!grains || !served) return;
    const lead = body.waves.reduce<{ at: number; power: number } | null>((best, wave) => (!best || wave.at > best.at ? wave : best), null);
    const wanted = Math.ceil(body.food * COUNT);
    const within = bits.filter((bit) => !bit.out);
    if (body.gate > .35 && within.length > wanted) {
      within.sort((x, y) => y.s - x.s).slice(0, Math.min(within.length - wanted, 3)).forEach((bit) => { if (bit.s > .55 || body.food < .3) bit.out = true; });
    }
    const pushing = drive.on && lead && drive.holdAt === undefined;
    bits.forEach((bit, i) => {
      if (bit.gone) { matrix.makeScale(0, 0, 0); grains!.setMatrixAt(i, matrix); return; }
      let speed = (bit.home - bit.s) * 1.1;
      if (bit.out) speed = bit.s < .95 ? .9 : .32;
      else if (pushing) {
        const gap = bit.s - lead.at;
        // The wave pushes food ahead. Once the pylorus is shut the food can only shoot back.
        if (lead.at > .8 && bit.s > .74) speed -= 1.5 * lead.power;
        else if (gap > -.02 && gap < .16) speed += .5 * lead.power;
        bit.angle += dt * (served === "solid" ? .5 : .25) * lead.power;
      }
      bit.s = THREE.MathUtils.clamp(bit.s + speed * dt, .04, bit.out ? 2 : .955);
      if (bit.s > 1.86) bit.gone = true;
      inside(bit.s, bit.angle, bit.r * (bit.out ? .7 : 1), v);
      if (!bit.out) v.y += served === "fat" ? .004 : -.003;
      // Only very small pieces leave.
      const ground = served === "solid" ? THREE.MathUtils.clamp(1 - body.minutes / 150, .45, 1) : 1;
      const small = bit.s > .97 ? .55 : 1;
      scale.setScalar(bit.size * ground * small * THREE.MathUtils.clamp((1.86 - bit.s) * 6, 0, 1));
      grains!.setMatrixAt(i, matrix.compose(v, still, scale));
    });
    grains.instanceMatrix.needsUpdate = true;
  };

  const roll = (drive: Drive, dt: number) => {
    if (!stone) return;
    if (!drive.stone) { body.stone = null; stone.visible = false; return; }
    body.stone ??= .8;
    const lead = Math.max(0, ...body.waves.map((wave) => wave.at));
    const open = !drive.meal && drive.phase === "III" && body.gate > .8;
    if (body.stone > .93) body.stone += dt * .22;
    else if (lead > .7 && drive.on) body.stone += dt * (open ? .5 : lead > .85 ? -.12 : .06);
    else body.stone += (.8 - body.stone) * dt * 1.5;
    body.stone = Math.min(body.stone, 1.9);
    inside(body.stone, 0, 0, v);
    stone.position.copy(v);
    stone.visible = body.stone < 1.88;
  };

  return {
    build(model) {
      const mesh = (id: string) => { const found = model.getObjectByName(id) as THREE.Mesh; found.removeFromParent(); return found; };
      const stomach = smooth(mesh("stomach").geometry, 2, .05);
      const duodenum = smooth(mesh("duodenum").geometry);
      const vagus = mesh("vagus").geometry;
      const place = skin(stomach, [0, 1], (p) => THREE.MathUtils.smoothstep(p.distanceTo(CARDIA), .01, .06), 60);
      const beyond = skin(duodenum, [1, 2], () => 1, 10);
      // How wide the model is along its line, to keep food inside it.
      const sum = new Float32Array(SAMPLES * 2 + 1), many = new Float32Array(SAMPLES * 2 + 1);
      [[stomach, place], [duodenum, beyond]].forEach(([geometry, list], k) => (list as Float32Array).forEach((s, i) => {
        const at = Math.round(s * SAMPLES);
        sum[at] += v.fromArray(skins[k].offset, i * 3).length(); many[at]++;
        void geometry;
      }));
      axis.radius = Array.from(sum, (_, i) => {
        let a = 0, m = 0;
        for (let j = Math.max(0, i - 5); j <= Math.min(sum.length - 1, i + 5); j++) { a += sum[j]; m += many[j]; }
        return m ? (a / m) * .84 : .01;
      });
      skin(vagus, [0, 1], (p, _, gap) => p.y < 1.235 ? THREE.MathUtils.smoothstep(p.distanceTo(CARDIA), .01, .06) * (1 - THREE.MathUtils.smoothstep(gap, .05, .07)) : 0);

      const faces = stomach.getIndex()!.array;
      const whole = new THREE.Sphere(new THREE.Vector3(.02, 1.14, .03), .16);
      const cut = PARTS.map(({ id, from, to }) => {
        const own: number[] = [];
        for (let f = 0; f < faces.length; f += 3) {
          const three = [place[faces[f]], place[faces[f + 1]], place[faces[f + 2]]];
          if (Math.max(...three) >= from && Math.min(...three) < to) own.push(faces[f], faces[f + 1], faces[f + 2]);
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", stomach.getAttribute("position"));
        geometry.setAttribute("normal", stomach.getAttribute("normal"));
        geometry.setAttribute("place", new THREE.BufferAttribute(place, 1));
        geometry.setIndex(own);
        geometry.boundingSphere = whole;
        const part = new THREE.Mesh(geometry);
        // A box of the whole shared surface would be too large: measure this part alone.
        const box = new THREE.Box3();
        own.forEach((i) => box.expandByPoint(v.fromBufferAttribute(stomach.getAttribute("position"), i)));
        geometry.boundingBox = box;
        part.userData.box = box.clone();
        part.userData.range = [from, to];
        part.name = id;
        return part;
      });
      duodenum.boundingSphere = whole;
      const rest = [["duodenum", duodenum], ["oesophagus", smooth(mesh("oesophagus").geometry, 1)], ["vagus", vagus]].map(([name, geometry]) => {
        const part = new THREE.Mesh(geometry as THREE.BufferGeometry);
        part.name = name as string;
        return part;
      });
      grains = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshPhysicalMaterial({ roughness: .45, clearcoat: .3, transparent: true }), COUNT);
      grains.frustumCulled = false;
      grains.count = 0;
      grains.setColorAt(0, new THREE.Color("#fff"));
      stone = new THREE.Mesh(new THREE.SphereGeometry(.0062, 20, 14), new THREE.MeshPhysicalMaterial({ color: "#6d4a33", roughness: .5 }));
      stone.scale.set(1, 1.2, .95);
      stone.visible = false;
      const objects = [...cut, ...rest];
      model.add(...objects, grains, stone);
      return objects;
    },
    look(id, scene: ViewerScene) {
      const natural = book.get(id)?.color ?? "#d99a8b";
      const side = id === "oesophagus" || id === "duodenum" || id === "vagus";
      const focused = scene.focus.includes(id);
      if (scene.wrongId === id) return { color: "#d92d20", opacity: .95, glow: .35 };
      if (scene.mode === "find" && !scene.answered) return { color: natural, opacity: .8, glow: 0 };
      if (!scene.focus.some((item) => book.has(item))) return { color: natural, opacity: id === "vagus" ? .9 : side ? .5 : .56, glow: 0 };
      if (!focused) return { color: natural, opacity: .2, glow: 0 };
      if (scene.mode === "ask" && !scene.answered) return { color: "#1d9a6c", opacity: .92, glow: .22 };
      return { color: natural, opacity: .74, glow: .16 };
    },
    tick(delta) {
      const drive = read();
      const [width, gate] = [body.width, body.gate];
      step(body, drive, delta);
      const busy = drive.on || Math.abs(width - body.width) > 1e-5 || Math.abs(gate - body.gate) > 1e-4 || drive.meal !== served || body.serving !== serving || Boolean(drive.stone) !== Boolean(stone?.visible);
      if (busy) settled = 0; else settled += delta;
      if (settled > 1.2 && clock > 0) return false;
      clock += delta;
      shape();
      bend();
      feed(drive, delta);
      roll(drive, delta);
      return true;
    },
  };
}
