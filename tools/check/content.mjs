import { register } from "node:module"; import fs from "fs";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s,c,n){try{return await n(s,c)}catch(e){if(s.startsWith("."))return n(s+".ts",c);throw e}}`));
import { fileURLToPath } from "node:url"; const B = process.env.LAB || fileURLToPath(new URL("../../bams-anatomy-lab/src/lesson/", import.meta.url));
const { LESSONS } = await import(B + "lessons/index.ts"); const { isRight, rightOption, isTypeable } = await import(B + "answers.ts");
const M = JSON.parse(fs.readFileSync(B + "models.json"));
for (const l of LESSONS) {
  const S = new Set(l.structures.map((s) => s.id)), m = Object.keys(M[l.id]), seen = new Set(); let n = 0;
  m.filter((x) => !S.has(x)).forEach((x) => console.log("in models only", x)); [...S].filter((x) => !m.includes(x)).forEach((x) => console.log("has no 3D", x));
  for (const k in l.sets) for (const q of l.sets[k]) { n++;
    if (seen.has(q.id)) console.log("duplicate id", q.id); seen.add(q.id);
    if (q.targetId && !S.has(q.targetId)) console.log("unknown target", q.id);
    if (!isRight(q, q.answer)) console.log("answer not accepted", q.id);
    if (q.options) { const g = q.options.filter((o) => o === rightOption(q) || isRight(q, o)); if (g.length !== 1 || q.options.length !== 4) console.log("options", q.id, g); }
    else if (!q.targetId || !isTypeable(q)) console.log("needs options", q.id);
    if (q.targetId && !q.options) l.structures.filter((s) => s.id !== q.targetId && isRight(q, s.label)).forEach((s) => console.log("ambiguous", q.id, s.label)); }
  l.sections.forEach((s) => s.ids.forEach((i) => S.has(i) || console.log("section", i)));
  l.pathways.forEach((p) => p.steps.forEach((x) => x.structureId && !S.has(x.structureId) && console.log("pathway", x.structureId)));
  console.log(l.id, S.size, "structures,", n, "questions"); }
