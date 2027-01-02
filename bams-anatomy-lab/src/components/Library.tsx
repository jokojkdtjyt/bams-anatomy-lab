import { useState } from "react";
import { ANATOMY_SYSTEMS } from "@/lesson/content";
import { LESSONS } from "@/lesson/lessons";
import { PHYSIOLOGY } from "@/physiology/gastric";
import { throat } from "@/throat/content";
import { bile } from "@/bile/content";
import { gut } from "@/gut/content";
import { transit } from "@/transit/content";
import { principles } from "@/principles/content";
import { Row } from "./Shell";

/** Units that already have a lesson are listed above as links. */
const READY = ["Small intestine", "Liver", "Mouth", "Oral cavity", "Liver and biliary tract", "Abdominal region", "Digestive glands", "Peritoneum", "Large intestine"];

export default function Library({ onOpen }: { onOpen: (lesson: string) => void }) {
  const [open, setOpen] = useState<string>("digestive");
  const anatomy = LESSONS.filter((lesson) => !lesson.module), of = (module: string) => LESSONS.filter((lesson) => lesson.module === module);
  return <main className="library">
    <p className="eye">Anatomy lab</p>
    <h1 className="hero">Explore the human body</h1>
    <p className="lead">Turn the model, name what you see, then find it again on a real scan. {anatomy.length} digestive lessons are ready today, the rest is being built.</p>
    <div className="cta"><button className="btn" onClick={() => onOpen("liver")}>Start with the liver</button></div>
    <h2 className="part">All systems</h2>
    <div className="rows wide">{ANATOMY_SYSTEMS.map((system) => <Row key={system.id} title={system.name} note={system.status === "available" ? anatomy.length + " lessons ready" : "Being built"} open={open === system.id} onClick={() => setOpen(open === system.id ? "" : system.id)}>
      {system.status === "available" && <ul className="units ready">{anatomy.map((lesson) => <li key={lesson.id}><button className="link go" onClick={() => onOpen(lesson.id)}>{lesson.short}</button></li>)}</ul>}
      <ul className="units">{system.units.filter((unit) => system.status !== "available" || !READY.includes(unit)).map((unit) => <li key={unit}>{unit}</li>)}</ul>
    </Row>)}</div>
    <h2 className="part">Histology</h2>
    <div className="rows wide">{of("histology").map((lesson) => <Row key={lesson.id} title={lesson.title} note="3D and slide" open={false} onClick={() => onOpen(lesson.id)} />)}</div>
    <h2 className="part">Biochemistry</h2>
    <div className="rows wide">{of("biochemistry").map((lesson) => <Row key={lesson.id} title={lesson.title} note="Real molecules" open={false} onClick={() => onOpen(lesson.id)} />)}</div>
    <h2 className="part">Physiology</h2>
    <div className="rows wide"><Row title={principles.title} note="Living body" open={false} onClick={() => onOpen(principles.id)} /><Row title={throat.title} note="Living throat" open={false} onClick={() => onOpen(throat.id)} />{PHYSIOLOGY.map((lesson) => <Row key={lesson.id} title={lesson.title} note="Living stomach" open={false} onClick={() => onOpen(lesson.id)} />)}<Row title={bile.title} note="Living bile and pancreas" open={false} onClick={() => onOpen(bile.id)} /><Row title={gut.title} note="Living intestine" open={false} onClick={() => onOpen(gut.id)} /><Row title={transit.title} note="Living gut" open={false} onClick={() => onOpen(transit.id)} /></div>
    <footer className="foot"><span>BAMS is a study aid, not medical advice</span><a href="https://github.com/jokojkdtjyt/bams-anatomy-lab/blob/main/ATTRIBUTION.md" target="_blank" rel="noreferrer">Model credits and licences</a></footer>
  </main>;
}
