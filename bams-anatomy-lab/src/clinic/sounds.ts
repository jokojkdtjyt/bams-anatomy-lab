/** The sounds of the chest, made by calculation. None of them is a recording of a patient.
 *  Every sound is written into a plain list of numbers, so the same list is heard and drawn. */

export const RATE = 22050;
export type LungSound = "vesicular" | "faint" | "silent" | "crackles" | "tubal" | "wheeze" | "rhonchi" | "rub" | "amphoric" | "pleuritic" | "wet";
export type Note = "resonant" | "dull" | "wood" | "tympanic" | "skodic";
export type HeartSound = "normal" | "as" | "mr" | "ms" | "ar" | "gallop" | "rub" | "asd";
export const BREATH = 4, IN = 1.5, OUT = 1.8; // Seconds: one breath, breathing in, breathing out.
export const BEAT = 1, S1 = .08, S2 = .41; // Seconds: a calm heart, 60 a minute.

/** The same random numbers every time. */
const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const make = (seconds: number) => new Float32Array(Math.round(seconds * RATE));

/** Noise kept between two pitches. */
function hiss(length: number, low: number, high: number, seed: number) {
  const roll = dice(seed), out = new Float32Array(length), mid = Math.sqrt(low * high), q = mid / (high - low), w = 2 * Math.PI * mid / RATE, a = Math.sin(w) / (2 * q), a0 = 1 + a;
  let xs = [0, 0, 0, 0], ys = [0, 0, 0, 0];
  for (let i = -400; i < length; i++) {
    const x = roll() * 2 - 1, y = (a * x - a * xs[1] + 2 * Math.cos(w) * ys[0] - (1 - a) * ys[1]) / a0; xs = [x, xs[0], y, xs[2]];
    const z = (a * y - a * xs[3] + 2 * Math.cos(w) * ys[2] - (1 - a) * ys[3]) / a0; ys = [y, ys[0], z, ys[2]]; xs[3] = xs[3];
    if (i >= 0) out[i] = z;
  }
  let sum = 0; for (const v of out) sum += v * v; const k = .25 / Math.sqrt(sum / length || 1); for (let i = 0; i < length; i++) out[i] *= k;
  return out;
}
const hill = (t: number, from: number, to: number, soft = .25) => { const x = (t - from) / (to - from); return x <= 0 || x >= 1 ? 0 : Math.min(1, x / soft, (1 - x) / soft) ** 1.4; };
const add = (out: Float32Array, noise: Float32Array, level: (t: number) => number) => { for (let i = 0; i < out.length; i++) out[i] += noise[i] * level(i / RATE); };
/** A short knock: one or more fading tones. */
function knock(out: Float32Array, at: number, tones: [number, number][], fade: number, loud: number, attack = .004) {
  const from = Math.round(at * RATE), n = Math.min(out.length - from, Math.round(fade * 7 * RATE));
  for (let i = 0; i < n; i++) { const t = i / RATE; let v = 0; for (const [hz, k] of tones) v += k * Math.sin(2 * Math.PI * hz * t); if (from + i >= 0) out[from + i] += v * loud * Math.min(1, t / attack) * Math.exp(-t / fade); }
}

