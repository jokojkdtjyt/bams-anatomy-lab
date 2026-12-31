import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "@/lib/feel";
import { Chest, type Film } from "./chest";
import type { Spot } from "./patients";

type Props = {
  film: Film; spots: Spot[]; spot: string | null; ring: string; beat: number;
  /** Breaths a minute, and how much each side opens. 0 stops the breathing. */
  rate: number; move: [number, number];
  onSpot: (id: string) => void; onTurn?: (by: number) => void; onRay?: (hits: { name: string; cm: number }[] | null) => void;
  onLoad: (state: { phase: "loading" | "ready" | "error"; percent: number }) => void;
};

/** The body, or its X-ray, with the places to touch on it. */
export default function ChestView(props: Props) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), chest = useRef<Chest | null>(null), dots = useRef(new Map<string, HTMLButtonElement>()), now = useRef(props);
  const [ready, setReady] = useState(false);
  now.current = props;
  useEffect(() => {
    let view: Chest;
    try { view = new Chest(canvas.current!); } catch { now.current.onLoad({ phase: "error", percent: 0 }); return; }
    chest.current = view; view.quick = reducedMotion(); view.film = now.current.film; let alive = true, turn = 0, last = 0; const points = new Map<string, ReturnType<Chest["skin"]>>();
    const size = () => { const b = box.current!.getBoundingClientRect(); if (b.width && b.height) view.resize(b.width, b.height, 0, 6, window.innerWidth > 860 ? 128 : now.current.spots.length || now.current.rate ? 136 : 30); };
    const watch = new ResizeObserver(size); watch.observe(box.current!); size();
    view.onFrame = (seconds) => {
      const p = now.current; turn += (seconds - last) * p.rate / 60; last = seconds;
      const air = p.rate && !view.quick ? Math.max(0, Math.sin(2 * Math.PI * turn)) ** .8 : 0; view.open.value.set(air * p.move[0], air * p.move[1]);
      for (const spot of p.spots) {
        const dot = dots.current.get(spot.id); if (!dot) continue;
        if (!points.has(spot.id)) points.set(spot.id, view.skin(spot.at[0], spot.at[1], spot.back));
        const at = view.place(points.get(spot.id)!), on = at.z > .02 && view.live.mix < .5; dot.style.transform = `translate(${at.x}px, ${at.y}px)`; dot.classList.toggle("away", !on); dot.tabIndex = on ? 0 : -1;
      }
    };
    view.load(import.meta.env.BASE_URL + "clinic/chest.glb", (percent) => alive && now.current.onLoad({ phase: "loading", percent })).then(() => { if (!alive) return; view.run(); setReady(true); now.current.onLoad({ phase: "ready", percent: 100 }); }).catch(() => alive && now.current.onLoad({ phase: "error", percent: 0 }));
    if (import.meta.env.DEV) (window as unknown as { chest: Chest }).chest = view;
    return () => { alive = false; watch.disconnect(); view.dispose(); chest.current = null; };
  }, []);
  useEffect(() => { if (chest.current) chest.current.film = props.film; }, [props.film]);

  const drag = useRef<{ x: number; moved: boolean } | null>(null), asked = useRef(0);
  const look = (event: React.PointerEvent) => {
    if (!props.onRay || !chest.current || !ready || performance.now() - asked.current < 60) return; asked.current = performance.now();
    const b = box.current!.getBoundingClientRect(), hits = chest.current.through(event.clientX - b.left, event.clientY - b.top); props.onRay(hits.length ? hits : null);
  };
  return <div className="chest" ref={box}
    onPointerDown={(event) => { if ((event.target as HTMLElement).closest("button")) return; drag.current = { x: event.clientX, moved: false }; (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId); if (event.pointerType !== "mouse") look(event); }}
    onPointerMove={(event) => { const d = drag.current; if (d) { const by = event.clientX - d.x; if (Math.abs(by) > 3 || d.moved) { d.moved = true; d.x = event.clientX; props.onTurn?.(by * .008); } } else if (event.pointerType === "mouse") look(event); }}
    onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onPointerLeave={(event) => { if (event.pointerType === "mouse" && !drag.current) props.onRay?.(null); }}>
    <canvas ref={canvas} role="img" aria-label={props.film.mix > .5 ? "Chest X-ray, worked out from a 3D body" : "The patient's chest"} />
    {ready && props.spots.map((spot) => <button key={spot.id} ref={(el) => { if (el) dots.current.set(spot.id, el); else dots.current.delete(spot.id); }} className={"place-dot away" + (props.spot === spot.id ? " on" : "")} aria-label={spot.label} aria-pressed={props.spot === spot.id} onClick={() => props.onSpot(spot.id)}>
      <i />{props.spot === spot.id && props.ring && <b key={props.beat} className={"ring " + props.ring} />}
    </button>)}
  </div>;
}
