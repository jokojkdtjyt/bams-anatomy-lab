import { GLAND } from "./gland";
import type { Question } from "@/lesson/content";
import type { PhysiologyLesson } from "./types";

const CELL = "Cell of the gastric wall";
const PART = "Part of the stomach";

const basics: Question[] = [
  { id: "g-antrum", targetId: "antrum", prompt: "Name the highlighted part.", answer: "Antrum", accepted: ["gastric antrum", "pyloric antrum", "the antrum"], context: "The part that grinds", explanation: "The antrum belongs to the distal stomach. Its waves churn, grind and push food toward the pylorus.", hint: "It sits just before the pylorus." },
  { id: "g-fundus", targetId: "fundus", prompt: "Name the highlighted part.", answer: "Fundus", accepted: ["gastric fundus", "the fundus"], context: "Part of the reservoir", explanation: "The fundus and the upper part of the body form the proximal stomach, which stores the meal.", hint: "It is the dome at the top." },
  { id: "g-pylorus", targetId: "pylorus", prompt: "Name the highlighted part.", answer: "Pylorus", accepted: ["pyloric sphincter", "the pylorus"], context: "The gate", explanation: "The pylorus doses the chyme sent to the intestine and limits reflux from the duodenum.", hint: "It lies between the antrum and the duodenum." },
  { id: "g-duodenum", targetId: "duodenum", prompt: "Name the highlighted part.", answer: "Duodenum", accepted: ["the duodenum"], context: "Where the chyme goes next", explanation: "The duodenum receives the chyme and answers with secretin and CCK, which slow the stomach.", hint: "The first part of the small intestine." },
  { id: "g-parietal", targetId: "parietal-cell", prompt: "Name the highlighted cell.", answer: "Parietal cell", accepted: ["parietal", "parietal cells", "oxyntic cell", "oxyntic cells"], context: "It makes two products", explanation: "The parietal cell secretes hydrochloric acid and intrinsic factor.", hint: "Acid and intrinsic factor both come from it." },
  { id: "g-chief", targetId: "chief-cell", prompt: "Name the highlighted cell.", answer: "Chief cell", accepted: ["chief", "chief cells", "main cell", "main cells", "peptic cell"], context: "It makes enzymes", explanation: "The chief cell secretes pepsinogen and gastric lipase.", hint: "Its other name is the main cell." },
  { id: "g-gcell", targetId: "g-cell", prompt: "Name the highlighted cell.", answer: "G cell", accepted: ["g", "g cells", "g-cell"], context: "It makes a hormone", explanation: "The G cell secretes gastrin when the stomach is stretched and nutrients arrive.", hint: "Its letter is the first letter of its hormone." },
  { id: "g-dcell", targetId: "d-cell", prompt: "Name the highlighted cell.", answer: "D cell", accepted: ["d", "d cells", "d-cell"], context: "The brake", explanation: "The D cell secretes somatostatin, which inhibits the G cell when acid is high.", hint: "It secretes somatostatin." },
  { id: "g-pacemaker", prompt: "Which cells set the rhythm of the stomach?", answer: "Cajal cells", accepted: ["cajal", "interstitial cells of cajal", "cajal cell"], options: ["Cajal cells", "Chief cells", "G cells", "Mucous cells"], context: "The pacemaker", explanation: "Cajal cells have a spontaneous electrical activity and pass it on to the smooth muscle as slow waves.", hint: "They carry the name of a Spanish scientist." },
  { id: "g-b12", prompt: "What does intrinsic factor help the intestine absorb?", answer: "Vitamin B12", accepted: ["b12"], options: ["Vitamin B12", "Vitamin C", "Iron", "Vitamin K"], context: "Work of the parietal cell", explanation: "Intrinsic factor promotes the absorption of vitamin B12.", hint: "A vitamin with a number." },
];

