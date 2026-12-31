/** The rules of the general principles: movement, rhythm, nerves, messengers, defence. Numbers come from the course
    "General principles of digestive physiology". Speeds on the screen are shortened. */

export type Act = "rest" | "meal" | "juices" | "fundus" | "colon" | "brake";
export type Place = "oesophagus" | "stomach" | "duodenum" | "ileum";
export type Nerve = "vagus" | "sympathetic" | "stretch";
export type Way = "endocrine" | "paracrine" | "neurocrine";
export type Mail = "gastrin" | "cck" | "secretin" | "gip" | "motilin" | "somatostatin" | "histamine" | "vip" | "substance" | "neurotensin";
export type Drive = {
  /** Opened for a moment by a name in the text. */
  warm?: boolean;
  /** The body. */ act: Act;
  /** Extrinsic nerves cut: body, wall and rhythm. */ cut: boolean;
  /** The wall. */ food: boolean; long: boolean;
  /** The rhythm. */ place: Place; nerves: Nerve[];
  /** Messengers. */ mail: Mail[];
  /** Defence. */ mucus: boolean; tight: boolean; mcell: boolean; paneth: boolean;
  paused?: boolean;
};
export const REST: Drive = { act: "rest", cut: false, food: false, long: false, place: "stomach", nerves: [], mail: [], mucus: true, tight: true, mcell: true, paneth: true };

export const ACTS: Record<Exclude<Act, "rest">, { label: string; why: string }> = {
  meal: { label: "Follow a meal", why: "Mouth, oesophagus, stomach, small intestine, colon. Each place has its job." },
  juices: { label: "Pour the juices", why: "Saliva, gastric juice, bile, pancreatic juice, intestinal juice." },
  fundus: { label: "Vagovagal reflex", why: "The stomach is stretched. The message goes up and down the vagus. The fundus relaxes." },
  colon: { label: "Gastrocolic reflex", why: "The stomach is stretched, and the colon moves." },
  brake: { label: "Enterogastric reflex", why: "Acid or fat in the duodenum: the stomach slows down." },
};
export const PLACES: Record<Place, { label: string; every: number; count: string }> = {
  oesophagus: { label: "Oesophagus", every: 0, count: "no slow waves" }, stomach: { label: "Stomach", every: 20, count: "3 a minute" },
  duodenum: { label: "Duodenum", every: 5, count: "12 a minute" }, ileum: { label: "Ileum", every: 7.5, count: "6 to 9 a minute" },
};
export const NERVES: Record<Nerve, { label: string; push: number; why: string }> = {
  stretch: { label: "Stretch of the wall", push: 10, why: "Food stretches the wall. The membrane comes closer to the threshold." },
  vagus: { label: "Parasympathetic", push: 12, why: "It brings the membrane closer to the threshold." },
  sympathetic: { label: "Sympathetic", push: -11, why: "It takes the membrane away from the threshold." },
};
export const MAILS: Record<Mail, { label: string; ways: Way[]; why: string }> = {
  gastrin: { label: "Gastrin", ways: ["endocrine", "neurocrine"], why: "G cells, antrum and duodenum." },
  cck: { label: "CCK", ways: ["endocrine", "neurocrine"], why: "I cells, duodenum and jejunum." },
  secretin: { label: "Secretin", ways: ["endocrine"], why: "S cells, duodenum and jejunum." },
  gip: { label: "GIP", ways: ["endocrine"], why: "K cells, duodenum and jejunum." },
  motilin: { label: "Motilin", ways: ["endocrine"], why: "M cells, stomach and intestine." },
  somatostatin: { label: "Somatostatin", ways: ["endocrine", "paracrine", "neurocrine"], why: "D cells: antrum, intestine, pancreas. All three ways." },
  neurotensin: { label: "Neurotensin", ways: ["endocrine", "paracrine"], why: "N cells, ileum." },
  histamine: { label: "Histamine", ways: ["paracrine"], why: "ECL cells, gastric fundus. Only the neighbour." },
  vip: { label: "VIP", ways: ["neurocrine"], why: "Neurons of the enteric nervous system." },
  substance: { label: "Substance P", ways: ["neurocrine"], why: "Neurons of the enteric nervous system." },
};
const go = (now: number, to: number, speed: number) => now + (to - now) * Math.min(1, speed);
export type Body = { clock: number; road: number; laps: number; effect: number; spark: number };
export const newBody = (): Body => ({ clock: 0, road: 0, laps: 0, effect: 0, spark: 0 });

