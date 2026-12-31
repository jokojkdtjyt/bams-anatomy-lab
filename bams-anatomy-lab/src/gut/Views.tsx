import { useEffect, useRef, useState } from "react";
import type { LessonStructure } from "@/lesson/types";
import type { ViewerScene } from "@/components/ZAnatomyLessonViewer";
import { cuts, newCell, newFat, newSugar, stepCell, stepFat, stepSugar, type Cell, type Drive, type Fat, type Load, type Sweet } from "./sim";

type Scene = Pick<ViewerScene, "mode" | "focus" | "answered" | "wrongId">;
type Props = { structures: LessonStructure[]; drive: Drive; scene: Scene; running: boolean; onPick: (id: string) => void };
const wave = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const LINE = "#24423f", GLU = "#2f74c0", GAL = "#f0c419", FRU = "#3aa05a", NA = "#e2574c", H = "#a5660c", AMINO = "#9a5fc0", WATER = "#7fc4e8", FAT = "#f2c230";
const file = import.meta.env.BASE_URL + "cells/villus.webp";

function useRule<T>(first: () => T, rule: (now: T, drive: Drive, dt: number) => T, drive: Drive, running: boolean, onChange?: (now: T) => void) {
  // A picture that opens for a moment, because its name was pointed at, is already at work.
  const [now, setNow] = useState(() => { let state = first(); if (drive.warm) for (let i = 0; i < 160; i++) state = rule(state, drive, .05); return state; });
  const live = useRef({ now, drive, onChange });
  live.current.drive = drive; live.current.onChange = onChange;
  useEffect(() => {
    let last = performance.now();
    if (drive.paused) { let state = live.current.now; for (let i = 0; i < 160; i++) state = rule(state, live.current.drive, .05); live.current.now = state; setNow(state); live.current.onChange?.(state); return; }
    if (!running) return;
    const timer = window.setInterval(() => {
      const time = performance.now(), dt = Math.min(.12, (time - last) / 1000); last = time;
      live.current.now = rule(live.current.now, live.current.drive, dt); setNow(live.current.now); live.current.onChange?.(live.current.now);
    }, 45);
    return () => window.clearInterval(timer);
  }, [running, drive.paused, drive.paused ? drive : null]);
  return now;
}
function useTouch(structures: LessonStructure[], scene: Scene, onPick: (id: string) => void) {
  const asking = scene.mode !== "explore" && !scene.answered;
  const book = new Map(structures.map((item) => [item.id, item]));
  const mark = (id: string) => scene.wrongId === id ? "#d92d20" : scene.mode === "ask" && asking && scene.focus.includes(id) ? "#1d9a6c" : undefined;
  const colorOf = (id: string) => mark(id) ?? book.get(id)?.color ?? "#ccc";
  const dim = (id: string) => scene.focus.length > 0 && !(scene.mode === "find" && asking) && !scene.focus.includes(id);
  const touch = (id: string) => ({
    "data-part": id, className: "cell" + (dim(id) ? " dim" : ""), role: "button", tabIndex: asking ? -1 : 0, "aria-label": asking ? "A part of the picture" : book.get(id)?.label, onClick: () => onPick(id),
    onKeyDown: (event: React.KeyboardEvent) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onPick(id); } },
  });
  return { asking, colorOf, mark, dim, touch };
}
const Hex = ({ x, y, fill, r = 10, o = 1 }: { x: number; y: number; fill: string; r?: number; o?: number }) => <path d={`M${[0, 1, 2, 3, 4, 5].map((k) => `${(x + r * Math.cos(k * 1.0472)).toFixed(1)} ${(y + r * Math.sin(k * 1.0472)).toFixed(1)}`).join(" L")} Z`} fill={fill} stroke={LINE} strokeWidth="1.3" opacity={o} />;
/** A small dot that travels between points. s goes from 0 to 1. */
const on = (road: [number, number][], s: number): [number, number] => { const n = road.length - 1, i = Math.min(n - 1, Math.floor(s * n)), k = s * n - i; return [road[i][0] + (road[i + 1][0] - road[i][0]) * k, road[i][1] + (road[i + 1][1] - road[i][1]) * k]; };
const seen = (s: number) => Math.max(0, Math.min(1, s * 10, (1 - s) * 10));