const detailed: Question[] = [
  { id: "g-ecl", targetId: "ecl-cell", prompt: "Name the highlighted cell.", answer: "ECL cell", accepted: ["ecl", "ecl cells", "enterochromaffin like cell", "enterochromaffin like cells"], context: "It makes histamine", explanation: "Enterochromaffin-like cells secrete histamine, which stimulates the parietal cell.", hint: "Three letters." },
  { id: "g-mucous", targetId: "mucous-cell", prompt: "Name the highlighted cell.", answer: "Mucous cell", accepted: ["mucous", "mucus cell", "mucous cells", "mucus secreting cell", "mucus-secreting cell"], context: "The shield", explanation: "It secretes mucus and bicarbonate, the barrier that keeps hydrogen ions away from the wall.", hint: "It makes a thick, protective layer." },
  { id: "g-vagus", targetId: "vagus", prompt: "Name the highlighted nerve.", answer: "Vagus nerve", accepted: ["vagus", "vagus nerve x", "x", "cranial nerve x"], context: "The nerve of the meal", explanation: "The vagus drives the antrum and acid with acetylcholine, and relaxes the proximal stomach through VIP.", hint: "The tenth cranial nerve." },
  { id: "g-upper", targetId: "upper-body", prompt: "Name the highlighted part.", answer: "Upper body", accepted: ["upper body of the stomach", "upper part of the body", "upper gastric body", "body", "gastric body"], context: "It works with the fundus", explanation: "The upper part of the body belongs to the proximal stomach. It stores food and does not make peristaltic waves.", hint: "Just under the fundus." },
  { id: "g-tone", prompt: "Between meals, what is the steady pressure inside the stomach?", answer: "6 to 7 mmHg", options: ["6 to 7 mmHg", "1 to 2 mmHg", "20 to 25 mmHg", "50 to 60 mmHg"], context: "Proximal stomach at rest", explanation: "A tonic contraction of the proximal stomach keeps the pressure constant at 6 to 7 mmHg.", hint: "Lower than ten." },
  { id: "g-size", prompt: "How small must a solid piece be to leave the stomach?", answer: "Smaller than 2 mm", options: ["Smaller than 2 mm", "Smaller than 1 cm", "Smaller than 5 mm", "Any size"], context: "The pylorus as a sieve", explanation: "During a meal only particles smaller than 2 mm are evacuated.", hint: "Very small." },
  { id: "g-liquid", prompt: "What is the half-emptying time of liquids?", answer: "20 to 30 minutes", options: ["20 to 30 minutes", "2 to 3 minutes", "120 minutes", "180 minutes"], context: "The race out", explanation: "Liquids leave along an exponential curve with a half time of 20 to 30 minutes.", hint: "Less than an hour." },
  { id: "g-mmc", prompt: "Which phase of the migrating motor complex clears large, indigestible pieces?", answer: "Phase III", accepted: ["3", "phase 3", "iii"], options: ["Phase III", "Phase I", "Phase II", "None of them"], context: "The empty stomach", explanation: "In phase III every slow wave carries a burst of action potentials and the pylorus is open.", hint: "The shortest and strongest one." },
  { id: "g-stimulus", prompt: "What is the main stimulus of peristalsis?", answer: "Distension", accepted: ["distention", "stretch", "stretching"], options: ["Distension", "Gastric acid", "Vitamin B12", "Cold"], context: "Why a wave starts", explanation: "Stretching the wall is the main stimulus of peristalsis.", hint: "What a full stomach does to its wall." },
  { id: "g-lipase", prompt: "How much of the ingested fat does gastric lipase digest?", answer: "10 to 30%", options: ["10 to 30%", "Less than 1%", "50 to 60%", "All of it"], context: "Work of the chief cell", explanation: "Gastric lipase hydrolyses 10 to 30% of ingested lipids. The rest is for the pancreas.", hint: "A small share." },
];

