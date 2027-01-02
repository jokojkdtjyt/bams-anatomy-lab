import type { Question } from "../content";
import type { Lesson, LessonStructure } from "../types";
import { name, part, pick } from "./make";

// Written from "Macro-elements, trace elements", Biochemistry, Algiers.
// Ferritin, transferrin and the enzymes have their real fold (Protein Data Bank). The cells are drawn by BAMS (tools/make_minerals.py).
// The exam questions themselves stay in BAMS.

type View = [number, number, number];
const FRONT: View = [0.05, 0.12, 1], TILT: View = [0.1, 0.16, 1];
const inScene = (scene: string, group: string, list: [id: string, label: string, color: string, description: string, more?: Partial<LessonStructure>][]): LessonStructure[] =>
  list.map(([id, label, color, description, more]) => part(id, label, group, color, description, { scene, ...more }));

const structures: LessonStructure[] = [
  ...inScene("salts", "Macro-elements", [
    ["sodium", "Sodium", "#f0b429", "Na+. 142 mEq per litre outside the cells, less than 10 inside."],
    ["chloride", "Chloride", "#6fbf73", "Cl-. It follows sodium. 102 mEq per litre outside the cells."],
    ["potassium", "Potassium", "#9a5fc9", "K+. About 150 mEq per litre inside the cells, 4.5 to 5 outside."],
    ["calcium", "Calcium", "#d9d2bd", "Ca2+. Very little in the cells, about 1 kg in the bones."],
    ["magnesium", "Magnesium", "#3fa7a0", "Mg2+. Almost all of it is inside cells and bone."],
    ["phosphate", "Phosphate", "#e07a3f", "One phosphorus with four oxygens. In the body, phosphorus is always phosphate."],
  ]),
  ...inScene("salts", "Cell membrane", [
    ["cell-membrane", "Cell membrane", "#e8c27a", "Two layers of lipids. Outside is above, inside is below."],
    ["sodium-pump", "Sodium-potassium pump", "#7f6fc4", "It pushes sodium out and brings potassium in."],
    ["potassium-channel", "Potassium channel", "#4f9fb8", "A tunnel for potassium."],
  ]),
  ...inScene("body", "Organs of the minerals", [
    ["bones", "Bones and bone marrow", "#e3d6b8", "Calcium and phosphate make the bone hard. The marrow makes the red cells."],
    ["teeth", "Teeth", "#f0ead8", "Fluorine makes them harder."],
    ["duodenum", "Duodenum", "#e0a07a", "Iron is absorbed here."],
    ["jejunum", "Jejunum", "#e8b79a", "With the duodenum, it absorbs zinc."],
    ["stomach", "Stomach", "#d98a72", "Copper starts to be absorbed here."],
    ["liver", "Liver", "#b5574a", "The main store of iron and copper. It makes transferrin and ceruloplasmin."],
    ["bile-duct", "Gallbladder and bile duct", "#7fa552", "Most trace elements leave with the bile."],
    ["spleen", "Spleen", "#8a5f9f", "Its macrophages recycle old red cells."],
    ["kidneys", "Kidneys", "#a8554f", "They adjust sodium, potassium, phosphate and magnesium."],
    ["pancreas", "Pancreas", "#eec27e", "Its insulin is stored with zinc. Too much iron damages it."],
    ["thyroid", "Thyroid gland", "#c9607a", "It builds its hormones with iodine."],
    ["heart", "Heart", "#c4463f", "It suffers from too much iron and from too little selenium."],
  ]),
  ...inScene("door", "Doors for iron", [
    ["dcytb", "Duodenal cytochrome B", "#e0796b", "Dcytb. It changes Fe3+ into Fe2+, outside the cell."],
    ["dmt1", "DMT1", "#4f8fd0", "Divalent metal transporter 1. It brings Fe2+ in, together with a proton."],
    ["ferroportin", "Ferroportin", "#3fa58a", "FPN. The only way out for iron."],
    ["hephaestin", "Hephaestin", "#c77fb8", "It changes Fe2+ back into Fe3+ at the exit."],
    ["hepcidin", "Hepcidin", "#d63f5c", "A small hormone. It closes ferroportin."],
  ]),
  ...inScene("door", "Iron and its carriers", [
    ["iron-3", "Ferric iron", "#b5481f", "Fe3+, in rust colour. The form in food, in transferrin and in the stores."],
    ["iron-2", "Ferrous iron", "#3f9f57", "Fe2+, in green. The form that crosses membranes."],
    ["door-ferritin", "Ferritin of the gut cell", "#d9a24a", "It keeps the iron that is not needed now."],
    ["door-transferrin", "Transferrin in the blood", "#7f9fe0", "It carries two Fe3+."],
  ]),
  ...inScene("door", "The duodenal cell", [
    ["gut-cell", "Inside of the enterocyte", "#f7dccb", "A cell of the lining of the duodenum."],
    ["apical-membrane", "Apical membrane", "#e8c27a", "The side of the food."],
    ["basal-membrane", "Basolateral membrane", "#dcb56a", "The side of the blood."],
    ["microvilli", "Microvilli", "#f0c8a8", "The brush border. Only a few are drawn."],
    ["gut-cell-nucleus", "Nucleus of the enterocyte", "#a58cc9", "It makes more doors when iron is low."],
    ["lysosome", "Lysosome", "#b9a36a", "It destroys ferroportin when hepcidin is bound to it."],
    ["door-vessel", "Blood capillary", "#e58a84", "It takes the iron away."],
    ["door-blood", "Red cells of the capillary", "#c4302b", "Two thirds of the iron of the body is in the red cells."],
  ]),
  ...inScene("macro", "Recycling iron", [
    ["old-red-cell", "Old red cells", "#c4302b", "At the end of their life, macrophages eat them."],
    ["phagosome", "Phagocytic vesicle", "#f0cdb8", "The pocket where the red cell is digested."],
    ["haem-oxygenase", "Haem oxygenase", "#e0a13f", "HO-1. It opens the haem and frees the iron."],
    ["macro-ferritin", "Ferritin of the macrophage", "#d9a24a", "It keeps the recycled iron."],
    ["macro-ferroportin", "Ferroportin of the macrophage", "#3fa58a", "The same way out as in the gut cell."],
    ["ceruloplasmin", "Ceruloplasmin", "#4f7fd0", "A blood protein with copper. It changes Fe2+ into Fe3+."],
    ["iron-2b", "Ferrous iron in the macrophage", "#3f9f57", "Fe2+, freed from the haem."],
    ["iron-3b", "Ferric iron outside the macrophage", "#b5481f", "Fe3+, ready for transferrin."],
    ["macro-transferrin", "Transferrin near the macrophage", "#7f9fe0", "It takes the iron back to the bone marrow."],
    ["macrophage", "Macrophage", "#cfd9ee", "Cut open. Found in the spleen, the liver and the marrow."],
    ["macrophage-nucleus", "Nucleus of the macrophage", "#8f7fc0", "Pushed to one side."],
  ]),
  ...inScene("ferritin", "Ferritin", [
    ["ferritin-h", "H subunits", "#d98a4a", "Heavy, many in the heart. The acidic form."],
    ["ferritin-l", "L subunits", "#f0c070", "Light, many in the liver. The basic form."],
    ["ferritin-core", "Iron core", "#8a3a14", "Up to 4,500 atoms of iron, as hydrated iron oxide with phosphate."],
  ]),
  ...inScene("transferrin", "Transferrin", [
    ["transferrin", "Transferrin", "#7f9fe0", "A beta-globulin made by the liver. Two lobes, one iron in each."],
    ["transferrin-iron", "The two Fe3+ of transferrin", "#b5481f", "Ferric iron only."],
    ["transferrin-hands", "Amino acids that hold the iron", "#f0c43a", "Four amino acids hold each iron like a hand."],
  ]),
  ...inScene("enzymes", "Proteins that need a metal", [
    ["carbonic-anhydrase", "Carbonic anhydrase", "#5aa9c9", "It needs zinc. It makes acid and bicarbonate from CO2 and water."],
    ["insulin", "Insulin", "#8fb35a", "Six molecules stay together around zinc."],
    ["superoxide-dismutase", "Superoxide dismutase", "#c77fb8", "SOD. It fights free radicals, with copper and zinc."],
    ["glutathione-peroxidase", "Glutathione peroxidase", "#e0925a", "GPx. It protects membranes, with selenium."],
  ]),
  ...inScene("enzymes", "Their metals", [
    ["anhydrase-zinc", "Zinc of carbonic anhydrase", "#7d8796", "In the middle of the active site."],
    ["insulin-zinc", "Zinc of insulin", "#7d8796", "In the middle of the ring."],
    ["dismutase-copper", "Copper of superoxide dismutase", "#d9803a", "The atom that does the work."],
    ["dismutase-zinc", "Zinc of superoxide dismutase", "#7d8796", "It keeps the shape."],
    ["peroxidase-selenium", "Selenium of glutathione peroxidase", "#f0b429", "It is part of an amino acid, selenocysteine."],
  ]),
  ...inScene("copper", "Doors for copper", [
    ["atp7a", "ATP7A", "#3fa58a", "The Menkes protein. It sends copper from the gut cell to the blood."],
    ["ctr1", "CTR1", "#8f6fc9", "It brings copper into the liver cell."],
    ["atp7b", "ATP7B", "#d65f7a", "The Wilson protein. It loads copper on ceruloplasmin and sends the excess to the bile."],
  ]),
  ...inScene("copper", "Copper and its carriers", [
    ["copper", "Copper", "#d9803a", "About 2 mg are needed each day."],
    ["copper-ceruloplasmin", "Ceruloplasmin with its copper", "#4f7fd0", "It carries 95 % of the copper of the blood. Six to eight copper atoms each."],
    ["albumin", "Albumin", "#c9c2a8", "With histidine, it carries copper from the gut to the liver."],
    ["copper-store", "Metallothionein", "#d9b25a", "It stores copper, zinc and manganese."],
  ]),
  ...inScene("copper", "From the gut to the liver", [
    ["copper-gut-cell", "Gut cell", "#f7dccb", "Left."],
    ["portal-blood", "Portal blood", "#d5def2", "Middle."],
    ["liver-cell", "Liver cell", "#ecc9b4", "Right."],
    ["copper-membranes", "Membranes of the two cells", "#e8c27a", "Two layers of lipids each."],
    ["golgi", "Golgi apparatus", "#e6a8b8", "Ceruloplasmin is finished here."],
    ["bile-canaliculus", "Bile canaliculus", "#a8b04a", "The way out for the copper in excess."],
  ]),
];

