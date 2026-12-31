import * as THREE from "three";
import type { Life, ViewerScene } from "@/components/ZAnatomyLessonViewer";
import type { LessonStructure } from "@/lesson/types";
import { step, type Body, type Drive, type Stage } from "./sim";

/* Metres of the model: x to the patient's left, y up, z forward. The roads follow the ducts of the model. */
const line = (points: number[][]) => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...(p as [number, number, number]))), false, "centripetal");
const JOIN = [-.0150, 1.1500, .0400], MOUTH = [-.0490, 1.0985, .0365];
const DOWN = [[-.0150, 1.1400, .0400], [-.0155, 1.1300, .0380], [-.0225, 1.1200, .0380], [-.0365, 1.1110, .0380], [-.0430, 1.1055, .0385], MOUTH];
const GUT = [[-.0560, 1.0900, .0220], [-.0575, 1.0740, .0140], [-.0480, 1.0560, .0260], [-.0250, 1.0510, .0360], [0, 1.0580, .0410], [.0180, 1.0760, .0420], [.0270, 1.0900, .0380]];
const FILL = line([[-.0140, 1.1880, .0410], [-.0155, 1.1760, .0400], [-.0160, 1.1620, .0400], JOIN, [-.0215, 1.1570, .0393], [-.0320, 1.1595, .0390], [-.0390, 1.1540, .0370], [-.0430, 1.1420, .0480], [-.0500, 1.1300, .0600], [-.0520, 1.1250, .0660]]);
const EMPTY = line([[-.0500, 1.1300, .0600], [-.0430, 1.1420, .0480], [-.0390, 1.1540, .0370], [-.0320, 1.1595, .0390], [-.0215, 1.1570, .0393], JOIN, ...DOWN, ...GUT.slice(0, 4)]);
const DIRECT = line([[-.0140, 1.1880, .0410], [-.0155, 1.1760, .0400], [-.0160, 1.1620, .0400], JOIN, ...DOWN, ...GUT.slice(0, 4)]);
const JUICE = line([[.0620, 1.1455, .0030], [.0450, 1.1390, .0095], [.0335, 1.1320, .0160], [.0180, 1.1240, .0310], [0, 1.1205, .0355], [-.0140, 1.1165, .0355], [-.0250, 1.1085, .0315], [-.0380, 1.0985, .0330], MOUTH, ...GUT.slice(0, 4)]);
const CHYME = line([[-.0050, 1.1420, .0480], [-.0230, 1.1430, .0420], [-.0420, 1.1370, .0320], [-.0540, 1.1240, .0250], [-.0560, 1.1060, .0180], ...GUT]);
const LOOPS = [[.0550, 1.0600, .0500], [.0150, 1.0400, .0620], [-.0250, 1.0180, .0600], [.0350, 1.0050, .0660], [.0600, .9800, .0580], [.0100, .9750, .0620], [-.0350, .9600, .0560], [.0050, .9400, .0500], [.0450, .9250, .0450], [.0050, .9080, .0420], [-.0300, .9200, .0420], [-.0420, .9450, .0320], [-.0560, .9620, .0250], [-.0700, .9660, .0195]];
const TOUR = line([[-.0155, 1.1760, .0400], [-.0160, 1.1620, .0400], JOIN, ...DOWN, ...GUT, ...LOOPS]);
const HOME = line([[-.0700, .9660, .0195], [-.0600, .9900, .0180], [-.0480, 1.0150, .0240], [-.0320, 1.0290, .0300], [-.0145, 1.0420, .0420], [-.0120, 1.0750, .0480], [-.0040, 1.1100, .0370], [-.0030, 1.1450, .0310], [-.0055, 1.1750, .0305], [-.0070, 1.1980, .0310], [-.0250, 1.2000, .0400], [-.0155, 1.1760, .0400]]);
const LOST = line([[-.0700, .9660, .0195], [-.0850, .9600, .0180], [-.0920, .9900, .0140], [-.0920, 1.0300, .0120]]);
const PIVOT = new THREE.Vector3(-.0365, 1.1530, .0365), GATE = new THREE.Vector3(-.0440, 1.1055, .0385);
const FRAMES: Record<Stage, { ids: string[]; side: [number, number, number] }> = {
  meet: { ids: ["gallbladder", "bile-duct", "duodenum", "pancreas"], side: [-.12, .06, 1] },
  cycle: { ids: ["liver", "small-intestine"], side: [-.1, .04, 1] },
};
/** How solid each part is while nothing is selected. The first number is the close view, the second the whole cycle. */
const SOLID: Record<string, [number, number]> = { liver: [.16, .4], stomach: [.12, .08], pancreas: [.42, .16], duodenum: [.36, .3], "small-intestine": [.05, .26], "portal-vein": [.1, .72], "terminal-ileum": [.05, .9], gallbladder: [.62, .6], "bile-duct": [.6, .6], "common-hepatic-duct": [.6, .6], "cystic-duct": [.6, .6], "hepatic-ducts": [.6, .5], "pancreatic-duct": [.72, .3], sphincter: [.85, .85] };
const chance = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

