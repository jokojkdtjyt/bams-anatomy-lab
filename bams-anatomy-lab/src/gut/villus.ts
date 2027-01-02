import * as THREE from "three";
import type { Lesson, LessonStructure } from "@/lesson/types";
import type { Life, ViewerScene } from "@/components/ZAnatomyLessonViewer";
import { CARGO, type Drive } from "./sim";
import ROADS from "./roads.json";

/** The wall of the small intestine, cut, with villi opened from the front. Sculpted by tools/make_villus.py.
    Sugars and amino acids go to the blood, fat goes to the lymph: the same rule as in the other pictures. */

export type Closer = "wall" | "villus" | "cells";
export const CLOSER: [Closer, string][] = [["wall", "Wall"], ["villus", "One villus"], ["cells", "Its cells"]];
const FRAMES = ["frame-villus", "frame-cells"];
const INSIDE = "The villus", UNDER = "Under the villi";
const P: [id: string, label: string, group: string, color: string, description: string][] = [
  ["epithelium", "Villi", INSIDE, "#e2978a", "Fingers of mucosa. They make the surface of absorption much larger."],
  ["enterocytes", "Enterocytes", INSIDE, "#eaa593", "The cells that absorb. One layer, all around the villus."],
  ["villus-brush", "Brush border of the villus", INSIDE, "#f6dfae", "Microvilli on the top of the cells. The last enzymes and the doors are here."],
  ["goblet-cells", "Goblet cells", INSIDE, "#a9c3df", "They make mucus, between the enterocytes."],
  ["cell-nuclei", "Nuclei of the cells", INSIDE, "#8a5a8e", "At the foot of each cell."],
  ["lamina-propria", "Lamina propria", INSIDE, "#f3d3bd", "The loose tissue inside the villus. It carries the vessels."],
  ["lacteal", "Lacteal", INSIDE, "#e9d06c", "The lymph vessel in the middle of the villus. Chylomicrons leave by this road."],
  ["villus-capillaries", "Capillaries of the villus", INSIDE, "#c9506a", "Just under the cells. They take the sugars and the amino acids."],
  ["villus-artery", "Arteriole of the villus", INSIDE, "#d0382f", "It brings the blood."],
  ["villus-vein", "Venule of the villus", INSIDE, "#4a74b8", "It takes the blood away, towards the portal vein."],
  ["muscularis-mucosae", "Muscularis mucosae", UNDER, "#c4655c", "The thin muscle of the mucosa."],
  ["submucosa", "Submucosa", UNDER, "#f0dcc0", "Connective tissue with the larger vessels."],
  ["submucosal-artery", "Artery of the submucosa", UNDER, "#c9342f", "It feeds the villi."],
  ["submucosal-vein", "Vein of the submucosa", UNDER, "#3f6fb5", "It goes to the portal vein."],
  ["submucosal-lymph", "Lymph vessel of the submucosa", UNDER, "#d9bf55", "It gathers the lacteals."],
  ["circular-muscle", "Circular muscle", UNDER, "#c9604f", "Its fibres go around the gut."],
  ["longitudinal-muscle", "Longitudinal muscle", UNDER, "#b75243", "Its fibres go along the gut. Here they are cut across."],
  ["serosa", "Serosa", UNDER, "#ead9a8", "The outer cover."],
];
export const VILLUS: LessonStructure[] = P.map(([id, label, group, color, description]) => ({ id, label, group, color, description }));
const IDS = VILLUS.map((item) => item.id), COLOR = Object.fromEntries(VILLUS.map((item) => [item.id, item.color]));
/** The lesson as this model sees it: only its own parts, and the empty frames of the camera. */
export const villusLesson = (lesson: Lesson): Lesson => ({ ...lesson, id: "villus", home: IDS, sections: [], side: [.26, .26, 1], veil: 1,
  structures: [...VILLUS, ...FRAMES.map((id) => ({ id, label: "", group: "", color: "#ffffff", description: "" }))] });

const DOTS = 5, up = new THREE.Vector3();
export function makeVillus(read: () => Drive, closer: () => Closer): Life {
  const streams = (["sugar", "fat"] as const).map((kind) => ({ kind, roads: (ROADS as unknown as Record<string, [number, number, number][][]>)[kind].map((points) => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))), mesh: null as THREE.InstancedMesh | null }));
  const dot = new THREE.Object3D();
  let clock = 3, drawn = "";
  const draw = () => {
    const { cargo } = read(), all = !cargo.includes("sugar") && !cargo.includes("fat");
    streams.forEach(({ kind, roads, mesh }) => {
      if (!mesh) return;
      mesh.visible = all || cargo.includes(kind);
      roads.forEach((road, r) => { for (let d = 0; d < DOTS; d++) {
        // Slow through the cell, quicker once in the vessel. Fat leaves the cell packed: the drop gets bigger.
        const t = (clock * .05 * (1 + (r % 3) * .12) + d / DOTS + r * .137) % 1, way = t < .45 ? t * .8 : .36 + (t - .45) * (.64 / .55);
        road.getPoint(way, up); dot.position.copy(up);
        const size = (kind === "fat" ? (way > .3 ? .00125 : .0008) : .0007) * Math.min(1, t * 14, (1 - t) * 14);
        dot.scale.setScalar(Math.max(size, .00001)); dot.updateMatrix(); mesh.setMatrixAt(r * DOTS + d, dot.matrix);
      } });
      mesh.instanceMatrix.needsUpdate = true;
    });
  };
  return {
    solid: true,
    model: "door/villus.glb",
    view: () => { const to = closer(); return to === "wall" ? { ids: [], side: [.26, .26, 1] } : to === "villus" ? { ids: ["frame-villus"], side: [.10, .08, 1], margin: 1.05 } : { ids: ["frame-cells"], side: [.16, .06, 1], margin: .52 }; },
    build(model) {
      const parts = [...model.children].map((mesh) => {
        const part = new THREE.Group(); part.name = mesh.name; model.add(part); part.add(mesh); mesh.name = "";
        return part;
      });
      streams.forEach((stream) => {
        const color = CARGO[stream.kind].color;
        stream.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: .35, roughness: .3, clearcoat: .6 }), stream.roads.length * DOTS);
        stream.mesh.frustumCulled = false; model.add(stream.mesh);
      });
      draw(); model.updateMatrixWorld(true);
      return parts;
    },
    look(id, scene: ViewerScene) {
      const natural = COLOR[id] ?? "#ffffff";
      if (FRAMES.includes(id)) return { color: natural, opacity: 0, glow: 0 };
      if (scene.wrongId === id) return { color: "#d92d20", opacity: 1, glow: .35 };
      if (scene.mode === "find" && !scene.answered) return { color: natural, opacity: 1, glow: 0 };
      if (!scene.focus.some((item) => IDS.includes(item))) return { color: natural, opacity: 1, glow: 0 };
      if (!scene.focus.includes(id)) return { color: natural, opacity: .16, glow: 0 };
      if (scene.mode === "ask" && !scene.answered) return { color: "#1d9a6c", opacity: 1, glow: .22 };
      return { color: natural, opacity: 1, glow: .12 };
    },
    tick(delta) {
      const drive = read(), key = drive.cargo.join();
      if (drive.paused) { if (key === drawn) return false; drawn = key; draw(); return true; }
      drawn = ""; clock += delta; draw();
      return true;
    },
  };
}
