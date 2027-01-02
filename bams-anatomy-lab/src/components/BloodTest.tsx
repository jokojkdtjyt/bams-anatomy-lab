import { useEffect, useMemo, useState } from "react";
import { respond } from "@/lib/feel";

type Values = { iron: number; tf: number; ferritin: number; stfr: number };
type Patient = { id: string; name: string; values: Values; cells: string; story: string; ids: string[] };

// Made up by BAMS to fit the ranges and the table of the course. Women and men have slightly different limits.
const PATIENTS: Patient[] = [
  { id: "healthy", name: "Healthy", values: { iron: 20, tf: 2.6, ferritin: 120, stfr: 1.2 }, cells: "Normal red cells", story: "About one seat in three is full. The stores are fine.", ids: ["door-transferrin", "door-ferritin", "iron-3", "ferroportin", "door-vessel"] },
  { id: "first", name: "Deficiency, step 1", values: { iron: 16, tf: 2.8, ferritin: 10, stfr: 1.4 }, cells: "Normal red cells", story: "Only ferritin is low. The stores are empty, but the blood does not show it yet.", ids: ["door-ferritin", "dmt1", "dcytb"] },
  { id: "second", name: "Deficiency, step 2", values: { iron: 8, tf: 3.8, ferritin: 7, stfr: 2.1 }, cells: "Red cells still almost normal", story: "Serum iron falls. The liver makes more transferrin to catch every atom, so saturation drops.", ids: ["door-transferrin", "dmt1", "dcytb", "ferroportin"] },
  { id: "third", name: "Deficiency, step 3", values: { iron: 5, tf: 4.3, ferritin: 5, stfr: 3 }, cells: "Small, pale red cells: anaemia", story: "Now the marrow has no iron left. Haemoglobin falls.", ids: ["door-blood", "door-transferrin", "dmt1", "dcytb", "ferroportin"] },
  { id: "inflammation", name: "Inflammation", values: { iron: 7, tf: 1.6, ferritin: 650, stfr: 1.2 }, cells: "Anaemia, red cells of normal size at first", story: "The iron is there but locked in the macrophages. Ferritin is high and transferrin is low.", ids: ["macrophage", "macro-ferritin", "macro-ferroportin", "iron-2b"] },
  { id: "both", name: "Deficiency and inflammation", values: { iron: 4, tf: 4.1, ferritin: 130, stfr: 2.6 }, cells: "Anaemia", story: "Inflammation lifts ferritin, so it looks normal. High transferrin and high sTfR give the deficiency away.", ids: ["macrophage", "macro-ferritin", "macro-transferrin"] },
  { id: "overload", name: "Too much iron", values: { iron: 40, tf: 2, ferritin: 1400, stfr: 1.1 }, cells: "Normal red cells", story: "Most seats are full. The excess settles in the liver, the pancreas and the heart.", ids: ["liver", "pancreas", "heart"] },
];
type Row = { key: string; name: string; unit: string; low: number; high: number; min: number; max: number; log?: boolean; digits: number };
const ROWS: Row[] = [
  { key: "iron", name: "Serum iron", unit: "µmol/L", low: 12, high: 30, min: 0, max: 50, digits: 0 },
  { key: "tf", name: "Transferrin", unit: "g/L", low: 2, high: 4, min: 1, max: 5, digits: 1 },
  { key: "tibc", name: "TIBC", unit: "µmol/L", low: 50, high: 70, min: 25, max: 125, digits: 0 },
  { key: "tsat", name: "Saturation", unit: "%", low: 20, high: 40, min: 0, max: 90, digits: 0 },
  { key: "ferritin", name: "Ferritin", unit: "µg/L", low: 20, high: 300, min: 3, max: 2000, log: true, digits: 0 },
  { key: "stfr", name: "sTfR", unit: "mg/L", low: 0.9, high: 1.5, min: 0.4, max: 3.4, digits: 1 },
];
export const full = (v: Values) => ({ ...v, tibc: 25 * v.tf, tsat: v.iron * 100 / (25 * v.tf) });
const at = (row: Row, value: number) => { const f = (x: number) => row.log ? Math.log(x) : x; return Math.min(100, Math.max(0, (f(value) - f(row.min)) / (f(row.max) - f(row.min)) * 100)); };