type Kind = "bile" | "juice" | "enzyme" | "acid" | "fat" | "peptides";
const KINDS: { kind: Kind; count: number; color: string; size: number }[] = [
  { kind: "bile", count: 90, color: "#93a51f", size: .00135 }, { kind: "juice", count: 70, color: "#4f9ad8", size: .00115 }, { kind: "enzyme", count: 46, color: "#e8862a", size: .00145 },
  { kind: "acid", count: 26, color: "#d6392f", size: .0019 }, { kind: "fat", count: 14, color: "#f2cf45", size: .0031 }, { kind: "peptides", count: 18, color: "#a566c0", size: .0021 },
];

export function makeBile(structures: LessonStructure[], body: Body, read: () => Drive): Life {
  const book = new Map(structures.map((item) => [item.id, item]));
  const mesh = new Map<string, THREE.Mesh>();
  let sac: { mesh: THREE.Mesh; rest: Float32Array } | null = null;
  const grains = new Map<Kind, THREE.InstancedMesh>();
  /** Each grain keeps its own place on its road, from 0 to 1. */
  const place = new Map<Kind, Float32Array>(), route = new Uint8Array(200);
  let last = "";
  const v = new THREE.Vector3(), w = new THREE.Vector3(), matrix = new THREE.Matrix4(), scale = new THREE.Vector3(), still = new THREE.Quaternion();

  const put = (kind: Kind, i: number, road: THREE.CatmullRomCurve3 | null, at: number, spread: number, size: number) => {
    const set = grains.get(kind)!;
    if (!road || size <= 0) return void set.setMatrixAt(i, matrix.makeScale(0, 0, 0));
    road.getPointAt(THREE.MathUtils.clamp(at, 0, 1), v);
    const a = chance(i, 1) * Math.PI * 2, b = Math.acos(2 * chance(i, 2) - 1), r = Math.cbrt(chance(i, 3)) * spread;
    v.add(w.set(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)).multiplyScalar(r));
    set.setMatrixAt(i, matrix.compose(v, still, scale.setScalar(size * Math.min(1, at * 14, (1.001 - at) * 14))));
  };

  const draw = (drive: Drive, dt: number) => {
    const cycle = drive.stage === "cycle";
    if (sac) {
      const k = .66 + .36 * body.gall, position = sac.mesh.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < position.count; i++) { v.fromArray(sac.rest, i * 3).sub(PIVOT); const deep = THREE.MathUtils.smoothstep(v.length(), .004, .02); v.multiplyScalar(1 + (k - 1) * deep).add(PIVOT); v.toArray(position.array, i * 3); }
      position.needsUpdate = true; sac.mesh.geometry.computeVertexNormals();
    }
    const gate = mesh.get("sphincter");
    if (gate) { const wide = .78 + .5 * body.open; gate.scale.setScalar(wide); gate.position.copy(GATE).multiplyScalar(1 - wide); }
    KINDS.forEach(({ kind, count, size }) => {
      const at = place.get(kind)!;
      for (let i = 0; i < count; i++) {
        const own = chance(i, 7);
        if (kind === "bile" && cycle) {
          // The same salts go round and round. A few are lost at each turn.
          const alive = own < body.pool, back = route[i] === 1, lost = route[i] === 2;
          at[i] += dt * (back ? .13 : lost ? .2 : .05);
          if (at[i] >= 1) { route[i] = back || lost ? 0 : drive.noIleum || i % 20 === 0 ? 2 : 1; at[i] = 0; }
          put(kind, i, alive || lost ? (route[i] === 1 ? HOME : route[i] === 2 ? LOST : TOUR) : null, at[i], .0022, size * 1.75);
          continue;
        }
        if (cycle) { put(kind, i, null, 0, 0, 0); continue; }
        if (kind === "bile") {
          // Grains 0 to 27 wait inside the gallbladder. The others travel.
          if (i < 28) { const k = .66 + .36 * body.gall; v.set(-.0510 + (chance(i, 1) - .5) * .016, 1.1290 + (chance(i, 2) - .5) * .018, .0620 + (chance(i, 3) - .5) * .018).sub(PIVOT).multiplyScalar(k).add(PIVOT); v.y += .0006 * Math.sin(body.clock * 1.3 + i); grains.get(kind)!.setMatrixAt(i, i / 28 < body.gall ? matrix.compose(v, still, scale.setScalar(size * 1.35)) : matrix.makeScale(0, 0, 0)); continue; }
          const open = body.open > .5;
          at[i] += dt * (route[i] === 1 ? .16 + .12 * body.squeeze : .12);
          if (at[i] >= 1) { at[i] = 0; route[i] = open ? (i % 3 ? 1 : 2) : 0; }
          if (route[i] === 0 && open && at[i] < .3) route[i] = 2;
          if ((route[i] === 1 && body.gall < .12) || (route[i] && !open && at[i] < .35)) route[i] = 0;
          const busy = route[i] === 1 ? 1 : .35 + .65 * body.bile;
          put(kind, i, own < busy ? [FILL, EMPTY, DIRECT][route[i]] : null, at[i], at[i] > .8 && route[i] ? .0045 : .0008, size);
          continue;
        }
        const level = kind === "juice" ? body.juice : kind === "enzyme" ? body.enzymes : drive.foods.includes(kind) ? 1 : 0;
        at[i] += dt * (kind === "juice" ? .1 + .12 * level : kind === "enzyme" ? .11 + .05 * level : .1);
        const fresh = at[i] >= 1; if (fresh) at[i] -= 1;
        // Bicarbonate removes acid, enzymes make the food smaller.
        const eaten = kind === "acid" ? 1 - .75 * THREE.MathUtils.smoothstep(at[i], .35, .75) * Math.min(1, body.juice * 1.3) : kind === "fat" || kind === "peptides" ? 1 - .7 * THREE.MathUtils.smoothstep(at[i], .4, .95) * Math.min(1, body.enzymes * 1.3) : 1;
        const past = kind === "juice" || kind === "enzyme" ? at[i] > .72 : true;
        put(kind, i, own < level ? (kind === "juice" || kind === "enzyme" ? JUICE : CHYME) : null, at[i], past ? .0052 : .0007, size * eaten);
      }
      grains.get(kind)!.instanceMatrix.needsUpdate = true;
    });
  };

  return {
    solid: true,
    view: () => FRAMES[read().stage],
    build(model) {
      [...model.children].forEach((item) => { if ((item as THREE.Mesh).isMesh) mesh.set(item.name, item as THREE.Mesh); });
      const gall = mesh.get("gallbladder");
      if (gall) sac = { mesh: gall, rest: Float32Array.from(gall.geometry.getAttribute("position").array) };
      const parts = [...mesh.values()], ball = new THREE.SphereGeometry(1, 10, 8);
      KINDS.forEach(({ kind, count, color }) => {
        const set = new THREE.InstancedMesh(ball, new THREE.MeshPhysicalMaterial({ color, roughness: .45, clearcoat: .3 }), count);
        set.frustumCulled = false; set.renderOrder = 5;
        grains.set(kind, set); place.set(kind, Float32Array.from({ length: count }, (_, i) => chance(i, 5)));
        model.add(set);
      });
      for (let i = 0; i < route.length; i++) route[i] = 0;
      draw(read(), 0);
      return parts;
    },
    look(id, scene: ViewerScene) {
      const natural = book.get(id)?.color ?? "#d99a8b", rest = SOLID[id]?.[read().stage === "cycle" ? 1 : 0] ?? .8;
      const focused = scene.focus.includes(id);
      if (scene.wrongId === id) return { color: "#d92d20", opacity: .9, glow: .35 };
      if (scene.mode === "find" && !scene.answered) return { color: natural, opacity: Math.max(.3, rest), glow: 0 };
      if (!scene.focus.some((item) => mesh.has(item))) return { color: natural, opacity: rest, glow: 0 };
      if (!focused) return { color: natural, opacity: Math.min(.14, rest), glow: 0 };
      if (scene.mode === "ask" && !scene.answered) return { color: "#1d9a6c", opacity: .95, glow: .22 };
      return { color: natural, opacity: Math.max(.58, rest), glow: .16 };
    },
    tick(delta) {
      const drive = read();
      if (!drive.paused) { step(body, drive, delta); draw(drive, delta); last = ""; return true; }
      const key = JSON.stringify(drive);
      if (key === last) return false;
      last = key;
      for (let i = 0; i < 160; i++) { step(body, drive, .06); draw(drive, .06); }
      return true;
    },
  };
}