const advanced: Question[] = [
  { id: "g-slow", prompt: "What do slow waves do on their own, without action potentials?", answer: "They bring the muscle closer to its threshold, without contracting it", options: ["They bring the muscle closer to its threshold, without contracting it", "They contract the longitudinal layer only", "They open the pylorus", "They release gastrin"], context: "The beat", explanation: "A slow wave is a rhythm of the membrane potential. The contraction needs action potentials on its peak.", hint: "They prepare, they do not act." },
  { id: "g-cck", prompt: "Which hormone strengthens the antral waves and still slows emptying?", answer: "CCK", accepted: ["cholecystokinin"], options: ["CCK", "Motilin", "Secretin", "Somatostatin"], context: "The favourite trap", explanation: "CCK increases antral peristalsis, lowers the pressure and slows emptying.", hint: "It also empties the gallbladder." },
  { id: "g-fast", prompt: "Which pair speeds up emptying?", answer: "Motilin and ghrelin", options: ["Motilin and ghrelin", "Secretin and CCK", "Somatostatin and GIP", "Stress and fat"], context: "Remote control", explanation: "Motilin and ghrelin speed emptying. Secretin, CCK and somatostatin slow it.", hint: "One of them is the hunger hormone." },
  { id: "g-cephalic", prompt: "What carries the cephalic phase of acid secretion?", answer: "The vagus nerve only", options: ["The vagus nerve only", "Secretin from the duodenum", "The sympathetic nerves", "Stretching of the stomach"], context: "Before the first bite", explanation: "The cephalic phase is purely nervous: the vagus acts through acetylcholine and GRP.", hint: "No food has arrived yet." },
  { id: "g-grp", prompt: "Which messenger does the vagus use to make the G cell release gastrin?", answer: "GRP", accepted: ["gastrin releasing peptide"], options: ["GRP", "VIP", "Histamine", "Somatostatin"], context: "Vagus to G cell", explanation: "The vagus reaches the G cell with GRP and the parietal cell with acetylcholine.", hint: "Its name says exactly what it does." },
  { id: "g-vip", prompt: "How does the vagus relax the proximal stomach?", answer: "Through inhibitory fibres that release VIP", options: ["Through inhibitory fibres that release VIP", "Through acetylcholine", "Through GRP and gastrin", "Through histamine"], context: "Making room", explanation: "The same nerve can do both: acetylcholine contracts, the inhibitory fibres relax through VIP.", hint: "Three letters, and it is not GRP." },
  { id: "g-gate", prompt: "A wave comes close to the pylorus during a meal. What happens to solid food?", answer: "The pylorus closes and food is thrown back and ground", options: ["The pylorus closes and food is thrown back and ground", "The pylorus opens wide and all of it leaves", "The wave stops in the antrum", "Food returns to the oesophagus"], context: "The grinder", explanation: "The pylorus is open when the wave starts and closes as it approaches. The food shoots back and is ground.", hint: "Think of a hammer against a closed door." },
  { id: "g-intestinal", prompt: "What is the main effect of the intestinal phase on acid?", answer: "It inhibits it", options: ["It inhibits it", "It starts it", "It doubles it", "It has no effect"], context: "The end of the meal", explanation: "Acid, fats, hypertonic or sugary solutions in the intestine trigger the brakes, among them secretin and CCK.", hint: "The duodenum protects itself." },
  { id: "g-rate", prompt: "Where are slow waves most frequent?", answer: "Duodenum", accepted: ["the duodenum"], options: ["Duodenum", "Fundus", "Antrum", "Oesophagus"], context: "The beat", explanation: "The course gives 12 cycles per minute in the duodenum. The oesophagus has none.", hint: "Just after the pylorus." },
  { id: "g-iron", prompt: "What does acid do to dietary iron?", answer: "It turns ferric iron into ferrous iron", options: ["It turns ferric iron into ferrous iron", "It turns ferrous iron into ferric iron", "It destroys it", "It binds it to intrinsic factor"], context: "Work of the acid", explanation: "Acid converts ferric iron into ferrous iron. It also ionises calcium, which helps its absorption.", hint: "From 3+ to 2+." },
];

