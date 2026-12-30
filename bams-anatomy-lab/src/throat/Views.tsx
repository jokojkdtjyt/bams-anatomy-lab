import { useEffect, useRef, useState } from "react";
import type { LessonStructure } from "@/lesson/types";
import type { ViewerScene } from "@/components/ZAnatomyLessonViewer";
import { FROM, moment, osmolality, pressure, stageOf, type Body, type Drive } from "./sim";

/** Pressures of the two sphincters and of the body of the oesophagus while the swallow runs. */
export function Tracing({ body, drive, brief }: { body: Body; drive: Drive; brief: boolean }) {
  const [now, setNow] = useState(FROM);
  useEffect(() => { const timer = window.setInterval(() => setNow(body.t), 60); return () => window.clearInterval(timer); }, [body]);
  const END = 11, W = 600, X = 118;
  const x = (t: number) => X + ((t - FROM) / (END - FROM)) * (W - X - 14);
  const rows: ["uos" | "body" | "los", string, string, number][] = [["uos", "Upper sphincter", "50 mmHg", 48], ["body", "Body", "", 98], ["los", "Lower sphincter", "30 mmHg", 148]];
  const until = Math.min(END, now);
  const line = (place: "uos" | "body" | "los", base: number, to: number) => "M" + Array.from({ length: 120 }, (_, i) => FROM + (i / 119) * (to - FROM)).map((t) => `${x(t).toFixed(1)} ${(base - pressure(place, t, drive.faults) * .66).toFixed(1)}`).join(" L");
  const state = moment(now, drive.faults);
  if (brief) return <figure className="over tracing"><figcaption>{stageOf(now, state)}<span>{state.breathing ? "Breathing" : "Not breathing"}</span></figcaption></figure>;
  return <figure className="over race tracing"><figcaption aria-live="off">{stageOf(now, state)}<span>{now < 0 ? "0" : Math.min(11, now).toFixed(0)} s</span></figcaption>
    <svg viewBox={`0 0 ${W} 176`} role="img" aria-label="Pressure in the upper sphincter, the body of the oesophagus and the lower sphincter">
      {[0, 3, 6, 9].map((t) => <g key={t}><path d={`M${x(t)} 8 V152`} style={{ stroke: "var(--line)" }} /><text x={x(t)} y="170" textAnchor="middle">{t} s</text></g>)}
      {rows.map(([place, name, rest, base]) => <g key={place} className="run on">
        <text x="0" y={base - (rest ? 16 : 4)}>{name}</text>{rest && <text x="0" y={base + 2} className="faint">{rest}</text>}
        <path d={line(place, base, END)} className="track" /><path d={line(place, base, until)} className="gone" />
      </g>)}
      <path d={`M${x(until)} 6 V152`} style={{ stroke: "var(--accent)" }} strokeWidth="1.5" />
    </svg></figure>;
}

export type Duct = { flow: number; mucous: boolean };
type DuctProps = { structures: LessonStructure[]; duct: Duct; scene: Pick<ViewerScene, "mode" | "focus" | "answered" | "wrongId">; running: boolean; onPick: (id: string) => void };
const WALL = "#e6b3a5", NA = "#3f7fb5", K = "#d98a2b", HCO = "#7a62a8";

