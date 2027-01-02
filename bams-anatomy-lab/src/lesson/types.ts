import type { Level, Question } from "./content";

export type LessonStructure = {
  id: string;
  label: string;
  group: string;
  description: string;
  /** Natural colour, following the usual atlas code: red arteries, blue veins, yellow nerves. */
  color: string;
  /** Lies in front of deeper structures, so it turns see-through when one of them is studied. */
  front?: boolean;
  /** How solid it is while nothing is selected. 1 when left out. */
  rest?: number;
  /** Depth in a wall, 1 being the outside. When a deeper part must be found, the layers above it turn to glass. */
  layer?: number;
  /** One piece of a larger organ (a liver segment). Shown only when such a piece is studied. */
  piece?: boolean;
  /** The whole organ those pieces replace. */
  whole?: boolean;
  /** A sheet or a layer that would hide the rest. Shown only while its own group is studied. */
  onDemand?: boolean;
  /** Steps aside while pieces are studied, because the pieces show the same thing better. */
  swap?: boolean;
  /** Only named in the texts: a border, a space, a neighbour. Out of sight until its name is pointed at. */
  word?: boolean;
  /** Best side to look from: x to the patient's left, y up, z toward the viewer. */
  side?: [number, number, number];
  /** The separate scene this part belongs to, in a lesson made of several. Only one scene is shown at a time. */
  scene?: string;
  /** Number of the same organ on the CT. */
  ct?: number;
};

export type Section = { title: string; summary: string; detail: string; ids: string[]; side?: [number, number, number]; exam?: string; missing?: string; /** Only its own parts are drawn: nothing floats in front of them. */ alone?: boolean };
export type Relation = { prompt: string; options: string[]; answer: number; why: string };
export type Pathway = { id: string; title: string; steps: { label: string; structureId: string | null }[]; note: string };

export type Lesson = {
  id: string;
  title: string;
  short: string;
  eyebrow: string;
  structures: LessonStructure[];
  /** Structures that fill the screen when nothing is selected. */
  home: string[];
  /** Side of the first view. The front when left out. */
  side?: [number, number, number];
  /** How visible the unselected structures stay. Lower for crowded regions. 1 when left out. */
  veil?: number;
  /** Scenes that stand far from each other, with the best side to see each one. The first is shown at rest. */
  scenes?: Record<string, [number, number, number]>;
  /** The same parts on a microscope slide: a folder of public/ with slide.webp and zones.json. */
  slide?: string;
  /** A page of its own beside the lesson. "iron": the blood tests of iron. */
  desk?: "iron";
  /** Anatomy when left out. */
  module?: "histology" | "biochemistry";
  sections: Section[];
  sets: Record<Level, Question[]>;
  levels: Record<Level, string>;
  relations: Relation[];
  pathways: Pathway[];
  teach: { prompt: string; points: string[] };
  reviewKey: string;
};
