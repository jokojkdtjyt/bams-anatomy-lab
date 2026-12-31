/** The rules of the intestinal phase: small intestine, colon, rectum. Numbers come from the course
    "Intestinal phase - small intestine and colon". Speeds on the screen are shortened. */

export type Act = "rest" | "mix" | "push" | "clean" | "haustra" | "mass" | "door";
export type Place = "duodenum" | "jejunum" | "ileum" | "colon";
export type Move = "mix" | "push" | "one" | "two" | "three";
export type Nerve = "vagus" | "sympathetic" | "cck" | "motilin" | "secretin" | "pyy";
export type Mod = "secretin" | "vip" | "vagus" | "somatostatin" | "sympathetic";
export type Hold = "rest" | "stretch" | "wait" | "go";
export type Drive = {
  /** Opened for a moment by a name in the text. */
  warm?: boolean;
  /** The 3D gut. */ act: Act; caecum: boolean; stomach: boolean;
  /** The wall. */ place: Place; move: Move; nerves: Nerve[];
  /** The crypt. */ chyme: boolean; cftr: boolean; villi: boolean; mods: Mod[];
  /** GLP-1. */ sugar: boolean; dpp: boolean;
  /** The rectum. */ hold: Hold; cough: boolean;
  paused?: boolean;
};
export const REST: Drive = { act: "rest", caecum: false, stomach: false, place: "duodenum", move: "mix", nerves: [], chyme: true, cftr: true, villi: true, mods: [], sugar: false, dpp: true, hold: "rest", cough: false };

export const ACTS: Record<Exclude<Act, "rest">, { label: string; why: string }> = {
  mix: { label: "Segmentation", why: "Rings cut the gut into short pieces, then new rings appear in the middle. The chyme is kneaded, it hardly moves forward." },
  push: { label: "Peristalsis", why: "A ring runs and pushes the chyme in front of it, away from the mouth." },
  clean: { label: "Migrating complex", why: "Between meals, one strong wave sweeps the small intestine from end to end." },
  door: { label: "Ileocaecal door", why: "Chyme waits at the end of the ileum and passes a little at a time." },
  haustra: { label: "Haustral mixing", why: "Slow rings knead the content of the colon, about one every 30 minutes." },
  mass: { label: "Mass movement", why: "3 to 4 times a day, a strong wave runs from the transverse colon to the rectum." },
};
/** Seconds between two slow waves, and the length of the window on the screen, in seconds. */
export const RHYTHM: Record<Place, { every: number; window: number; label: string; count: string }> = {
  duodenum: { every: 5, window: 60, label: "Duodenum", count: "12 a minute" },
  jejunum: { every: 60 / 10.5, window: 60, label: "Jejunum", count: "10 to 11 a minute" },
  ileum: { every: 60 / 9, window: 60, label: "End of the ileum", count: "9 a minute" },
  colon: { every: 1800, window: 10800, label: "Colon", count: "1 every 30 minutes" },
};
export const NERVES: Record<Nerve, { label: string; up: boolean; why: string }> = {
  vagus: { label: "Vagus nerve", up: true, why: "The parasympathetic nerve stimulates motility." },
  cck: { label: "CCK", up: true, why: "CCK stimulates, like gastrin, serotonin and substance P." },
  motilin: { label: "Motilin", up: true, why: "Motilin stimulates, and starts the migrating complex." },
  sympathetic: { label: "Sympathetic nerves", up: false, why: "They inhibit motility." },
  secretin: { label: "Secretin", up: false, why: "Secretin inhibits, like VIP, glucagon and somatostatin." },
  pyy: { label: "Peptide YY", up: false, why: "Peptide YY is the ileal brake." },
};
export const MODS: Record<Mod, { label: string; up: boolean; why: string }> = {
  secretin: { label: "Secretin", up: true, why: "The key hormone of intestinal secretion." },
  vip: { label: "VIP", up: true, why: "VIP stimulates the secretion of water and electrolytes." },
  vagus: { label: "Vagus nerve", up: true, why: "The parasympathetic nerve stimulates secretion." },
  somatostatin: { label: "Somatostatin", up: false, why: "Somatostatin inhibits secretion." },
  sympathetic: { label: "Sympathetic nerves", up: false, why: "They inhibit secretion." },
};
export const tone = (list: { up: boolean }[]) => { const sum = list.reduce((all, item) => all + (item.up ? 1 : -1), 0); return sum > 0 ? 1.3 : sum < 0 ? .3 : 1; };

