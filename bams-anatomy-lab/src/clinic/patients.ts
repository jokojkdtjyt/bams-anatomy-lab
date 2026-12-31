import type { Film, Seg } from "./chest";
import type { HeartSound, LungSound, Note } from "./sounds";

export type Side = "left" | "right";
export type Spot = { id: string; label: string; at: [number, number]; back?: boolean };

/* ---------- Lungs ---------- */
export type Tool = "look" | "feel" | "tap" | "listen";
export type LungCase = "normal" | "effusion" | "pneumothorax" | "pneumonia" | "asthma";
/** Where the hand, the finger or the stethoscope goes. Metres from the middle, height from the floor. */
export const LUNG_SPOTS: Spot[] = [
  { id: "f-r-top", label: "Under the right clavicle", at: [-.062, 1.372] }, { id: "f-l-top", label: "Under the left clavicle", at: [.062, 1.372] },
  { id: "f-r-mid", label: "Right front, in the middle", at: [-.074, 1.306] }, { id: "f-heart", label: "In front of the heart", at: [.038, 1.285] },
  { id: "f-liver", label: "Right front, below the 5th space", at: [-.078, 1.205] }, { id: "f-traube", label: "Traube's space", at: [.088, 1.188] },
  { id: "b-l-top", label: "Left back, at the top", at: [.056, 1.382], back: true }, { id: "b-r-top", label: "Right back, at the top", at: [-.056, 1.382], back: true },
  { id: "b-l-mid", label: "Left back, in the middle", at: [.062, 1.302], back: true }, { id: "b-r-mid", label: "Right back, in the middle", at: [-.062, 1.302], back: true },
  { id: "b-l-low", label: "Left base", at: [.068, 1.222], back: true }, { id: "b-r-low", label: "Right base", at: [-.068, 1.222], back: true },
];
export type Voice = "normal" | "none" | "more" | "organ";
export type Finding = { voice: Voice; note: Note; sound: LungSound; says: Record<"feel" | "tap" | "listen", string> };
export const VOICE: Record<Voice, string> = { normal: "The voice shakes your hand, the same as on the other side.", none: "Nothing reaches your hand.", more: "The voice shakes your hand more than on the other side.", organ: "Almost nothing. There is no lung here." };
export const NOTE: Record<Note, string> = { resonant: "Resonant (sonorité normale). There is air behind.", dull: "Dull (matité). Something full is behind.", wood: "Dull like wood (matité de bois), and hard under the finger.", tympanic: "Tympanic (tympanisme). It rings like a drum.", skodic: "Too resonant, just above the fluid (skodisme)." };
export const LUNG_SOUND: Record<LungSound, string> = {
  vesicular: "Normal breath sound (murmure vésiculaire). Soft, on the way in and at the start of the way out.", faint: "The breath sound is much weaker.", silent: "Silence. The breath sound is gone.",
  crackles: "Fine crackles (râles crépitants). Dry, equal, at the end of the breath in.", tubal: "Tubal breath sound (souffle tubaire). Loud and high, like a U.", wheeze: "Wheezes (râles sibilants). High whistles on a long breath out.",
  wet: "Coarse crackles (râles sous-crépitants). Wet bubbles, unequal, in and out. A cough changes them.",
  rhonchi: "Rhonchi (râles ronflants). Low, like snoring.", rub: "Pleural rub (frottement pleural). It creaks in and out, and stops when the breath is held.", amphoric: "Amphoric breath sound (souffle amphorique). Faint, with a metal ring.", pleuritic: "Pleuritic breath sound (souffle pleurétique). Soft and far away, on the way out.",
};