const capillary = import.meta.env.BASE_URL + "cells/capillary.webp";
/** Shared colours of the cell. */
const Paints = () => <defs>
  <linearGradient id="gut-cell" x1="0" x2="1"><stop offset="0" stopColor="#7cc0bd" /><stop offset=".35" stopColor="#a9d8d2" /><stop offset="1" stopColor="#8cc7c3" /></linearGradient>
  <linearGradient id="gut-hair" x1="0" x2="1"><stop offset="0" stopColor="#9fd3cd" /><stop offset="1" stopColor="#5aa9a7" /></linearGradient>
  <radialGradient id="gut-core" cx=".38" cy=".34" r=".8"><stop offset="0" stopColor="#a68fb4" /><stop offset=".6" stopColor="#7f688f" /><stop offset="1" stopColor="#5f4b70" /></radialGradient>
  <linearGradient id="gut-mito" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#eab08e" /><stop offset="1" stopColor="#c97450" /></linearGradient>
  <linearGradient id="gut-lumen" x1="0" x2="1"><stop offset="0" stopColor="#dcebc9" stopOpacity=".55" /><stop offset="1" stopColor="#e8efc4" stopOpacity=".8" /></linearGradient>
  <linearGradient id="gut-gloss" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".16" /></linearGradient>
  <clipPath id="gut-stage"><rect x="16" y="140" width="748" height="402" rx="22" /></clipPath>
</defs>;
const Mito = ({ x, y, a = 0, k = 1 }: { x: number; y: number; a?: number; k?: number }) => <g transform={`translate(${x} ${y}) rotate(${a}) scale(${k})`}><path d="M-19 0 C-19 -9 -10 -10 0 -9 C11 -8 20 -9 20 0 C20 9 10 9 0 9 C-10 9 -19 9 -19 0 Z" fill="url(#gut-mito)" stroke={LINE} strokeWidth="1.3" /><path d="M-13 -5 C-11 0 -13 2 -11 5 M-6 6 C-8 1 -5 -1 -7 -6 M0 -6 C2 -1 -1 1 1 6 M7 6 C5 1 8 -1 6 -6 M13 -5 C15 0 12 2 14 4" fill="none" stroke="#7a3a22" strokeWidth="1.4" strokeLinecap="round" opacity=".75" /></g>;
/** The outline of an enterocyte: brush border on the left, blood side on the right. */
const shell = (top: number, end: number) => { const m = (top + end) / 2; return `M226 ${top + 10} C230 ${top - 1} 262 ${top + 3} 300 ${top + 5} C380 ${top - 3} 470 ${top + 7} 536 ${top + 1} C552 ${top} 557 ${top + 9} 556 ${top + 22} C551 ${m - 40} 561 ${m + 30} 555 ${end - 22} C556 ${end - 8} 548 ${end + 1} 532 ${end - 1} C470 ${end - 8} 380 ${end + 4} 300 ${end - 4} C262 ${end - 2} 230 ${end + 2} 226 ${end - 10} C222 ${m + 30} 229 ${m - 30} 226 ${top + 10} Z`; };
function Enterocyte({ top, end, faint = false, rich = true }: { top: number; end: number; faint?: boolean; rich?: boolean }) {
  const n = Math.floor((end - top - 10) / 8.4), m = (top + end) / 2;
  return <g opacity={faint ? .6 : 1}>
    {Array.from({ length: n }, (_, i) => { const y = top + 7 + i * 8.4, long = 33 + 5 * Math.sin(i * 1.7); return <g key={i}><path d={`M232 ${y} H${226 - long + 5} a3.3 3.3 0 0 0 0 6.6 H232 Z`} fill="url(#gut-hair)" stroke={LINE} strokeWidth="1.05" /><path d={`M${226 - long + 8} ${y + 3.3} H244`} stroke={LINE} strokeWidth=".7" opacity=".4" /></g>; })}
    <path d={shell(top, end)} fill="url(#gut-cell)" stroke={LINE} strokeWidth="2.3" strokeLinejoin="round" />
    <path d={`M243 ${top + 14} C240 ${m - 30} 246 ${m + 30} 243 ${end - 14}`} fill="none" stroke={LINE} strokeWidth="5" strokeDasharray="2 3" opacity=".22" />
    {rich && <>
      {[0, 1, 2, 3].map((k) => <path key={k} d={`M${520 - k * 2} ${m + 64 + k * 11} C490 ${m + 56 + k * 11} 470 ${m + 74 + k * 11} 436 ${m + 64 + k * 11}`} fill="none" stroke="#3f7f8a" strokeWidth="4" strokeLinecap="round" opacity=".55" />)}
      {Array.from({ length: 26 }, (_, i) => <circle key={i} cx={438 + (i % 9) * 10} cy={m + 60 + Math.floor(i / 9) * 13 + 3 * Math.sin(i)} r="1.7" fill={LINE} opacity=".5" />)}
      {[0, 1, 2, 3].map((k) => <path key={k} d={`M${386 + k * 9} ${m - 44 + k * 3} C${376 + k * 9} ${m - 20} ${378 + k * 9} ${m + 6} ${388 + k * 9} ${m + 28 - k * 3}`} fill="none" stroke="#c98fb0" strokeWidth="5" strokeLinecap="round" opacity=".8" />)}
      <Mito x={330} y={top + 58} a={14} /><Mito x={474} y={top + 40} a={-10} /><Mito x={322} y={end - 62} a={-16} /><Mito x={404} y={end - 34} a={6} /><Mito x={300} y={m - 8} a={84} k={.9} />
      <path d={`M446 ${m - 6} C444 ${m - 42} 478 ${m - 52} 504 ${m - 44} C534 ${m - 38} 538 ${m - 6} 532 ${m + 18} C526 ${m + 44} 490 ${m + 48} 466 ${m + 38} C450 ${m + 30} 446 ${m + 14} 446 ${m - 6} Z`} fill="url(#gut-core)" stroke={LINE} strokeWidth="1.8" />
      <circle cx="480" cy={m - 12} r="11" fill="#3f2f4d" opacity=".75" />{Array.from({ length: 12 }, (_, i) => <circle key={"n" + i} cx={466 + wave(i, 1) * 56} cy={m - 34 + wave(i, 2) * 66} r={1.6 + wave(i, 3) * 2.2} fill="#3f2f4d" opacity=".38" />)}
    </>}
  </g>;
}
/** The wall behind the cell: neighbours, basement membrane. */
const Scene = () => <><Paints /><g clipPath="url(#gut-stage)"><rect x="16" y="140" width="212" height="402" fill="url(#gut-lumen)" /><Enterocyte top={60} end={164} rich={false} faint /><Enterocyte top={518} end={620} rich={false} faint /><path d="M570 140 C566 250 574 400 569 542" fill="none" stroke="#b78a6e" strokeWidth="5" opacity=".55" /><path d="M566 140 H764 V542 H568 C574 400 566 250 566 140 Z" fill="#f0c4ba" opacity=".42" /></g></>;

