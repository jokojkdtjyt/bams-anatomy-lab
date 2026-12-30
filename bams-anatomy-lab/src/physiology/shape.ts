import * as THREE from "three";

/** The line running through the middle of the stomach (0 to 1) and of the duodenum (1 to 2), in the metres of the model. */
const STOMACH = [[.058, 1.214, .014], [.066, 1.192, .02], [.069, 1.167, .034], [.056, 1.138, .054], [.028, 1.127, .065], [0, 1.131, .06], [-.027, 1.135, .05]];
const DUODENUM = [[-.027, 1.135, .05], [-.045, 1.13, .036], [-.056, 1.11, .022], [-.056, 1.085, .018], [-.045, 1.063, .022], [-.015, 1.057, .035], [.01, 1.068, .044], [.026, 1.09, .042]];
export const SAMPLES = 80;

export type Axis = { points: THREE.Vector3[]; radius: number[] };

export function makeAxis(): Axis {
  const line = (list: number[][]) => new THREE.CatmullRomCurve3(list.map((p) => new THREE.Vector3(...p as [number, number, number])), false, "centripetal").getSpacedPoints(SAMPLES);
  return { points: [...line(STOMACH), ...line(DUODENUM).slice(1)], radius: [] };
}

export const pointAt = (axis: Axis, s: number, out: THREE.Vector3) => {
  const x = THREE.MathUtils.clamp(s, 0, 2) * SAMPLES;
  const i = Math.min(axis.points.length - 2, Math.floor(x));
  return out.lerpVectors(axis.points[i], axis.points[i + 1], x - i);
};
export const radiusAt = (axis: Axis, s: number) => axis.radius[Math.min(axis.radius.length - 1, Math.round(THREE.MathUtils.clamp(s, 0, 2) * SAMPLES))];

export function nearest(axis: Axis, p: THREE.Vector3) {
  let best = 0, gap = Infinity;
  axis.points.forEach((q, i) => { const d = q.distanceToSquared(p); if (d < gap) { gap = d; best = i; } });
  return best / SAMPLES;
}

/** The source model has a window cut in the front of the stomach. It is closed with a gentle dome. The natural openings stay. */
function closeWindows(points: THREE.Vector3[], faces: number[], wider: number) {
  if (wider === Infinity) return;
  const next = new Map<number, number>();
  const has = new Set<string>();
  for (let f = 0; f < faces.length; f += 3) for (let k = 0; k < 3; k++) has.add(faces[f + k] + "_" + faces[f + (k + 1) % 3]);
  has.forEach((edge) => { const [a, b] = edge.split("_").map(Number); if (!has.has(b + "_" + a)) next.set(b, a); });
  while (next.size) {
    const first = next.keys().next().value!;
    const loop = [first];
    for (let i = next.get(first)!; next.delete(loop[loop.length - 1]) && i !== first && i !== undefined; i = next.get(i)!) loop.push(i);
    if (loop.length < 3 || new THREE.Box3().setFromPoints(loop.map((i) => points[i])).getSize(new THREE.Vector3()).length() < wider) continue;
    const middle = loop.reduce((sum, i) => sum.add(points[i]), new THREE.Vector3()).divideScalar(loop.length);
    const out = new THREE.Vector3();
    loop.forEach((i, k) => out.add(points[i].clone().sub(middle).cross(points[loop[(k + 1) % loop.length]].clone().sub(middle))));
    out.normalize();
    let rim = loop;
    for (const [scale, rise] of [[.66, .0045], [.33, .0072]]) {
      const inner = loop.map((i) => points.push(middle.clone().lerp(points[i], scale).addScaledVector(out, rise)) - 1);
      rim.forEach((a, k) => { const n = (k + 1) % rim.length; faces.push(a, rim[n], inner[n], a, inner[n], inner[k]); });
      rim = inner;
    }
    const top = points.push(middle.clone().addScaledVector(out, .008)) - 1;
    rim.forEach((a, k) => faces.push(a, rim[(k + 1) % rim.length], top));
  }
}

/** Joins equal corners, then smooths the coarse model twice (Loop subdivision), so rings can travel along it. */
export function smooth(geometry: THREE.BufferGeometry, rounds = 2, windowWider = Infinity) {
  const source = geometry.getAttribute("position");
  const index = geometry.getIndex()!;
  const known = new Map<string, number>();
  let points: THREE.Vector3[] = [];
  const map: number[] = [];
  for (let i = 0; i < source.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(source, i);
    const key = v.toArray().map((n) => Math.round(n * 1e6)).join();
    if (!known.has(key)) { known.set(key, points.length); points.push(v); }
    map.push(known.get(key)!);
  }
  let faces: number[] = Array.from(index.array, (i) => map[i]);
  closeWindows(points, faces, windowWider);

  for (let round = 0; round < rounds; round++) {
    const edges = new Map<string, { a: number; b: number; other: number[]; id: number }>();
    const near: Set<number>[] = points.map(() => new Set());
    const at = (a: number, b: number) => (a < b ? a + "_" + b : b + "_" + a);
    for (let f = 0; f < faces.length; f += 3) for (let k = 0; k < 3; k++) {
      const a = faces[f + k], b = faces[f + (k + 1) % 3], c = faces[f + (k + 2) % 3];
      const edge = edges.get(at(a, b)) ?? { a, b, other: [], id: 0 };
      edge.other.push(c);
      edges.set(at(a, b), edge);
      near[a].add(b); near[b].add(a);
    }
    const rim: number[][] = points.map(() => []);
    edges.forEach((edge) => { if (edge.other.length !== 2) { rim[edge.a].push(edge.b); rim[edge.b].push(edge.a); } });
    const next = points.map((p, i) => {
      if (rim[i].length) return rim[i].length === 2 ? p.clone().multiplyScalar(.75).addScaledVector(points[rim[i][0]], .125).addScaledVector(points[rim[i][1]], .125) : p.clone();
      const n = near[i].size;
      const w = n === 3 ? 3 / 16 : 3 / (8 * n);
      const sum = p.clone().multiplyScalar(1 - n * w);
      near[i].forEach((j) => sum.addScaledVector(points[j], w));
      return sum;
    });
    edges.forEach((edge) => {
      edge.id = next.length;
      const middle = points[edge.a].clone().add(points[edge.b]);
      next.push(edge.other.length === 2 ? middle.multiplyScalar(3 / 8).addScaledVector(points[edge.other[0]], 1 / 8).addScaledVector(points[edge.other[1]], 1 / 8) : middle.multiplyScalar(.5));
    });
    const finer: number[] = [];
    for (let f = 0; f < faces.length; f += 3) {
      const [a, b, c] = [faces[f], faces[f + 1], faces[f + 2]];
      const ab = edges.get(at(a, b))!.id, bc = edges.get(at(b, c))!.id, ca = edges.get(at(c, a))!.id;
      finer.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
    }
    points = next; faces = finer;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(new Float32Array(points.flatMap((p) => p.toArray())), 3));
  out.setIndex(faces);
  out.computeVertexNormals();
  return out;
}

/** The five parts of the stomach along its line. */
export const PARTS: { id: string; from: number; to: number }[] = [
  { id: "fundus", from: -1, to: .17 }, { id: "upper-body", from: .17, to: .36 }, { id: "lower-body", from: .36, to: .62 },
  { id: "antrum", from: .62, to: .93 }, { id: "pylorus", from: .93, to: 9 },
];