/** From the acinus to the mouth: the primary saliva becomes the final saliva. */
export function DuctView({ structures, duct, scene, running, onPick }: DuctProps) {
  const host = useRef<SVGSVGElement>(null);
  const flow = useRef(duct.flow);
  const target = useRef(duct.flow);
  target.current = duct.flow;
  const [osm, setOsm] = useState(osmolality(duct.flow));
  useEffect(() => {
    let raf = 0, last = performance.now(), clock = 0;
    const dots = [...(host.current?.querySelectorAll<SVGCircleElement>("[data-ion]") ?? [])];
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const at = performance.now(), dt = Math.min(.05, (at - last) / 1000); last = at;
      flow.current += (target.current - flow.current) * Math.min(1, dt * 2.5);
      setOsm((old) => { const next = Math.round(osmolality(flow.current)); return next === old ? old : next; });
      if (running) clock += dt * (.05 + .42 * flow.current);
      const keep = Math.min(1, Math.max(0, (osmolality(flow.current) - 50) / 160));
      dots.forEach((dot, i) => {
        const kind = dot.dataset.ion!, seed = (i * .618) % 1, s = (clock + seed) % 1;
        const lane = 268 + ((i * 37) % 64);
        let x = 252 + s * 470, y = lane, show = Math.min(1, s * 12) * Math.min(1, (1 - s) * 12);
        if (kind === "na") {
          // Sodium and chloride leave through the wall. In a hurry, many of them stay.
          const leaves = seed * 1.0 > .12 + .72 * keep, door = .22 + .5 * ((i * .37) % 1);
          if (leaves && s > door) { const k = Math.min(1, (s - door) * 5); x = 252 + door * 470 + k * 26; y = lane + (lane < 300 ? -1 : 1) * k * 128; show *= 1 - Math.max(0, k - .6) * 2.5; }
        } else {
          const door = .16 + .5 * ((i * .41) % 1);
          if (s < door) show = 0;
          else { const k = Math.min(1, (s - door) * 6), from = i % 2 ? 412 : 188; y = from + (lane - from) * k; show = Math.min(1, k * 2) * Math.min(1, (1 - s) * 12); }
        }
        dot.setAttribute("cx", x.toFixed(1)); dot.setAttribute("cy", y.toFixed(1)); dot.setAttribute("opacity", Math.max(0, show).toFixed(2));
      });
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [running]);
  const book = new Map(structures.map((item) => [item.id, item]));
  const colorOf = (id: string) => scene.wrongId === id ? "#d92d20" : scene.mode === "ask" && !scene.answered && scene.focus.includes(id) ? "#1d9a6c" : book.get(id)?.color ?? WALL;
  const dim = (id: string) => scene.focus.length > 0 && !(scene.mode === "find" && !scene.answered) && !scene.focus.includes(id);
  const named = scene.mode === "explore" || scene.answered;
  const touch = (id: string) => ({ className: "cell" + (dim(id) ? " dim" : ""), onClick: () => onPick(id), role: "button", tabIndex: -1, "aria-label": named ? book.get(id)?.label : "A cell" });
  const wedge = (a: number, wide: number) => { const at = (r: number, d: number) => `${(150 + r * Math.cos(d)).toFixed(1)} ${(300 + r * Math.sin(d)).toFixed(1)}`; return `M${at(34, a - wide)} L${at(112, a - wide)} A112 112 0 0 1 ${at(112, a + wide)} L${at(34, a + wide)} Z`; };
  const cells: [string, number][] = [["zymogen-cell", 2.2], ["zymogen-cell", 2.85], ["mucous-cell", 3.5], ["zymogen-cell", 4.15], ["mucous-cell", 1.55], ["zymogen-cell", 4.75], ["zymogen-cell", .98], ["mucous-cell", 5.32]];
  const share = Math.min(1, osm / 260);
  return <svg ref={host} viewBox="0 104 780 524" className="wall duct" role="group" aria-label="A salivary gland and its duct">
    <text className="place" x="24" y="132">Acinus</text><text className="place" x="430" y="132">Duct</text><text className="place" x="756" y="132" textAnchor="end">To the mouth</text>
    <g {...touch("myoepithelial-cell")}><path d="M52 214 Q16 300 58 392 M96 168 Q150 142 214 176 M92 436 Q148 462 212 430" fill="none" stroke={colorOf("myoepithelial-cell")} strokeWidth="13" strokeLinecap="round" /></g>
    {cells.map(([id, a], i) => <g key={i} {...touch(id)}><path d={wedge(a, .29)} fill={colorOf(id)} stroke="var(--page)" strokeWidth="4" strokeLinejoin="round" /><circle cx={150 + 88 * Math.cos(a)} cy={300 + 88 * Math.sin(a)} r="10" fill="#14241d" opacity=".25" /></g>)}
    <path d="M150 268 H760 V340 H150 A34 34 0 0 1 150 268 Z" fill={duct.mucous ? "#cdd9c6" : "#bfe0ea"} opacity=".75" />
    {["M236 206 H756 V262 H262 Z", "M236 394 H756 V346 H262 Z"].map((d, k) => <g key={d} {...touch("ductal-cell")}><path d={d} fill={colorOf("ductal-cell")} />{[340, 440, 540, 640].map((x) => <path key={x} d={k ? `M${x} 346 V394` : `M${x} 206 V262`} stroke="var(--page)" strokeWidth="4" />)}</g>)}
    {Array.from({ length: 46 }, (_, i) => <circle key={i} data-ion="na" r="6" fill={NA} opacity="0" />)}
    {Array.from({ length: 20 }, (_, i) => <circle key={"k" + i} data-ion="k" r="6" fill={i % 3 ? K : HCO} opacity="0" />)}
    <g className="legend"><circle cx="300" cy="466" r="7" fill={NA} /><text x="316" y="472">Na⁺, Cl⁻ go out, without water</text><circle cx="300" cy="498" r="7" fill={K} /><circle cx="318" cy="498" r="7" fill={HCO} /><text x="334" y="504">K⁺, HCO₃⁻ come in</text></g>
    <g className="scale"><text x="24" y="560">Final saliva</text><text x="756" y="560" textAnchor="end">{osm > 120 ? "More than 120 mOsm/L" : `About ${Math.round(osm / 10) * 10} mOsm/L`}</text>
      <rect x="24" y="574" width="732" height="12" rx="6" style={{ fill: "var(--line)" }} /><rect x="24" y="574" width={732 * share} height="12" rx="6" style={{ fill: "var(--accent)" }} />
      <path d="M756 566 V594" style={{ stroke: "var(--ink)" }} strokeWidth="3" /><text x="756" y="620" textAnchor="end">Plasma: never reached</text></g>
  </svg>;
}