export function lungFinding(kind: LungCase, spot: string): Finding {
  const [face, side, height] = spot.split("-"), right = side === "r", low = height === "low", mid = height === "mid", top = height === "top";
  let voice: Voice = "normal", note: Note = "resonant", sound: LungSound = "vesicular";
  if (side === "liver") { voice = "organ"; note = "dull"; sound = "silent"; }
  if (side === "heart") { note = "dull"; sound = "faint"; }
  if (side === "traube") { voice = "organ"; note = "tympanic"; sound = "silent"; }
  if (kind === "effusion") {
    if (side === "traube") { note = "wood"; voice = "none"; }
    if (side === "l" && low) { voice = "none"; note = "wood"; sound = "silent"; }
    if (side === "l" && mid) { voice = "none"; note = "wood"; sound = "pleuritic"; }
    if (side === "l" && top && face === "f") note = "skodic";
  }
  if (kind === "pneumothorax" && right) { voice = "none"; note = "tympanic"; sound = mid && face === "b" ? "amphoric" : "silent"; }
  if (kind === "pneumonia" && right && face === "b") { if (low) { voice = "more"; note = "dull"; sound = "tubal"; } if (mid) { voice = "more"; note = "dull"; sound = "crackles"; } }
  if (kind === "asthma" && !["liver", "heart", "traube"].includes(side)) { note = "tympanic"; sound = "wheeze"; }
  const tap = kind === "asthma" && note === "tympanic" && side !== "traube" ? "Too resonant (hypersonorité), and the same on both sides." : side === "traube" && note === "tympanic" ? "Tympanic, and this is normal: it is the air of the stomach." : side === "liver" ? "Dull, and this is normal: it is the liver." : side === "heart" ? "A little dull (submatité), and this is normal: it is the heart." : NOTE[note];
  return { voice, note, sound, says: { feel: VOICE[voice], tap, listen: side === "liver" || (side === "traube" && note === "tympanic") ? "Almost nothing. There is no lung here." : side === "heart" ? "The lung is thin here. You mostly hear the heart." : LUNG_SOUND[sound] } };
}

export type LungInfo = { label: string; french: string; story: string; look: string; rate: number; move: [number, number]; film: Partial<Film>; seen: string; why: string };
/** `move` is how much each side opens: the patient's right, then the left. */
export const LUNG_CASES: Record<LungCase, LungInfo> = {
  normal: { label: "Healthy", french: "Examen normal", story: "He has coughed since yesterday and he is worried.", look: "Both sides open the same way. 16 breaths a minute.", rate: 16, move: [1, 1], film: {}, seen: "Two clear lungs, sharp borders, two sharp angles.", why: "Everything is the same on both sides, and the only dull places are the heart and the liver." },
  effusion: { label: "Pleural effusion", french: "Épanchement pleural liquidien", story: "A pain on the left side for a week, now short of breath.", look: "The left side opens less. 24 breaths a minute.", rate: 24, move: [1, .3], film: { water: "left" }, seen: "White at the left base. The upper limit is a curve that climbs towards the armpit.", why: "Fluid stops the voice, stops the breath sound and answers like wood. Above it, the squeezed lung rings." },
  pneumothorax: { label: "Pneumothorax", french: "Pneumothorax", story: "A tall young man. A sudden stab in the right chest an hour ago.", look: "The right side hardly opens. 26 breaths a minute.", rate: 26, move: [.2, 1], film: { pneumo: true }, seen: "The right side is too black, with no vessels. The lung is a stump at the hilum.", why: "Gaillard's triad: no voice, a drum, no breath sound. The drum says air, not fluid." },
  pneumonia: { label: "Pneumonia", french: "Condensation pulmonaire", story: "Shivers, 40 °C, then a cough with rusty sputum.", look: "The right side opens a little less. 24 breaths a minute.", rate: 24, move: [.6, 1], film: { fill: { rll: 1 } }, seen: "White at the right base. The heart border stays sharp, because this lobe is behind.", why: "A full lung carries sound better than a lung with air. So the voice gets stronger, and this is what fluid never does." },
  asthma: { label: "Asthma attack", french: "Crise d'asthme", story: "She wakes at 3 in the morning. She cannot empty her chest.", look: "The chest is blocked open. A short breath in, a long breath out. 11 breaths a minute.", rate: 11, move: [.45, .45], film: { breath: 1.25, dose: .22 }, seen: "Two lungs too big and too black. Nothing white.", why: "Both sides are alike, and it whistles on the way out. The bronchi are narrow, the lungs are full of trapped air." },
};
/** What people mix it up with, for a wrong guess. */
export const LUNG_ORDER: LungCase[] = ["normal", "effusion", "pneumothorax", "pneumonia", "asthma"];