/** A protein that crosses the membrane: two halves with a passage between them. */
const Door = ({ x, y, fill, active = 0 }: { x: number; y: number; fill: string; active?: number }) => {
  const g = 3 + 2.4 * active, half = (d: 1 | -1) => `M${x - 21} ${y + d * (g + 5)} C${x - 17} ${y + d * g} ${x - 7} ${y + d * (g + 3)} ${x} ${y + d * (g + 1.5)} C${x + 8} ${y + d * g} ${x + 17} ${y + d * g} ${x + 21} ${y + d * (g + 6)} C${x + 23} ${y + d * 17} ${x + 12} ${y + d * 22} ${x} ${y + d * 20.5} C${x - 12} ${y + d * 22} ${x - 24} ${y + d * 18} ${x - 21} ${y + d * (g + 5)} Z`;
  return <g>{([-1, 1] as const).map((d) => <g key={d}><path d={half(d)} fill={fill} stroke={LINE} strokeWidth="1.7" strokeLinejoin="round" /><path d={half(d)} fill="url(#gut-gloss)" />{[-11, -3, 5, 13].map((k) => <path key={k} d={`M${x + k} ${y + d * 8.5} V${y + d * 17}`} stroke={LINE} strokeWidth="1.4" strokeLinecap="round" opacity=".32" />)}</g>)}</g>;
};

