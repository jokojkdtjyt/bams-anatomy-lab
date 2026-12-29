import { useEffect, useState } from "react";
import { ANATOMICAL_PATHWAYS, RELATION_CHALLENGES, TEACH_BACK_POINTS } from "@/lesson/content";
import { respond } from "@/lib/feel";
import { Row } from "./Shell";

type Tool = "relations" | "pathways" | "teachback" | "revision";
type Review = Record<string, { due: number; interval: number; reviews: number }>;
const KEY = "bams-anatomy-review-v1";
const LESSON = "jejunum-lesson";
const GRADES = [["Again", 0], ["Hard", 1], ["Good", 3], ["Easy", 7]] as const;

export default function StudyTools({ onFocus }: { onFocus: (ids: string[]) => void }) {
  const [tool, setTool] = useState<Tool | null>(null);
  const [relation, setRelation] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [path, setPath] = useState(0);
  const [step, setStep] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [review, setReview] = useState<Review>(() => {
    try { return JSON.parse(window.localStorage.getItem(KEY) || "{}"); } catch { return {}; }
  });
  useEffect(() => { try { window.localStorage.setItem(KEY, JSON.stringify(review)); } catch { /* Optional. */ } }, [review]);

  const challenge = RELATION_CHALLENGES[relation];
  const pathway = ANATOMICAL_PATHWAYS[path];
  const saved = review[LESSON];
  const toggle = (next: Tool) => { setTool((value) => value === next ? null : next); onFocus([]); setStep(null); };
  const openStep = (index: number) => { setStep(index); const id = pathway.steps[index].structureId; onFocus(id ? [id] : []); respond("tap"); };
  const schedule = (label: string, days: number) => {
    const before = saved?.interval || 1;
    const interval = label === "Again" ? 1 : label === "Hard" ? before + 1 : label === "Good" ? Math.max(3, before * 2) : Math.max(7, before * 3);
    setReview((value) => ({ ...value, [LESSON]: { due: Date.now() + days * 86400000, interval, reviews: (saved?.reviews || 0) + 1 } }));
    respond("tap");
  };

  return <div className="rows">
    <Row title="Relations" note="What lies around the loops" open={tool === "relations"} onClick={() => toggle("relations")}>
      <p className="strong">{challenge.prompt}</p>
      <div className="choices">{challenge.options.map((option, index) => <button key={option} disabled={choice !== null}
        className={"choice" + (choice !== null && index === challenge.answer ? " good" : choice === index ? " bad" : "")}
        onClick={() => { setChoice(index); respond(index === challenge.answer ? "right" : "wrong"); }}><span>{index + 1}</span>{option}</button>)}</div>
      {choice !== null && <><p className="say-in"><b>{choice === challenge.answer ? "Correct." : "Not quite."}</b> {challenge.why}</p>
        <button className="btn small" onClick={() => { setRelation((value) => (value + 1) % RELATION_CHALLENGES.length); setChoice(null); }}>Next relation</button></>}
    </Row>
    <Row title="Pathways" note="Follow blood, lymph and nerves" open={tool === "pathways"} onClick={() => toggle("pathways")}>
      <div className="links">{ANATOMICAL_PATHWAYS.map((item, index) => <button key={item.id} className="link" aria-pressed={path === index} onClick={() => { setPath(index); setStep(null); onFocus([]); }}>{item.title.split(" ")[0]}</button>)}</div>
      <ol className="path">{pathway.steps.map((item, index) => <li key={item.label}><button className={step === index ? "on" : ""} onClick={() => openStep(index)}><span>{item.label}</span>{item.structureId && <em>Show in 3D</em>}</button></li>)}</ol>
      <p className="small">{pathway.note}</p>
    </Row>
    <Row title="Teach it back" note="Explain it from memory" open={tool === "teachback"} onClick={() => toggle("teachback")}>
      <p>Explain the mesentery and its root in your own words. Include its attachments, direction and the structures it crosses.</p>
      <textarea value={text} onChange={(event) => setText(event.target.value)} placeholder="Start from memory" rows={5} aria-label="Your explanation" />
      <p className="strong">Now check yourself</p>
      {TEACH_BACK_POINTS.slice(1, 4).map((point) => <label className="tick" key={point}><input type="checkbox" /><span>{point}</span></label>)}
    </Row>
    <Row title="Revise later" note={saved ? (saved.due <= Date.now() ? "Due now" : "Due " + new Date(saved.due).toLocaleDateString()) : "Plan the next review"} open={tool === "revision"} onClick={() => toggle("revision")}>
      <p>How well do you know this lesson today?</p>
      <div className="cta">{GRADES.map(([label, days]) => <button key={label} className="btn out small" onClick={() => schedule(label, days)}>{label}, {days ? `${days} day${days > 1 ? "s" : ""}` : "today"}</button>)}</div>
      {saved && <p className="say-in">Next review: <b>{new Date(saved.due).toLocaleDateString()}</b></p>}
      <p className="small">Saved in this browser only.</p>
    </Row>
  </div>;
}
