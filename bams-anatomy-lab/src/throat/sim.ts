/** The rules of the living throat. Times and pressures come from the bucco-oesophageal course.
    Swallowing runs in true seconds. Sizes of the movements are only for the picture. */

export type Fault = "nose" | "airway" | "uos" | "nanc" | "weak";
export type Bite = "open" | "close" | "crush" | "glide";
export type Stage = "jaw" | "throat" | "tube";
export type Drive = {
  act: "rest" | "chew" | "swallow";
  stage: Stage;
  /** A closer look at a part that the wide view hides or makes tiny. */
  close?: "gate" | "floor";
  /** Shows only one moment of the chewing cycle. */
  bite?: Bite;
  faults: Fault[];
  /** 1 is true speed. */
  pace: number;
  /** Stops the swallow at this second, for a closer look. */
  holdAt?: number;
};
export const REST: Drive = { act: "rest", stage: "throat", faults: [], pace: 1 };

/** Second 0 is the start of the pharyngeal stage. The oral stage comes before. */
export const FROM = -1.4, TO = 12.5;
const ramp = (t: number, a: number, b: number) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const pulse = (t: number, up: number, top: number, down: number, end: number) => ramp(t, up, top) * (1 - ramp(t, down, end));

export type Road = "food" | "nose" | "airway";
export type Moment = {
  tongue: number; palate: number; larynx: number; uos: number; los: number;
  /** Where the bolus is: 0 to 1 mouth and pharynx, 1 to 2 oesophagus, beyond 2 stomach. */
  at: number; road: Road; stuck: boolean;
  /** The ring of contraction behind the bolus. */
  wave: number; breathing: boolean;
};

/** Everything that is true at one second of a swallow. */
export function moment(t: number, faults: Fault[]): Moment {
  const has = (fault: Fault) => faults.includes(fault);
  const palate = has("nose") ? 0 : pulse(t, -.2, .1, .9, 1.3);
  const larynx = has("airway") ? 0 : pulse(t, -.05, .25, 1, 1.5);
  const uos = has("uos") ? 0 : pulse(t, .3, .5, 1, 1.25);
  const los = has("nanc") ? 0 : pulse(t, 2.5, 3.1, 9, 9.6);
  const tongue = pulse(t, -1.1, -.2, .3, .9);
  let at = .1 + .34 * ramp(t, -1.1, 0) + .56 * Math.max(0, Math.min(1, t / .8));
  if (t > .8) at = 1 + Math.max(0, (t - .8) / 8.4);
  let road: Road = "food", stuck = false;
  if (has("nose") && t > .12) { road = "nose"; at = Math.min(1, (t - .12) / .9); }
  else if (has("airway") && t > .35) { road = "airway"; at = Math.min(1, (t - .35) / 1.6); }
  else if (has("uos") && at > .96) { at = .96; stuck = true; }
  else if (has("nanc") && at > 1.87) { at = 1.87; stuck = true; }
  if (at > 2) at = Math.min(2.35, 2 + (at - 2) * 2.4);
  const wave = road === "food" && !has("uos") && t > .9 ? 1 + (t - .9) / 8.4 - .055 : -1;
  return { tongue, palate, larynx, uos, los, at, road, stuck, wave: wave > 2.02 ? -1 : wave, breathing: t < -.1 || t > 1.2 };
}

/** What the student reads under the picture. */
export function stageOf(t: number, now: Moment): string {
  if (now.road === "nose") return "Food goes up into the nose";
  if (now.road === "airway") return "Food enters the airway";
  if (t < 0) return "Oral stage, voluntary";
  if (now.stuck) return now.at < 1 ? "Stuck above the upper sphincter" : "Stuck above the lower sphincter";
  if (t < 1) return "Pharyngeal stage, reflex";
  if (now.at < 2) return "Oesophageal stage, reflex";
  return "In the stomach";
}