const GATES: { id: string; y: number; load: Load; label: string }[] = [
  { id: "sglt1", y: 200, load: "glucose", label: "SGLT1" }, { id: "glut5", y: 254, load: "fructose", label: "GLUT5" }, { id: "amino-gate", y: 308, load: "amino", label: "Amino acids" },
  { id: "peptide-gate", y: 362, load: "peptides", label: "Peptides" }, { id: "iron-gate", y: 416, load: "iron", label: "Iron" }, { id: "b12-gate", y: 470, load: "b12", label: "B12" },
];
/** One enterocyte and its doors. */
export function CellView({ structures, drive, scene, running, onPick, onState }: Props & { onState: (now: Cell) => void }) {
  const { asking, colorOf, touch, dim } = useTouch(structures, scene, onPick);
  const now = useRule(newCell, stepCell, drive, running, onState);
  const X = 226, R = 556;
  const flow = (key: string, n: number, level: number, road: [number, number][], paint: (x: number, y: number, k: number) => React.ReactNode, speed = .16) => Array.from({ length: n }, (_, i) => { const s = (now.clock * speed + i / n) % 1, [x, y] = on(road, s); return wave(i, 9) < level || level > .85 ? <g key={key + i} opacity={seen(s) * Math.min(1, level * 1.6)} pointerEvents="none">{paint(x, y + (wave(i, 2) - .5) * 9, i)}</g> : null; });
  const waits = (key: string, on_: boolean, y: number, paint: (x: number, y: number, k: number) => React.ReactNode) => on_ && [0, 1, 2, 3].map((k) => <g key={key + k} pointerEvents="none">{paint(128 + (k % 2) * 26 + 4 * Math.sin(now.clock * 1.4 + k), y - 9 + Math.floor(k / 2) * 18 + 4 * Math.cos(now.clock * 1.2 + k), k)}</g>);
  const dot = (fill: string, r = 6) => (x: number, y: number) => <circle cx={x} cy={y} r={r} fill={fill} stroke={LINE} strokeWidth="1.2" />;
  const has = (id: Load) => drive.loads.includes(id);
  return <svg viewBox="0 96 780 552" className="wall duct bile" role="group" aria-label="One enterocyte with its transporters">
    <text className="place" x="24" y="124">Lumen</text><text className="place" x="390" y="124" textAnchor="middle">Enterocyte</text><text className="place" x="756" y="124" textAnchor="end">Blood</text>
    <Scene />
    <defs><clipPath id="gut-wall"><rect x="22" y="148" width="58" height="386" rx="16" /></clipPath></defs>
    <g clipPath="url(#gut-wall)" opacity=".9"><image href={file} x="22" y="148" width="116" height="386" preserveAspectRatio="none" /></g>
    <path d="M80 330 L196 148 M80 344 L196 534" stroke="var(--edge)" strokeWidth="1.6" strokeDasharray="5 5" opacity=".7" /><rect x="22" y="328" width="58" height="18" rx="6" fill="none" stroke="var(--ink)" strokeWidth="2.4" />
    <Enterocyte top={174} end={508} />
    <image href={capillary} x="590" y="252" width="172" height="174" />
    <g {...touch("tight-junction")}>{[169, 513].map((y) => <g key={y}><rect x={X - 6} y={y - 12} width="56" height="24" fill="transparent" /><path d={`M${X + 4} ${y} H${X + 40}`} stroke={colorOf("tight-junction")} strokeWidth="7" strokeLinecap="round" strokeDasharray="5 9" /></g>)}</g>
    {GATES.map((gate) => <g key={gate.id} {...touch(gate.id)}>{gate.id === "b12-gate" ? <path d={`M${X - 22} ${gate.y - 18} Q${X + 34} ${gate.y - 16} ${X + 34} ${gate.y} Q${X + 34} ${gate.y + 16} ${X - 22} ${gate.y + 18}`} fill="var(--page)" stroke={colorOf(gate.id)} strokeWidth="8" strokeLinecap="round" /> : <Door x={X} y={gate.y} fill={colorOf(gate.id)} active={now[gate.load]} />}</g>)}
    <g {...touch("glut2")}><Door x={R} y={226} fill={colorOf("glut2")} active={Math.max(now.glucose, now.fructose)} /></g>
    <g {...touch("sodium-pump")}><circle cx={R} cy="300" r="22" fill={colorOf("sodium-pump")} stroke={LINE} strokeWidth="1.8" />{!drive.pump && <path d={`M${R - 13} 287 L${R + 13} 313 M${R + 13} 287 L${R - 13} 313`} stroke="#fff" strokeWidth="5" strokeLinecap="round" />}{drive.pump && <path d={`M${R - 10} 300 H${R + 8} M${R + 2} 293 L${R + 10} 300 L${R + 2} 307`} stroke="#fff" strokeWidth="3" fill="none" />}</g>
    <g {...touch("transferrin")}><path d={`M${R + 6} 398 a18 18 0 1 0 0 34 a12 12 0 0 1 0 -34`} fill={colorOf("transferrin")} stroke={LINE} strokeWidth="1.6" transform={`rotate(180 ${R + 14} 415)`} /></g>
    {waits("g", has("glucose"), 200, (x, y, k) => <Hex x={x} y={y} fill={k % 3 ? GLU : GAL} r={8} />)}{waits("f", has("fructose"), 254, (x, y) => <Hex x={x} y={y} fill={FRU} r={8} />)}{waits("a", has("amino"), 308, dot(AMINO))}{waits("p", has("peptides"), 362, (x, y) => <><circle cx={x} cy={y} r="6" fill={AMINO} stroke={LINE} strokeWidth="1.2" /><circle cx={x + 10} cy={y + 2} r="6" fill={AMINO} stroke={LINE} strokeWidth="1.2" /></>)}{waits("i", has("iron"), 416, dot("#b0482c"))}{waits("b", has("b12"), 470, (x, y) => <><circle cx={x} cy={y} r="7" fill="#e0528c" stroke={LINE} strokeWidth="1.2" />{drive.factor && <path d={`M${x - 9} ${y + 3} a10 10 0 0 0 19 0`} fill="none" stroke="#1d7a57" strokeWidth="4" strokeLinecap="round" />}</>)}
    {flow("gl", 9, now.glucose, [[150, 200], [226, 200], [380, 206], [500, 224], [556, 226], [690, 226]], (x, y, k) => <Hex x={x} y={y} fill={k % 3 ? GLU : GAL} r={8} />)}
    {flow("fr", 6, now.fructose, [[150, 254], [226, 254], [360, 268], [500, 234], [556, 226], [690, 236]], (x, y) => <Hex x={x} y={y} fill={FRU} r={8} />)}
    {flow("am", 8, now.amino, [[150, 308], [226, 308], [330, 306], [500, 360], [556, 362], [690, 350]], dot(AMINO))}
    {flow("pe", 6, now.peptides, [[150, 362], [226, 362], [330, 374]], (x, y) => <><circle cx={x} cy={y} r="6" fill={AMINO} stroke={LINE} strokeWidth="1.2" /><circle cx={x + 10} cy={y + 2} r="6" fill={AMINO} stroke={LINE} strokeWidth="1.2" /></>)}
    {flow("pa", 6, now.peptides, [[334, 374], [420, 396], [556, 372], [690, 372]], dot(AMINO))}
    {flow("h", 5, now.peptides, [[166, 350], [226, 358], [306, 352]], (x, y) => <text x={x} y={y + 5} textAnchor="middle" style={{ fontSize: 15, fill: H, fontWeight: 600 }}>H⁺</text>)}
    {flow("ir", 6, now.iron, [[150, 416], [226, 416], [330, 420], [470, 414], [556, 414], [690, 424]], dot("#b0482c"))}
    {flow("b1", 5, now.b12, [[150, 470], [226, 470], [340, 474], [480, 478], [556, 474], [690, 474]], (x, y) => <><circle cx={x} cy={y} r="14" fill="none" stroke="#e0528c" strokeWidth="2" opacity={x > 240 && x < 540 ? 1 : 0} /><circle cx={x} cy={y} r="6.5" fill="#e0528c" stroke={LINE} strokeWidth="1.2" /></>, .1)}
    {flow("ca", 6, now.calcium, [[140, 440], [226, 444], [400, 396], [556, 448], [690, 446]], dot("#f4f7f8", 6.5))}
    {flow("cb", 6, now.beside, [[120, 524], [226, 512], [400, 512], [570, 512], [690, 508]], dot("#f4f7f8", 6.5))}
    {flow("n1", 7, now.glucose, [[166, 186], [226, 194], [330, 190], [500, 290], [556, 300], [640, 300]], dot(NA, 4.6))}{flow("n2", 6, now.amino * now.gradient, [[166, 296], [226, 302], [380, 296], [556, 300], [640, 304]], dot(NA, 4.6))}
    {flow("w", 14, now.water, [[110, 160], [226, 170], [400, 170], [570, 170], [700, 160]], dot(WATER, 5))}
    {!asking && <g pointerEvents="none">{GATES.map((gate) => <text key={gate.id} x={X + (gate.id === "b12-gate" ? 46 : 28)} y={gate.y + 6} className="tag" opacity={dim(gate.id) ? .35 : 1}>{gate.label}</text>)}<text x={R - 28} y={232} textAnchor="end" className="tag" opacity={dim("glut2") ? .35 : 1}>GLUT2</text><text x={R - 28} y="306" textAnchor="end" className="tag" opacity={dim("sodium-pump") ? .35 : 1}>Na⁺ pump</text><text x={R - 24} y="421" textAnchor="end" className="tag" opacity={dim("transferrin") ? .35 : 1}>Transferrin</text></g>}
    {!asking && <g className="legend many">{([[GLU, "Glucose", 24, 0], [GAL, "Galactose", 122, 0], [FRU, "Fructose", 236, 0], [AMINO, "Amino acids", 342, 1], [NA, "Na⁺", 476, 1], [WATER, "Water", 548, 1], ["#f4f7f8", "Ca²⁺", 634, 1]] as [string, string, number, number][]).map(([fill, label, x, round]) => <g key={label}>{round ? <circle cx={x + 8} cy="572" r="7" fill={fill} stroke={LINE} strokeWidth="1.2" /> : <Hex x={x + 8} y={572} fill={fill} r={8} />}<text x={x + 22} y="578">{label}</text></g>)}</g>}
    <g className="scale"><text x="24" y="614">{has("glucose") && now.gradient < .35 ? "No sodium pull: glucose waits outside" : has("b12") && !drive.factor ? "No intrinsic factor: B12 waits outside" : now.water > .4 ? "Water follows, by osmosis" : dim("sglt1") || drive.loads.length ? "Each molecule has its own door" : "Send something"}</text><text x="756" y="614" textAnchor="end">Water</text><rect x="24" y="626" width="732" height="12" rx="6" style={{ fill: "var(--line)" }} /><rect x="24" y="626" width={732 * now.water} height="12" rx="6" fill={WATER} /></g>
  </svg>;
}