export function lungs(kind: LungSound): Float32Array {
  const out = make(BREATH), n = out.length, roll = dice(77), early = (t: number) => hill(t, 0, IN, .4) + .45 * hill(t, IN + .05, IN + .85, .35);
  const soft = (k: number) => add(out, hiss(n, 140, 520, 3), (t) => k * early(t));
  if (kind === "vesicular") soft(.75);
  if (kind === "faint") soft(.2);
  if (kind === "silent") soft(.015);
  if (kind === "crackles") { soft(.32); for (let k = 0; k < 42; k++) { const at = IN * (.55 + .44 * Math.sqrt(k / 42)) + (roll() - .5) * .012; knock(out, at, [[620 + roll() * 260, 1], [1240, .5]], .0022, .5, .0006); } }
  if (kind === "tubal") { add(out, hiss(n, 480, 900, 5), (t) => .8 * hill(t, .05, IN, .18) + .5 * hill(t, IN + .12, IN + 1.3, .18)); add(out, hiss(n, 250, 420, 6), (t) => .4 * hill(t, .05, IN, .18)); }
  if (kind === "pleuritic") add(out, hiss(n, 620, 980, 8), (t) => .32 * hill(t, IN + .1, IN + 1.4, .3) + .04 * hill(t, 0, IN));
  if (kind === "amphoric") { add(out, hiss(n, 330, 350, 9), (t) => .34 * hill(t, IN + .1, IN + OUT, .3) + .08 * hill(t, .2, IN)); add(out, hiss(n, 1180, 1215, 10), (t) => .16 * hill(t, IN + .1, IN + OUT, .3)); }
  if (kind === "wheeze") {
    soft(.28); const voices: [number, number, number, number][] = [[412, IN + .05, IN + 2.2, .2], [556, IN + .25, IN + 2.1, .13], [688, IN + .5, IN + 1.8, .09], [470, .5, IN - .1, .07]];
    for (const [hz, a, b, k] of voices) { let turn = 0; for (let i = 0; i < n; i++) { const t = i / RATE; turn += 2 * Math.PI * hz * (1 - .05 * (t - a) + .006 * Math.sin(2 * Math.PI * 4.3 * t)) / RATE; out[i] += k * hill(t, a, b, .2) * (Math.sin(turn) + .3 * Math.sin(2 * turn)); } }
  }
  if (kind === "rhonchi") { soft(.3); let turn = 0; for (let i = 0; i < n; i++) { const t = i / RATE; turn += 2 * Math.PI * (118 + 9 * Math.sin(2 * Math.PI * 2.1 * t)) / RATE; let v = 0; for (let h = 1; h < 7; h++) v += Math.sin(h * turn) / h; out[i] += v * .2 * (.55 * hill(t, .2, IN, .25) + hill(t, IN + .1, IN + 1.7, .2)) * (.7 + .3 * Math.sin(2 * Math.PI * 17 * t)); } }
  if (kind === "rub") { soft(.4); const creak = hiss(n, 180, 620, 12); let grip = 0, next = 0; for (let i = 0; i < n; i++) { const t = i / RATE, on = hill(t, .25, IN - .05, .2) + hill(t, IN + .2, IN + 1.3, .2); if (i >= next) { grip = 1; next = i + RATE * (.028 + roll() * .03); } grip *= .9985; out[i] += creak[i] * on * grip * 1.15; } }
  if (kind === "wet") { soft(.35); for (let k = 0; k < 30; k++) { const late = k > 18, at = late ? IN + .15 + roll() * 1.2 : .15 + roll() * (IN - .25), hz = 190 + roll() * 240; knock(out, at, [[hz, 1], [hz * 1.9, .35]], .006 + roll() * .007, (late ? .22 : .42) * (.6 + roll() * .6), .0015); } }
  return out;
}

/** What the finger hears when it taps. */
export function tap(kind: Note): Float32Array {
  const out = make(.9);
  if (kind === "resonant") { knock(out, 0, [[128, 1], [196, .55], [262, .3]], .062, .6); }
  if (kind === "dull") { knock(out, 0, [[205, 1], [330, .5]], .021, .55); }
  if (kind === "wood") { knock(out, 0, [[262, 1], [455, .6]], .0095, .6, .001); }
  if (kind === "tympanic") { knock(out, 0, [[172, 1], [344, .5], [518, .26]], .135, .55); }
  if (kind === "skodic") { knock(out, 0, [[214, 1], [428, .45], [642, .2]], .1, .55); }
  const click = hiss(out.length, 700, 2400, 21); add(out, click, (t) => .35 * Math.exp(-t / .004));
  return out;
}