const go = (now: number, to: number, speed: number) => now + (to - now) * Math.min(1, speed);
export type Gut = { clock: number; ring: number; gate: number; swept: number; passes: number; mass: number };
export const newGut = (): Gut => ({ clock: 0, ring: 0, gate: .5, swept: 0, passes: 0, mass: 0 });

/** Does this slow wave carry action potentials? */
export const fires = (drive: Drive, beat: number) => {
  const force = tone(drive.nerves.map((id) => NERVES[id]));
  if (drive.move === "one") return false;
  if (drive.move === "two") return (beat * 7 + 3) % 5 === 0 || (force > 1 && beat % 3 === 0);
  if (drive.move === "three") return true;
  return force >= 1 || beat % 3 === 0;
};
export type Wall = { time: number; force: number; dots: { x: number; y: number; k: number }[]; out: number; was: Move };
export const newWall = (): Wall => ({ time: 0, force: 0, out: 0, was: "mix", dots: Array.from({ length: 84 }, (_, i) => { const x = 36 + ((i * .7549) % 1) * 708; return { x, y: ((i * .5698) % 1) * 1.8 - .9, k: x < 390 ? 0 : 1 }; }) });
/** Half width of the lumen at x. */
export const lumen = (now: Wall, drive: Drive, x: number) => {
  const { every } = RHYTHM[drive.place], beat = now.time / every, b = Math.floor(beat), s = beat - b, fire = fires(drive, b), wide = 58;
  if (drive.move === "push" || drive.move === "three") {
    // One ring for every wave: it runs along the picture.
    if (!fire && drive.move === "push") return wide;
    const at = -40 + s * 860, d = x - at; return wide - now.force * 47 * Math.exp(-(d * d) / 1500) + (d > 0 ? 9 * now.force * Math.exp(-(((d - 80) / 60) ** 2)) : 0);
  }
  if (!fire) return wide;
  const side = b % 2 ? .5 : 0, u = x / 122 + side, ring = Math.pow(Math.max(0, Math.cos(Math.PI * (u - Math.round(u)))), 14);
  return wide - now.force * 46 * ring * Math.sin(Math.PI * s) ** .8 + 5 * now.force * (1 - ring) * Math.sin(Math.PI * s);
};
export function stepWall(now: Wall, drive: Drive, dt: number): Wall {
  const { window: w } = RHYTHM[drive.place], next: Wall = { ...now, time: now.time + dt * (w / 14) };
  next.force = go(now.force, Math.min(1, .82 * tone(drive.nerves.map((id) => NERVES[id]))), dt * 2);
  if (drive.move !== now.was) { next.was = drive.move; now = { ...now, dots: newWall().dots }; }
  const ring = drive.move === "push" || drive.move === "three", every = RHYTHM[drive.place].every, beat = next.time / every, s = beat - Math.floor(beat), on = fires(drive, Math.floor(beat)), at = -40 + s * 860;
  next.dots = now.dots.map((dot, i) => {
    let { x, k } = dot;
    const slope = (lumen(next, drive, x + 9) - lumen(next, drive, x - 9)) / 18;
    x += slope * 62 * dt;
    if (!ring && on) x += Math.sin(next.time * 3.1 / every + i * 2.4) * 26 * dt * next.force;
    if (ring && on && x > at - 26 && x < at + 74) x = Math.max(x, at + 26 + ((i * .7549) % 1) * 46);
    if (x > 890 && drive.move !== "three") x = 36 + ((i * .7549) % 1) * 708;
    else if (x > 752) { x = drive.move === "three" ? 900 : 28 + (i * 53) % 260; next.out++; k = 0; }
    return { x: Math.max(26, x), y: dot.y, k };
  });
  return next;
}