/* ---------- Heart ---------- */
export type Pose = "back" | "side" | "forward";
export const POSES: Record<Pose, { label: string; why: string }> = {
  back: { label: "Lying on the back", why: "The first position. The heart lies a little away from the wall." },
  side: { label: "Lying on the left side", why: "The tip of the heart falls against the wall. Best for the mitral valve." },
  forward: { label: "Sitting, leaning forward", why: "The base of the heart comes near the wall. Best for the aortic and pulmonary valves." },
};
export const HEART_SPOTS: Spot[] = [
  { id: "aortic", label: "Aortic area", at: [-.03, 1.352] }, { id: "pulmonary", label: "Pulmonary area", at: [.032, 1.352] }, { id: "erb", label: "Erb's point", at: [.034, 1.32] },
  { id: "tricuspid", label: "Tricuspid area", at: [.012, 1.244] }, { id: "mitral", label: "Mitral area", at: [.079, 1.262] },
];
export const SPOT_NOTE: Record<string, string> = { aortic: "Foyer aortique. 2nd right space, beside the sternum.", pulmonary: "Foyer pulmonaire. 2nd left space, beside the sternum.", erb: "Foyer d'Erb. 3rd left space.", tricuspid: "Foyer tricuspide. At the lower end of the sternum.", mitral: "Foyer mitral. 4th or 5th left space, near the midclavicular line. The tip of the heart." };
export type HeartInfo = { label: string; french: string; story: string; best: string; pose: Pose; near: Record<string, number>; hears: string; sign: string; why: string };
export const HEART_CASES: Record<HeartSound, HeartInfo> = {
  normal: { label: "Healthy", french: "Bruits normaux", story: "She feels her heart beat at night and she is worried.", best: "mitral", pose: "back", near: {}, hears: "Two clean sounds, silence between them.", sign: "B1 is the mitral and tricuspid valves closing. B2 is the aortic and pulmonary valves closing.", why: "Both silences are empty." },
  as: { label: "Aortic stenosis", french: "Rétrécissement aortique (RAo)", story: "He is 72. He nearly fainted on the stairs.", best: "aortic", pose: "forward", near: { aortic: 1, erb: .75, pulmonary: .55, mitral: .3, tricuspid: .25 }, hears: "A rough murmur between B1 and B2. It starts just after B1, swells, then fades. B2 is weak.", sign: "Ejection murmur, rough (rude, râpeux). You can feel a thrill at the base.", why: "Blood is pushed through a tight valve. It starts after B1 because the valve must first open." },
  mr: { label: "Mitral regurgitation", french: "Insuffisance mitrale (IM)", story: "She gets breathless when she walks fast.", best: "mitral", pose: "side", near: { mitral: 1, tricuspid: .5, erb: .4, pulmonary: .2, aortic: .15 }, hears: "A steam jet that fills all of systole, from B1 to B2. B1 is weak.", sign: "Holosystolic murmur, like a jet of steam (jet de vapeur).", why: "The valve does not close, so blood goes back into the atrium during the whole of systole." },
  ms: { label: "Mitral stenosis", french: "Rétrécissement mitral (RM)", story: "She is 35. She had rheumatic fever as a child.", best: "mitral", pose: "side", near: { mitral: 1, tricuspid: .35, erb: .25, pulmonary: .08, aortic: .05 }, hears: "A loud B1, B2, a dry snap, then a low rumble until the next beat.", sign: "Loud B1 (éclat de B1), opening snap (claquement d'ouverture), diastolic rumble (roulement). At the tip you may feel a cat purr (frémissement cataire).", why: "Blood falls through a narrow, stiff valve while the heart fills." },
  ar: { label: "Aortic regurgitation", french: "Insuffisance aortique (IAo)", story: "He feels his heart beat in his neck.", best: "erb", pose: "forward", near: { erb: 1, aortic: .8, pulmonary: .5, tricuspid: .35, mitral: .25 }, hears: "A soft breath that starts right at B2 and fades away.", sign: "Early diastolic murmur, soft, like breathing in (doux, humé, aspiratif).", why: "The aortic valve leaks. Blood falls back into the ventricle, fast at first, then slower." },
  gallop: { label: "Gallop, B3", french: "Galop protodiastolique", story: "He sleeps with three pillows.", best: "mitral", pose: "side", near: { mitral: 1, tricuspid: .5, erb: .3, pulmonary: .1, aortic: .1 }, hears: "Three sounds. The third is low, just after B2.", sign: "Early diastolic gallop (B3). The left ventricle is failing.", why: "Blood fills a big, tired ventricle all at once." },
  rub: { label: "Pericardial rub", french: "Frottement péricardique", story: "A pain behind the sternum. It eases when he leans forward.", best: "erb", pose: "forward", near: { erb: 1, tricuspid: .8, mitral: .6, pulmonary: .6, aortic: .4 }, hears: "A scratch that comes and goes in systole and in diastole.", sign: "Pericardial rub. It is there in both times.", why: "Two dry layers rub on each other at each move of the heart." },
  asd: { label: "Atrial septal defect", french: "Communication interauriculaire (CIA)", story: "A murmur found at a school check.", best: "pulmonary", pose: "forward", near: { pulmonary: 1, erb: .7, aortic: .4, tricuspid: .4, mitral: .15 }, hears: "B2 is double, and always by the same gap.", sign: "Wide, fixed split of B2 (dédoublement large et fixe).", why: "The right side gets too much blood, so the pulmonary valve closes late." },
};
export const HEART_ORDER: HeartSound[] = ["normal", "as", "mr", "ms", "ar", "gallop", "rub", "asd"];
/** How loud the extra sound is: the place, then the position. */
export function loudness(kind: HeartSound, spot: string, pose: Pose) {
  const base = HEART_CASES[kind].near[spot] ?? 0, helps = pose === "side" ? { mitral: 1, tricuspid: .75 }[spot] ?? .5 : pose === "forward" ? { aortic: 1, pulmonary: 1, erb: 1 }[spot] ?? .5 : .62;
  return Math.min(1, base * helps);
}
/** The two valves sound different from place to place: B1 at the tip, B2 at the base. */
export const valves = (spot: string): [number, number] => ({ mitral: [1, .6], tricuspid: [.9, .65], erb: [.75, .85], pulmonary: [.55, 1], aortic: [.5, 1] } as Record<string, [number, number]>)[spot] ?? [1, 1];

