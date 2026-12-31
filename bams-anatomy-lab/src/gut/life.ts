import * as THREE from "three";
import type { Life, ViewerScene } from "@/components/ZAnatomyLessonViewer";
import type { LessonStructure } from "@/lesson/types";
import { CARGO, type Cargo, type Drive, type Map3 } from "./sim";

/* Metres of the model: x to the patient's left, y up, z forward. */
type P = [number, number, number];
const line = (points: P[]) => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "centripetal");
const GATE: P[] = [[.0300, 1.1560, .0500], [-.0050, 1.1420, .0480], [-.0230, 1.1430, .0420], [-.0420, 1.1370, .0320], [-.0540, 1.1240, .0250], [-.0560, 1.1060, .0180]];
const DUO: P[] = [[-.0560, 1.0900, .0220], [-.0575, 1.0740, .0140], [-.0480, 1.0560, .0260], [-.0250, 1.0510, .0360], [0, 1.0580, .0410], [.0180, 1.0760, .0420], [.0270, 1.0900, .0380]];
const JEJ: P[] = [[.0550, 1.0600, .0500], [.0150, 1.0400, .0620], [-.0250, 1.0180, .0600], [.0350, 1.0050, .0660], [.0600, .9800, .0580]];
const ILE: P[] = [[.0100, .9750, .0620], [-.0350, .9600, .0560], [.0050, .9400, .0500], [.0450, .9250, .0450], [.0050, .9080, .0420], [-.0300, .9200, .0420], [-.0420, .9450, .0320], [-.0560, .9620, .0250], [-.0700, .9660, .0195]];
const TOUR = line([...GATE, ...DUO, ...JEJ, ...ILE]);
const LOST = line([[-.0700, .9660, .0195], [-.0850, .9600, .0180], [-.0920, .9900, .0140], [-.0920, 1.0300, .0120]]);
const PORTAL: P[] = [[-.0145, 1.0420, .0420], [-.0120, 1.0750, .0480], [-.0040, 1.1100, .0370], [-.0030, 1.1450, .0310], [-.0055, 1.1750, .0305], [-.0250, 1.1950, .0400], [-.0500, 1.2000, .0450]];
const LYMPH: P[] = [[-.0080, 1.0500, .0360], [-.0040, 1.0850, .0220], [-.0020, 1.1100, .0150], [-.0010, 1.1500, .0120], [0, 1.2000, .0080], [0, 1.2600, .0040]];
const near = (p: P) => { const goal = new THREE.Vector3(...p), v = new THREE.Vector3(); let best = 0, far = 9; for (let u = 0; u <= 1; u += .002) { const d = TOUR.getPointAt(u, v).distanceTo(goal); if (d < far) { far = d; best = u; } } return best; };
/** The doors of the wall: where each cargo may leave. */
const doors = (points: P[], by: P[]) => points.map((p) => ({ at: near(p), road: line([p, [p[0] * .5 - .006, (p[1] + by[0][1]) / 2, (p[2] + by[0][2]) / 2], ...by]) }));
const PLACES = { duodenum: doors([DUO[0], DUO[2], DUO[4]], PORTAL), jejunum: doors(JEJ, PORTAL), lymph: doors(JEJ, LYMPH), ileum: doors([ILE[4], ILE[6]], PORTAL), end: doors([ILE[7]], PORTAL) };
const LEAVES: Record<Cargo, (keyof typeof PLACES)[]> = {
  sugar: ["jejunum"], fat: ["lymph"], amino: ["duodenum", "jejunum", "jejunum", "jejunum", "jejunum", "jejunum", "jejunum", "ileum", "ileum", "ileum"],
  calcium: ["duodenum", "duodenum", "duodenum", "jejunum", "ileum"], iron: ["duodenum"], b12: ["end"], salts: ["end"],
};
const SOLID: Record<string, number> = { liver: .3, stomach: .22, pancreas: .1, duodenum: .4, jejunum: .3, ileum: .34, "portal-vein": .62, "cisterna-chyli": .85, "bile-duct": .5 };
const chance = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const COUNT = 34, KINDS = Object.keys(CARGO) as Cargo[];

