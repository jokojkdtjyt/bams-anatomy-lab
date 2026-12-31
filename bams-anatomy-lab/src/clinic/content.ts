import type { Question } from "@/lesson/content";
import { pick } from "@/lesson/lessons/make";
import type { Film } from "./chest";
import type { Pose, Tool } from "./patients";
import type { LungSound } from "./sounds";

// Prototype for third year. Written from the semiology and radiology courses of the Algiers faculty (units 1), in our own words.
// The exam questions themselves stay in BAMS.

export type Kind = "lungs" | "heart" | "xray" | "silhouette";
/** What the picture shows: which patient, where the hand is, and which film. */
export type Stage = { who: string; spot: string | null; tool: Tool; pose: Pose; film: Partial<Film>; /** Plays one sign alone, on a healthy chest, to learn it. */ only?: LungSound };
export const START: Stage = { who: "normal", spot: null, tool: "look", pose: "back", film: {} };
export type Bet = { id: string; ask: string; options: string[]; why: string; before?: Partial<Stage>; after: Partial<Stage> };
export type Chapter = { id: string; title: string; bets: Bet[]; keep: string[]; exam?: string };
export type Goal = { id: string; title: string; hint: string; done: string };
export type ClinicLesson = { id: string; kind: Kind; module: string; eyebrow: string; title: string; lead: string; game: { tab: string; title: string; lead: string }; desk: string; chapters: Chapter[]; goals: Goal[]; questions: Question[]; note: string };

const SIDE = Math.PI / 2;

