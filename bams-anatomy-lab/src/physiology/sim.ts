/** The rules of the living stomach. Every direction and number comes from the gastric physiology course.
    Strengths are only for the picture: the course gives directions, not percentages. */

export type Meal = "water" | "solid" | "fat";
export type Phase = "I" | "II" | "III";
export type Signal = "vagus" | "sympathetic" | "stress" | "gastrin" | "cck" | "secretin" | "somatostatin" | "vip" | "gip" | "motilin" | "ghrelin";
export type Variable = "pressure" | "waves" | "emptying" | "acid";
export type Direction = 1 | -1;

/** What the course states. A missing entry means the course does not say. */
export const EFFECTS: Record<Signal, { label: string; group: "Nerves" | "Hormones"; does: Partial<Record<Variable, Direction>>; why: string }> = {
  vagus: { label: "Vagus nerve", group: "Nerves", does: { pressure: 1, waves: 1, emptying: 1, acid: 1 }, why: "Acetylcholine from the vagus tightens the proximal stomach, drives the antrum, speeds emptying and starts acid." },
  sympathetic: { label: "Sympathetic nerves", group: "Nerves", does: { pressure: -1, emptying: -1 }, why: "Sympathetic nerves mostly inhibit: the proximal stomach relaxes and emptying slows down." },
  stress: { label: "Stress or pain", group: "Nerves", does: { emptying: -1 }, why: "Stress and painful stimuli slow emptying, wherever they come from." },
  gastrin: { label: "Gastrin", group: "Hormones", does: { pressure: -1, waves: 1, acid: 1 }, why: "Gastrin lowers the pressure of the stomach, strengthens the antral waves and drives acid." },
  cck: { label: "CCK", group: "Hormones", does: { pressure: -1, waves: 1, emptying: -1, acid: -1 }, why: "CCK is the trap: the antrum works harder, yet the stomach empties more slowly." },
  secretin: { label: "Secretin", group: "Hormones", does: { pressure: -1, waves: -1, emptying: -1, acid: -1 }, why: "Secretin says that acid has reached the duodenum. Everything slows down." },
  somatostatin: { label: "Somatostatin", group: "Hormones", does: { pressure: -1, waves: -1, emptying: -1, acid: -1 }, why: "Somatostatin is the general brake: pressure, waves, emptying and acid all fall." },
  vip: { label: "VIP", group: "Hormones", does: { pressure: -1, waves: -1 }, why: "VIP relaxes the wall. The inhibitory fibres of the vagus use it to relax the proximal stomach." },
  gip: { label: "GIP", group: "Hormones", does: { pressure: -1, waves: -1 }, why: "GIP lowers the pressure and weakens the antral waves." },
  motilin: { label: "Motilin", group: "Hormones", does: { pressure: 1, emptying: 1 }, why: "Motilin is the hormone that raises the pressure and speeds emptying." },
  ghrelin: { label: "Ghrelin", group: "Hormones", does: { emptying: 1, acid: 1 }, why: "Ghrelin, the hunger hormone made by the stomach, stimulates acid and emptying." },
};
export const VARIABLES: Record<Variable, string> = { pressure: "Pressure", waves: "Antral waves", emptying: "Emptying", acid: "Acid" };

/** Half-emptying time in minutes. The course gives 20 to 30 for liquids. */
export const HALF: Record<Meal, number> = { water: 25, solid: 120, fat: 180 };
export const MEALS: Record<Meal, string> = { water: "Water", solid: "Solid meal", fat: "Fatty meal" };

/** Share of the meal still in the stomach. Liquids follow an exponential curve.
    For solids and fats the course gives only the half time, so a straight line is drawn. */
export const left = (meal: Meal, minutes: number) =>
  meal === "water" ? Math.pow(0.5, minutes / HALF.water) : Math.max(0, 1 - (0.5 * minutes) / HALF[meal]);

export type Drive = {
  /** Slow waves run and time passes. */
  on: boolean;
  meal: Meal | null;
  /** Between meals: which part of the cleaning cycle. */
  phase: Phase;
  signals: Signal[];
  /** A large piece that cannot be digested. */
  stone?: boolean;
  /** Only slow waves, no action potentials on top. */
  silent?: boolean;
  /** Stop when the wave is here (0 fundus, 1 pylorus), to look at the pylorus. */
  holdAt?: number;
  /** Minutes shown per second. */
  pace?: number;
};
export const REST: Drive = { on: false, meal: null, phase: "I", signals: [] };

/** Adds up what is acting now. Always between -1 and 1. */
export function total(signals: Signal[], variable: Variable) {
  const sum = signals.reduce((value, signal) => value + (EFFECTS[signal].does[variable] ?? 0), 0);
  return Math.max(-1, Math.min(1, sum));
}