/** An enzyme with its mouth open to the left. */
const claw = (x: number, y: number) => `M${x - 22} ${y - 14} C${x - 12} ${y - 32} ${x + 22} ${y - 32} ${x + 30} ${y - 8} C${x + 36} ${y + 14} ${x + 14} ${y + 32} ${x - 8} ${y + 27} C${x - 18} ${y + 25} ${x - 25} ${y + 18} ${x - 24} ${y + 12} C${x - 12} ${y + 10} ${x - 4} ${y + 6} ${x - 2} ${y} C${x - 4} ${y - 7} ${x - 12} ${y - 11} ${x - 22} ${y - 14} Z`;
const PAIR: Record<Sweet, [string, string]> = { starch: [GLU, GLU], sucrose: [GLU, FRU], lactose: [GAL, GLU], fibre: [GLU, GLU] };
/** From the plate to single sugars. */
export function SugarView({ structures, drive, scene, running, onPick, onState }: Props & { onState: (now: { free: Record<Sweet, number>; stuck: number }) => void }) {
  const { asking, colorOf, touch } = useTouch(structures, scene, onPick);
  const now = useRule(newSugar, stepSugar, drive, running, onState);
  const rows = drive.sweet, high = 330 / Math.max(1, rows.length);
  const enzyme = (id: string, y: number, label: string, on_: boolean) => <g key={id} {...touch(id)} style={{ opacity: on_ ? 1 : .22 }}><path d={claw(622, y)} fill={colorOf(id)} stroke={LINE} strokeWidth="2" strokeLinejoin="round" /><path d={claw(622, y)} fill="url(#gut-gloss)" />{!asking && <text x="580" y={y + 40} textAnchor="end" className="tag">{label}</text>}</g>;
  return <svg viewBox="0 96 780 552" className="wall duct bile" role="group" aria-label="The digestion of sugars">
    <text className="place" x="24" y="124">In the lumen</text><text className="place" x="756" y="124" textAnchor="end">Brush border</text>
    <rect x="16" y="140" width="640" height="402" rx="26" fill="#dcebc9" opacity=".4" />
    <Paints /><defs><clipPath id="gut-edge"><rect x="640" y="140" width="124" height="402" rx="18" /></clipPath></defs>
    <g clipPath="url(#gut-edge)"><image href={file} x="600" y="100" width="190" height="630" preserveAspectRatio="none" /></g>
    <g {...touch("amylase")} style={{ opacity: drive.amylase ? 1 : .22 }}><path d={claw(244, 178)} fill={colorOf("amylase")} stroke={LINE} strokeWidth="2" strokeLinejoin="round" /><path d={claw(244, 178)} fill="url(#gut-gloss)" />{!asking && <text x="248" y="222" textAnchor="middle" className="tag">Amylase</text>}</g>
    {enzyme("saccharase", 226, "Saccharase-isomaltase", drive.saccharase)}{enzyme("glucoamylase", 346, "Glucoamylase", drive.glucoamylase)}{enzyme("lactase", 460, "Lactase", drive.lactase)}
    {rows.map((id, r) => Array.from({ length: 4 }, (_, i) => {
      const speed = .085, s = (now.clock * speed + i / 4 + r * .11) % 1, y0 = 212 + high * (r + .5) - 10 + (wave(i, r) - .5) * Math.min(90, high * .6), able = cuts(drive, id), [a, b] = PAIR[id];
      const gate = id === "sucrose" ? 226 : id === "lactose" ? 460 : i % 2 && drive.glucoamylase || !drive.saccharase ? 346 : 226;
      const long = id === "starch" || id === "fibre", x = 40 + s * 700, o = seen(s);
      const y = x < 330 ? y0 : able ? y0 + (gate - y0) * Math.min(1, (x - 330) / 230) : y0;
      if (long && (x < 236 || id === "fibre" || !drive.amylase)) return <g key={id + i} opacity={o * (x > 640 && id !== "fibre" ? 0 : 1)}>{Array.from({ length: id === "fibre" ? 7 : 8 }, (_, k) => <Hex key={k} x={Math.min(x, id === "fibre" ? 9999 : 560) + k * 17 - 40} y={y + (id === "fibre" ? 0 : 6 * Math.sin(k * 1.3 + now.clock))} fill={id === "fibre" ? "#a9b79a" : GLU} r={9.5} />)}</g>;
      const parts = long ? 3 : 1;
      return <g key={id + i} opacity={o}>{Array.from({ length: parts }, (_, k) => {
        const px = x - (long ? k * 34 : 0), py = y + (long ? (k - 1) * 22 * Math.min(1, (x - 236) / 60) : 0);
        const stop = !able, sx = stop ? Math.min(px, 566 - k * 26) : px, split = !stop && px > 612, gap = split ? 9 + Math.min(12, (px - 612) * .2) : 8.6;
        return <g key={k} opacity={stop && x > 640 ? 0 : 1}><Hex x={sx - gap} y={py - (split ? 7 : 0)} fill={a} r={9.5} /><Hex x={sx + gap} y={py + (split ? 7 : 0)} fill={b} r={9.5} /></g>;
      })}</g>;
    }))}
    {now.stuck > .15 && Array.from({ length: 22 }, (_, i) => <circle key={i} cx={360 + wave(i, 1) * 260} cy={510 - ((now.clock * 14 + wave(i, 2) * 120) % 120)} r="5" fill={WATER} stroke={LINE} strokeWidth="1" opacity={now.stuck * .85} />)}
    {!asking && <g className="legend">{([[GLU, "Glucose", 24], [GAL, "Galactose", 142], [FRU, "Fructose", 296]] as [string, string, number][]).map(([fill, label, x]) => <g key={label}><Hex x={x + 8} y={572} fill={fill} r={8} /><text x={x + 24} y="578">{label}</text></g>)}</g>}
    <g className="scale"><text x="24" y="614">{!rows.length ? "Put a sugar on the plate" : now.stuck > .5 ? "A sugar stays in the lumen and keeps water" : now.done > .6 ? "Single sugars: ready to be absorbed" : rows.every((id) => id === "fibre") ? "No enzyme can cut it" : "Cutting"}</text><rect x="24" y="626" width="732" height="12" rx="6" style={{ fill: "var(--line)" }} /><rect x="24" y="626" width={732 * now.done} height="12" rx="6" style={{ fill: "var(--accent)" }} /></g>
  </svg>;
}

