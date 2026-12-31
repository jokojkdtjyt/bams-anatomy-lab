import { useEffect, useRef, useState } from "react";
import { Row } from "@/components/Shell";
import { reducedMotion, respond } from "@/lib/feel";
import type { Stage } from "./content";
import { LUNG_LEARN as STEPS, LUNG_TABLE } from "./learn";

/** The lesson, one card at a time. Every button changes the patient on the right. */
export default function Learn({ seen, onSeen, show, onDone, first }: { seen: string[]; onSeen: (id: string) => void; show: (stage: Partial<Stage> | undefined) => void; onDone: () => void; first: string | null }) {
  const start = STEPS.findIndex((step) => step.id === first), [open, setOpen] = useState(start), [at, setAt] = useState(0), [view, setView] = useState(0), [cell, setCell] = useState("");
  const box = useRef<HTMLDivElement>(null), step = STEPS[open], card = step?.cards[at], table = open === STEPS.length;
  const turnTo = (next: number, index = 0) => {
    setOpen(next); setAt(index); setView(0); setCell(""); respond("tap");
    const one = STEPS[next]?.cards[index]; show(one?.views[0].stage); if (one) onSeen(one.id);
  };
  useEffect(() => { if (start >= 0) { show(STEPS[start].cards[0].views[0].stage); onSeen(STEPS[start].cards[0].id); } }, []);
  useEffect(() => { box.current?.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" }); }, [open, at]);
  const all = STEPS.reduce((sum, item) => sum + item.cards.length, 0), known = STEPS.flatMap((item) => item.cards).filter((item) => seen.includes(item.id)).length;
  return <>
    <p className="lead">{known ? `${known} of ${all} pages read.` : "Start here. Nothing is asked before it is shown."}</p>
    {!known && open < 0 && <div className="cta"><button className="btn" onClick={() => turnTo(0)}>Start the lesson</button></div>}
    <div className="rows">{STEPS.map((item, i) => {
      const n = item.cards.filter((one) => seen.includes(one.id)).length;
      return <Row key={item.id} title={`${i + 1}. ${item.title}`} note={n === item.cards.length ? "Read" : n ? `${n} of ${item.cards.length}` : `${item.cards.length} pages`} open={open === i} onClick={() => open === i ? turnTo(-1) : turnTo(i)}>
        {open === i && card && <div className="learn swap" key={card.id} ref={box}>
          <p className="small">{at ? `Page ${at + 1} of ${item.cards.length}` : item.lead}</p>
          <h3>{card.title}</h3>
          {card.name && <p className="names"><b>{card.name[0]}</b>{card.name[1] !== card.name[0] && <span lang="fr">{card.name[1]}</span>}</p>}
          {card.text.map((line) => <p key={line}>{line}</p>)}
          <div className="views" role="group" aria-label="Show it on the patient">{card.views.map((one, k) => <button key={one.label} className="chip" aria-pressed={view === k} onClick={() => { setView(k); show(one.stage); respond("tap"); }}>{one.label}</button>)}</div>
          {card.self && <p className="exam"><b>Try it on yourself.</b> {card.self}</p>}
          <div className="cta">
            <button className="btn small" onClick={() => at + 1 < item.cards.length ? turnTo(i, at + 1) : turnTo(i + 1)}>{at + 1 < item.cards.length ? "Next page" : i + 1 < STEPS.length ? "Next step" : "Put it all together"}</button>
            {at > 0 && <button className="link" onClick={() => turnTo(i, at - 1)}>Back</button>}
          </div>
        </div>}
      </Row>;
    })}
      <Row title={`${STEPS.length + 1}. Side by side`} note="Table" open={table} onClick={() => turnTo(table ? -1 : STEPS.length)}>
        {table && <div className="learn swap" ref={box}>
          <p>Press any answer to hear or feel it. If you can fill this table alone, you know the lesson.</p>
          <table className="side"><thead><tr><th /><th>Voice</th><th>Tap</th><th>Listen</th></tr></thead><tbody>{LUNG_TABLE.map((row) => <tr key={row.who}><th scope="row">{row.name}</th>{row.cells.map(([text, stage], k) => <td key={k}><button aria-pressed={cell === row.who + k} aria-label={`${row.name}: ${text}`} onClick={() => { setCell(row.who + k); show({ who: row.who, ...stage }); respond("tap"); }}>{text}</button></td>)}</tr>)}</tbody></table>
          <p className="exam"><b>Two questions are enough.</b> Is it dull? Then feel the voice: gone means fluid, stronger means a solid lung. Is it a drum on one side? Then it is air.</p>
          <div className="cta"><button className="btn small" onClick={onDone}>Now test yourself</button></div>
        </div>}
      </Row>
    </div>
  </>;
}