/* ---------- X-ray ---------- */
export type Flaw = "good" | "white" | "black" | "turned" | "expired" | "lying";
export const FLAWS: Record<Flaw, { label: string; film: Partial<Film>; why: string; danger: string }> = {
  good: { label: "Nothing, it is a good film", film: {}, why: "Vessels seen to 1 cm from the edge, the spine just seen behind the heart, clavicles even, six front ribs above the dome, gas under the left dome.", danger: "" },
  white: { label: "Not enough rays", film: { dose: -.62 }, why: "The film is too white (sous-exposé). You cannot see the spine or the vessels behind the heart.", danger: "You may see disease that is not there." },
  black: { label: "Too many rays", film: { dose: .62 }, why: "The film is too black (surexposé). The small vessels are burnt away.", danger: "You may miss a small shadow." },
  turned: { label: "The patient is turned", film: { yaw: .21 }, why: "The clavicles are not at the same distance from the spine.", danger: "The heart seems moved, and one lung looks blacker." },
  expired: { label: "He did not breathe in", film: { breath: 0 }, why: "The domes are high: fewer than six front ribs above them.", danger: "The heart looks big and the bases look white." },
  lying: { label: "He was lying down", film: { tube: 1, bubble: false, breath: .3 }, why: "No flat gas level under the left dome. The tube was in front, so the heart is far from the plate and looks wide.", danger: "You may call a normal heart too big." },
};