/** Pressures in mmHg. The course gives the two sphincters at rest. The height of the wave is only drawn, not measured. */
export function pressure(place: "uos" | "body" | "los", t: number, faults: Fault[]) {
  const now = moment(Math.max(FROM, Math.min(TO, t)), faults);
  if (place === "uos") return 50 * (1 - .94 * now.uos);
  if (place === "los") return (faults.includes("weak") ? 5 : 30) * (1 - .88 * now.los);
  const gap = now.wave < 0 ? 9 : (now.wave - 1.5) / .06;
  return 2 + 34 * Math.exp(-gap * gap);
}

/** One chewing cycle, about one second. */
export const BITES: Record<Bite, number> = { open: .3, close: .52, crush: .66, glide: .86 };
export function chew(c: number) {
  const open = c < .32 ? ramp(c, 0, .32) : 1 - ramp(c, .36, .6);
  const glide = c > .72 ? Math.sin(((c - .72) / .28) * Math.PI * 2) : 0;
  return { open, glide, bite: (c < .34 ? "open" : c < .6 ? "close" : c < .72 ? "crush" : "glide") as Bite };
}

export type Body = { t: number; cycle: number; crushed: number; runs: number; reflux: number };
export const newBody = (): Body => ({ t: FROM, cycle: 0, crushed: 0, runs: 0, reflux: 0 });
export function step(body: Body, drive: Drive, dt: number) {
  body.reflux = drive.act === "rest" && drive.faults.includes("weak") ? body.reflux + dt : 0;
  if (drive.act === "chew") {
    if (drive.bite) { const to = BITES[drive.bite]; body.cycle += (to - (body.cycle % 1)) * Math.min(1, dt * 5) + (drive.bite === "glide" ? 0 : 0); body.crushed = Math.min(1, body.crushed + dt * .02); }
    else { body.cycle += dt * drive.pace; body.crushed = Math.min(1, body.crushed + dt * drive.pace / 14); }
  } else if (drive.act === "swallow") {
    if (drive.holdAt !== undefined && body.t >= drive.holdAt) { body.t = Math.max(drive.holdAt, body.t); return; }
    body.t += dt * drive.pace;
    if (body.t > TO) { body.t = FROM; body.runs++; }
  }
}

/* Saliva */
export type Signal = "parasympathetic" | "sympathetic" | "smell" | "chewing" | "nausea" | "sleep" | "dehydration" | "drug";
export const SIGNALS: Record<Signal, { label: string; way: 1 | -1; why: string }> = {
  parasympathetic: { label: "Parasympathetic", way: 1, why: "Acetylcholine drives the zymogen cells and widens the vessels: a lot of watery saliva." },
  sympathetic: { label: "Sympathetic", way: -1, why: "Noradrenaline drives the mucous cells and narrows the vessels: little saliva, and thick." },
  smell: { label: "Smell or sight of food", way: 1, why: "A conditioned reflex, learned by experience. It works through the parasympathetic nerves." },
  chewing: { label: "Taste and chewing", way: 1, why: "Receptors in the mouth inform the medulla, and the parasympathetic nerves answer." },
  nausea: { label: "Nausea", way: 1, why: "Nausea increases saliva through the parasympathetic nerves, not the sympathetic ones." },
  sleep: { label: "Sleep", way: -1, why: "Sleep inhibits the secretion of saliva." },
  dehydration: { label: "Dehydration", way: -1, why: "Without enough water the glands secrete less." },
  drug: { label: "Anticholinergic drug", way: -1, why: "It blocks acetylcholine, so the main command is lost. The mouth becomes dry." },
};
/** Flow from 0 to 1. The nerves are the only command: there is no hormone. */
export function flowOf(signals: Signal[]) {
  if (signals.includes("drug")) return .06;
  const sum = signals.reduce((value, id) => value + SIGNALS[id].way, 0);
  return Math.max(.08, Math.min(1, .4 + sum * (sum > 0 ? .42 : .26)));
}
/** Tonicity of the final saliva. The course gives 50 to 120 mOsm/L, more at high flow, always below plasma. */
export const osmolality = (flow: number) => 50 + Math.min(1, flow / .62) * 70 + Math.max(0, flow - .62) * 190;