export const LUNG_EXAM: ClinicLesson = {
  id: "lung-exam", kind: "lungs", module: "Semiology", eyebrow: "3rd year, unit 1", title: "Respiratory physical signs", desk: "Examine",
  lead: "Place a bet first. Then the patient answers.",
  game: { tab: "Unknown", title: "Who is he?", lead: "Look, feel, tap and listen where you want. Then name the disease. His X-ray comes after your answer." },
  note: "One chest, four gestures. The sounds are made by calculation, they are not recordings. Use headphones.",
  chapters: [
    { id: "four", title: "The four gestures", keep: ["Always the same order: look, feel, tap, listen (inspection, palpation, percussion, auscultation).", "Compare the same place on the left and on the right.", "A normal adult breathes 14 to 22 times a minute."], exam: "Dullness is normal over the liver and the heart. Tympany is normal over Traube's space.",
      bets: [
        { id: "order", ask: "The patient sits in front of you. What comes first?", options: ["Look at him breathe", "Listen with the stethoscope", "Tap his back"], why: "You look before you touch. The rate, the shape of the chest and a side that moves less already tell a lot.", after: { tool: "look" } },
        { id: "liver", ask: "You tap the right front, below the 5th space. What do you hear in a healthy man?", options: ["A dull note", "A resonant note", "A drum"], why: "It is the liver, and it is full. Dullness here is normal.", before: { tool: "tap" }, after: { tool: "tap", spot: "f-liver", film: { glass: true } } },
        { id: "traube", ask: "And on the left, over Traube's space?", options: ["A drum", "A dull note", "Dull like wood"], why: "It is the air of the stomach. Tympany here is normal. If it turns dull, think of fluid in the left pleura.", before: { tool: "tap" }, after: { tool: "tap", spot: "f-traube", film: { glass: true } } },
      ] },
    { id: "water", title: "Fluid in the pleura", keep: ["Voice abolished, dull like wood, breath sound abolished.", "The upper limit is the line of Damoiseau, highest near the armpit.", "Above the fluid: skodism. At the top of the fluid: a soft pleuritic breath sound."], exam: "Medium effusion: dullness of wood with Damoiseau's curve and skodism. In a large one, skodism is gone and the heart is pushed away.",
      bets: [
        { id: "w-feel", ask: "His left pleura holds fluid. He says thirty-three. What does your hand feel at the left base?", options: ["Nothing", "The same as on the right", "A stronger shake"], why: "Fluid sits between the lung and your hand and stops the voice.", before: { who: "effusion", tool: "feel" }, after: { who: "effusion", tool: "feel", spot: "b-l-low" } },
        { id: "w-tap", ask: "You tap the same place.", options: ["Dull like wood", "A drum", "Resonant"], why: "It is very dull, and your finger feels it hard. This is the matité de bois.", before: { who: "effusion", tool: "tap" }, after: { who: "effusion", tool: "tap", spot: "b-l-low" } },
        { id: "w-line", ask: "On the X-ray, what does the top of the fluid look like?", options: ["A curve that climbs towards the armpit", "A flat line", "A dome"], why: "It is the line of Damoiseau, the one you drew with your finger. A flat line means air and fluid together.", before: { who: "effusion", tool: "tap", spot: "b-l-low" }, after: { who: "effusion", film: { mix: 1, mark: ["water-left"] } } },
      ] },
    { id: "air", title: "Air in the pleura", keep: ["Gaillard's triad: voice abolished, tympany, breath sound abolished.", "Fluid and air both stop the voice and the breath sound. Only tapping tells them apart.", "X-ray: too black, no vessels, the lung is a stump at the hilum."], exam: "Percussion alone separates a pneumothorax from an effusion.",
      bets: [
        { id: "a-same", ask: "Voice gone and breath sound gone on the right. Fluid or air?", options: ["You must tap to know", "It is fluid", "It is air"], why: "Both do this. Dull means fluid, a drum means air.", before: { who: "pneumothorax", tool: "listen", spot: "b-r-low" }, after: { who: "pneumothorax", tool: "tap", spot: "b-r-low" } },
        { id: "a-film", ask: "It was a drum. On the X-ray, his right side will be…", options: ["too black, without vessels", "white at the base", "white everywhere"], why: "Only air is left around a small lung. Look for the stump at the hilum.", before: { who: "pneumothorax" }, after: { who: "pneumothorax", film: { mix: 1, mark: ["stump-right"] } } },
      ] },
    { id: "solid", title: "The lung fills up", keep: ["Condensation: voice increased, dull, breath sound replaced by crackles and a tubal breath sound.", "The voice is the key: up in condensation, gone in effusion.", "Crackles come at the end of the breath in. A cough does not remove them."], exam: "Both an effusion and a condensation are dull. The voice separates them.",
      bets: [
        { id: "s-voice", ask: "Pneumonia of the right lower lobe. He says thirty-three. The right base shakes…", options: ["more than the left", "less than the left", "not at all"], why: "A solid lung carries the voice better than a lung full of air.", before: { who: "pneumonia", tool: "feel" }, after: { who: "pneumonia", tool: "feel", spot: "b-r-low" } },
        { id: "s-crackle", ask: "At the edge you hear fine dry crackles. When in the breath?", options: ["At the end of the breath in", "All through the breath out", "In both, and a cough clears them"], why: "These are râles crépitants. Wet ones that change with a cough are sous-crépitants.", before: { who: "pneumonia", tool: "listen" }, after: { who: "pneumonia", tool: "listen", spot: "b-r-mid" } },
        { id: "s-tube", ask: "In the middle of the dull zone, you hear…", options: ["a loud high breath, like a U", "silence", "a low snore"], why: "The solid lung brings the sound of the big bronchi to your ear: souffle tubaire.", before: { who: "pneumonia", tool: "listen" }, after: { who: "pneumonia", tool: "listen", spot: "b-r-low" } },
      ] },
    { id: "tubes", title: "Narrow bronchi", keep: ["Sibilants: high, small bronchi. Ronflants: low, big bronchi.", "Asthma: a long breath out, wheezes on both sides, a chest that is too resonant."], exam: "In the attack the breath out becomes longer than the breath in.",
      bets: [
        { id: "t-when", ask: "During an asthma attack, when is it hardest to move air?", options: ["On the way out", "On the way in", "Both are the same"], why: "The narrow bronchi close even more on the way out. Air stays trapped.", before: { who: "asthma" }, after: { who: "asthma", tool: "listen", spot: "b-l-mid" } },
        { id: "t-tap", ask: "And when you tap?", options: ["Too resonant on both sides", "A drum on one side", "Dull at both bases"], why: "The lungs hold too much air, on both sides. A pneumothorax rings on one side only.", before: { who: "asthma", tool: "tap" }, after: { who: "asthma", tool: "tap", spot: "b-r-mid" } },
      ] },
  ],
  goals: [
    { id: "compare", title: "Compare", hint: "Tap the same place on the left and on the right.", done: "This is how you find a difference." },
    { id: "skodism", title: "Find the skodism", hint: "Pleural effusion. Tap above the fluid, in front.", done: "The squeezed lung rings." },
    { id: "amphoric", title: "Find the metal ring", hint: "Pneumothorax. Listen in the middle of the back.", done: "The amphoric breath sound." },
    { id: "three", title: "Three dull places", hint: "In the healthy man, tap two normal dull places. Then find one that is not normal.", done: "Heart, liver, and disease." },
  ],
  questions: [
    pick("lq1", "Voice increased, dull, tubal breath sound. This is…", ["a pulmonary condensation", "a pleural effusion", "a pneumothorax", "an asthma attack"], "Syndromes", "Solid lung carries sound. Fluid and air stop it.", "Look at the voice."),
    pick("lq2", "Which sign separates a pneumothorax from an effusion?", ["The note when you tap", "The voice at your hand", "The breath sound", "The side that moves less"], "Syndromes", "The other three are the same in both.", "One of the four gestures."),
    pick("lq3", "Skodism is…", ["too much resonance above an effusion", "dullness above an effusion", "a rub at the base", "a curve on the X-ray"], "Percussion", "It is heard under the clavicle, in a medium effusion.", "It rings."),
    pick("lq4", "Fine crackles are heard…", ["at the end of the breath in", "during the whole breath out", "only after a cough", "in both times, and they stop with a cough"], "Auscultation", "They are dry, fine and equal.", "The alveoli open."),
    pick("lq5", "A pleural rub disappears when the patient…", ["holds his breath", "coughs", "lies down", "speaks"], "Auscultation", "The two layers rub only when they move. A cough changes nothing.", "No movement, no rub."),
    pick("lq6", "Crackles that climb from both bases towards the top suggest…", ["acute pulmonary oedema", "a lobar pneumonia", "a pneumothorax", "asthma"], "Auscultation", "The course calls it the rising tide (marée montante).", "Water comes up."),
    pick("lq7", "A flat upper limit of dullness means…", ["fluid and air together", "fluid alone", "a condensation", "a normal liver"], "Percussion", "With air above it, the fluid lies flat, like in a glass.", "Think of a glass of water."),
    pick("lq8", "Which note is normal over Traube's space?", ["Tympanic", "Dull", "Dull like wood", "Skodic"], "Percussion", "It is the air of the stomach.", "Air."),
  ],
};

