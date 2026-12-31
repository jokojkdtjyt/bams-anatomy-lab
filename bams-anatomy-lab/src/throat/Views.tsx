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
const NA = "#3f7fb5", K = "#d98a2b", HCO = "#7a62a8";

/** The atlas drawing of the submandibular gland, turned so that the duct leads to the mouth. Points are in the drawing. */
const file = (name: string) => import.meta.env.BASE_URL + "cells/" + name + ".webp";
type Point = [number, number];
const at = ([x, y]: Point): Point => [24 + (x - 170) * .72, 140 + (y - 155) * .72];
const MAIN: Point[] = [[498, 518], [600, 531], [760, 556], [850, 572], [1000, 592], [1142, 602]];
const LUMEN: Point[][] = ([[[362, 262], [392, 350], [440, 420], [480, 470]], [[558, 285], [525, 360], [490, 430], [482, 475]], [[318, 516], [365, 556], [430, 590], [462, 560]], [[680, 785], [600, 768], [530, 738], [462, 690], [452, 612], [468, 548]]] as Point[][]).map((start) => [...start, ...MAIN].map(at));
const lengths = LUMEN.map((line) => line.map((p, i) => i ? Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0));
const totals = lengths.map((list) => list.reduce((a, b) => a + b, 0));
const along = (road: number, s: number): Point => { let left = s * totals[road], i = 1; const line = LUMEN[road], list = lengths[road]; while (i < line.length - 1 && left > list[i]) left -= list[i++]; const k = Math.min(1, left / list[i]); return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * k, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * k]; };
const path = (list: Point[]) => "M" + list.map((p) => at(p).map((v) => v.toFixed(1)).join(" ")).join(" L");
/** Where a click counts for each kind of cell. */
const AREAS: [string, string, number, string][] = [
  ["ductal-cell", "duct", 44, path([[400, 380], [450, 450], [462, 560]]) + path([[505, 420], [540, 495], [700, 520], [850, 505], [1140, 512]]) + path([[425, 620], [420, 700]]) + path([[475, 690], [480, 580], [540, 548], [700, 560], [860, 610], [1000, 655], [1140, 672]])],
  ["mucous-cell", "mucous", 62, path([[310, 330], [310, 240], [360, 210], [415, 250], [420, 310]]) + path([[505, 330], [520, 240], [580, 220], [610, 290], [575, 350]]) + path([[400, 530], [350, 465], [270, 480], [270, 550], [330, 590]]) + path([[620, 745], [700, 725], [730, 770], [690, 815], [620, 815]])],
  ["zymogen-cell", "serous", 40, path([[405, 480], [360, 430], [260, 420], [215, 480], [225, 540], [265, 590]]) + path([[675, 690], [750, 715], [775, 780], [750, 840], [660, 862]])],
  ["myoepithelial-cell", "muscle", 20, path([[190, 560], [184, 480], [230, 405], [320, 390], [400, 440]]) + path([[270, 280], [285, 200], [350, 170], [430, 195], [450, 270]]) + path([[475, 260], [510, 195], [590, 195], [638, 270], [610, 350]]) + path([[660, 684], [740, 680], [800, 760], [780, 850], [700, 888], [640, 870]])],
];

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
        const road = i % 4, side = i % 2 ? 1 : -1;
        const place = (u: number, k = 0): Point => { const [px, py] = along(road, u), wide = px > 500 ? 26 : 9; return [px, py + side * (((i * 37) % 10) / 10) * wide * (1 - k)]; };
        let [x, y] = place(s), show = Math.min(1, s * 12) * Math.min(1, (1 - s) * 12);
        const door = .74 + .18 * ((i * .37) % 1), wall = 92;
        if (kind === "na") {
          // Sodium and chloride leave through the wall of the duct. In a hurry, many of them stay.
          if (seed > .12 + .72 * keep && s > door) { const k = Math.min(1, (s - door) * 9), [dx, dy] = place(door); x = dx + k * 14; y = dy + side * k * wall; show *= 1 - Math.max(0, k - .6) * 2.5; }
        } else if (s < door) show = 0;
        else { const k = Math.min(1, (s - door) * 10), [dx, dy] = place(door); y = k < 1 ? dy + side * (1 - k) * wall : y; if (k < 1) x = dx + k * 10; show = Math.min(1, k * 2) * Math.min(1, (1 - s) * 12); }
        dot.setAttribute("cx", x.toFixed(1)); dot.setAttribute("cy", y.toFixed(1)); dot.setAttribute("opacity", Math.max(0, show).toFixed(2));
      });
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [running]);
  const book = new Map(structures.map((item) => [item.id, item]));
  const named = scene.mode === "explore" || scene.answered;
  const touch = (id: string) => ({ onClick: () => onPick(id), role: "button", tabIndex: -1, "aria-label": named ? book.get(id)?.label : "A cell" });
  const share = Math.min(1, osm / 260), faded = scene.focus.length > 0 && !(scene.mode === "find" && !scene.answered);
  const mark = (id: string) => scene.wrongId === id ? "#d92d20" : scene.mode === "ask" && !scene.answered && scene.focus.includes(id) ? "#1d9a6c" : undefined;
  const picture = (name: string) => <image href={file(name)} x="24" y="140" width="705.6" height="532.8" />;
  return <svg ref={host} viewBox="0 104 780 676" className="wall duct saliva" role="group" aria-label="A salivary gland and its duct">
    <text className="place" x="24" y="132">Acini</text><text className="place" x="450" y="132" textAnchor="middle">Vessels</text><text className="place" x="756" y="132" textAnchor="end">To the mouth</text>
    <path d={LUMEN.map((line) => "M" + line.map((p) => p.join(" ")).join(" L")).join(" ")} fill="none" stroke={duct.mucous ? "#cdd9c6" : "#bfe0ea"} strokeWidth="26" strokeLinejoin="round" opacity=".75" />
    <path d={`M${at([835, 545]).join(" ")} L${at([1142, 545]).join(" ")} L${at([1142, 668]).join(" ")} L${at([835, 600]).join(" ")} Z`} fill={duct.mucous ? "#cdd9c6" : "#bfe0ea"} opacity=".75" />
    <g opacity={faded ? .28 : 1} style={{ transition: "opacity .45s" }}>{picture("salivary")}</g>
    {AREAS.map(([id, name, wide, d]) => <g key={id} {...touch(id)} className="cell">
      {faded && scene.focus.includes(id) && picture("salivary-" + name)}
      <path data-part={id} d={d} fill="none" stroke={mark(id) ?? "transparent"} strokeOpacity={mark(id) ? .5 : 0} strokeWidth={wide * .72} strokeLinecap="round" strokeLinejoin="round" pointerEvents="stroke" /></g>)}
    {Array.from({ length: 56 }, (_, i) => <circle key={i} data-ion="na" r="4.8" fill={NA} stroke="#fff" strokeWidth="1" opacity="0" pointerEvents="none" />)}
    {Array.from({ length: 28 }, (_, i) => <circle key={"k" + i} data-ion="k" r="4.8" fill={i % 3 ? K : HCO} stroke="#fff" strokeWidth="1" opacity="0" pointerEvents="none" />)}
    <g className="legend"><circle cx="500" cy="614" r="7" fill={NA} /><text x="516" y="620">Na⁺, Cl⁻ go out, no water</text><circle cx="500" cy="646" r="7" fill={K} /><circle cx="518" cy="646" r="7" fill={HCO} /><text x="534" y="652">K⁺, HCO₃⁻ come in</text></g>
    <g className="scale"><text x="24" y="712">Final saliva</text><text x="756" y="712" textAnchor="end">{osm > 120 ? "More than 120 mOsm/L" : `About ${Math.round(osm / 10) * 10} mOsm/L`}</text>
      <rect x="24" y="726" width="732" height="12" rx="6" style={{ fill: "var(--line)" }} /><rect x="24" y="726" width={732 * share} height="12" rx="6" style={{ fill: "var(--accent)" }} />
      <path d="M756 718 V746" style={{ stroke: "var(--ink)" }} strokeWidth="3" /><text x="756" y="770" textAnchor="end">Plasma: never reached</text></g>
  </svg>;
}
