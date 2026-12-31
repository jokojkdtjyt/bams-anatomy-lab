/** The rules of the living intestine. Places and directions come from the course "Intestinal digestion and absorption".
    Speeds and amounts are only for the picture. */

export type Cargo = "sugar" | "amino" | "fat" | "calcium" | "iron" | "b12" | "salts";
export type Load = "glucose" | "fructose" | "amino" | "peptides" | "calcium" | "iron" | "b12";
export type Sweet = "starch" | "sucrose" | "lactose" | "fibre";
export type Drive = {
  /** Opened for a moment by a name in the text. */
  warm?: boolean;
  /** Map of the intestine. */
  cargo: Cargo[]; factor: boolean; bile: boolean;
  /** One enterocyte. */
  loads: Load[]; sodium: boolean; pump: boolean; vitaminD: boolean;
  /** Sugars. */
  sweet: Sweet[]; amylase: boolean; saccharase: boolean; glucoamylase: boolean; lactase: boolean;
  /** Fat. */
  micelles: boolean; rebuild: boolean; b48: boolean; short: boolean;
  paused?: boolean;
};
export const REST: Drive = { cargo: [], factor: true, bile: true, loads: [], sodium: true, pump: true, vitaminD: true, sweet: ["starch"], amylase: true, saccharase: true, glucoamylase: true, lactase: true, micelles: true, rebuild: true, b48: true, short: false };

export const CARGO: Record<Cargo, { label: string; color: string; why: string }> = {
  sugar: { label: "Sugars", color: "#3f7fc4", why: "The jejunum takes them. Then the portal vein, and the liver." },
  amino: { label: "Amino acids", color: "#9a5fc0", why: "A little in the duodenum, 60 % in the jejunum, the rest in the ileum. Then the portal vein." },
  fat: { label: "Fats", color: "#f2c230", why: "The jejunum takes them, but they leave by the lymph, not by the portal vein." },
  calcium: { label: "Calcium", color: "#7f9fb0", why: "Active in the duodenum, with vitamin D. Passive everywhere." },
  iron: { label: "Iron", color: "#b0482c", why: "Mostly at the beginning of the intestine." },
  b12: { label: "Vitamin B12", color: "#e0528c", why: "It crosses the whole jejunum without stopping. Only the ileum takes it, with intrinsic factor." },
  salts: { label: "Bile salts", color: "#93a51f", why: "They wait until the end of the ileum, then go back to the liver." },
};
export const LOADS: Record<Load, { label: string; why: string }> = {
  glucose: { label: "Glucose", why: "It enters with sodium, by SGLT1. Galactose uses the same door. It leaves by GLUT2." },
  fructose: { label: "Fructose", why: "It enters by GLUT5, alone and without energy. It leaves by GLUT2." },
  amino: { label: "Amino acids", why: "Most of them enter with sodium. Some use facilitated diffusion." },
  peptides: { label: "Di and tripeptides", why: "They enter with a proton, H⁺." },
  calcium: { label: "Calcium", why: "Two roads: an active one through the cell, controlled by vitamin D, and a passive one between the cells." },
  iron: { label: "Iron", why: "Its own carriers bring it in. In the cell it is kept as ferritin. Transferrin takes it away." },
  b12: { label: "Vitamin B12", why: "With intrinsic factor it is swallowed by the cell: endocytosis, only in the ileum." },
};
export const SWEETS: Record<Sweet, { label: string; why: string }> = {
  starch: { label: "Starch", why: "Bread, rice, potatoes. Amylase cuts it in the lumen, the brush border finishes." },
  sucrose: { label: "Table sugar", why: "Sucrose: one glucose and one fructose. Saccharase cuts it." },
  lactose: { label: "Milk sugar", why: "Lactose: one glucose and one galactose. Only lactase cuts it." },
  fibre: { label: "Fibre", why: "Cellulose: no enzyme of ours can cut it. It goes on to the colon." },
};

const go = (now: number, to: number, speed: number) => now + (to - now) * Math.min(1, speed);
export type Map3 = { clock: number; home: Record<Cargo, number>; lost: Record<Cargo, number> };
const none = () => Object.fromEntries((Object.keys(CARGO) as Cargo[]).map((id) => [id, 0])) as Record<Cargo, number>;
export const newMap = (): Map3 => ({ clock: 0, home: none(), lost: none() });

export type Cell = Record<Load, number> & { clock: number; water: number; gradient: number; beside: number };
export const newCell = (): Cell => ({ clock: 0, glucose: 0, fructose: 0, amino: 0, peptides: 0, calcium: 0, iron: 0, b12: 0, water: 0, gradient: 1, beside: 0 });
export function stepCell(now: Cell, drive: Drive, dt: number): Cell {
  const has = (id: Load) => (drive.loads.includes(id) ? 1 : 0), next = { ...now, clock: now.clock + dt }, soft = dt * 2.2;
  next.gradient = go(now.gradient, drive.pump && drive.sodium ? 1 : 0, dt * 1.6);
  const drivenBy = next.gradient > .35 ? next.gradient : 0;
  next.glucose = go(now.glucose, has("glucose") * drivenBy, soft); next.fructose = go(now.fructose, has("fructose"), soft);
  next.amino = go(now.amino, has("amino") * (.18 + .82 * drivenBy), soft); next.peptides = go(now.peptides, has("peptides"), soft);
  next.calcium = go(now.calcium, has("calcium") * (drive.vitaminD ? 1 : 0), soft); next.beside = go(now.beside, has("calcium"), soft);
  next.iron = go(now.iron, has("iron"), soft); next.b12 = go(now.b12, has("b12") * (drive.factor ? 1 : 0), soft);
  next.water = go(now.water, Math.min(1, next.glucose + .8 * next.amino + .3 * next.fructose), dt * 1.2);
  return next;
}

export type Sugar = { clock: number; free: Record<Sweet, number>; stuck: number; done: number };
export const cuts = (drive: Drive, id: Sweet) => id === "starch" ? drive.amylase && (drive.saccharase || drive.glucoamylase) : id === "sucrose" ? drive.saccharase : id === "lactose" ? drive.lactase : false;
export const newSugar = (): Sugar => ({ clock: 0, free: { starch: 0, sucrose: 0, lactose: 0, fibre: 0 }, stuck: 0, done: 0 });
export function stepSugar(now: Sugar, drive: Drive, dt: number): Sugar {
  const free = { ...now.free };
  (Object.keys(free) as Sweet[]).forEach((id) => { free[id] = go(free[id], drive.sweet.includes(id) && cuts(drive, id) ? 1 : 0, dt * .7); });
  const stays = drive.sweet.some((id) => id !== "fibre" && !cuts(drive, id)) ? 1 : 0;
  return { clock: now.clock + dt, free, stuck: go(now.stuck, stays, dt * .6), done: Math.max(...Object.values(free)) };
}

export type Fat = { clock: number; inside: number; built: number; lymph: number; blood: number; stuck: number };
export const newFat = (): Fat => ({ clock: 0, inside: 0, built: 0, lymph: 0, blood: 0, stuck: 0 });
export function stepFat(now: Fat, drive: Drive, dt: number): Fat {
  const inside = go(now.inside, drive.short ? 0 : drive.micelles ? 1 : .08, dt * .9), built = go(now.built, drive.rebuild ? inside : 0, dt * .9);
  return { clock: now.clock + dt, inside, built, lymph: go(now.lymph, drive.b48 ? built : 0, dt * .8), blood: go(now.blood, drive.short ? 1 : .35 * built, dt * .9), stuck: go(now.stuck, !drive.b48 && built > .5 ? 1 : 0, dt * .5) };
}