export const HEART_EXAM: ClinicLesson = {
  id: "heart-exam", kind: "heart", module: "Semiology", eyebrow: "3rd year, unit 1", title: "Listening to the heart", desk: "Listen",
  lead: "Place a bet first. Then put the stethoscope down.",
  game: { tab: "Unknown", title: "What do you hear?", lead: "Move the stethoscope, change his position, then name it. The drawing helps if you have no headphones." },
  note: "The heart sounds are made by calculation, they are not recordings. The small speaker of a phone cannot play the low ones. Use headphones.",
  chapters: [
    { id: "two", title: "Two sounds, five places", keep: ["B1: mitral and tricuspid close. It opens systole. Best at the mitral area.", "B2: aortic and pulmonary close. It opens diastole. Best at the aortic area.", "Aortic: 2nd right space. Pulmonary: 2nd left. Erb: 3rd left. Tricuspid: lower sternum. Mitral: the tip."], exam: "A listening area is not where the valve lies. It is where its sound arrives best.",
      bets: [
        { id: "h-b1", ask: "B1 is the sound of…", options: ["the mitral and tricuspid valves closing", "the aortic and pulmonary valves closing", "the mitral valve opening"], why: "The ventricles start to squeeze and the two big valves shut. Systole begins.", before: { spot: "mitral" }, after: { spot: "mitral", film: { glass: true } } },
        { id: "h-where", ask: "Where do you put the stethoscope for the aortic valve?", options: ["2nd right space, beside the sternum", "2nd left space, beside the sternum", "At the tip of the heart"], why: "The blood carries the sound up into the ascending aorta, which passes there. The 2nd left space is for the pulmonary valve.", after: { spot: "aortic", film: { glass: true } } },
        { id: "h-pose", ask: "You want to hear the mitral valve better. You ask him to…", options: ["turn on his left side", "sit and lean forward", "stand up"], why: "The tip of the heart falls against the wall. Leaning forward is for the aortic and pulmonary areas.", before: { who: "ms", spot: "mitral" }, after: { who: "ms", spot: "mitral", pose: "side" } },
      ] },
    { id: "sys", title: "Murmurs of systole", keep: ["Aortic stenosis: starts after B1, swells and fades, rough. B2 is weak.", "Mitral regurgitation: from B1 to B2 with no gap, a jet of steam. B1 is weak."], exam: "Between B1 and the murmur of aortic stenosis there is a short silence.",
      bets: [
        { id: "h-as", ask: "The aortic valve is tight. What shape does the murmur have?", options: ["It swells, then fades", "The same strength all along", "Strong at once, then fading"], why: "Blood is slow at first, fast in the middle, slow at the end. The drawing looks like a diamond.", before: { who: "normal", spot: "aortic", pose: "forward" }, after: { who: "as", spot: "aortic", pose: "forward" } },
        { id: "h-mr", ask: "The mitral valve does not close. The murmur lasts…", options: ["from B1 to B2, with no gap", "only in the middle of systole", "during diastole"], why: "The ventricle pushes blood back as long as it squeezes.", before: { who: "normal", spot: "mitral", pose: "side" }, after: { who: "mr", spot: "mitral", pose: "side" } },
      ] },
    { id: "dia", title: "Murmurs of diastole", keep: ["Mitral stenosis: loud B1, B2, opening snap, rumble. At the tip, on the left side.", "Aortic regurgitation: soft, from B2, fading. Leaning forward, breathing out."], exam: "Timbre: rough for RAo, steam jet for IM, soft and aspirative for IAo, rumbling for RM.",
      bets: [
        { id: "h-ms", ask: "The mitral valve is stiff and tight. What happens to B1?", options: ["It gets louder", "It gets weaker", "It becomes double"], why: "This is the éclat de B1. In mitral regurgitation it is the opposite.", before: { who: "normal", spot: "mitral", pose: "side" }, after: { who: "ms", spot: "mitral", pose: "side" } },
        { id: "h-ar", ask: "The aortic valve leaks. The murmur starts…", options: ["right at B2", "right at B1", "just before B1"], why: "As soon as the valve should be closed, blood falls back. It is soft, so ask for silence and a breath out.", before: { who: "normal", spot: "erb", pose: "forward" }, after: { who: "ar", spot: "erb", pose: "forward" } },
      ] },
    { id: "more", title: "Extra sounds", keep: ["B3, just after B2: the ventricle is failing. B4, just before B1.", "Rub: a scratch in both times. It is not a murmur.", "Wide, fixed split of B2: atrial septal defect.", "Muffled sounds: fluid in the pericardium, obesity, emphysema."],
      bets: [
        { id: "h-b3", ask: "Three sounds, like a horse. The third is low and comes just after B2. It is…", options: ["B3", "B4", "an opening snap"], why: "B4 comes just before B1. The snap is dry and high, not low.", before: { who: "gallop", spot: "mitral", pose: "side" }, after: { who: "gallop", spot: "mitral", pose: "side", film: { glass: true } } },
        { id: "h-asd", ask: "B2 is double, and the gap never changes with the breath. Think of…", options: ["an atrial septal defect", "a mitral stenosis", "a pericardial rub"], why: "The right ventricle always has too much blood to push out, so its valve always closes late.", before: { who: "asd", spot: "pulmonary", pose: "forward" }, after: { who: "asd", spot: "pulmonary", pose: "forward", film: { glass: true } } },
      ] },
  ],
  goals: [
    { id: "round", title: "The full round", hint: "Listen to the five areas.", done: "Do it in the same order each time." },
    { id: "purr", title: "Make the rumble louder", hint: "Mitral stenosis. Right place, right position.", done: "The tip, on the left side." },
    { id: "leak", title: "Catch the softest murmur", hint: "Aortic regurgitation. Right place, right position.", done: "Leaning forward, at Erb's point." },
    { id: "far", title: "Lose a murmur", hint: "Mitral stenosis. Find a place where it is almost gone.", done: "This is why you listen everywhere." },
  ],
  questions: [
    pick("hq1", "The aortic area is…", ["2nd right space", "2nd left space", "3rd left space", "5th left space"], "Areas", "2nd left is the pulmonary area, 3rd left is Erb's point.", "On the right."),
    pick("hq2", "A loud B1 at the tip suggests…", ["mitral stenosis", "mitral regurgitation", "aortic stenosis", "pericardial effusion"], "Heart sounds", "Regurgitation weakens B1, fluid muffles both.", "A stiff valve that slams."),
    pick("hq3", "A holosystolic murmur like a jet of steam at the tip is…", ["mitral regurgitation", "aortic stenosis", "mitral stenosis", "aortic regurgitation"], "Murmurs", "It fills systole from B1 to B2.", "The valve leaks during systole."),
    pick("hq4", "Which one is a diastolic murmur?", ["Aortic regurgitation", "Aortic stenosis", "Mitral regurgitation", "None of these"], "Murmurs", "It starts at B2 and fades.", "After B2."),
    pick("hq5", "To hear the aortic valve best, the patient…", ["sits and leans forward", "lies on his left side", "lies on his right side", "lies flat with legs up"], "Positions", "The base of the heart comes near the wall. Ask him to breathe out.", "Think of gravity."),
    pick("hq6", "A loud B2 at the pulmonary area suggests…", ["high pressure in the pulmonary artery", "high blood pressure in the aorta", "a mitral regurgitation", "an aortic stenosis"], "Heart sounds", "At the aortic area it suggests systemic hypertension.", "The valve you listen to there."),
    pick("hq7", "A rough thrill in systole at the base of the heart is felt in…", ["aortic stenosis", "mitral stenosis", "aortic regurgitation", "a gallop"], "Palpation", "In mitral stenosis the thrill is diastolic and at the tip.", "Base, systole."),
    pick("hq8", "A pericardial rub is heard…", ["in systole and in diastole", "in systole only", "in diastole only", "only when he breathes in"], "Extra sounds", "It follows the moves of the heart, not of the breath.", "Two times."),
  ],
};