export type Crypt = { clock: number; salt: number; water: number; back: number; fluid: number; mucus: number };
export const newCrypt = (): Crypt => ({ clock: 0, salt: .5, water: .5, back: .4, fluid: .1, mucus: .5 });
export function stepCrypt(now: Crypt, drive: Drive, dt: number): Crypt {
  const call = Math.min(1, (drive.chyme ? .72 : .2) * tone(drive.mods.map((id) => MODS[id])));
  const salt = go(now.salt, drive.cftr ? call : .04, dt * 1.3), water = go(now.water, salt, dt * 1.1), back = go(now.back, drive.villi ? water * .86 : .05, dt);
  return { clock: now.clock + dt, salt, water, back, fluid: go(now.fluid, Math.max(0, water - back), dt), mucus: go(now.mucus, .35 + .5 * call, dt) };
}

export type Incretin = { clock: number; glp: number; live: number; insulin: number; glucagon: number; stomach: number; hunger: number };
export const newIncretin = (): Incretin => ({ clock: 0, glp: 0, live: 0, insulin: .2, glucagon: .7, stomach: .8, hunger: .8 });
export function stepIncretin(now: Incretin, drive: Drive, dt: number): Incretin {
  const glp = go(now.glp, drive.sugar ? 1 : 0, dt * 1.2), live = go(now.live, glp * (drive.dpp ? .5 : 1), dt * 1.2);
  return { clock: now.clock + dt, glp, live, insulin: go(now.insulin, .15 + .85 * live, dt), glucagon: go(now.glucagon, .75 - .65 * live, dt), stomach: go(now.stomach, .85 - .65 * live, dt), hunger: go(now.hunger, .85 - .7 * live, dt) };
}

export type Door = { clock: number; fill: number; inner: number; outer: number; push: number; rectal: number; anal: number; urge: number; tip: number; left: number; since: number; was: Hold };
export const newDoor = (): Door => ({ clock: 0, fill: 0, inner: 0, outer: .35, push: 0, rectal: .15, anal: .62, urge: 0, tip: 0, left: 0, since: 0, was: "rest" });
export function stepDoor(now: Door, drive: Drive, dt: number): Door {
  const hold = drive.hold, since = hold === now.was ? now.since + dt : 0, cough = drive.cough ? 1 : 0;
  const full = hold === "rest" ? 0 : hold === "go" ? (since < 1.2 ? .8 : 0) : .8;
  const to = hold === "rest" ? [0, .35, 0, .14, .6, 0, 0] : hold === "stretch" ? [.62, .95, .55, .5, .78, 1, 1] : hold === "wait" ? [.05, .6, 0, .24, .66, .08, 0] : [1, 0, 1, .95, .12, .4, 1];
  const k = dt * 2;
  return { clock: now.clock + dt, since, was: hold, fill: go(now.fill, full, dt * (hold === "go" ? 1 : 1.6)), inner: go(now.inner, to[0], k), outer: go(now.outer, Math.min(1, to[1] + .6 * cough * (hold === "go" ? 0 : 1)), k), push: go(now.push, to[2], k),
    rectal: go(now.rectal, Math.min(1, to[3] + .34 * cough), k), anal: go(now.anal, Math.min(1, to[4] + (hold === "go" ? 0 : .36 * cough)), k), urge: go(now.urge, to[5], k), tip: go(now.tip, to[6], k), left: hold === "go" ? now.left + dt : 0 };
}