export type Zone = { label: string; french: string; borders: string; front: string; side: string; group: "right" | "left" };
export const ZONES: Partial<Record<Seg, Zone>> = {
  ml: { label: "Middle lobe", french: "Lobe moyen", borders: "The right border of the heart is erased.", front: "It touches the right border of the heart.", side: "From the side, a white wedge lies over the heart.", group: "right" },
  "rul-anterior": { label: "Upper lobe, front segment", french: "Segment antérieur du lobe supérieur droit", borders: "The upper right border of the mediastinum is erased.", front: "It touches the ascending aorta.", side: "From the side, it is in front, above the heart.", group: "right" },
  rll: { label: "Right lower lobe", french: "Lobe inférieur droit", borders: "The heart border stays sharp. The dome may be erased.", front: "It lies behind. The white covers the heart but does not touch its border.", side: "From the side, it is behind, over the spine.", group: "right" },
  lingula: { label: "Lingula", french: "Lingula", borders: "The left border of the heart is erased.", front: "It touches the left border of the heart.", side: "From the side, it lies over the heart, in front.", group: "left" },
  "lul-anterior": { label: "Left upper lobe, front segment", french: "Segment antérieur du lobe supérieur gauche", borders: "The upper left border is erased. The aortic knob stays.", front: "It touches the upper left border and the left pulmonary artery.", side: "From the side, it is in front.", group: "left" },
  "lul-apicoposterior": { label: "Left apicoposterior segment", french: "Segment apico-dorsal du culmen", borders: "The aortic knob is erased.", front: "It touches the arch of the aorta, which lies behind.", side: "From the side, it is at the top, towards the back.", group: "left" },
  lll: { label: "Left lower lobe", french: "Lobe inférieur gauche", borders: "The heart border stays sharp. The dome may be erased.", front: "It lies behind the heart.", side: "From the side, it is behind, over the spine.", group: "left" },
};
export const ZONE_ORDER = Object.keys(ZONES) as Seg[];

export const NAMES: Record<string, [string, string]> = {
  "ribs-l": ["Ribs", "Calcium: white."], "ribs-r": ["Ribs", "Calcium: white."], "clavicle-l": ["Left clavicle", "Calcium: white."], "clavicle-r": ["Right clavicle", "Calcium: white."], "scapula-l": ["Left scapula", "Calcium: white. It should be outside the lung."], "scapula-r": ["Right scapula", "Calcium: white. It should be outside the lung."],
  "humerus-l": ["Left humerus", "Calcium: white."], "humerus-r": ["Right humerus", "Calcium: white."], spine: ["Spine", "Calcium: white. Just visible behind the heart."], sternum: ["Sternum", "Calcium: white. Best seen from the side."],
  heart: ["Heart", "Water: light grey."], aorta: ["Aorta", "Water: light grey. Its arch makes the aortic knob."], "air-out": ["Trachea and main bronchi", "Air: black."], "stomach-air": ["Gas in the stomach", "Air: black. A flat line means he is standing."], liver: ["Liver", "Water: light grey. It lies under the right dome."],
  "lung-right": ["Right lung", "Mostly air: black. The grey lines are vessels full of blood."], "lung-left": ["Left lung", "Mostly air: black. The grey lines are vessels full of blood."], body: ["Skin, fat and muscle", "Fat and water: grey."],
};