export const CHEST_XRAY: ClinicLesson = {
  id: "chest-xray", kind: "xray", module: "Radiology", eyebrow: "3rd year, unit 1", title: "Reading a chest X-ray", desk: "Take one",
  lead: "Place a bet first. Then the X-ray is taken in front of you.",
  game: { tab: "Good film?", title: "What is wrong with this film?", lead: "A film comes out. Before you read it, say if it was taken well." },
  note: "This X-ray is worked out live from a 3D body. It adds up what each ray crosses. It is not a photo of a real patient.",
  chapters: [
    { id: "four", title: "Four greys", keep: ["From black to white: air, fat, water, calcium.", "A film is a shadow. Everything in front and behind is added on one flat picture.", "The heart is grey-white because it is full of blood, and blood counts as water."],
      bets: [
        { id: "x-white", ask: "Why are bones white?", options: ["They stop more rays", "They let more rays pass", "They send rays back"], why: "Few rays reach the plate behind them, so it stays white. Air stops almost nothing, so it is black.", before: { film: { mix: 0 } }, after: { film: { mark: ["ribs-l", "ribs-r"] } } },
        { id: "x-same", ask: "Blood in the heart and fluid in the pleura. Which one is whiter?", options: ["Neither, they are the same", "Blood", "The fluid"], why: "Both are water density. What changes the grey is how thick they are.", after: { film: { water: "left", mark: ["heart", "water-left"] } } },
      ] },
    { id: "take", title: "How it is taken", keep: ["Frontal: standing, tube 2 m behind him, plate on his chest, deep breath in and held, shoulders forward.", "The lateral is usually a left one.", "Lying down, from the front: the heart looks wide and the stomach gas has no flat line."], exam: "Breathing out shows a small pneumothorax better.",
      bets: [
        { id: "x-back", ask: "Why does the ray enter by the back?", options: ["The heart is then close to the plate", "The back is thicker", "It hurts less"], why: "What is far from the plate looks bigger, like your hand near a lamp. The heart is in front, so the plate goes in front.", after: { film: { mark: ["heart"] } } },
        { id: "x-lying", ask: "In intensive care he lies down, and the tube is in front. His heart will look…", options: ["wider", "narrower", "the same"], why: "The heart is now far from the plate. He also breathes in less.", before: { film: { mark: ["heart"] } }, after: { film: { tube: 1, bubble: false, breath: .3, mark: ["heart"] } } },
        { id: "x-lat", ask: "You turn him to his side. Where is the heart?", options: ["In front, behind the sternum", "In the middle", "At the back, on the spine"], why: "Three spaces should stay clear: behind the sternum, behind the heart, behind the trachea.", after: { film: { yaw: SIDE, mark: ["heart"] } } },
      ] },
    { id: "good", title: "Is it a good film?", keep: ["Rays: vessels seen to 1 cm from the edge, spine just seen behind the heart.", "Straight: the clavicles are at the same distance from the spine.", "Breath in: six front ribs above the dome.", "Standing: a flat gas level under the left dome.", "Scapulae outside the lungs."], exam: "Too white means not enough rays (sous-exposé). Too black means too many (surexposé).",
      bets: [
        { id: "x-under", ask: "Not enough rays went through. The film is…", options: ["too white", "too black", "blurred"], why: "The spine and the vessels behind the heart are lost. You may see disease that is not there.", after: { film: { dose: -.62 } } },
        { id: "x-turn", ask: "How do you know he stood straight?", options: ["The clavicles are even on each side of the spine", "The heart is in the middle", "The two domes are level"], why: "Look at their inner ends. The heart is never in the middle, and the right dome is higher.", before: { film: { yaw: .21 } }, after: { film: { mark: ["clavicle-l", "clavicle-r"] } } },
        { id: "x-breath", ask: "He did not breathe in. What do you see?", options: ["High domes and a heart that looks big", "Low domes and a small heart", "Black lungs"], why: "Small lungs also look greyer at the bases. Count the front ribs.", after: { film: { breath: 0 } } },
      ] },
    { id: "read", title: "Read it in order", keep: ["Always the same order: soft parts and bones, mediastinum, pleura, airways, lungs.", "The right dome is 1 to 2 cm higher than the left.", "If you start with the lungs, you forget the rest."],
      bets: [
        { id: "x-first", ask: "The film is good. Where do your eyes go first?", options: ["To the bones and soft parts", "To the lungs", "To the heart"], why: "Go from the outside to the inside. The lungs come last, because they take all your attention.", after: { film: { mark: ["ribs-l", "ribs-r", "clavicle-l", "clavicle-r"] } } },
        { id: "x-dome", ask: "Which dome is higher?", options: ["The right one", "The left one", "They are level"], why: "By 1 to 2 cm. The liver is under it.", after: { film: { mark: ["liver"] } } },
      ] },
  ],
  goals: [
    { id: "side", title: "Look from the side", hint: "Turn the patient to his side.", done: "Now the lung behind the heart is free." },
    { id: "burn", title: "Burn the film", hint: "Send too many rays.", done: "The small vessels are gone." },
    { id: "wide", title: "Make a normal heart look big", hint: "Without touching the heart.", done: "Same heart, another way to take the film." },
    { id: "ray", title: "Follow one ray", hint: "Point at the picture and find a place where the ray crosses bone, lung and heart.", done: "All of it is added into one grey." },
  ],
  questions: [
    pick("xq1", "From black to white, the four densities are…", ["air, fat, water, calcium", "air, water, fat, calcium", "fat, air, water, calcium", "calcium, water, fat, air"], "Densities", "Fat is a little darker than water.", "Air is black."),
    pick("xq2", "For a normal frontal film, the ray goes…", ["from the back to the front", "from the front to the back", "from the left to the right", "from above to below"], "Technique", "Posteroanterior, with the tube at 2 m.", "The heart must be near the plate."),
    pick("xq3", "The film is too white. It is…", ["underexposed", "overexposed", "taken in expiration", "turned"], "Quality", "Not enough rays reached the plate.", "Rays make black."),
    pick("xq4", "A good breath in shows, above the dome…", ["six front ribs", "three front ribs", "four front ribs", "two front ribs"], "Quality", "Fewer means that he did not fill his lungs.", "More than five."),
    pick("xq5", "Which sign proves that he was standing?", ["The flat gas level under the left dome", "The clear scapulae", "The higher right dome", "The visible spine"], "Quality", "Gas goes up, fluid stays flat.", "Look under the left dome."),
    pick("xq6", "Which film helps to find a small pneumothorax?", ["A film taken after breathing out", "A film taken lying down", "A film with more rays", "A film of the apices"], "Technique", "The lung gets smaller and greyer, the air around it stays.", "Change the breath."),
    pick("xq7", "To check that he stood straight, you compare…", ["the inner ends of the clavicles", "the two domes", "the two hila", "the edges of the heart"], "Quality", "They must be at the same distance from the spine.", "Two bones, near the neck."),
    pick("xq8", "On a lateral film, a normal clear space lies…", ["behind the sternum", "inside the heart", "below the domes", "in front of the trachea only"], "Lateral", "With those behind the heart and behind the trachea, this makes three.", "In front."),
  ],
};