function Report({ values }: { values: Values }) {
  const all = full(values) as Record<string, number>;
  return <div className="report">{ROWS.map((row) => {
    const value = all[row.key], state = value < row.low ? "low" : value > row.high ? "high" : "normal";
    return <div key={row.key} className={"test " + state}>
      <span className="test-name">{row.name}</span>
      <span className="test-bar" role="img" aria-label={`${row.name} is ${state}`}><i style={{ left: at(row, row.low) + "%", right: 100 - at(row, row.high) + "%" }} /><b style={{ left: at(row, value) + "%" }} /></span>
      <span className="test-value">{value.toFixed(row.digits)} <small>{row.unit}</small></span>
      <span className="test-state">{state === "normal" ? "Normal" : state === "low" ? "Low" : "High"}</span>
    </div>;
  })}</div>;
}

/** Read the iron tests of seven patients, change them, then guess who is who. */
export default function BloodTest({ onFocus }: { onFocus: (ids: string[]) => void }) {
  const [id, setId] = useState("healthy"), [own, setOwn] = useState<Values | null>(null), [round, setRound] = useState<{ who: Patient; values: Values; options: Patient[]; said: string | null } | null>(null), [score, setScore] = useState([0, 0]);
  const patient = PATIENTS.find((item) => item.id === id)!, values = own ?? patient.values;
  const open = (item: Patient) => { setId(item.id); setOwn(null); onFocus(item.ids); respond("tap"); };
  const guess = (last?: string) => {
    const others = PATIENTS.filter((item) => item.id !== last), who = others[Math.floor(Math.random() * others.length)], move = () => 0.94 + Math.random() * 0.12;
    const wrong = PATIENTS.filter((item) => item !== who).sort(() => Math.random() - 0.5).slice(0, 3);
    setRound({ who, values: { iron: who.values.iron * move(), tf: who.values.tf * move(), ferritin: who.values.ferritin * move(), stfr: who.values.stfr * (0.97 + Math.random() * 0.06) }, options: [who, ...wrong].sort(() => Math.random() - 0.5), said: null }); onFocus([]); respond("tap");
  };
  const say = (item: Patient) => { if (!round || round.said) return; const right = item === round.who; setRound({ ...round, said: item.id }); setScore(([a, b]) => [a + Number(right), b + 1]); onFocus(round.who.ids); respond(right ? "right" : "wrong"); };
  useEffect(() => { onFocus(PATIENTS[0].ids); }, []);
  const reading = useMemo(() => round && full(round.values), [round]);
  if (round) return <div className="swap">
    <p className="lead">Whose blood is it?</p>
    <Report values={round.values} />
    <div className="choices">{round.options.map((item, index) => <button key={item.id} className={"choice" + (round.said && item === round.who ? " good" : round.said === item.id ? " bad" : "")} disabled={Boolean(round.said)} onClick={() => say(item)}><span>{index + 1}</span>{item.name}</button>)}</div>
    {round.said && <p className="say-in"><b>{round.said === round.who.id ? "Correct." : `It was: ${round.who.name.toLowerCase()}.`}</b> {round.who.story} Saturation is {Math.round(reading!.tsat)} %.</p>}
    <div className="cta">{round.said && <button className="btn small" onClick={() => guess(round.who.id)}>Next patient</button>}<button className="link" onClick={() => setRound(null)}>Back to the patients</button></div>
    {score[1] > 0 && <p className="small">{score[0]} right out of {score[1]}</p>}
  </div>;
  return <div className="swap">
    <p className="lead">Choose a patient. The pale zone is normal, the dot is the patient.</p>
    <div className="links patients" role="group" aria-label="Patient">{PATIENTS.map((item) => <button key={item.id} className="link" aria-pressed={id === item.id && !own} onClick={() => open(item)}>{item.name}</button>)}</div>
    <Report values={values} />
    <p className="strong">{own ? "Your own patient. Saturation = serum iron × 100 / TIBC, and TIBC = 25 × transferrin." : patient.cells + "."}</p>
    {!own && <p>{patient.story}</p>}
    <div className="mix">
      <label>Serum iron <input type="range" min={2} max={48} step={1} value={values.iron} onChange={(event) => setOwn({ ...values, iron: Number(event.target.value) })} /></label>
      <label>Transferrin <input type="range" min={1.2} max={4.8} step={0.1} value={values.tf} onChange={(event) => setOwn({ ...values, tf: Number(event.target.value) })} /></label>
    </div>
    <div className="cta"><button className="btn small" onClick={() => guess()}>Whose blood is it?</button></div>
    <p className="small">Invented patients, made to fit the ranges of your course (limits for men). Not for a real diagnosis.</p>
  </div>;
}