/** The wall: k runs along the reflex, squeeze and juice are the answers. */
export type Wall = { clock: number; run: number; squeeze: number; juice: number; alone: number };
export const newWall = (): Wall => ({ clock: 0, run: 0, squeeze: 0, juice: 0, alone: 0 });
export function stepWall(now: Wall, drive: Drive, dt: number): Wall {
  const far = drive.long && !drive.cut, on = (drive.food && !drive.long) || (drive.long && far && drive.food), run = on || (drive.food && drive.long && drive.cut) ? now.run + dt * (drive.long ? .22 : .42) : 0;
  const answer = on && run > .9 ? .55 + .45 * Math.sin((run - .9) * 9) : 0;
  return { clock: now.clock + dt, run, squeeze: go(now.squeeze, answer, dt * 5), juice: go(now.juice, on && run > .9 ? 1 : 0, dt * 2), alone: drive.food && !drive.long && drive.cut && run > 1.3 ? now.alone + dt : 0 };
}

export type Rhythm = { time: number; push: number; force: number };
export const newRhythm = (): Rhythm => ({ time: 0, push: 0, force: 0 });
export const REST_MV = -62, THRESHOLD = -40;
export const pushOf = (drive: Drive) => drive.nerves.reduce((sum, id) => sum + (drive.cut && id !== "stretch" ? 0 : NERVES[id].push), 0);
/** The potential without its spikes, and does a spike burst ride on it? */
export const wave = (drive: Drive, push: number, t: number) => {
  const { every } = PLACES[drive.place];
  if (!every) { const at = ((t % 10) + 10) % 10, shot = drive.nerves.includes("vagus") && !drive.cut && at < 1.8; return { mv: shot ? -39 : REST_MV + 4, s: at / 1.8, burst: shot }; }
  const s = ((t / every) % 1 + 1) % 1, mv = REST_MV + 14 * Math.sin(s * Math.PI) ** 1.4 + push; return { mv, s, burst: mv > THRESHOLD };
};
export function stepRhythm(now: Rhythm, drive: Drive, dt: number): Rhythm {
  const push = go(now.push, pushOf(drive), dt * 1.6), time = now.time + dt * 4.3; return { time, push, force: go(now.force, wave(drive, push, time).burst ? 1 : 0, dt * 3) };
}

export type Post = { clock: number; endocrine: number; paracrine: number; neurocrine: number };
export const newPost = (): Post => ({ clock: 0, endocrine: 0, paracrine: 0, neurocrine: 0 });
export function stepPost(now: Post, drive: Drive, dt: number): Post {
  const has = (way: Way) => drive.mail.some((id) => MAILS[id].ways.includes(way)) ? 1 : 0;
  return { clock: now.clock + dt, endocrine: go(now.endocrine, has("endocrine"), dt * 1.4), paracrine: go(now.paracrine, has("paracrine"), dt * 1.4), neurocrine: go(now.neurocrine, has("neurocrine"), dt * 1.4) };
}

export type Guard = { clock: number; iga: number; touch: number; breach: number };
export const newGuard = (): Guard => ({ clock: 0, iga: .1, touch: 0, breach: 0 });
export function stepGuard(now: Guard, drive: Drive, dt: number): Guard {
  return { clock: now.clock + dt, iga: go(now.iga, drive.mcell ? 1 : .08, dt * .5), touch: go(now.touch, drive.mucus ? .08 : 1, dt), breach: go(now.breach, drive.tight ? 0 : drive.mucus ? .35 : 1, dt * .8) };
}
