import * as THREE from "three";
import type { Lesson } from "@/lesson/types";
import type { Life, ViewerScene } from "@/components/ZAnatomyLessonViewer";
import { newDoor, stepDoor, type Door, type Drive } from "./sim";

/** The rectum and the anal canal, cut from the front. The shapes and what they can do (fill, open, squeeze, push) are made in
    Blender by tools/make_rectum.py. The rules come from sim.ts. This file only links the two, and moves the stool. */

export const DOOR = ["rectum", "rectal-lining", "canal", "internal-sphincter", "external-sphincter", "puborectalis", "levator-ani", "stretch-receptors", "contact-receptors", "pectinate-line", "fat", "skin"];
const COLORS: Record<string, string> = { canal: "#dd8d84" };
/** Where the line of each name starts, on the cut face: across, up. And on which side the name stands. */
const POINTS: Record<string, [x: number, y: number, side: "left" | "right"]> = {
  "stretch-receptors": [-.0165, .046, "left"], "levator-ani": [-.047, .024, "left"], canal: [-.0016, -.022, "left"], "contact-receptors": [-.0016, -.0085, "left"], fat: [-.046, -.022, "left"], skin: [-.034, -.045, "left"],
  "rectal-lining": [.006, .068, "right"], rectum: [.0135, .05, "right"], puborectalis: [.0145, -.0015, "right"], "internal-sphincter": [.0062, -.014, "right"], "external-sphincter": [.015, -.026, "right"], "pectinate-line": [.0012, -.0178, "right"],
};
/** The lesson as this model sees it: only its own parts, all of them drawn. */
export const doorLesson = (lesson: Lesson): Lesson => ({ ...lesson, id: "rectum-door", home: DOOR, sections: [], side: [.1, .1, 1], veil: 1,
  structures: DOOR.map((id) => { const item = lesson.structures.find((one) => one.id === id)!; return { ...item, word: false, color: COLORS[id] ?? item.color }; }) });

const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
type Shape = { fill: number; inner: number; open: number; squeeze: number; push: number };
/** Same rules as lumen, axis and down in tools/make_rectum.py. */
const lumen = (s: Shape, y: number) => {
  const top = sm(-.004, .012, y);
  return mix(.0011, .0085 - .0015 * sm(.05, .086, y), top) + s.fill * (.0245 * Math.exp(-(Math.abs((y - .034) / .034) ** 2.6)) + .004 * top)
    + s.inner * .0062 * Math.exp(-(((y + .003) / .0095) ** 2)) + s.open * .0098 * (1 - sm(.002, .02, y));
};
const lean = (s: Shape, y: number) => (mix(.62, .3, s.open) + .1 * s.squeeze) * (y > -.002 ? Math.sqrt((y + .002) ** 2 + .012 ** 2) - .012 : 0) - .0022 * s.squeeze * Math.exp(-(((y - .001) / .012) ** 2));
const drop = (s: Shape, y: number) => (-.0085 * s.push + .0022 * s.squeeze) * (1 - sm(.012, .07, y));