/** Fat inside the enterocyte: taken apart outside, built again inside, sent by the lymph. */
export function FatRoad({ structures, drive, scene, running, onPick, onState }: Props & { onState: (now: Fat) => void }) {
  const { asking, colorOf, touch } = useTouch(structures, scene, onPick);
  const now = useRule(newFat, stepFat, drive, running, onState);
  const go = (n: number, level: number, road: [number, number][], paint: (x: number, y: number, i: number) => React.ReactNode, key: string, speed = .13) => Array.from({ length: n }, (_, i) => { const s = (now.clock * speed + i / n) % 1, [x, y] = on(road, s); return level > .06 + wave(i, 4) * .5 ? <g key={key + i} opacity={seen(s)} pointerEvents="none">{paint(x, y + (wave(i, 3) - .5) * 16, i)}</g> : null; });
  const tail = (x: number, y: number, long = true) => <g><path d={`M${x} ${y} q8 -7 15 0 t15 0 ${long ? "t15 0" : ""}`} fill="none" stroke="#b98a10" strokeWidth="3.4" strokeLinecap="round" /><circle cx={x} cy={y} r="5" fill="#e26a3a" stroke={LINE} strokeWidth="1" /></g>;
  const micelle = (x: number, y: number) => <g><circle cx={x} cy={y} r="13" fill={FAT} stroke={LINE} strokeWidth="1" />{Array.from({ length: 11 }, (_, k) => <circle key={k} cx={x + 16 * Math.cos(k * .571)} cy={y + 16 * Math.sin(k * .571)} r="4.2" fill={colorOf("micelle")} stroke={LINE} strokeWidth=".8" />)}</g>;
  const ball = (x: number, y: number, r: number, id: string) => <g><circle cx={x} cy={y} r={r} fill={FAT} stroke={colorOf(id)} strokeWidth={r * .32} /><circle cx={x - r * .3} cy={y - r * .3} r={r * .26} fill="#fff" opacity=".6" />{id === "chylomicron" && <path d={`M${x + r * .3} ${y - r * 1.05} q9 2 8 11`} fill="none" stroke="#c23a2c" strokeWidth="4" strokeLinecap="round" />}</g>;
  return <svg viewBox="0 96 780 552" className="wall duct bile" role="group" aria-label="The absorption of fat">
    <text className="place" x="24" y="124">Lumen</text><text className="place" x="390" y="124" textAnchor="middle">Enterocyte</text><text className="place" x="756" y="124" textAnchor="end">Below the cell</text>
    <Scene /><Enterocyte top={174} end={508} />
    <g {...touch("lymphatic")}><path d="M612 340 C596 300 600 200 618 168 C640 142 726 146 746 176 C764 214 764 296 748 334 C726 360 632 362 612 340 Z" fill={colorOf("lymphatic")} fillOpacity=".72" stroke="#a08a3a" strokeWidth="7" strokeDasharray="44 6" strokeLinejoin="round" />{[[604, 250, 86], [680, 153, 4], [757, 250, 94]].map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx="12" ry="4.5" transform={`rotate(${r} ${x} ${y})`} fill="#8a6a2a" />)}{!asking && <text x="682" y="192" textAnchor="middle" className="tag">Lymph</text>}</g>
    <g {...touch("capillary")}><image href={capillary} x="600" y="366" width="164" height="168" />{!asking && <text x="682" y="384" textAnchor="middle" className="tag">Portal blood</text>}</g>
    <g {...touch("acyl-transferase")} style={{ opacity: drive.rebuild ? 1 : .2 }}><path d="M316 268 C330 246 366 246 378 268 C392 292 380 326 352 332 C334 334 320 328 314 318 C326 312 336 304 338 294 C336 284 328 276 316 268 Z" fill={colorOf("acyl-transferase")} stroke={LINE} strokeWidth="2" /><path d="M316 268 C330 246 366 246 378 268 C392 292 380 326 352 332 C334 334 320 328 314 318 C326 312 336 304 338 294 C336 284 328 276 316 268 Z" fill="url(#gut-gloss)" />{!asking && <text x="350" y="252" textAnchor="middle" className="tag">Acyl transferases</text>}</g>
    {!drive.short && drive.micelles && <g {...touch("micelle")}>{[0, 1, 2, 3, 4].map((i) => { const s = (now.clock * .12 + i / 5) % 1; return <g key={i} opacity={seen(s)}>{micelle(40 + s * 130, 216 + ((i * 71) % 260))}</g>; })}</g>}
    {!drive.short && !drive.micelles && <circle cx="112" cy="330" r="58" fill={FAT} stroke={LINE} strokeWidth="1.6" />}
    {go(10, now.inside, [[186, 300], [240, 296], [310, 294]], (x, y) => tail(x, y), "t")}
    {go(9, drive.short ? now.blood : 0, [[60, 420], [226, 430], [400, 440], [556, 450], [720, 450]], (x, y) => <g>{tail(x, y, false)}{x > 580 && <ellipse cx={x + 14} cy={y + 12} rx="15" ry="8" fill="#8fb0d8" stroke={LINE} strokeWidth="1" />}</g>, "s")}
    {go(5, now.built, [[380, 294], [430, 292], [480, 280]], (x, y) => <g>{[-8, 0, 8].map((d) => <path key={d} d={`M${x} ${y + d} q8 -5 15 0 t15 0`} fill="none" stroke="#b98a10" strokeWidth="3" />)}<rect x={x - 5} y={y - 12} width="6" height="24" rx="3" fill="#e26a3a" /></g>, "g")}
    <g {...touch("chylomicron")}>{Array.from({ length: 6 }, (_, i) => { const s = (now.clock * .1 + i / 6) % 1, leaves = now.lymph > .1 + wave(i, 6) * .4, [x, y] = on([[480, 260], [540, 250], [610, 246], [660, 230], [690, 180]], leaves ? s : 0); return leaves ? <g key={i} opacity={seen(s)}>{ball(x, y, 15, "chylomicron")}</g> : null; })}
      {now.stuck > .1 && [0, 1, 2, 3, 4, 5, 6].map((i) => <g key={"k" + i} opacity={now.stuck}>{ball(440 + (i % 4) * 28, 232 + Math.floor(i / 4) * 32, 12, "")}</g>)}</g>
    <g {...touch("vldl")}>{go(4, !drive.short && drive.b48 ? now.built : 0, [[480, 340], [550, 380], [620, 420], [720, 440]], (x, y) => ball(x, y, 9, "vldl"), "v", .1)}</g>
    {!asking && <g className="legend"><g><circle cx="32" cy="572" r="8" fill={colorOf("micelle")} /><text x="48" y="578">Micelle</text></g><g><circle cx="146" cy="572" r="7" fill={FAT} stroke={colorOf("chylomicron")} strokeWidth="4" /><text x="162" y="578">Chylomicron</text></g><g><circle cx="332" cy="572" r="7" fill={FAT} stroke={colorOf("vldl")} strokeWidth="4" /><text x="348" y="578">VLDL</text></g><g><path d="M440 572 h26" stroke="#b98a10" strokeWidth="4" strokeLinecap="round" /><circle cx="440" cy="572" r="5" fill="#e26a3a" /><text x="474" y="578">Fatty acid</text></g></g>}
    <g className="scale"><text x="24" y="614">{drive.short ? "Short fatty acids go straight to the blood" : !drive.micelles ? "No micelles: the fat stays outside" : !drive.rebuild ? "The pieces are not joined again" : now.stuck > .4 ? "Built, but it cannot leave the cell" : now.lymph > .5 ? "Chylomicrons leave by the lymph" : "On the way"}</text><rect x="24" y="626" width="732" height="12" rx="6" style={{ fill: "var(--line)" }} /><rect x="24" y="626" width={732 * (drive.short ? now.blood : now.lymph)} height="12" rx="6" style={{ fill: "var(--accent)" }} /></g>
  </svg>;
}
