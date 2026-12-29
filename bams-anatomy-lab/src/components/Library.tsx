import { useState } from "react";
import { ANATOMY_SYSTEMS } from "@/lesson/content";
import { Row } from "./Shell";

export default function Library({ onOpen }: { onOpen: () => void }) {
  const [open, setOpen] = useState<string>("digestive");
  return <main className="library">
    <p className="eye">Anatomy lab</p>
    <h1 className="hero">Explore the human body</h1>
    <p className="lead">Turn the model, name what you see, then find it again on a real scan. One lesson is ready today, the other systems are being built.</p>
    <div className="cta"><button className="btn" onClick={onOpen}>Open the jejuno-ileum lesson</button></div>
    <h2 className="part">All systems</h2>
    <div className="rows wide">{ANATOMY_SYSTEMS.map((system) => <Row key={system.id} title={system.name} note={system.status === "available" ? "One lesson ready" : "Being built"} open={open === system.id} onClick={() => setOpen(open === system.id ? "" : system.id)}>
      <ul className="units">{system.units.map((unit) => <li key={unit}>{system.id === "digestive" && unit === "Small intestine"
        ? <button className="link go" onClick={onOpen}>Small intestine: jejuno-ileum and mesentery</button> : unit}</li>)}</ul>
    </Row>)}</div>
    <footer className="foot"><span>BAMS is a study aid, not medical advice</span><a href="https://github.com/jokojkdtjyt/bams-anatomy-lab/blob/main/ATTRIBUTION.md" target="_blank" rel="noreferrer">Model credits and licences</a></footer>
  </main>;
}