export const SILHOUETTE: ClinicLesson = {
  id: "silhouette-sign", kind: "silhouette", module: "Radiology", eyebrow: "3rd year, unit 1", title: "The silhouette sign", desk: "Fill a lobe",
  lead: "Place a bet first. Then a piece of lung fills with fluid.",
  game: { tab: "Where is it?", title: "Where is the shadow?", lead: "One piece of lung is full. Look at the borders, turn him to the side if you need, then say where it is." },
  note: "This X-ray is worked out live from a 3D body. The filled lobes are drawn by BAMS on real shapes. It is not a photo of a real patient.",
  chapters: [
    { id: "rule", title: "One rule", keep: ["You see a border only where two densities meet.", "Two shadows of water that touch: the border between them disappears.", "Two shadows of water that do not touch: both borders stay."], exam: "The sign works only for water densities, and only on a film with enough rays.",
      bets: [
        { id: "s-why", ask: "Why do you see the edge of the heart on a normal film?", options: ["Lung full of air touches it", "The heart has a thick wall", "Blood is whiter than water"], why: "Water against air makes a sharp line. Take the air away and the line goes.", after: { film: { mark: ["heart"] } } },
        { id: "s-touch", ask: "The lung that touches the heart fills with pus. The edge of the heart…", options: ["disappears", "gets sharper", "does not change"], why: "Water against water: no line. This is the silhouette sign.", after: { film: { fill: { ml: 1 } } } },
      ] },
    { id: "right", title: "The right side", keep: ["Right border of the heart erased: middle lobe.", "Upper right border erased: front segment of the upper lobe.", "Heart border kept: lower lobe, behind."],
      bets: [
        { id: "s-ml", ask: "White on the right, and the right border of the heart is gone. Which lobe?", options: ["The middle lobe", "The lower lobe", "The top of the upper lobe"], why: "The middle lobe lies in front, against the heart. Turn him to the side and you see a wedge over the heart.", before: { film: { fill: { ml: 1 } } }, after: { film: { fill: { ml: 1 }, yaw: SIDE, mark: ["seg-ml"] } } },
        { id: "s-rll", ask: "White on the right again, but the border of the heart is sharp. The shadow is…", options: ["behind", "in front", "in the heart"], why: "The lower lobe is behind. It covers the heart on the film but does not touch its edge.", before: { film: { fill: { rll: 1 } } }, after: { film: { fill: { rll: 1 }, yaw: SIDE, mark: ["seg-rll"] } } },
      ] },
    { id: "left", title: "The left side", keep: ["Left border of the heart erased: lingula.", "Upper left border erased, aortic knob kept: front segment of the upper lobe.", "Aortic knob erased: apicoposterior segment.", "Heart border kept: lower lobe."], exam: "The heart is in front. The aortic knob is behind.",
      bets: [
        { id: "s-lin", ask: "Which piece of the left lung does the same job as the middle lobe?", options: ["The lingula", "The lower lobe", "The apicoposterior segment"], why: "It touches the left border of the heart, so it erases it.", after: { film: { fill: { lingula: 1 }, mark: ["seg-lingula"] } } },
        { id: "s-knob", ask: "The aortic knob is gone. The shadow is…", options: ["at the back of the upper lobe", "at the front of the upper lobe", "in the lingula"], why: "The arch of the aorta runs backwards, so its left edge is touched by the apicoposterior segment. A shadow in front would keep the knob.", before: { film: { fill: { "lul-apicoposterior": 1 } } }, after: { film: { fill: { "lul-apicoposterior": 1 }, yaw: SIDE, mark: ["seg-lul-apicoposterior"] } } },
      ] },
    { id: "trap", title: "The traps", keep: ["Too few rays: the borders fade everywhere. Do not call the sign.", "The right border may lie on the spine. Then you cannot judge it.", "The front of the left dome is normally erased by the heart.", "It works for pleural and mediastinal shadows too."],
      bets: [
        { id: "s-dome", ask: "From the side, one dome stops at the heart. Which one?", options: ["The left one", "The right one", "Both"], why: "The heart sits on it: water on water. It is normal, and it tells you which dome is the left one.", before: { film: { yaw: SIDE } }, after: { film: { yaw: SIDE, mark: ["heart"] } } },
        { id: "s-fluid", ask: "Fluid in the left pleura covers the dome. The line of the dome…", options: ["disappears", "stays", "moves down"], why: "The rule is the same. Fluid touches the dome, so its line is gone.", after: { film: { water: "left" } } },
      ] },
  ],
  goals: [
    { id: "heart-r", title: "Erase the right border", hint: "Fill the piece that touches it.", done: "The middle lobe." },
    { id: "keep", title: "White, but the heart stays sharp", hint: "Fill a piece that lies behind.", done: "A lower lobe." },
    { id: "knob", title: "Erase the aortic knob", hint: "Left side, at the back.", done: "The apicoposterior segment." },
    { id: "prove", title: "Prove it", hint: "Fill a piece, then turn him to the side.", done: "Two views place a shadow for sure." },
  ],
  questions: [
    pick("sq1", "The right border of the heart is erased by a shadow of the…", ["middle lobe", "right lower lobe", "apical segment", "right main bronchus"], "Right side", "It lies in front, against the right atrium.", "It has no twin on the left."),
    pick("sq2", "The aortic knob is erased by a shadow of the…", ["left apicoposterior segment", "lingula", "left lower lobe", "front segment of the left upper lobe"], "Left side", "The knob is behind, like this segment.", "Back and top."),
    pick("sq3", "The left border of the heart is erased by a shadow of the…", ["lingula", "left lower lobe", "apicoposterior segment", "middle lobe"], "Left side", "It is the twin of the middle lobe.", "A small tongue."),
    pick("sq4", "A white shadow covers the heart, but its border stays sharp. The shadow is…", ["behind", "in front, against the heart", "in the middle lobe", "in the lingula"], "The rule", "It does not touch the border, so both lines stay.", "They do not touch."),
    pick("sq5", "The sign needs two shadows that…", ["have the same density and touch each other", "have different densities and touch", "have the same density, wherever they are", "are both calcium"], "The rule", "Both conditions are needed.", "Two conditions."),
    pick("sq6", "On the frontal film, a lower lobe shadow may erase…", ["the dome", "the aortic knob", "the right border of the heart", "the clavicle"], "The rule", "The lower lobe sits on the dome.", "What does it sit on?"),
    pick("sq7", "Which film can fake a silhouette sign?", ["An underexposed one", "An overexposed one", "A lateral one", "A standing one"], "Traps", "Everything is too white, so the borders fade.", "Too white."),
    pick("sq8", "On a normal lateral film, the front of the left dome is…", ["erased by the heart", "erased by the liver", "sharp to the sternum", "higher than the right dome"], "Traps", "The heart sits on it.", "Water on water."),
  ],
};

export const CLINIC = [LUNG_EXAM, HEART_EXAM, CHEST_XRAY, SILHOUETTE];