export function makeGut(structures: LessonStructure[], body: Map3, read: () => Drive): Life {
  const book = new Map(structures.map((item) => [item.id, item]));
  const mesh = new Map<string, THREE.Mesh>(), sets = new Map<Cargo, THREE.InstancedMesh>();
  /** Each grain: where it is on its road, and which road (0 the intestine, 1 the way home, 2 lost). */
  const at = new Map<Cargo, Float32Array>(), road = new Map<Cargo, Uint8Array>();
  const v = new THREE.Vector3(), w = new THREE.Vector3(), matrix = new THREE.Matrix4(), scale = new THREE.Vector3(), still = new THREE.Quaternion();
  let last = "";
  const draw = (drive: Drive, dt: number) => {
    KINDS.forEach((kind) => {
      const set = sets.get(kind)!, here = at.get(kind)!, way = road.get(kind)!, on = drive.cargo.includes(kind);
      if (!on) { body.home[kind] = 0; body.lost[kind] = 0; }
      const taken = kind === "b12" ? drive.factor : kind === "fat" ? drive.bile : true;
      for (let i = 0; i < COUNT; i++) {
        if (!on) { here[i] = -chance(i, 5) * .9; way[i] = 0; set.setMatrixAt(i, matrix.makeScale(0, 0, 0)); continue; }
        const places = LEAVES[kind], spot = PLACES[places[i % places.length]], door = spot[i % spot.length];
        // The road is full from the first moment.
        if (here[i] < 0) here[i] = door.at * chance(i, 8);
        const before = here[i];
        here[i] += dt * (way[i] === 0 ? .085 : way[i] === 1 ? .2 : .16);
        if (way[i] === 0 && before < door.at && here[i] >= door.at && (taken || i % 9 === 0)) { way[i] = 1; here[i] = 0; }
        if (here[i] >= 1) { if (way[i] === 0) { way[i] = 2; here[i] = 0; } else { body[way[i] === 1 ? "home" : "lost"][kind]++; way[i] = 0; here[i] = 0; } }
        const u = here[i];
        (way[i] === 0 ? TOUR : way[i] === 1 ? door.road : LOST).getPointAt(Math.min(1, u), v);
        const a = chance(i, 1) * 6.283, r = way[i] === 0 ? .0042 * Math.sqrt(chance(i, 2)) : .0014;
        v.add(w.set(Math.cos(a) * r, Math.sin(a) * r, (chance(i, 3) - .5) * r));
        const size = (kind === "fat" ? .0029 : kind === "salts" ? .0019 : .0022) * Math.min(1, u * 16 + (way[i] ? .5 : 0), (1.002 - u) * 16);
        set.setMatrixAt(i, matrix.compose(v, still, scale.setScalar(Math.max(0, size))));
      }
      set.instanceMatrix.needsUpdate = true;
    });
  };
  return {
    solid: true,
    view: () => ({ ids: ["duodenum", "jejunum", "ileum"], side: [-.06, .05, 1] }),
    build(model) {
      [...model.children].forEach((item) => { if ((item as THREE.Mesh).isMesh) mesh.set(item.name, item as THREE.Mesh); });
      const parts = [...mesh.values()], ball = new THREE.SphereGeometry(1, 10, 8);
      KINDS.forEach((kind) => {
        const set = new THREE.InstancedMesh(ball, new THREE.MeshPhysicalMaterial({ color: CARGO[kind].color, roughness: .42, clearcoat: .3 }), COUNT);
        set.frustumCulled = false; set.renderOrder = 5; sets.set(kind, set);
        at.set(kind, Float32Array.from({ length: COUNT }, (_, i) => -chance(i, 5) * .9)); road.set(kind, new Uint8Array(COUNT)); model.add(set);
      });
      draw(read(), 0);
      return parts;
    },
    look(id, scene: ViewerScene) {
      const natural = book.get(id)?.color ?? "#d99a8b", rest = SOLID[id] ?? .8;
      if (scene.wrongId === id) return { color: "#d92d20", opacity: .9, glow: .35 };
      if (scene.mode === "find" && !scene.answered) return { color: natural, opacity: Math.max(.36, rest), glow: 0 };
      if (!scene.focus.some((item) => mesh.has(item))) return { color: natural, opacity: rest, glow: 0 };
      if (!scene.focus.includes(id)) return { color: natural, opacity: Math.min(.13, rest), glow: 0 };
      if (scene.mode === "ask" && !scene.answered) return { color: "#1d9a6c", opacity: .95, glow: .22 };
      return { color: natural, opacity: Math.max(.5, rest), glow: .16 };
    },
    tick(delta) {
      const drive = read();
      if (!drive.paused) { body.clock += delta; draw(drive, delta); last = ""; return true; }
      const key = JSON.stringify(drive);
      if (key === last) return false;
      last = key;
      for (let i = 0; i < 500; i++) { body.clock += .06; draw(drive, .06); }
      return true;
    },
  };
}