const basics: Question[] = [
  name("te-b-sodium", "sodium", "Sodium", ["na", "na+"], "The main ion outside the cells", "142 mEq per litre outside, less than 10 inside.", "Table salt."),
  name("te-b-potassium", "potassium", "Potassium", ["k", "k+"], "The main ion inside the cells", "About 150 mEq per litre inside.", "Its symbol is K."),
  name("te-b-dmt1", "dmt1", "DMT1", ["divalent metal transporter 1", "dmt 1", "divalent metal transporter"], "On the side of the food", "It carries ferrous iron, Fe2+, with a proton.", "Three letters and a number."),
  name("te-b-ferroportin", "ferroportin", "Ferroportin", ["fpn", "feroportin"], "On the side of the blood", "It is the way out for iron, in gut cells and in macrophages.", "A port for iron."),
  name("te-b-core", "ferritin-core", "Iron core", ["iron", "core", "the iron core"], "In the hollow of ferritin", "Up to 4,500 atoms of iron.", "What ferritin is made to keep."),
  name("te-b-thyroid", "thyroid", "Thyroid gland", ["thyroid", "the thyroid"], "It needs iodine", "Iodine is part of the thyroid hormones.", "In the neck."),
  name("te-b-liver", "liver", "Liver", ["the liver"], "The main store of iron", "It also makes transferrin, ceruloplasmin and hepcidin.", "The largest gland."),
  pick("te-b-units", "Trace elements are measured in", ["milligrams or micrograms", "kilograms", "tens of grams", "litres"], "Two families", "Macro-elements are counted in grams or tenths of a gram. Trace elements in milligrams or micrograms.", "Oligos means small."),
  pick("te-b-list", "Which one is a macro-element?", ["Magnesium", "Manganese", "Copper", "Selenium"], "Two families", "Magnesium is a macro-element. Manganese is a trace element.", "Read the names slowly."),
  pick("te-b-where", "Where is dietary iron absorbed?", ["In the duodenum", "In the colon", "In the oesophagus", "In the gallbladder"], "Iron", "Through the cells of the duodenum.", "Just after the stomach."),
  pick("te-b-most", "Where is most of the iron of the body?", ["In the haemoglobin of red cells", "In plasma transferrin", "In the teeth", "In the bile"], "Iron", "Two thirds of about 4 g. Only 0.1 % is carried by transferrin.", "It gives blood its colour."),
  pick("te-b-fluor", "Which trace element protects the teeth?", ["Fluorine", "Iodine", "Cobalt", "Copper"], "Others", "It makes fluorapatite, which resists better.", "Look at your toothpaste."),
];
const detailed: Question[] = [
  name("te-d-dcytb", "dcytb", "Duodenal cytochrome B", ["dcytb", "duodenal cytochrome b reductase", "cytochrome b"], "The first step", "It reduces Fe3+ to Fe2+ on the outer face of the apical membrane.", "A cytochrome of the duodenum."),
  name("te-d-hephaestin", "hephaestin", "Hephaestin", ["hephestin", "haephestin"], "Beside ferroportin", "It oxidises Fe2+ to Fe3+ so that transferrin can take it.", "It has the name of the Greek god of smiths."),
  name("te-d-hepcidin", "hepcidin", "Hepcidin", ["hepcidine"], "A small hormone", "It binds ferroportin, which is then destroyed in the lysosome.", "It comes from the liver: hep."),
  name("te-d-cerulo", "ceruloplasmin", "Ceruloplasmin", ["caeruloplasmin"], "Outside the macrophage, with copper on it", "It oxidises Fe2+ to Fe3+. It links copper and iron.", "Caeruleus means blue."),
  name("te-d-ho", "haem-oxygenase", "Haem oxygenase", ["heme oxygenase", "ho-1", "ho1", "heme oxygenase 1", "haem oxygenase 1"], "Beside the vesicle of the macrophage", "HO-1 breaks the haem and frees the iron.", "It acts on haem, with oxygen."),
  name("te-d-atp7b", "atp7b", "ATP7B", ["wilson protein", "atp 7b"], "In the liver cell", "B for the liver side: Wilson disease.", "The second letter of the alphabet."),
  name("te-d-atp7a", "atp7a", "ATP7A", ["menkes protein", "atp 7a"], "At the exit of the gut cell", "A for the first cell: Menkes syndrome.", "The first letter of the alphabet."),
  name("te-d-gpx", "glutathione-peroxidase", "Glutathione peroxidase", ["gpx", "gsh-px"], "The enzyme with selenium", "It protects the membranes from oxidation.", "G, P, x."),
  name("te-d-sod", "superoxide-dismutase", "Superoxide dismutase", ["sod"], "The enzyme with copper and zinc", "It removes superoxide, a free radical.", "Three letters."),
  pick("te-d-tsat", "How is the saturation of transferrin calculated?", ["Serum iron × 100 / TIBC", "TIBC × 100 / serum iron", "Ferritin × 25", "Serum iron × transferrin"], "Blood tests", "And TIBC = 25 × transferrin in g/L.", "The part that is full, over what could be full."),
  pick("te-d-first", "Which test falls first when iron runs low?", ["Ferritin", "Haemoglobin", "Serum iron", "The size of the red cells"], "Iron deficiency", "The stores empty first. Serum iron falls next, haemoglobin last.", "Think of the store."),
  pick("te-d-vitc", "What does vitamin C do to absorption?", ["More iron, less copper", "Less iron, more copper", "More of both", "Less of both"], "Interactions", "It helps iron and lowers copper.", "One goes up, the other goes down."),
  pick("te-d-bile", "How do most trace elements leave the body?", ["With the bile", "With the breath", "With the saliva", "With the tears"], "Excretion", "Copper, iron and manganese leave mainly in bile. Chromium, cobalt, selenium and molybdenum mainly in urine.", "A liquid made by the liver."),
];
const advanced: Question[] = [
  name("te-a-tfiron", "transferrin-iron", "Ferric iron", ["fe3+", "ferric", "fe3", "iron", "the two fe3+ of transferrin"], "The form held by transferrin", "Two sites, both for Fe3+, never for Fe2+.", "Three plus charges."),
  name("te-a-hsub", "ferritin-h", "H subunits", ["h subunit", "h chain", "heavy subunit", "heavy subunits", "h"], "The heavy, acidic form", "H for heavy and heart. L for light and liver.", "One letter."),
  name("te-a-store", "copper-store", "Metallothionein", ["metallothioneins"], "In the liver cell", "It stores copper, zinc and manganese. It is not specific.", "Metal is in its name."),
  name("te-a-ctr1", "ctr1", "CTR1", ["ctr 1", "copper transporter 1"], "The way into the liver cell", "It is in the membrane of all cells.", "Copper transporter."),
  name("te-a-selenium", "peroxidase-selenium", "Selenium", ["se"], "In the middle of this enzyme", "A lack of selenium gives Keshan disease and Kashin-Beck disease.", "Its name comes from the Moon."),
  name("te-a-lysosome", "lysosome", "Lysosome", ["lysosomes"], "Where ferroportin ends after hepcidin", "Ferroportin is taken inside and destroyed there.", "The stomach of the cell."),
  pick("te-a-inflam", "Ferritin is very high and transferrin is low. What is it?", ["Anaemia of inflammation", "Simple iron deficiency", "A normal result", "A lack of iodine"], "Blood tests", "The iron is trapped in the macrophages. Serum iron is low although the stores are full.", "The iron is there, but it is locked up."),
  pick("te-a-both", "Serum iron is low, transferrin is high and ferritin is normal, with a raised CRP. What is it?", ["Iron deficiency with inflammation", "Iron overload", "Inflammation alone", "Copper deficiency"], "Blood tests", "The inflammation hides the low ferritin. Transferrin and sTfR stay high and tell the truth.", "Two things at once."),
  pick("te-a-dmt", "Which sentence about DMT1 is true?", ["It carries Fe2+ and does not change it", "It oxidises iron", "It reduces iron", "It carries Fe3+ into the blood"], "Iron", "Dcytb reduces, DMT1 carries, hephaestin oxidises.", "A door does not change who passes."),
  pick("te-a-hepc", "What does inflammation do to hepcidin?", ["It raises it, so iron stays locked in", "It lowers it, so more iron comes in", "Nothing", "It turns it into ferritin"], "Regulation", "Hepcidin rises with iron overload and inflammation. It falls with hypoxia and when many red cells are made.", "Think of the closed door."),
  pick("te-a-wilson", "In Wilson disease, copper", ["builds up in the liver and the brain", "cannot leave the gut cell", "is missing everywhere", "replaces iron in haemoglobin"], "Copper", "ATP7B does not work: no loading on ceruloplasmin, no exit in the bile.", "B is at the liver."),
  pick("te-a-iodine", "A large dose of iodine first", ["blocks the thyroid hormones for a short time", "destroys the thyroid for good", "changes nothing", "doubles the hormones for life"], "Iodine", "The block is fast and lasts about two days. Then the thyroid adapts.", "Short and reversible."),
  pick("te-a-hfe", "The most frequent hereditary iron overload is linked to", ["a mutation of HFE (C282Y)", "a mutation of ATP7B", "a mutation of ATP7A", "a lack of vitamin C"], "Iron overload", "Autosomal recessive. Iron settles in the liver, the pancreas and the heart.", "Three letters, and Fe is among them."),
];
const steps = (items: [string, string][]) => items.map(([label, structureId]) => ({ label, structureId }));