export type Body = {
  /** Seconds of the picture and minutes of the meal. */
  time: number; minutes: number;
  /** Share of the meal still inside. */
  food: number;
  /** Contraction rings on their way: place along the stomach and strength. */
  waves: { at: number; power: number }[];
  /** Width of the proximal stomach, 1 at rest. */
  width: number;
  /** Opening of the pylorus, 0 closed to 1 open. */
  gate: number;
  /** Beats of the pacemaker, with or without action potentials on their peak. */
  beats: { at: number; spikes: number }[];
  stone: number | null;
  /** Changes with every new meal. */
  serving: number;
};
export const newBody = (): Body => ({ time: 0, minutes: 0, food: 0, waves: [], width: 1, gate: 0.45, beats: [], stone: null, serving: 0 });

/** Seconds between two slow waves in the picture. Faster than in the body, so the student does not wait. */
export const BEAT = 3.2;
const TRAVEL = 4.6;
const START = 0.42;

export function powerOf(drive: Drive, beat: number) {
  if (drive.silent) return 0;
  const waves = total(drive.signals, "waves");
  if (drive.meal) return waves > 0 ? 1 : waves < 0 ? 0.22 : 0.62;
  if (drive.phase === "I") return 0;
  if (drive.phase === "II") return [0, 0.45, 0, 0, 0.7, 0, 0.3][beat % 7];
  return 1;
}

/** Moves the stomach forward by a moment. */
export function step(body: Body, drive: Drive, dt: number) {
  const soft = (from: number, to: number, speed: number) => from + (to - from) * (1 - Math.exp(-dt * speed));
  const pressure = total(drive.signals, "pressure");
  body.width = soft(body.width, 1 + (drive.meal ? 0.03 + 0.13 * body.food : 0) - pressure * 0.09, 2.2);
  const lead = Math.max(0, ...body.waves.map((wave) => wave.at));
  const rest = drive.meal ? 0.8 : drive.phase === "I" ? 0.45 : drive.phase === "II" ? 0 : 1;
  // A wave close to the pylorus shuts it. In phase III it stays open.
  body.gate = soft(body.gate, drive.meal && lead > 0.76 ? 0 : rest, 6);
  if (!drive.on) return;

  const held = drive.holdAt !== undefined && lead >= drive.holdAt;
  if (held) return;
  const before = Math.floor(body.time / BEAT);
  body.time += dt;
  const beat = Math.floor(body.time / BEAT);
  if (beat > before) {
    const power = powerOf(drive, beat);
    body.beats = [...body.beats.slice(-40), { at: beat * BEAT, spikes: power }];
    if (power > 0) body.waves.push({ at: START, power });
  }
  body.waves.forEach((wave) => { wave.at += (dt / TRAVEL) * (1.04 - START); });
  body.waves = body.waves.filter((wave) => wave.at < 1.04);

  if (drive.meal) {
    const emptying = total(drive.signals, "emptying");
    body.minutes += dt * (drive.pace ?? 5) * (emptying > 0 ? 2 : emptying < 0 ? 0.4 : 1);
    body.food = left(drive.meal, body.minutes);
  }
}

/** A fresh meal, or an emptied stomach. */
export function serve(body: Body, meal: Meal | null) {
  body.minutes = 0;
  body.food = meal ? 1 : 0;
  body.stone = null;
  body.serving++;
}

/** The acid circuit in the wall. `acid` goes from 0 to 1. */
export type Circuit = { nerve: number; gastrin: number; histamine: number; brake: number; duodenum: number; push: number; acid: number };
export const newCircuit = (): Circuit => ({ nerve: 0, gastrin: 0, histamine: 0, brake: 0, duodenum: 0, push: 0, acid: 0.06 });
export function stepCircuit(now: Circuit, wall: { smell?: boolean; food?: boolean; duodenum?: boolean; cut?: boolean; noHistamine?: boolean; noBrake?: boolean }, dt: number): Circuit {
  const soft = (from: number, to: number, speed: number) => from + (to - from) * (1 - Math.exp(-dt * speed));
  const nerve = soft(now.nerve, (wall.smell || wall.food) && !wall.cut ? 1 : 0, 3);
  const brake = soft(now.brake, wall.noBrake ? 0 : Math.max(0, Math.min(1, (now.acid - 0.58) / 0.2)), 0.7);
  const gastrin = soft(now.gastrin, Math.min(1, nerve * 0.45 + (wall.food ? 0.75 : 0)) * (1 - 0.85 * brake), 1.6);
  const histamine = soft(now.histamine, wall.food && !wall.noHistamine ? 1 : 0, 1.6);
  const duodenum = soft(now.duodenum, wall.duodenum ? 1 : 0, 1.6);
  const push = (nerve * 0.3 + gastrin * 0.42 + histamine * 0.28) * (1 - 0.75 * duodenum);
  return { nerve, brake, gastrin, histamine, duodenum, push, acid: soft(now.acid, 0.06 + 0.94 * push, 0.75) };
}