/** One heartbeat. `near` tells how loud the extra sound is at this place, from 0 to 1. */
export function heart(kind: HeartSound, near: number, one = 1, two = 1): Float32Array {
  const out = make(BEAT), n = out.length, long = S2 - S1;
  const first = (k: number) => knock(out, S1, [[58, 1], [92, .7], [138, .3]], .026, .62 * k, .006), second = (at: number, k: number) => knock(out, at, [[84, 1], [126, .7], [190, .35]], .017, .52 * k, .003);
  const s1 = kind === "ms" ? 1.65 : kind === "mr" ? .45 : 1, s2 = kind === "as" ? .4 : 1;
  first(s1 * one); second(S2, s2 * two);
  if (kind === "as") { const rough = hiss(n, 130, 330, 31); for (let i = 0; i < n; i++) { const t = i / RATE, x = (t - S1 - .045) / (long - .075); if (x > 0 && x < 1) out[i] += rough[i] * near * 1.7 * Math.sin(Math.PI * x) ** 1.3 * (.72 + .28 * Math.sin(2 * Math.PI * 43 * t)); } }
  if (kind === "mr") add(out, hiss(n, 330, 700, 32), (t) => near * .95 * hill(t, S1 + .005, S2 + .03, .1));
  if (kind === "ar") add(out, hiss(n, 420, 820, 33), (t) => t < S2 + .01 ? 0 : near * .72 * Math.min(1, (t - S2 - .01) / .02) * Math.max(0, 1 - (t - S2) / .46) ** 1.3);
  if (kind === "ms") { knock(out, S2 + .085, [[180, 1], [310, .7]], .009, .42 * near, .001); add(out, hiss(n, 48, 125, 34), (t) => near * (1.35 * hill(t, S2 + .13, BEAT - .02, .3) * (t > .82 ? 1.5 : .85) + (t < S1 ? 1.6 : 0))); }
  if (kind === "gallop") knock(out, S2 + .15, [[42, 1], [66, .8], [98, .35]], .034, .62 * near, .012);
  if (kind === "asd") { knock(out, S2 + .075, [[88, 1], [134, .7], [196, .3]], .017, .5 * near, .003); const flow = hiss(n, 130, 280, 35); add(out, flow, (t) => near * .4 * hill(t, S1 + .05, S2 - .04, .5)); }
  if (kind === "rub") { const scratch = hiss(n, 200, 900, 36); add(out, scratch, (t) => near * (1.1 * hill(t, S1 + .03, S2 - .03, .3) + .8 * hill(t, S2 + .08, S2 + .24, .4) + .6 * hill(t, .88, .995, .4)) * (.35 + .65 * Math.abs(Math.sin(2 * Math.PI * 16 * t)) ** 2)); }
  return out;
}

/** Highest point in each slice, to draw the sound. */
export function outline(data: Float32Array, slices: number) {
  const step = data.length / slices; return Array.from({ length: slices }, (_, k) => { let high = 0; for (let i = Math.floor(k * step); i < (k + 1) * step; i++) high = Math.max(high, Math.abs(data[i])); return high; });
}

let ctx: AudioContext | null = null, now: { node: AudioBufferSourceNode; gain: GainNode; from: number; length: number } | null = null;
const context = () => { ctx ??= new AudioContext(); void ctx.resume(); return ctx; };
export function play(data: Float32Array, loop: boolean, loud = 1) {
  if (loop) stop();
  try {
    const at = context(), buffer = at.createBuffer(1, data.length, RATE); buffer.copyToChannel(data as Float32Array<ArrayBuffer>, 0);
    const node = at.createBufferSource(), gain = at.createGain(); node.buffer = buffer; node.loop = loop; gain.gain.setValueAtTime(0, at.currentTime); gain.gain.linearRampToValueAtTime(loud, at.currentTime + (loop ? .06 : .001));
    node.connect(gain).connect(at.destination); node.start(); if (loop) now = { node, gain, from: at.currentTime, length: data.length / RATE };
  } catch { /* No sound on this device. The drawing still shows it. */ }
}
export function stop() { if (!now || !ctx) return; const old = now; now = null; old.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + .08); old.node.stop(ctx.currentTime + .1); }
/** Where we are in the loop, from 0 to 1. Works without sound too. */
export function phase(seconds: number) { return now && ctx && ctx.state === "running" ? ((ctx.currentTime - now.from) / now.length) % 1 : (performance.now() / 1000 / seconds) % 1; }