export const traceElements: Lesson = {
  id: "trace-elements", title: "Macro and trace elements", short: "Macro and trace elements", eyebrow: "7 questions in the last exam", structures, side: TILT, desk: "iron", module: "biochemistry",
  scenes: { salts: TILT, body: [0, 0.04, 1], door: FRONT, macro: FRONT, ferritin: [0.25, 0.25, 1], transferrin: [0, 0, 1], enzymes: [0, 0, 1], copper: FRONT },
  home: ["sodium", "chloride", "potassium", "cell-membrane", "phosphate"],
  sections: [
    { title: "Two families", ids: ["sodium", "chloride", "potassium", "calcium", "magnesium", "phosphate", "cell-membrane"], summary: "Grams, or milligrams", detail: "Minerals come from food and water. The body cannot make them. The macro-elements, also called mineral salts, are counted in grams: sodium, potassium, calcium, phosphorus, magnesium and chloride. The trace elements are counted in milligrams or micrograms: iron, zinc, copper, iodine, selenium and others. Small does not mean optional.", exam: "Magnesium is a mineral salt. Manganese is a trace element." },
    { title: "Sodium and chloride: outside", ids: ["sodium", "chloride", "sodium-pump", "cell-membrane"], summary: "142 outside, less than 10 inside", detail: "Sodium holds the water outside the cells. Lose sodium (vomiting, diarrhoea, sweat, diuretics) and you lose that water: extracellular dehydration. The kidney saves it very well thanks to aldosterone. On a strict salt-free diet, less than 1 mEq per litre is lost in urine. Chloride follows sodium: 102 mEq per litre outside the cells. Too much salt goes with high blood pressure in people who are sensitive to it.", missing: "Numbers in mEq per litre. The pump is added by BAMS: your course does not describe it." },
    { title: "Potassium: inside", ids: ["potassium", "potassium-channel", "sodium-pump", "cell-membrane"], summary: "150 inside, about 5 outside", detail: "90 % of the potassium is inside the cells. Plasma holds only 0.8 %, and yet it is the only part a blood test can see. Potassium leaves in the urine. Aldosterone keeps sodium and lets potassium go." },
    { title: "Calcium and phosphorus: the bone", ids: ["bones", "teeth", "kidneys"], summary: "1 kg of calcium, 600 g of phosphate", detail: "Together they make the bone hard. About 1 kg of calcium is in the bones, mostly as tricalcium phosphate. Plasma calcium is kept at 100 ± 5 mg/L: two thirds ionised, one third bound to proteins. Calcium also serves muscle contraction and blood clotting. Phosphorus is always phosphate: 600 g in the skeleton, 100 g in the cells, in phospholipids, nucleic acids and high-energy bonds such as ATP. Parathyroid hormone makes the kidney lose phosphate.", missing: "Your table says blood circulation for calcium. The clotting is added by BAMS." },
    { title: "Magnesium", ids: ["magnesium", "phosphate", "cell-membrane", "potassium"], summary: "25 g, almost all inside", detail: "99 % is inside cells: 55 % in bone, 27 % in muscle. It calms nerves and muscles. It comes from dried vegetables, cereals and chocolate. The kidney adjusts it: when intake falls, less than 1 mEq per day is lost. Stress and heavy effort make you lose more." },
    { title: "What trace elements do", ids: ["carbonic-anhydrase", "anhydrase-zinc", "insulin", "insulin-zinc", "superoxide-dismutase", "dismutase-copper", "dismutase-zinc", "glutathione-peroxidase", "peroxidase-selenium"], summary: "One atom, and the protein works", detail: "They help enzymes: zinc in carbonic anhydrase. They help hormones: iodine in thyroid hormones, zinc in insulin. They defend the body against free radicals: superoxide dismutase with copper, zinc or manganese, catalase with iron, glutathione peroxidase with selenium. They make tissues solid: fluorine in teeth, silicon in connective tissue.", missing: "These are the real folds of the proteins. The metals are drawn much larger. Your course lists haemoglobin as a metalloenzyme and zinc as a cofactor. Another reference may say: haemoglobin is a transport protein, and carbonic anhydrase is the metalloenzyme." },
    { title: "From the plate to the bile", ids: ["stomach", "duodenum", "jejunum", "liver", "bile-duct", "kidneys"], summary: "Absorb, carry, store, throw away", detail: "Trace elements are absorbed better on an empty stomach. Foods help or fight each other: vitamin C raises iron and lowers copper, calcium and fibre lower iron, alcohol raises zinc. In the blood they travel on proteins, almost never alone: albumin for many, transferrin for iron, ceruloplasmin for copper. They are stored mostly in the liver. Most leave with the bile (copper, iron, manganese). Chromium, cobalt, selenium and molybdenum leave mainly in the urine.", exam: "Vitamin C helps iron. It does not help copper." },
    { title: "Iron: where it is", ids: ["bones", "liver", "spleen", "duodenum", "heart"], summary: "4 g, two thirds in red cells", detail: "Two thirds of the iron is in the haemoglobin of red cells. 10 to 20 % is in the liver, as ferritin. 3 to 4 % is in the myoglobin of muscle. Only 0.1 % is carried by transferrin. You lose about 1 mg a day, so you must absorb about 1 mg. Women before menopause need twice as much: 1.8 to 2 mg. Pregnancy and growth need more." },
    { title: "Iron through the gut cell", ids: ["iron-3", "dcytb", "iron-2", "dmt1", "door-ferritin", "ferroportin", "hephaestin", "door-transferrin", "gut-cell", "apical-membrane", "basal-membrane", "microvilli", "door-vessel"], summary: "Reduce, enter, leave, oxidise", detail: "Food brings Fe3+. First, Dcytb changes it into Fe2+. Second, DMT1 carries the Fe2+ into the cell with a proton. Third, the iron waits in ferritin or leaves by ferroportin. Fourth, hephaestin changes it back into Fe3+, and transferrin takes it away. Follow the colours: rust is Fe3+, green is Fe2+.", exam: "DMT1 only carries. It does not oxidise. Dcytb reduces, hephaestin oxidises.", missing: "The cell and its doors are drawn by BAMS. Ferritin and transferrin have their real shape." },
    { title: "Who opens and closes the door", ids: ["hepcidin", "ferroportin", "lysosome", "door-ferritin", "gut-cell-nucleus", "dmt1", "dcytb", "basal-membrane"], summary: "Hepcidin closes, lack of iron opens", detail: "From outside: hepcidin, a hormone of the liver, binds ferroportin. The cell swallows it and destroys it in the lysosome. Iron stays locked in the cell as ferritin. Hepcidin rises with too much iron and with inflammation. It falls with hypoxia and when many red cells are made. From inside: when iron is low, HIF-2α makes more DMT1, Dcytb and ferroportin. The IRE/IRP system sends the excess to ferritin." },
    { title: "The macrophage recycles", ids: ["old-red-cell", "phagosome", "haem-oxygenase", "iron-2b", "macro-ferritin", "macro-ferroportin", "ceruloplasmin", "iron-3b", "macro-transferrin", "macrophage", "macrophage-nucleus"], summary: "Old red cells give their iron back", detail: "Macrophages eat the old red cells. Haem oxygenase (HO-1) opens the haem and frees the iron. The iron is kept in ferritin or leaves by ferroportin, the same door as in the gut. Here ceruloplasmin oxidises it, not hephaestin. Then transferrin takes it to the bone marrow to make new red cells." },
    { title: "Ferritin, the store", ids: ["ferritin-h", "ferritin-l", "ferritin-core"], summary: "24 subunits around 4,500 atoms", detail: "The shell, apoferritin, is a hollow ball of 24 subunits of two types: L (light, liver, basic) and H (heavy, heart, acidic). The mix gives 25 possible forms, the isoferritins. Inside, up to 4,500 atoms of iron wait as hydrated iron oxide with phosphate. This iron comes out fast. Haemosiderin is another store, but very slow: a deposit.", exam: "Ferritin keeps iron oxide, not copper oxide.", missing: "Real shape of human ferritin. Five subunits are taken away to show the inside. The real one here has 24 H subunits: two colours show how H and L can mix." },
    { title: "Transferrin, the taxi", ids: ["transferrin", "transferrin-iron", "transferrin-hands"], summary: "Two seats, for Fe3+ only", detail: "Transferrin is a glycoprotein of the beta-globulins, made by the liver, about 80,000 Da. It has two sites for Fe3+. Usually 30 % of the sites are full. When the stores are low, the liver makes more transferrin. Oestrogens also raise it, without changing the iron. Cells catch it with a receptor. A cut piece of this receptor travels in the blood: sTfR. It rises when the cells are hungry for iron or when many red cells are made.", exam: "Transferrin binds ferric iron, Fe3+. Not ferrous.", missing: "The fold of the left lobe is real. The right lobe is its twin, placed by BAMS, because the two are alike." },
    { title: "Blood tests for iron", ids: ["door-transferrin", "iron-3", "door-ferritin", "door-vessel"], summary: "Never serum iron alone", detail: "Serum iron: 12 to 30 µmol/L, taken in the morning, fasting. Alone it means nothing. Transferrin: 2 to 4 g/L. Then calculate. TIBC = 25 × transferrin, normal 50 to 70 µmol/L. Saturation (TSAT) = serum iron × 100 / TIBC, normal 20 to 40 % in men and 15 to 35 % in women. Ferritin shows the stores: 20 to 300 µg/L in men, 20 to 200 in women. Below 15 it proves iron deficiency. sTfR: 0.90 to 1.50 mg/L. Now press Blood test and read seven patients." },
    { title: "Iron deficiency", ids: ["dmt1", "dcytb", "ferroportin", "door-transferrin", "apical-membrane", "basal-membrane"], summary: "Empty stores, then empty blood", detail: "Causes: too little iron eaten, needs that are too high, poor absorption, and above all bleeding. It comes in three steps. First, only ferritin is low. Second, serum iron and saturation fall, transferrin rises. Third, anaemia: small, pale red cells (microcytic and hypochromic), with few reticulocytes. Signs: pale skin, tiredness, short breath, fast heart." },
    { title: "Anaemia of inflammation", ids: ["macrophage", "macro-ferritin", "macro-ferroportin", "iron-2b", "old-red-cell"], summary: "Full stores, locked door", detail: "In a long infection, a chronic inflammation or a cancer, hepcidin is high. The iron stays locked in the macrophages. Serum iron is low, but ferritin is high. Transferrin is low too, because it is used up faster. This is the key: in simple deficiency transferrin rises, in inflammation it falls. With both together, ferritin looks normal, and transferrin and sTfR are high.", exam: "Low serum iron, low TIBC, low saturation. Ferritin is never low here.", missing: "Your course says normal saturation in the text, and decreased or normal in the table. We follow the table and the exam." },
    { title: "Too much iron", ids: ["liver", "pancreas", "heart", "spleen", "bones"], summary: "Liver, pancreas, heart", detail: "The body has no real way to throw iron away, so it settles in the organs. Transfusions are the most frequent cause. The hereditary form is haemochromatosis type 1: gene HFE, mutation C282Y, autosomal recessive, 1 in 300 people of Northern European origin. Serum iron is above 36 µmol/L, saturation above 45 %, ferritin above 500 µg/L. It gives cirrhosis and liver cancer, diabetes, joint pain, heart failure and rhythm problems. It is silent for 15 to 20 years and shows around 40." },
    { title: "Copper", ids: ["copper", "atp7a", "albumin", "ctr1", "atp7b", "copper-ceruloplasmin", "golgi", "copper-store", "bile-canaliculus", "copper-gut-cell", "portal-blood", "liver-cell", "copper-membranes"], summary: "From the gut to the liver, then on ceruloplasmin", detail: "You need 2 mg a day. Copper enters the gut cell by the same road as zinc, so the two compete. ATP7A sends it to the portal blood. Albumin and histidine carry it to the liver, where CTR1 lets it in. There ATP7B loads it on ceruloplasmin, which carries 95 % of the copper in the blood. What is too much leaves with the bile. Ceruloplasmin also oxidises iron, so copper and iron work together.", exam: "Copper and zinc are rivals. Vitamin C lowers copper." },
    { title: "Wilson and Menkes", ids: ["atp7a", "atp7b", "copper", "copper-gut-cell", "liver-cell", "bile-canaliculus", "copper-membranes"], summary: "A at the gut, B at the liver", detail: "Menkes: ATP7A is broken. Copper stays in the gut cell, and the rest of the body has none. It affects boys, with kinky hair, delay and low temperature, and they rarely live beyond 6 years. Wilson: ATP7B is broken. Copper cannot be loaded or thrown away. It builds up in the liver and the brain. It is autosomal recessive. To remember: A comes first, at the gut. B comes next, at the liver, with the bile." },
    { title: "Iodine, zinc and fluorine", ids: ["thyroid", "jejunum", "duodenum", "pancreas", "teeth", "bones"], summary: "Thyroid, 300 enzymes, teeth", detail: "Iodine is part of the thyroid hormones. Too much at once blocks them, fast but for about two days only. Zinc helps more than 300 enzymes, such as alkaline phosphatase and superoxide dismutase. It is also in insulin and needed for DNA. It is absorbed in the duodenum and jejunum, kept in muscle and bone, and leaves in the stool. Fluorine makes fluorapatite, which makes bones solid and protects teeth from decay.", exam: "Too much iodine gives a rapid and transient block of the hormones." },
    { title: "Manganese, silicon and selenium", ids: ["glutathione-peroxidase", "peroxidase-selenium", "superoxide-dismutase"], summary: "Protection and solidity", detail: "Manganese helps the use of sugar and fat, makes cartilage and fights free radicals. Silicon is found in bone, skin, enamel and the aorta. It is probably essential. Selenium works in glutathione peroxidase, which protects the membranes of cells. Its amount in food depends on the soil. Where the soil is poor, in parts of Asia, two diseases appear: Keshan disease in the heart and Kashin-Beck disease in the bones." },
  ],
  sets: { Basics: basics, Detailed: detailed, Advanced: advanced },
  levels: { Basics: "The two families, where iron enters and where it is.", Detailed: "Each door, each enzyme, and the blood tests.", Advanced: "Fe2+ or Fe3+, deficiency or inflammation, Wilson or Menkes." },
  relations: [
    { prompt: "Which step comes just after Dcytb?", options: ["DMT1 carries Fe2+ in", "Hephaestin oxidises", "Transferrin leaves", "Hepcidin binds"], answer: 0, why: "Dcytb reduces Fe3+ to Fe2+, then DMT1 can carry it." },
    { prompt: "Who oxidises iron outside the macrophage?", options: ["Hephaestin", "Ceruloplasmin", "DMT1", "Hepcidin"], answer: 1, why: "Hephaestin does it at the gut cell, ceruloplasmin in the blood." },
    { prompt: "What does hepcidin bind?", options: ["DMT1", "Ferritin", "Ferroportin", "Transferrin"], answer: 2, why: "Ferroportin is then destroyed in the lysosome." },
    { prompt: "Which metal is in the middle of insulin?", options: ["Iron", "Copper", "Selenium", "Zinc"], answer: 3, why: "Six molecules of insulin stay together around zinc." },
  ],
  pathways: [
    { id: "gut", title: "Gut: iron from food to blood", note: "Fe3+, then Fe2+, then Fe3+ again.", steps: steps([["Fe3+ arrives with the food", "iron-3"], ["Dcytb reduces it", "dcytb"], ["DMT1 carries it in", "dmt1"], ["Ferritin may keep it", "door-ferritin"], ["Ferroportin lets it out", "ferroportin"], ["Hephaestin oxidises it", "hephaestin"], ["Transferrin takes it away", "door-transferrin"]]) },
    { id: "recycle", title: "Recycling old red cells", note: "Most of the iron used each day comes from here.", steps: steps([["Old red cell", "old-red-cell"], ["Phagocytic vesicle", "phagosome"], ["Haem oxygenase", "haem-oxygenase"], ["Ferritin", "macro-ferritin"], ["Ferroportin", "macro-ferroportin"], ["Ceruloplasmin", "ceruloplasmin"], ["Transferrin", "macro-transferrin"]]) },
    { id: "copper", title: "Copper from gut to bile", note: "A, then B.", steps: steps([["ATP7A", "atp7a"], ["Albumin", "albumin"], ["CTR1", "ctr1"], ["ATP7B", "atp7b"], ["Ceruloplasmin", "copper-ceruloplasmin"], ["Bile canaliculus", "bile-canaliculus"]]) },
  ],
  teach: { prompt: "Explain how an atom of iron goes from a plate of lentils to a red cell.", points: ["Dcytb: Fe3+ becomes Fe2+.", "DMT1 carries Fe2+ in, with a proton.", "Ferritin keeps it, or ferroportin lets it out.", "Hephaestin: Fe2+ becomes Fe3+.", "Transferrin carries two Fe3+ to the bone marrow.", "Hepcidin closes ferroportin."] },
  reviewKey: "trace-elements-lesson",
};