const LUMPS = 9;
export function makeDoor(body: { now: Door }, read: () => Drive): Life {
  const skins: THREE.Mesh[] = [], lumps: THREE.Mesh[] = [];
  let shape: Shape = { fill: 0, inner: 0, open: 0, squeeze: .35, push: 0 }, last = "", receptors: THREE.Mesh[] = [], tasters: THREE.Mesh[] = [];
  const draw = () => {
    const { now } = body;
    shape = { fill: now.fill, inner: now.inner, open: Math.max(0, now.inner - now.outer * 1.05), squeeze: now.outer, push: now.push };
    const values = [shape.fill, shape.inner, shape.open, shape.squeeze, shape.push];
    skins.forEach((mesh) => { for (let i = 0; i < 5; i++) mesh.morphTargetInfluences![i] = values[i]; });
    // The stool comes down from the sigmoid colon, rests on the closed canal, and leaves when both sphincters open.
    const going = Math.max(0, now.left - .7), low = mix(.105, .0125, sm(0, .72, now.was === "go" ? Math.max(now.fill, going ? 1 : 0) : now.fill)) - .006 * now.tip - going * .034;
    lumps.forEach((lump, i) => {
      const y0 = low + i * .0092 + .003, room = Math.max(.0008, lumen(shape, y0) - .0006);
      const r = Math.min(.0165, .0055 + room * .5) * (1 - .1 * ((i * 7) % 3)), tight = Math.min(r, room), side = Math.max(0, room - r) * (i % 2 ? 1 : -1) * .62;
      const seen = sm(.088, .076, y0) * (1 - sm(-.058, -.082, y0));
      lump.visible = seen > .02;
      lump.position.set(side, y0 + drop(shape, y0), -lean(shape, y0) - .001 - Math.max(0, room - tight) * .25);
      lump.scale.set(tight * seen, Math.min(r * 1.25, r * (r / Math.max(tight, .004)) ** .5) * .78 * seen, tight * .94 * seen);
    });
  };
  return {
    solid: true,
    model: "door/rectum.glb",
    view: () => ({ ids: [], side: [.1, .1, 1] }),
    build(model) {
      const parts = [...model.children].map((item) => {
        const mesh = item as THREE.Mesh, id = item.name;
        if (id === "stool") {
          mesh.removeFromParent();
          for (let i = 0; i < LUMPS; i++) {
            const lump = new THREE.Group(), inside = mesh.clone();
            inside.material = new THREE.MeshPhysicalMaterial({ color: "#8a5a32", vertexColors: true, roughness: .7, clearcoat: .15 });
            inside.rotation.set(i * 1.7, i * 2.3, i); lump.add(inside); lumps.push(lump as unknown as THREE.Mesh); model.add(lump);
          }
          return null;
        }
        // The file is compressed: its scale stays on the mesh, so the part itself is free to move.
        const part = new THREE.Group(); part.name = id; model.add(part); part.add(mesh); mesh.name = "";
        mesh.frustumCulled = false; if (mesh.morphTargetInfluences) skins.push(mesh);
        if (id === "stretch-receptors") receptors = [mesh]; if (id === "contact-receptors") tasters = [mesh];
        const [x, y, side] = POINTS[id], point = new THREE.Vector3();
        part.userData.side = side;
        part.userData.live = () => { const wide = y > -.03 ? lumen(shape, y) - lumen({ ...shape, fill: 0, inner: 0, open: 0 }, y) : 0; return point.set(x + Math.sign(x) * wide * (Math.abs(x) < .03 ? 1 : 0), y + drop(shape, Math.abs(x) > .03 ? .05 : y), Math.abs(x) < .03 ? .001 - lean(shape, y) : .001); };
        return part;
      }).filter((item): item is THREE.Group => Boolean(item));
      for (let i = 0; i < 80; i++) body.now = stepDoor(body.now, { ...read(), hold: "rest", cough: false }, .05);
      draw(); model.updateMatrixWorld(true);
      return parts;
    },
    look(id, scene: ViewerScene) {
      const natural = COLORS[id] ?? NATURAL[id] ?? "#d99a8b";
      if (scene.wrongId === id) return { color: "#d92d20", opacity: 1, glow: .35 };
      if (scene.mode === "find" && !scene.answered) return { color: natural, opacity: 1, glow: 0 };
      if (!scene.focus.some((item) => DOOR.includes(item))) return { color: natural, opacity: 1, glow: 0 };
      if (!scene.focus.includes(id)) return { color: natural, opacity: .16, glow: 0 };
      if (scene.mode === "ask" && !scene.answered) return { color: "#1d9a6c", opacity: 1, glow: .22 };
      return { color: natural, opacity: 1, glow: .12 };
    },
    tick(delta) {
      const drive = read();
      if (drive.paused) {
        const key = drive.hold + drive.cough;
        if (key === last) return false;
        last = key;
        // On the toilet, a still picture shows the moment when it leaves.
        for (let i = 0; i < (drive.hold === "go" ? 50 : 160); i++) body.now = stepDoor(body.now, drive, .05);
        draw();
        return true;
      }
      last = "";
      body.now = stepDoor(body.now, drive, delta);
      draw();
      const beat = .5 + .5 * Math.sin(body.now.clock * 7);
      const pulse = (set: THREE.Mesh[], k: number) => set.forEach((mesh) => { (mesh.material as THREE.MeshPhysicalMaterial).emissiveIntensity += k * beat; });
      pulse(receptors, .9 * body.now.urge); pulse(tasters, .9 * body.now.tip * (drive.hold === "stretch" ? 1 : .3));
      return true;
    },
  };
}
const NATURAL: Record<string, string> = {};
export const doorBody = (lesson: Lesson) => { doorLesson(lesson).structures.forEach((item) => { NATURAL[item.id] = item.color; }); return { now: newDoor() }; };