export const gastric: PhysiologyLesson = {
  id: "gastric-physiology", title: "Gastric physiology", short: "Gastric physiology", eyebrow: "Digestive",
  home: ["fundus", "upper-body", "lower-body", "antrum", "pylorus", "duodenum"],
  structures: [
    { id: "fundus", label: "Fundus", group: PART, color: "#d9998a", description: "The dome. With the upper body it forms the proximal stomach, the reservoir." },
    { id: "upper-body", label: "Upper body", group: PART, color: "#d4917f", description: "Stores food with the fundus. A steady squeeze, no waves." },
    { id: "lower-body", label: "Lower body", group: PART, color: "#cb8471", description: "Waves start here, in the middle of the stomach." },
    { id: "antrum", label: "Antrum", group: PART, color: "#bf7462", description: "The pump and the grinder of the distal stomach." },
    { id: "pylorus", label: "Pylorus", group: PART, color: "#a85a4c", description: "The gate. It doses the chyme and limits reflux from the duodenum." },
    { id: "duodenum", label: "Duodenum", group: PART, color: "#d8b08a", description: "Receives the chyme and sends the brakes: secretin and CCK." },
    { id: "oesophagus", label: "Oesophagus", group: PART, color: "#c98f86", description: "Brings the food. It has no slow waves." },
    { id: "vagus", label: "Vagus nerve", group: "Nerve", color: "#e0b93a", description: "Drives waves and acid with acetylcholine. Relaxes the reservoir through VIP." },
    { id: "parietal-cell", label: "Parietal cell", group: CELL, color: "#d98f80", description: "Secretes hydrochloric acid and intrinsic factor." },
    { id: "chief-cell", label: "Chief cell", group: CELL, color: "#9fb3d1", description: "Secretes pepsinogen and gastric lipase." },
    { id: "mucous-cell", label: "Mucous cell", group: CELL, color: "#cfd8cf", description: "Secretes mucus and bicarbonate, the shield of the wall." },
    { id: "g-cell", label: "G cell", group: CELL, color: "#e2bd6b", description: "Secretes gastrin." },
    { id: "ecl-cell", label: "ECL cell", group: CELL, color: "#c3a3cf", description: "Secretes histamine." },
    { id: "d-cell", label: "D cell", group: CELL, color: "#a9a29a", description: "Secretes somatostatin, the brake." },
    ...GLAND,
  ],
  sections: [],
  viewFor: Object.fromEntries(GLAND.map((item) => [item.id, "gland"])),
  chapters: [
    {
      id: "store", title: "Making room", bets: [
        { id: "store-1", ask: "A big meal lands. Which part stretches to store it?", options: ["Fundus and upper body", "Antrum", "Pylorus"], why: "This is the proximal stomach, the reservoir. The distal stomach is the pump.", after: { drive: { on: true, meal: "solid", pace: .4 }, focus: ["fundus", "upper-body"] } },
        { id: "store-2", ask: "What does the wall of the reservoir do when food arrives?", options: ["It relaxes", "It squeezes", "Nothing"], why: "This is receptive relaxation, also called adaptive relaxation. Inhibitory fibres of the vagus cause it by releasing VIP.", before: { drive: { on: false, meal: null } }, after: { drive: { on: true, meal: "solid", signals: ["vip"], pace: .4 }, focus: ["fundus", "upper-body", "vagus"] } },
        { id: "store-3", ask: "Between meals, what is the reservoir doing?", options: ["A steady squeeze, with no waves", "Strong waves", "Nothing at all"], why: "A tonic contraction keeps the pressure constant at 6 to 7 mmHg. There is no peristalsis in this part.", after: { drive: { on: false, meal: null }, focus: ["fundus", "upper-body"] } },
      ],
      keep: ["Proximal stomach: fundus and upper body. It stores.", "Distal stomach: lower body and antrum. It pumps.", "A meal arrives: the reservoir relaxes (vagus, VIP)."],
    },
    {
      id: "beat", title: "The electric beat", bets: [
        { id: "beat-1", ask: "Cajal cells send slow waves, and nothing else. Does the stomach contract?", options: ["No", "Yes, at every wave", "Yes, but only the antrum"], why: "Look at the line: the rhythm is there and the wall stays still. A slow wave alone does not contract the muscle.", after: { drive: { on: true, silent: true }, overlay: "beat" } },
        { id: "beat-2", ask: "Now action potentials ride on top of each slow wave. What happens?", options: ["The wall contracts", "The rhythm stops", "Nothing changes"], why: "The action potentials do the mechanical work. Every burst on the line launches a ring of contraction.", before: { drive: { on: true, silent: true }, overlay: "beat" }, after: { drive: { on: true, phase: "III" }, overlay: "beat" } },
        { id: "beat-3", ask: "Where is the rhythm fastest?", options: ["Duodenum", "Fundus", "Antrum"], why: "The course gives 12 cycles per minute in the duodenum, 7 in the ileum, 3 in the fundus and 1.5 in the antrum.", after: { drive: { on: true, silent: true }, focus: ["duodenum"], overlay: "places" } },
        { id: "beat-4", ask: "Which one has no slow waves at all?", options: ["Oesophagus", "Ileum", "Antrum"], why: "There are no slow waves in the oesophagus. Its line stays flat.", before: { overlay: undefined }, after: { drive: { on: true, silent: true }, focus: ["oesophagus"], overlay: "places" } },
      ],
      keep: ["Cajal cells are the pacemaker. They are not contractile.", "Slow wave alone: no contraction.", "Slow wave with action potentials: contraction."],
      exam: "Slow waves are not action potentials. They only make the threshold easier to reach. Watch for made-up frequencies too.",
    },
    {
      id: "empty", title: "The empty stomach", bets: [
        { id: "empty-1", ask: "You have not eaten for hours. How often does the cleaning cycle come back?", options: ["Every 1 to 2 hours", "Every 5 minutes", "Once a day"], why: "This is the migrating motor complex, the MMC. It has three phases and only runs between meals.", after: { drive: { on: true, phase: "II" }, overlay: "beat" } },
        { id: "empty-2", ask: "A cherry stone is stuck. Which phase gets it out?", options: ["Phase III", "Phase I", "Phase II"], why: "In phase III every slow wave carries a burst and the pylorus is open. Watch the stone go. It lasts only 5 to 10 minutes.", before: { drive: { on: true, phase: "I", stone: true }, overlay: "beat" }, after: { drive: { on: true, phase: "III", stone: true }, overlay: "beat", focus: ["pylorus"] } },
        { id: "empty-3", ask: "Which phase lasts longest?", options: ["Phase I, the quiet one", "Phase II, the irregular one", "Phase III, the strong one"], why: "Phase I lasts 45 to 60 minutes, with slow waves only. Phase II lasts 30 to 45 minutes. Phase III lasts 5 to 10 minutes.", after: { drive: { on: true, phase: "I" }, overlay: "beat" } },
        { id: "empty-4", ask: "In the middle of it, you take a bite. What happens to the cycle?", options: ["It stops", "It speeds up", "It goes on as before"], why: "Eating inhibits the MMC. The stomach changes to its meal programme.", before: { drive: { on: true, phase: "III" }, overlay: "beat" }, after: { drive: { on: true, meal: "solid", pace: 1 }, overlay: "beat" } },
      ],
      keep: ["Phase I: slow waves only, pylorus moderately closed.", "Phase II: a few bursts, pylorus closed.", "Phase III: a burst on every wave, pylorus open, big pieces leave.", "Hunger cramps come 12 to 24 hours after the last meal."],
    },
    {
      id: "grind", title: "The grinder", bets: [
        { id: "grind-1", ask: "A wave has just started in the body. How is the pylorus?", options: ["Open", "Closed"], why: "Open. The pressure difference is small, but enough for liquids and very small pieces to slip through.", before: { drive: { on: true, meal: "solid", holdAt: .56, pace: 1 }, focus: [] }, after: { drive: { on: true, meal: "solid", holdAt: .6, pace: 1 }, focus: ["pylorus"] } },
        { id: "grind-2", ask: "The wave now reaches the antrum. What does the pylorus do?", options: ["It closes", "It opens wider"], why: "It closes. The food hits a shut door, shoots back and is ground. This repeats until the pieces are small.", before: { drive: { on: true, meal: "solid", holdAt: .72, pace: 1 }, focus: [] }, after: { drive: { on: true, meal: "solid", pace: 1 }, focus: ["antrum", "pylorus"] } },
        { id: "grind-3", ask: "How small must a piece be to get through?", options: ["Under 2 mm", "Under 1 cm", "Under 5 mm"], why: "Only particles under 2 mm leave during a meal. The antrum and the duodenum must also be coordinated.", after: { drive: { on: true, meal: "solid", pace: 5 }, focus: ["pylorus"] } },
        { id: "grind-4", ask: "What is the main thing that starts a peristaltic wave?", options: ["Stretching of the wall", "Acid", "Gravity"], why: "Distension is the main stimulus. A ring forms and pushes what lies in front of it away from the mouth.", after: { drive: { on: true, meal: "solid", pace: 2 }, focus: ["lower-body", "antrum"] } },
      ],
      keep: ["Wave starts: pylorus open, liquids pass.", "Wave arrives: pylorus closed, solids are thrown back and ground.", "Under 2 mm: allowed out."],
      exam: "Mixing waves churn the content, while peristaltic waves push it. Acid does not start peristalsis: distension does.",
    },
    {
      id: "race", title: "The race out", bets: [
        { id: "race-1", ask: "Water, a solid meal and a fatty meal. Which one leaves first?", options: ["Water", "The solid meal", "The fatty meal"], why: "Half the water is gone in 20 to 30 minutes, along an exponential curve.", before: { drive: { on: false, meal: null } }, after: { drive: { on: true, meal: "water" }, overlay: "race" } },
        { id: "race-2", ask: "Two hours after a digestible solid meal, how much is still inside?", options: ["Half", "Almost nothing", "Almost all"], why: "The half time of digestible solids is 120 minutes. It is 180 minutes for solids that cannot be digested.", after: { drive: { on: true, meal: "solid", pace: 10 }, overlay: "race" } },
        { id: "race-3", ask: "And fat?", options: ["It leaves the slowest", "It leaves with the water", "It never leaves"], why: "Fat has a half time of 180 minutes. A fatty meal stays with you.", after: { drive: { on: true, meal: "fat", pace: 14 }, overlay: "race" } },
        { id: "race-4", ask: "What mainly pushes liquids out?", options: ["The pressure difference with the duodenum", "Antral grinding", "Bile"], why: "Liquids follow the pressure gradient between the proximal stomach and the duodenum. Solids depend on antral peristalsis.", after: { drive: { on: true, meal: "water" }, focus: ["fundus", "upper-body", "duodenum"], overlay: "race" } },
      ],
      keep: ["Liquids: 20 to 30 minutes, pressure gradient.", "Digestible solids: 120 minutes, antral waves.", "Fat and indigestible solids: 180 minutes."],
      exam: "Fat slows emptying and so does acid in the duodenum. For solids, both the size and the nature of the pieces count.",
      note: "The course gives only the half time for solids and fat, so their curves are drawn as straight lines.",
    },
    {
      id: "control", title: "Remote control", bets: [
        { id: "control-1", ask: "The vagus fires. What happens to emptying?", options: ["It speeds up", "It slows down", "Nothing"], why: "Acetylcholine tightens the reservoir, strengthens the antral waves and speeds emptying.", before: { drive: { on: true, meal: "solid", signals: [], pace: 2 } }, after: { drive: { on: true, meal: "solid", signals: ["vagus"] }, focus: ["vagus", "antrum"] } },
        { id: "control-2", ask: "The exam is in ten minutes and you are stressed. Your stomach…", options: ["empties more slowly", "empties faster", "does not care"], why: "Stress and pain slow emptying, wherever they come from. The sympathetic system does the same.", after: { drive: { on: true, meal: "solid", signals: ["stress", "sympathetic"] } } },
        { id: "control-3", ask: "Fat reaches the duodenum and CCK is released. What happens to the antral waves?", options: ["They get stronger", "They get weaker", "They stop"], why: "Here is the trap. CCK strengthens the antrum and still slows emptying. More grinding, less leaving.", after: { drive: { on: true, meal: "fat", signals: ["cck"] }, focus: ["antrum"], overlay: "beat" } },
        { id: "control-4", ask: "Secretin arrives. Which of these goes up?", options: ["None of them", "Emptying", "Antral waves", "Pressure"], why: "Secretin and somatostatin lower all three: pressure, waves and emptying.", after: { drive: { on: true, meal: "solid", signals: ["secretin"] }, overlay: "beat" } },
        { id: "control-5", ask: "Which hormone raises the pressure and speeds emptying?", options: ["Motilin", "CCK", "Somatostatin", "GIP"], why: "Motilin does both. Ghrelin, the hunger hormone, also speeds emptying.", after: { drive: { on: true, meal: "solid", signals: ["motilin"] } } },
      ],
      keep: ["Faster: vagus, motilin, ghrelin.", "Slower: sympathetic, stress, CCK, secretin, somatostatin.", "Stronger antral waves: vagus, gastrin, CCK.", "Lower pressure: gastrin, CCK, secretin, somatostatin, VIP and GIP. Only motilin raises it."],
      exam: "Cholinergic stimulation speeds emptying. Fat and acid in the duodenum slow it.",
    },
    {
      id: "acid", title: "Making acid", bets: [
        { id: "acid-1", ask: "You smell bread. The stomach is empty. What happens to acid?", options: ["It rises already", "Nothing before the first bite", "It falls"], why: "This is the cephalic phase, purely nervous. The vagus stimulates the parietal cell with acetylcholine and the G cell with GRP.", before: { view: "wall", wall: {} }, after: { view: "wall", wall: { smell: true } } },
        { id: "acid-2", ask: "Same smell, but the vagus is cut. And now?", options: ["No acid response", "The same response", "More acid"], why: "The cephalic phase has no other road. Without the vagus the message never arrives.", before: { view: "wall", wall: { cut: true } }, after: { view: "wall", wall: { smell: true, cut: true }, focus: ["vagus"] } },
        { id: "acid-3", ask: "Food stretches the stomach. Which cell answers with a hormone that drives acid?", options: ["G cell", "D cell", "Chief cell"], why: "The G cell releases gastrin. Acetylcholine and histamine push the parietal cell at the same time.", before: { view: "wall", wall: {} }, after: { view: "wall", wall: { food: true, noBrake: true }, focus: ["g-cell", "parietal-cell"] } },
        { id: "acid-4", ask: "At the end of the meal acid is at its peak. Which cell pulls the brake?", options: ["D cell", "ECL cell", "Parietal cell"], why: "Acid itself wakes the D cell. It releases somatostatin, the G cell goes quiet and acid falls. The stomach brakes itself.", before: { view: "wall", wall: { food: true, noBrake: true } }, after: { view: "wall", wall: { food: true }, focus: ["d-cell", "g-cell"] } },
        { id: "acid-5", ask: "Acid and fat now enter the duodenum. What happens to acid secretion?", options: ["It falls", "It rises", "It stays the same"], why: "This is the intestinal phase, mainly inhibitory. The intestine answers with hormones such as secretin and CCK.", before: { view: "wall", wall: { food: true } }, after: { view: "wall", wall: { food: true, duodenum: true } } },
      ],
      keep: ["Cephalic phase: vagus only.", "Gastric phase: distension and nutrients, G cell, gastrin.", "Intestinal phase: mainly a brake.", "Three pushes on the parietal cell: acetylcholine, gastrin, histamine. One brake on the G cell: somatostatin."],
      exam: "Gastrin stimulates acid. Know the three phases in order and what drives each one.",
    },
    {
      id: "juice", title: "What the juice does", bets: [
        { id: "juice-1", ask: "Take the acid away. What happens to pepsinogen?", options: ["It stays inactive", "It works better", "It becomes gastrin"], why: "Pepsinogen needs an acidic environment to become pepsin.", before: { view: "wall", wall: {} }, after: { view: "wall", wall: {}, focus: ["chief-cell"] } },
        { id: "juice-2", ask: "Without intrinsic factor, what is no longer absorbed well?", options: ["Vitamin B12", "Vitamin C", "Glucose"], why: "The parietal cell makes intrinsic factor, which promotes the absorption of vitamin B12 in the intestine.", after: { view: "wall", wall: { food: true }, focus: ["parietal-cell"] } },
        { id: "juice-3", ask: "Why does the acid not burn the wall?", options: ["Mucus and bicarbonate cover it", "The acid is too weak", "Bile neutralises it"], why: "Mucous cells build a barrier that stops hydrogen ions from coming back into the wall.", after: { view: "wall", wall: { food: true }, focus: ["mucous-cell"] } },
        { id: "juice-4", ask: "How much of the fat does gastric lipase digest?", options: ["10 to 30%", "None", "Almost all"], why: "A small first share. The pancreas does the rest.", after: { view: "wall", wall: { food: true }, focus: ["chief-cell"] } },
      ],
      keep: ["Acid activates pepsinogen and slows bacteria.", "Acid turns ferric iron into ferrous iron and ionises calcium.", "Acid triggers secretin.", "Volume of gastric juice: 1 to 1.5 L."],
    },
  ],
  goals: [
    { id: "fast", title: "Empty a meal faster with a hormone", hint: "Serve a meal, then find a hormone that speeds emptying.", done: "Motilin and ghrelin are the two that do it.", view: "stomach" },
    { id: "trap", title: "Stronger waves, slower emptying", hint: "One hormone does both at once.", done: "That is CCK, the favourite trap.", view: "stomach" },
    { id: "quiet", title: "Calm everything with one hormone", hint: "Pressure, waves, emptying and acid must all fall.", done: "Secretin or somatostatin. Both lower everything.", view: "stomach" },
    { id: "smell", title: "Make acid with an empty stomach", hint: "Think of the phase that comes before the first bite.", done: "The cephalic phase: the vagus alone is enough.", view: "wall" },
    { id: "runaway", title: "Let acid run away", hint: "Take away what stops it at the end of a meal.", done: "Without D cells nothing holds the G cell back.", view: "wall" },
  ],
  levels: { Basics: "Recognise the parts and the cells.", Detailed: "Numbers, phases and roles.", Advanced: "Mechanisms and exam traps." },
  sets: { Basics: basics, Detailed: detailed, Advanced: advanced },
  relations: [
    { prompt: "Which cell makes both acid and intrinsic factor?", options: ["Chief cell", "Parietal cell", "G cell", "Mucous cell"], answer: 1, why: "The parietal cell makes both." },
    { prompt: "Which messenger comes from the ECL cell?", options: ["Gastrin", "GRP", "Histamine", "Somatostatin"], answer: 2, why: "ECL cells secrete histamine, which pushes the parietal cell." },
    { prompt: "Who tells the G cell to stop?", options: ["The D cell", "The ECL cell", "The chief cell", "The mucous cell"], answer: 0, why: "Somatostatin from the D cell inhibits the G cell when acid is high." },
    { prompt: "Which part of the stomach has no peristaltic waves?", options: ["Antrum", "Lower body", "Pylorus", "Fundus"], answer: 3, why: "The fundus belongs to the reservoir. It only keeps a steady tone." },
  ],
  pathways: [
    { id: "meal", title: "Food from the first bite to the duodenum", steps: [{ label: "Oesophagus", structureId: "oesophagus" }, { label: "Fundus, stored", structureId: "fundus" }, { label: "Lower body, waves start", structureId: "lower-body" }, { label: "Antrum, ground", structureId: "antrum" }, { label: "Pylorus, sorted by size", structureId: "pylorus" }, { label: "Duodenum", structureId: "duodenum" }], note: "Only particles under 2 mm go through during a meal." },
    { id: "acid", title: "Acid from the vagus to the brake", steps: [{ label: "Vagus nerve", structureId: "vagus" }, { label: "G cell, gastrin", structureId: "g-cell" }, { label: "Parietal cell, acid", structureId: "parietal-cell" }, { label: "D cell, somatostatin", structureId: "d-cell" }], note: "Acid wakes the D cell, which calms the G cell. The loop closes itself." },
  ],
  teach: {
    prompt: "Tell the story of a sandwich in the stomach, from its smell to the duodenum, without looking.",
    points: ["The smell starts acid through the vagus", "The reservoir relaxes to make room", "Slow waves with action potentials drive the antrum", "The pylorus closes and the pieces are ground under 2 mm", "Gastrin rises, then somatostatin brakes", "Secretin and CCK slow the stomach from the duodenum"],
  },
  reviewKey: "gastric-physiology-v1",
};

export const PHYSIOLOGY: PhysiologyLesson[] = [gastric];
