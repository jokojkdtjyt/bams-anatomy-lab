import * as THREE from "three";
import type { Lesson, LessonStructure } from "@/lesson/types";
import type { Life, ViewerScene } from "@/components/ZAnatomyLessonViewer";
import ROADS from "./roads.json";

/** The mucosa of the body of the stomach, cut, with its glands opened from the front. Sculpted by tools/make_gland.py.
    G cells are not here: they are in the antrum. */

export type Closer = "wall" | "gland" | "cells";
export const CLOSER: [Closer, string][] = [["wall", "Wall"], ["gland", "One gland"], ["cells", "Its cells"]];
const FRAMES = ["frame-gland", "frame-cells"];
const INSIDE = "The gland", UNDER = "Under the glands";
/** The cells keep the id, the name and the text that they have in the lesson. Here they only get the color of this picture. */
const CELLS: Record<string, string> = { "mucous-cell": "#f0c3a8", "parietal-cell": "#d9776c", "chief-cell": "#9db0d6", "ecl-cell": "#e3b04f", "d-cell": "#8cb58a" };
const P: [id: string, label: string, group: string, color: string, description: string][] = [
  ["gastric-pits", "Gastric pits", INSIDE, "#e39a8e", "Small holes on the surface of the stomach. The glands open at the bottom of them."],
  ["neck-cells", "Mucous neck cells", INSIDE, "#e9b8c4", "They make mucus too, in the neck of the gland. Beyond the course."],
  ["canaliculi", "Canaliculi of the parietal cell", INSIDE, "#fbeedd", "Small channels by which the acid leaves the cell. Beyond the course."],
  ["chief-granules", "Pepsinogen granules", INSIDE, "#5f78b8", "The store of pepsinogen in the chief cell."],
  ["ecl-granules", "Histamine granules", INSIDE, "#8a5a1c", "The store of histamine in the ECL cell."],
  ["d-granules", "Somatostatin granules", INSIDE, "#3f6b45", "The store of somatostatin in the D cell."],
  ["gland-nuclei", "Nuclei of the cells", INSIDE, "#6e4a86", "At the foot of most cells, in the middle of the parietal cell."],
  ["gland-wall", "Wall of the gland", INSIDE, "#dca08f", "A tube made of one layer of cells."],
  ["gland-lamina", "Lamina propria of the stomach", INSIDE, "#f3d3bd", "The loose tissue between the glands."],
  ["mucus-coat", "Coat of mucus", INSIDE, "#cfe6e2", "Mucus and bicarbonate. It keeps the acid away from the cells."],
  ["gland-capillaries", "Capillaries between the glands", UNDER, "#c9405a", "They go up between the glands and feed the cells."],
  ["gland-vein", "Venules between the glands", UNDER, "#4a74b8", "They take the blood away."],
  ["gland-mm", "Muscularis mucosae of the stomach", UNDER, "#c4655c", "The thin muscle under the glands."],
  ["gland-submucosa", "Submucosa of the stomach", UNDER, "#f0dcc0", "Connective tissue with the larger vessels."],
  ["gland-artery", "Artery under the glands", UNDER, "#c9342f", "It feeds the mucosa."],
  ["gland-deep-vein", "Vein under the glands", UNDER, "#3f6fb5", "It gathers the venules."],
];
export const GLAND: LessonStructure[] = P.map(([id, label, group, color, description]) => ({ id, label, group, color, description }));
const COLOR: Record<string, string> = { ...CELLS, ...Object.fromEntries(GLAND.map((item) => [item.id, item.color])) }, IDS = Object.keys(COLOR);
/** The lesson as this model sees it: only its own parts, and the empty frames of the camera. */
export const glandLesson = (lesson: Lesson): Lesson => ({ ...lesson, id: "gland", home: IDS, sections: [], side: [.26, .24, 1], veil: 1,
  structures: [...lesson.structures.filter((item) => IDS.includes(item.id)).map((item) => ({ ...item, color: COLOR[item.id] })), ...FRAMES.map((id) => ({ id, label: "", group: "", color: "#ffffff", description: "" }))] });
/** What leaves the gland. Acid starts in the parietal cells, pepsinogen in the chief cells. */
export const DROPS = { acid: { color: "#f2c21b", label: "Acid, from the parietal cells" }, pepsin: { color: "#3b62c4", label: "Pepsinogen, from the chief cells" } };

const DOTS = 3, up = new THREE.Vector3();
export function makeGland(still: () => boolean, closer: () => Closer): Life {
  const streams = (["acid", "pepsin"] as const).map((kind) => ({ kind, roads: (ROADS as unknown as Record<string, [number, number, number][][]>)[kind].map((points) => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))), mesh: null as THREE.InstancedMesh | null }));
  const dot = new THREE.Object3D();
  let clock = 3;
  const draw = () => {
    streams.forEach(({ kind, roads, mesh }) => {
      if (!mesh) return;
      roads.forEach((road, r) => { for (let d = 0; d < DOTS; d++) {
        // Slow out of the cell, then up the gland to the surface.
        const t = (clock * .045 * (1 + (r % 3) * .12) + d / DOTS + r * .137) % 1;
        road.getPoint(t, up); dot.position.copy(up);
        const size = (kind === "acid" ? .00058 : .00072) * Math.min(1, t * 14, (1 - t) * 10);
        dot.scale.setScalar(Math.max(size, .00001)); dot.updateMatrix(); mesh.setMatrixAt(r * DOTS + d, dot.matrix);
      } });
      mesh.instanceMatrix.needsUpdate = true;
    });
  };
  return {
    solid: true,
    model: "door/gland.glb",
    view: () => { const to = closer(); return to === "wall" ? { ids: [], side: [.26, .26, 1] } : to === "gland" ? { ids: ["frame-gland"], side: [.10, .08, 1], margin: 1.05 } : { ids: ["frame-cells"], side: [.16, .06, 1], margin: .52 }; },
    build(model) {
      const parts = [...model.children].map((mesh) => {
        const part = new THREE.Group(); part.name = mesh.name; model.add(part); part.add(mesh); mesh.name = "";
        return part;
      });
      streams.forEach((stream) => {
        const color = DROPS[stream.kind].color;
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
      if (still()) return false;
      clock += delta; draw();
      return true;
    },
  };
}
