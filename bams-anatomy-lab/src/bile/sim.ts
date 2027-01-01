/** The rules of the living bile and pancreas. Directions come from the bilio-pancreatic course.
    The sizes of the effects are only for the picture. Time is shortened. */

export type Food = "acid" | "fat" | "peptides";
export type Signal = "vagus" | "secretin" | "cck" | "gastrin" | "salts" | "somatostatin" | "vip" | "sympathetic";
export type Stage = "meet" | "cycle";
export type Drive = {
  /** Opened for a moment by a name in the text. */
  warm?: boolean;
  /** The fat stays half digested, so that every part can be seen and asked. */
  mid?: boolean;
  stage: Stage; foods: Food[]; signals: Signal[];
  /** The end of the ileum no longer takes the bile salts back. */
  noIleum?: boolean;
  /** Fat and enzyme scenes. */
  salts: boolean; lipase: boolean; colipase: boolean;
  enterokinase: boolean; early: boolean; inhibitor: boolean;
  /** Paused: the picture jumps to the end of the change instead of moving. */
  paused?: boolean;
};
export const REST: Drive = { stage: "meet", foods: [], signals: [], salts: true, lipase: true, colipase: true, enterokinase: true, early: false, inhibitor: true };

export const FOODS: Record<Food, { label: string; why: string }> = {
  acid: { label: "Acid", why: "The S cells feel the acid and release secretin. The ductal cells answer with bicarbonate." },
  fat: { label: "Fats", why: "The I cells feel the fats and release CCK. The gallbladder squeezes, the sphincter relaxes, the acini send enzymes." },
  peptides: { label: "Peptides", why: "Peptides also make the I cells release CCK." },
};
export const SIGNALS: Record<Signal, { label: string; why: string }> = {
  vagus: { label: "Vagus nerve", why: "It works from the first smell of food. It helps the pancreas, squeezes the gallbladder and relaxes the sphincter." },
  secretin: { label: "Secretin", why: "Ductal cells: a large, watery juice rich in bicarbonate. Bile also becomes more watery and alkaline." },
  cck: { label: "CCK", why: "Acinar cells: a small juice rich in enzymes. The gallbladder contracts and the sphincter relaxes." },
  gastrin: { label: "Gastrin", why: "Like CCK, but weaker." },
  salts: { label: "Bile salts", why: "The strongest choleretic: when they come back to the liver, it makes more bile." },
  somatostatin: { label: "Somatostatin", why: "It inhibits the secretion of the pancreas. Glucagon does the same." },
  vip: { label: "VIP", why: "It inhibits the emptying of the gallbladder. The pancreatic polypeptide does the same." },
  sympathetic: { label: "Sympathetic", why: "It narrows the vessels of the pancreas. Less blood, less juice." },
};

const clamp = (x: number) => Math.max(0, Math.min(1, x));
/** What the glands should do, from 0 to 1. */
export function wanted(drive: Drive) {
  const has = (id: Signal) => drive.signals.includes(id);
  const secretin = has("secretin") || drive.foods.includes("acid") ? 1 : 0;
  const cck = has("cck") || drive.foods.includes("fat") || drive.foods.includes("peptides") ? 1 : 0;
  const brake = (has("somatostatin") ? .3 : 1) * (has("sympathetic") ? .55 : 1);
  return {
    secretin, cck,
    juice: clamp((.1 + .75 * secretin + .15 * (has("vagus") ? 1 : 0)) * brake),
    enzymes: clamp((.08 + .75 * cck + .22 * (has("gastrin") ? 1 : 0) + .24 * (has("vagus") ? 1 : 0)) * brake),
    squeeze: clamp(.9 * cck + .32 * (has("gastrin") ? 1 : 0) + .4 * (has("vagus") ? 1 : 0) - (has("vip") ? .85 : 0)),
    bile: clamp(.3 + (has("salts") ? .4 : 0) + .25 * secretin + (has("vagus") ? .12 : 0)),
  };
}
export type Body = ReturnType<typeof wanted> & { clock: number; gall: number; open: number; ph: number; pool: number };
export const newBody = (): Body => ({ ...wanted(REST), clock: 0, gall: .75, open: 0, ph: 7, pool: 1 });

export function step(body: Body, drive: Drive, dt: number) {
  const to = wanted(drive), soft = Math.min(1, dt * 1.4);
  body.clock += dt;
  // Hormones first, then the glands: this short delay is what the student sees.
  (["secretin", "cck"] as const).forEach((id) => { body[id] += (to[id] - body[id]) * Math.min(1, dt * 2.6); });
  (["juice", "enzymes", "squeeze", "bile"] as const).forEach((id) => { body[id] += (to[id] - body[id]) * soft; });
  body.open += ((body.squeeze > .2 ? 1 : 0) - body.open) * Math.min(1, dt * 2.4);
  body.gall = Math.max(.08, Math.min(1, body.gall + dt * (.05 * body.bile * (1 - body.open) - .2 * body.squeeze * body.open)));
  // Acid pulls the pH down, bicarbonate pushes it back up.
  const aim = drive.foods.includes("acid") ? 2.6 + 4.6 * clamp(body.juice / .8) : 7;
  body.ph += (aim - body.ph) * Math.min(1, dt * (aim < body.ph ? 2.2 : .8));
  body.pool += ((drive.noIleum ? .12 : 1) - body.pool) * Math.min(1, dt * (drive.noIleum ? .3 : .8));
}

/* One drop of fat */
export type Fat = { clock: number; split: number; done: number; rest: number };
export const newFat = (): Fat => ({ clock: 0, split: 0, done: 0, rest: 0 });
export function stepFat(fat: Fat, drive: Drive, dt: number): Fat {
  const split = fat.split + ((drive.salts ? 1 : 0) - fat.split) * Math.min(1, dt * 1.3);
  // Bile salts cover the drop and push lipase away. Colipase anchors it again.
  const grip = !drive.lipase ? 0 : drive.colipase ? .03 + .17 * split : .012;
  let done = Math.min(1, fat.done + dt * grip), rest = fat.rest;
  if (drive.mid) done = Math.min(done, .55);
  if (done >= 1) { rest += dt; if (rest > 4) { done = 0; rest = 0; } }
  return { clock: fat.clock + dt, split, done, rest };
}

/* The cascade of the enzymes */
export type Cascade = { clock: number; trypsin: number; others: number; inside: number };
export const newCascade = (): Cascade => ({ clock: 0, trypsin: 0, others: 0, inside: 0 });
export function stepCascade(now: Cascade, drive: Drive, dt: number): Cascade {
  // Trypsin makes more trypsin: slow at first, then very fast.
  const grow = drive.enterokinase ? .12 + 1.5 * now.trypsin * (1 - now.trypsin) : -.6 * now.trypsin;
  const trypsin = clamp(now.trypsin + dt * grow);
  const inside = clamp(now.inside + dt * (drive.early && !drive.inhibitor ? .1 + 1.1 * now.inside * (1 - now.inside) : -.8 * now.inside));
  return { clock: now.clock + dt, trypsin, others: clamp(now.others + dt * (trypsin > .35 ? .5 * trypsin : -.5)), inside };
}
