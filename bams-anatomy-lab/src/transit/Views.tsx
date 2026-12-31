import { useEffect, useRef, useState } from "react";
import type { LessonStructure } from "@/lesson/types";
import type { ViewerScene } from "@/components/ZAnatomyLessonViewer";
import { ALPHA, BETA, GOBLET, PANETH, STEM } from "./cells";
import { fires, lumen, newCrypt, newDoor, newIncretin, newWall, RHYTHM, stepCrypt, stepDoor, stepIncretin, stepWall, type Crypt, type Door as Hold, type Drive, type Incretin, type Wall } from "./sim";

type Scene = Pick<ViewerScene, "mode" | "focus" | "answered" | "wrongId">;
type Props = { structures: LessonStructure[]; drive: Drive; scene: Scene; running: boolean; onPick: (id: string) => void };
const wave = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const LINE = "#24423f", SALT = "#5fae5a", WATER = "#7fc4e8", base = import.meta.env.BASE_URL + "cells/";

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
/** A small dot that travels between points. s goes from 0 to 1. */
const on = (road: [number, number][], s: number): [number, number] => { const n = road.length - 1, i = Math.min(n - 1, Math.floor(s * n)), k = s * n - i; return [road[i][0] + (road[i + 1][0] - road[i][0]) * k, road[i][1] + (road[i + 1][1] - road[i][1]) * k]; };
const seen = (s: number) => Math.max(0, Math.min(1, s * 10, (1 - s) * 10));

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
/** A protein that crosses the membrane: two halves with a passage between them. */
const Door = ({ x, y, fill, active = 0 }: { x: number; y: number; fill: string; active?: number }) => {
  const g = 3 + 2.4 * active, half = (d: 1 | -1) => `M${x - 21} ${y + d * (g + 5)} C${x - 17} ${y + d * g} ${x - 7} ${y + d * (g + 3)} ${x} ${y + d * (g + 1.5)} C${x + 8} ${y + d * g} ${x + 17} ${y + d * g} ${x + 21} ${y + d * (g + 6)} C${x + 23} ${y + d * 17} ${x + 12} ${y + d * 22} ${x} ${y + d * 20.5} C${x - 12} ${y + d * 22} ${x - 24} ${y + d * 18} ${x - 21} ${y + d * (g + 5)} Z`;
  return <g>{([-1, 1] as const).map((d) => <g key={d}><path d={half(d)} fill={fill} stroke={LINE} strokeWidth="1.7" strokeLinejoin="round" /><path d={half(d)} fill="url(#gut-gloss)" />{[-11, -3, 5, 13].map((k) => <path key={k} d={`M${x + k} ${y + d * 8.5} V${y + d * 17}`} stroke={LINE} strokeWidth="1.4" strokeLinecap="round" opacity=".32" />)}</g>)}</g>;
};

/** An enzyme with its mouth open to the left. */
const claw = (x: number, y: number) => `M${x - 22} ${y - 14} C${x - 12} ${y - 32} ${x + 22} ${y - 32} ${x + 30} ${y - 8} C${x + 36} ${y + 14} ${x + 14} ${y + 32} ${x - 8} ${y + 27} C${x - 18} ${y + 25} ${x - 25} ${y + 18} ${x - 24} ${y + 12} C${x - 12} ${y + 10} ${x - 4} ${y + 6} ${x - 2} ${y} C${x - 4} ${y - 7} ${x - 12} ${y - 11} ${x - 22} ${y - 14} Z`;

const Extra = () => <defs>
  <linearGradient id="tr-lumen" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f3dcae" /><stop offset="1" stopColor="#ecc98a" /></linearGradient>
  <linearGradient id="tr-muscle" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#c9675c" /><stop offset=".5" stopColor="#dd8a7c" /><stop offset="1" stopColor="#c9675c" /></linearGradient>
  <radialGradient id="tr-faeces" cx=".4" cy=".3" r=".9"><stop offset="0" stopColor="#a9743f" /><stop offset="1" stopColor="#6e4522" /></radialGradient>
  <radialGradient id="tr-lcell" cx=".35" cy=".4" r=".9"><stop offset="0" stopColor="#ffe3b0" /><stop offset="1" stopColor="#e2a24e" /></radialGradient>
  <radialGradient id="tr-kcell" cx=".35" cy=".4" r=".9"><stop offset="0" stopColor="#e3d6f3" /><stop offset="1" stopColor="#a68bcb" /></radialGradient>
</defs>;
const smooth = (points: [number, number][]) => points.map(([x, y], i) => { if (!i) return `M${x.toFixed(1)} ${y.toFixed(1)}`; const [a, b] = points[i - 1], m = (b + y) / 2; return `C${a.toFixed(1)} ${m.toFixed(1)} ${x.toFixed(1)} ${m.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; }).join(" ");
const Bar = ({ x, y, w, k, fill, label }: { x: number; y: number; w: number; k: number; fill: string; label: string }) => <g className="scale"><text x={x} y={y}>{label}</text><rect x={x} y={y + 9} width={w} height="12" rx="6" style={{ fill: "var(--line)" }} /><rect x={x} y={y + 9} width={w * Math.max(0, Math.min(1, k))} height="12" rx="6" fill={fill} /></g>;

/** A piece of gut that moves, with its electricity under it. */
export function WaveView({ structures, drive, scene, running, onPick, onState }: Props & { onState: (now: Wall) => void }) {
  const { asking, colorOf, touch, dim } = useTouch(structures, scene, onPick);
  const now = useRule(newWall, stepWall, drive, running, onState), M = 262, xs = Array.from({ length: 93 }, (_, i) => 24 + i * 732 / 92), half = xs.map((x) => lumen(now, drive, x));
  const rhythm = RHYTHM[drive.place], line = (add: number, squeeze: number, d: 1 | -1) => xs.map((x, i) => `${x.toFixed(1)} ${(M + d * (half[i] * (1 - squeeze) + 58 * squeeze + add + (58 - half[i]) * .16 * (add > 12 ? 1 : .4))).toFixed(1)}`);
  const band = (a: [number, number], b: [number, number], d: 1 | -1) => `M${line(...a, d).join(" L")} L${line(...b, d).reverse().join(" L")} Z`;
  const T0 = now.time - rhythm.window, X = (t: number) => 24 + 732 * (t - T0) / rhythm.window, first = Math.floor(T0 / rhythm.every), waves = Array.from({ length: Math.ceil(rhythm.window / rhythm.every) + 2 }, (_, i) => first + i);
  const trace = Array.from({ length: 367 }, (_, i) => { const t = T0 + rhythm.window * i / 366, s = t / rhythm.every; return `${(24 + i * 2).toFixed(0)} ${(486 - 26 * Math.sin((s - Math.floor(s)) * Math.PI) ** 1.5).toFixed(1)}`; }).join(" L");
  const spikes = waves.filter((b) => fires(drive, b)).map((b) => { const n = drive.move === "three" ? 7 : 5, out: string[] = []; for (let k = 0; k < n; k++) { const s = .5 + (k - (n - 1) / 2) * (.42 / n), x = X((b + s) * rhythm.every); if (x < 26 || x > 754) continue; const y = 486 - 26 * Math.sin(s * Math.PI) ** 1.5; out.push(`M${(x - 1.6).toFixed(1)} ${y.toFixed(1)} L${x.toFixed(1)} ${(y - 34 - 8 * wave(b, k)).toFixed(1)} L${(x + 1.6).toFixed(1)} ${y.toFixed(1)}`); } return out.join(" "); }).join(" ");
  const count = waves.filter((b) => fires(drive, b) && (b + .5) * rhythm.every > T0 && (b + .5) * rhythm.every <= now.time).length;
  const both = (paint: (d: 1 | -1) => React.ReactNode) => <>{([-1, 1] as const).map((d) => <g key={d}>{paint(d)}</g>)}</>;
  return <svg viewBox="0 96 780 552" className="wall duct bile" role="group" aria-label="A piece of gut that contracts">
    <Extra /><text className="place" x="24" y="124">{rhythm.label}</text><text className="place" x="756" y="124" textAnchor="end">{drive.move === "one" ? "Phase I" : drive.move === "two" ? "Phase II" : drive.move === "three" ? "Phase III" : drive.move === "push" ? "Peristalsis" : drive.place === "colon" ? "Haustral mixing" : "Segmentation"}</text>
    <path d={`M${line(0, 0, -1).join(" L")} L${line(0, 0, 1).reverse().join(" L")} Z`} fill={drive.place === "colon" ? "#cda574" : "url(#tr-lumen)"} opacity=".6" />
    {now.dots.map((dot, i) => { if (dot.x > 750 || dot.x < 30) return null; const h = lumen(now, drive, dot.x); return <circle key={i} cx={dot.x} cy={M + dot.y * Math.max(0, h - 7)} r={3.4 + 2.4 * wave(i, 3)} fill={dot.k ? "#b9692c" : "#4f8f63"} stroke={LINE} strokeWidth=".8" opacity={Math.min(1, h / 16)} />; })}
    {both((d) => <path d={band([0, 0], [9, 0], d)} fill="#f0b9a8" stroke={LINE} strokeWidth="1.2" />)}
    {both((d) => <path d={band([29, .35], [40, .55], d)} fill="#f3d9c9" />)}
    <g {...touch("circular")}>{both((d) => <><path d={band([9, 0], [30, .35], d)} fill={colorOf("circular")} stroke={LINE} strokeWidth="1.5" />{xs.filter((_, i) => i % 2 === 0).map((x, i) => { const h = half[i * 2], w = h * .83 + 58 * .17 + 19.5 + (58 - h) * .1; return <ellipse key={x} cx={x} cy={M + d * w} rx="2.3" ry="5.6" fill="#7d2f2a" opacity=".42" />; })}</>)}</g>
    <g {...touch("longitudinal")}>{both((d) => <><path d={band([39, .55], [54, .7], d)} fill={colorOf("longitudinal")} stroke={LINE} strokeWidth="1.5" />{[43, 47, 51].map((a) => <path key={a} d={`M${line(a, .6, d).join(" L")}`} fill="none" stroke="#8d4a3e" strokeWidth="1" strokeDasharray="22 7" opacity=".5" />)}</>)}</g>
    <g {...touch("plexus")}>{both((d) => <><path d={`M${line(34.5, .45, d).join(" L")}`} fill="none" stroke={colorOf("plexus")} strokeWidth="3.4" />{[8, 25, 42, 59, 76, 89].map((i) => { const [x, y] = line(34.5, .45, d)[i].split(" ").map(Number); return <g key={i}><ellipse cx={x} cy={y} rx="15" ry="7" fill={colorOf("plexus")} stroke={LINE} strokeWidth="1.2" />{[-7, 0, 7].map((a) => <circle key={a} cx={x + a} cy={y} r="2.4" fill={LINE} opacity=".6" />)}</g>; })}</>)}</g>
    <g {...touch("pacemaker")}>{both((d) => <>{[16, 33, 50, 67, 83].map((i) => { const [x, y] = line(34.5, .45, d)[i].split(" ").map(Number), beat = Math.sin(((now.time / rhythm.every) % 1) * Math.PI) ** 6; return <g key={i}><path d={`M${x - 19} ${y + 3} Q${x - 9} ${y - 2} ${x} ${y - 6.5} Q${x + 9} ${y - 2} ${x + 19} ${y - 3} Q${x + 9} ${y + 3} ${x} ${y + 6.5} Q${x - 9} ${y + 3} ${x - 19} ${y + 3} Z`} fill={colorOf("pacemaker")} stroke={LINE} strokeWidth="1.2" /><circle cx={x} cy={y} r={2.6 + 2 * beat} fill="#fff" opacity={.4 + .6 * beat} /></g>; })}</>)}</g>
    <rect x="16" y="402" width="748" height="104" rx="16" style={{ fill: "var(--line)" }} opacity=".45" />
    <g {...touch("slow-wave")}><rect x="24" y="452" width="732" height="48" fill="transparent" /><path d={`M${trace}`} fill="none" stroke={colorOf("slow-wave")} strokeWidth="3" /></g>
    <g {...touch("spikes")}><rect x="24" y="406" width="732" height="44" fill="transparent" /><path d={spikes || "M0 0"} fill="none" stroke={colorOf("spikes")} strokeWidth="1.9" strokeLinejoin="round" />{!spikes && !asking && <text x="390" y="436" textAnchor="middle" className="tag">No action potentials</text>}</g>
    {!asking && <g className="legend many"><g><rect x="24" y="532" width="16" height="16" rx="4" fill={colorOf("circular")} /><text x="48" y="546" opacity={dim("circular") ? .4 : 1}>Circular muscle</text></g><g><rect x="196" y="532" width="16" height="16" rx="4" fill={colorOf("longitudinal")} /><text x="220" y="546" opacity={dim("longitudinal") ? .4 : 1}>Longitudinal muscle</text></g><g><path d="M408 540 h24" stroke={colorOf("slow-wave")} strokeWidth="4" strokeLinecap="round" /><text x="440" y="546">Slow waves</text></g><g><path d="M562 540 h24" stroke={colorOf("spikes")} strokeWidth="4" strokeLinecap="round" /><text x="594" y="546">Action potentials</text></g></g>}
    <g className="scale"><text x="24" y="592">{drive.move === "one" ? "Slow waves alone do not contract the wall" : count ? (drive.place === "colon" ? "One contraction every 30 minutes" : `${count} contractions in the last minute`) : "Quiet"}</text><text x="756" y="592" textAnchor="end">{drive.place === "colon" ? "Picture: 3 hours" : "Picture: 1 minute"}</text><rect x="24" y="606" width="732" height="12" rx="6" style={{ fill: "var(--line)" }} /><rect x="24" y="606" width={732 * Math.min(1, count / 13)} height="12" rx="6" style={{ fill: "var(--accent)" }} /></g>
  </svg>;
}

/** Water leaves the crypt and comes back through the villus. */
export function CryptView({ structures, drive, scene, running, onPick, onState }: Props & { onState: (now: Crypt) => void }) {
  const { asking, colorOf, mark, touch, dim } = useTouch(structures, scene, onPick);
  const now = useRule(newCrypt, stepCrypt, drive, running, onState), K = 1.42, OX = 24, OY = 346, at = (x: number, y: number): [number, number] => [OX + x * K, OY + y * K];
  const flow = (key: string, n: number, level: number, road: [number, number][], fill: string, r = 5, speed = .16, spread = 9) => Array.from({ length: n }, (_, i) => { const s = (now.clock * speed + i / n) % 1, [x, y] = on(road, s); return wave(i, 9) < level * 1.15 ? <circle key={key + i} cx={x} cy={y + (wave(i, 2) - .5) * spread} r={r} fill={fill} stroke={LINE} strokeWidth="1" opacity={seen(s)} pointerEvents="none" /> : null; });
  const cells = (id: string, d: string) => <g {...touch(id)}><path d={d} transform={`translate(${OX} ${OY}) scale(${K}) matrix(0 1 -1 0 795 -165)`} fill={mark(id) ?? (scene.focus.includes(id) && !asking ? "#1d9a6c" : "#fff")} fillOpacity={mark(id) ? .75 : scene.focus.includes(id) && !asking ? .28 : 0} stroke={scene.focus.includes(id) && !asking ? "#0f6b49" : "none"} strokeWidth="1.4" pointerEvents="all" /></g>;
  const lane: [number, number][] = [at(42, 56), at(118, 53), at(177, 59), at(266, 68), at(352, 77)];
  return <svg viewBox="0 96 780 552" className="wall duct bile" role="group" aria-label="A crypt that secretes and a villus that absorbs">
    <Paints /><Extra />
    <defs><clipPath id="tr-top"><rect x="16" y="140" width="600" height="182" rx="20" /></clipPath><clipPath id="tr-low"><rect x="16" y="338" width="512" height="204" rx="2" /></clipPath><clipPath id="tr-right"><rect x="640" y="140" width="124" height="402" rx="20" /></clipPath></defs>
    <text className="place" x="24" y="124">One crypt cell</text><text className="place" x="756" y="124" textAnchor="end">Villus</text>
    <g transform="translate(16 140) scale(.84) translate(-16 -140)">
      <g clipPath="url(#tr-top)"><rect x="16" y="140" width="212" height="182" fill="url(#gut-lumen)" /><Enterocyte top={64} end={148} rich={false} faint /><Enterocyte top={314} end={400} rich={false} faint /><rect x="562" y="140" width="60" height="182" fill="#f0c4ba" opacity=".5" /></g>
      <Enterocyte top={158} end={306} rich={false} />
      <Mito x={330} y={186} a={12} /><Mito x={388} y={284} a={-8} /><Mito x={516} y={196} a={40} /><path d="M446 226 C444 196 470 186 494 190 C518 194 526 216 522 238 C518 262 494 270 472 264 C454 260 446 246 446 226 Z" fill="url(#gut-core)" stroke={LINE} strokeWidth="1.8" /><circle cx="476" cy="220" r="9" fill="#3f2f4d" opacity=".75" />
      {[0, 1, 2].map((k) => <path key={k} d={`M${392 + k * 9} ${204 + k * 2} C${384 + k * 9} 218 ${385 + k * 9} 238 ${393 + k * 9} ${252 - k * 2}`} fill="none" stroke="#c98fb0" strokeWidth="5" strokeLinecap="round" opacity=".8" />)}
      <g {...touch("cftr")}><Door x={226} y={232} fill={colorOf("cftr")} active={now.salt} />{!drive.cftr && <path d="M213 219 L239 245 M239 219 L213 245" stroke="#b42318" strokeWidth="6" strokeLinecap="round" />}</g>
      {flow("cl", 14, now.salt, [[600, 288], [556, 282], [420, 272], [300, 240], [226, 232], [120, 236]], SALT, 6.6)}
      {flow("w", 18, now.water, [[600, 314], [556, 311], [400, 311], [230, 311], [150, 300], [60, 270]], WATER, 5.6, .15, 6)}
    </g>
    <path d={`M${at(150, 30)[0]} ${at(150, 30)[1]} L160 293 M${at(162, 30)[0]} ${at(162, 30)[1]} L470 293`} stroke="var(--edge)" strokeWidth="1.6" strokeDasharray="5 5" opacity=".7" />
    {!asking && <><text x="28" y="164" className="tag">Crypt lumen</text><text x="222" y="214" className="tag" opacity={dim("cftr") ? .4 : 1}>CFTR</text><text x="516" y="164" textAnchor="end" className="tag">Blood</text></>}
    <image href={base + "crypt.webp"} x={OX} y={OY} width={355 * K} height={135 * K} clipPath="url(#tr-low)" />
    <g clipPath="url(#tr-low)">{cells("stem", STEM)}{cells("paneth", PANETH)}{cells("goblet", GOBLET)}</g>
    {flow("mu", 9, now.mucus * .8, lane, "#f3ead2", 4, .07, 5)}
    {flow("cw", 34, now.water, [...lane, [560, 462]], WATER, 3.6, .11, 10)}
    <rect x="528" y="140" width="112" height="402" fill={WATER} opacity={.12 + .5 * now.fluid} />
    {flow("out", 34, now.water, [[532, 458], [580, 430], [612, 340], [634, 260]], WATER, 5, .12, 210)}
    <g clipPath="url(#tr-right)"><image href={base + "villus.webp"} x="600" y="100" width="190" height="630" preserveAspectRatio="none" /></g>
    <g {...touch("villus")}><rect x="654" y="146" width="106" height="390" rx="14" fill={mark("villus") ?? "#1d9a6c"} fillOpacity={mark("villus") ? .5 : scene.focus.includes("villus") && !asking ? .14 : 0} pointerEvents="all" /></g>
    <g {...touch("mucus")}><rect x="640" y="142" width="11" height="398" fill={colorOf("mucus")} opacity=".95" /><rect x="624" y="142" width="16" height="398" fill={colorOf("mucus")} opacity=".5" />{Array.from({ length: 26 }, (_, i) => <rect key={i} x={625 + wave(i, 4) * 7} y={150 + i * 14.8} width="7" height="3.6" rx="1.8" fill="#4c7a3b" transform={`rotate(${wave(i, 6) * 90} ${629 + wave(i, 4) * 7} ${152 + i * 14.8})`} />)}</g>
    {flow("in", 26, now.back, [[636, 300], [690, 320], [752, 330]], WATER, 5, .13, 330)}
    {!asking && <g className="legend many"><g><circle cx="32" cy="572" r="7" fill={SALT} stroke={LINE} /><text x="46" y="578">Cl⁻</text></g><g><circle cx="98" cy="572" r="7" fill={WATER} stroke={LINE} /><text x="112" y="578">Water</text></g><g><rect x="182" y="564" width="15" height="15" rx="4" fill="#9a6fb0" /><text x="203" y="578">Stem cell</text></g><g><rect x="300" y="564" width="15" height="15" rx="4" fill="#f29a8a" /><text x="321" y="578">Paneth cell</text></g><g><rect x="434" y="564" width="15" height="15" rx="4" fill="#d9e6bd" stroke={LINE} /><text x="455" y="578">Goblet cell</text></g><g><rect x="566" y="564" width="15" height="15" rx="4" fill={colorOf("mucus")} /><text x="587" y="578">Mucus</text></g></g>}
    <Bar x={24} y={612} w={352} k={now.water} fill={WATER} label="Secreted by the crypts" /><Bar x={404} y={612} w={352} k={now.back} fill="#1d9a6c" label="Taken back by the villi" />
  </svg>;
}

/** Incretins: from the intestine to the islet. */
export function IncretinView({ structures, drive, scene, running, onPick, onState }: Props & { onState: (now: Incretin) => void }) {
  const { asking, colorOf, mark, touch, dim } = useTouch(structures, scene, onPick);
  const now = useRule(newIncretin, stepIncretin, drive, running, onState), K = .62, OX = 366, OY = 146;
  const endo = (id: string, y: number, label: string) => <g {...touch(id)}><path d={`M44 ${y + 40} C36 ${y + 12} 60 ${y + 2} 78 ${y + 14} C110 ${y - 8} 160 ${y - 22} 178 ${y + 6} C196 ${y + 34} 190 ${y + 78} 168 ${y + 88} C140 ${y + 98} 104 ${y + 82} 78 ${y + 66} C62 ${y + 72} 48 ${y + 62} 44 ${y + 40} Z`} fill={mark(id) ?? `url(#tr-${id === "l-cell" ? "l" : "k"}cell)`} stroke={LINE} strokeWidth="2" />{[0, 1, 2, 3].map((k) => <path key={k} d={`M${46 - k} ${y + 26 + k * 9} h-15`} stroke={LINE} strokeWidth="5" strokeLinecap="round" opacity=".6" />)}<ellipse cx="112" cy={y + 38} rx="21" ry="17" fill="url(#gut-core)" stroke={LINE} strokeWidth="1.4" />{Array.from({ length: 22 }, (_, i) => <circle key={i} cx={142 + wave(i, 1) * 38} cy={y + 8 + wave(i, 2) * 66} r="3.6" fill={colorOf(id)} stroke={LINE} strokeWidth=".8" />)}{!asking && <text x="110" y={y + 118} textAnchor="middle" className="tag" opacity={dim(id) ? .4 : 1}>{label}</text>}</g>;
  const cells = (id: string, d: string) => <g {...touch(id)}><path d={d} transform={`translate(${OX - 130 * K} ${OY - 55 * K}) scale(${K})`} fill={mark(id) ?? (scene.focus.includes(id) && !asking ? "#0f6b49" : "#fff")} fillOpacity={mark(id) ? .75 : scene.focus.includes(id) && !asking ? .35 : 0} pointerEvents="all" /></g>;
  const spread = (key: string, n: number, level: number, y: number, fill: string, cut: boolean) => Array.from({ length: n }, (_, i) => { const s = (now.clock * .13 + i / n) % 1, lost = cut && i % 2 === 0, [x, py] = on([[182, y], [236, y], [262, 330], [300, 290], [366, 268]], lost ? Math.min(s, .46) : s), gone = lost && s > .46; return wave(i, 5) < level * 1.2 ? <g key={key + i} opacity={gone ? Math.max(0, 1 - (s - .46) * 5) : seen(s)} pointerEvents="none">{gone ? <><circle cx={x - 7 - s * 10} cy={py + 6} r="3.4" fill={fill} stroke={LINE} /><circle cx={x + 7 + s * 10} cy={py - 6} r="3.4" fill={fill} stroke={LINE} /></> : <circle cx={x} cy={py + (wave(i, 2) - .5) * 22} r="6.2" fill={fill} stroke={LINE} strokeWidth="1.2" />}</g> : null; });
  const leave = (key: string, level: number, fill: string, y: number) => Array.from({ length: 12 }, (_, i) => { const s = (now.clock * .2 + i / 12) % 1; return wave(i, 7) < level ? <circle key={key + i} cx={600 + s * 150} cy={y + (wave(i, 3) - .5) * 44} r="5.4" fill={fill} stroke={LINE} strokeWidth="1.1" opacity={seen(s)} pointerEvents="none" /> : null; });
  return <svg viewBox="0 96 780 552" className="wall duct bile" role="group" aria-label="Incretins from the intestine to the pancreas">
    <Paints /><Extra />
    <text className="place" x="24" y="124">Intestine</text><text className="place" x="262" y="124" textAnchor="middle">Blood</text><text className="place" x="756" y="124" textAnchor="end">Islet of the pancreas</text>
    <rect x="16" y="140" width="190" height="402" rx="22" fill="#f0c4ba" opacity=".45" /><rect x="16" y="140" width="22" height="402" rx="11" fill="#dcebc9" opacity=".9" />
    <path d="M222 140 C214 270 214 410 222 542 H302 C310 410 310 270 302 140 Z" fill="#f3b3ac" fillOpacity=".55" /><path d="M222 140 C214 270 214 410 222 542 M302 140 C310 270 310 410 302 542" fill="none" stroke="#c9675c" strokeWidth="5" strokeLinecap="round" />
    {drive.sugar && Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${20 + (i % 2) * 8} ${160 + i * 31 + 5 * Math.sin(now.clock * 2 + i)} l6 -3.5 l6 3.5 v7 l-6 3.5 l-6 -3.5 Z`} fill="#2f74c0" stroke={LINE} strokeWidth="1" />)}
    {endo("k-cell", 184, "K cell, duodenum")}{endo("l-cell", 372, "L cell, ileum")}
    {spread("gip", 10, now.glp * .8, 228, "#a68bcb", drive.dpp)}{spread("glp", 18, now.glp, 416, "#f0a63a", drive.dpp)}
    <g {...touch("dpp4")} style={{ opacity: drive.dpp ? 1 : .2 }}><g transform="translate(262 330) rotate(90) translate(-622 -230)"><path d={claw(622, 230)} fill={colorOf("dpp4")} stroke={LINE} strokeWidth="2" strokeLinejoin="round" /><path d={claw(622, 230)} fill="url(#gut-gloss)" /></g>{!asking && <text x="312" y="376" className="place">DPP-IV</text>}</g>
    <image href={base + "islet.webp"} x={OX} y={OY} width={405 * K} height={380 * K} />
    {cells("beta", BETA)}{cells("alpha", ALPHA)}
    {leave("in", now.insulin, "#5aa95f", 210)}{leave("gl", now.glucagon, "#e8705f", 300)}
    {!asking && <><text x="756" y="178" textAnchor="end" className="place">Insulin</text><text x="756" y="346" textAnchor="end" className="place">Glucagon</text></>}
    <Bar x={330} y={416} w={200} k={now.insulin} fill="#5aa95f" label="Insulin" /><Bar x={556} y={416} w={200} k={now.glucagon} fill="#e8705f" label="Glucagon" />
    <Bar x={330} y={476} w={200} k={now.stomach} fill="#d99a4e" label="Stomach emptying" /><Bar x={556} y={476} w={200} k={now.hunger} fill="#8f77bd" label="Appetite" />
    {!asking && <g className="legend"><g><circle cx="32" cy="572" r="7" fill="#f0a63a" stroke={LINE} /><text x="46" y="578">GLP-1</text></g><g><circle cx="126" cy="572" r="7" fill="#a68bcb" stroke={LINE} /><text x="140" y="578">GIP</text></g><g><rect x="330" y="564" width="15" height="15" rx="4" fill="#b9d6ae" stroke={LINE} /><text x="352" y="578">Beta cell</text></g><g><rect x="456" y="564" width="15" height="15" rx="4" fill="#f29a8a" stroke={LINE} /><text x="478" y="578">Alpha cell</text></g></g>}
    <g className="scale"><text x="24" y="614">{!drive.sugar ? "No food in the intestine: few incretins" : drive.dpp ? "DPP-IV cuts GLP-1 and GIP very fast" : "DPP-IV is blocked: GLP-1 lives longer"}</text><text x="756" y="614" textAnchor="end">Active GLP-1</text><rect x="24" y="626" width="732" height="12" rx="6" style={{ fill: "var(--line)" }} /><rect x="24" y="626" width={732 * now.live} height="12" rx="6" fill="#f0a63a" /></g>
  </svg>;
}

/** The rectum and its two locks, cut from the front. */
export function RectumView({ structures, drive, scene, running, onPick, onState }: Props & { onState: (now: Hold) => void }) {
  const { asking, colorOf, touch, dim } = useTouch(structures, scene, onPick);
  const now = useRule(newDoor, stepDoor, drive, running, onState), C = 262, low = 12 * now.push;
  const top = 3 + 15 * now.inner, mid = 2.5 + 26 * Math.max(0, now.inner - now.outer * 1.05), wide = 32 + 66 * now.fill, floor = 398 + low, end = 508 + low;
  const inside: [number, number][] = [[22, 146], [24 + 10 * now.fill, 186], [wide, 262], [wide * .86, 326], [top + 5, floor], [Math.max(mid, top * .4), floor + 48], [mid, end]];
  const side = (d: 1 | -1, add: number) => inside.map(([x, y]) => [C + d * (x + add), y] as [number, number]);
  const close = (a: [number, number][], b: [number, number][]) => { const back = [...b].reverse(); return smooth(a) + " L" + smooth(back).slice(1); };
  const both = (paint: (d: 1 | -1) => React.ReactNode) => <>{([-1, 1] as const).map((d) => <g key={d}>{paint(d)}</g>)}</>;
  const fat = 24 - 9 * now.inner, ring = 25 + 7 * now.outer, ix = (d: 1 | -1, y: number) => { const t = Math.min(1, Math.max(0, (y - floor) / 50)); return C + d * ((top + 5) * (1 - t) + Math.max(mid, top * .4) * t + 8); };
  const n = Math.round(34 * now.fill), fall = drive.hold === "go" ? now.left : 0;
  const lead = (x1: number, y1: number, x2: number, y2: number) => <path d={`M${x1} ${y1} L${x2} ${y2}`} stroke="var(--ink)" strokeWidth="1.4" opacity=".55" />;
  return <svg viewBox="0 96 780 552" className="wall duct bile" role="group" aria-label="The rectum and the anal sphincters">
    <Extra /><Paints />
    <text className="place" x="24" y="124">{drive.hold === "rest" ? "At rest" : drive.hold === "stretch" ? "The rectum is stretched" : drive.hold === "wait" ? "Not now" : "Defaecation"}</text>
    <path d="M16 162 Q16 140 38 140 H486 Q508 140 508 162 V520 Q508 542 486 542 H38 Q16 542 16 520 Z" fill="#f4dccb" opacity=".6" />
    <g {...touch("levator-ani")}>{both((d) => <g><path d={`M${C + d * 238} 292 C${C + d * 170} ${326 + low} ${C + d * 96} ${368 + low} ${C + d * (inside[4][0] + 34)} ${floor - 8} L${C + d * (inside[4][0] + 36)} ${floor + 16} C${C + d * 104} ${398 + low} ${C + d * 176} ${352 + low} ${C + d * 238} 322 Z`} fill={colorOf("levator-ani")} stroke={LINE} strokeWidth="1.8" strokeLinejoin="round" />{[6, 12, 18].map((k) => <path key={k} d={`M${C + d * 236} ${292 + k * 1.3} C${C + d * 172} ${326 + k + low} ${C + d * 100} ${368 + k * 1.2 + low} ${C + d * (inside[4][0] + 36)} ${floor - 7 + k}`} fill="none" stroke="#7a2a26" strokeWidth="1.2" opacity=".45" />)}</g>)}</g>
    <g {...touch("external-sphincter")}>{both((d) => { const x = ix(d, floor + 60) + d * (fat + 7); return <g><path d={`M${x} ${floor + 24} C${x + d * ring} ${floor + 18} ${x + d * ring * 1.15} ${end - 34} ${x + d * ring * .9} ${end - 4} Q${x + d * ring * .4} ${end + 8} ${x} ${end - 2} Z`} fill={colorOf("external-sphincter")} stroke={LINE} strokeWidth="1.8" />{Array.from({ length: 8 }, (_, k) => <path key={k} d={`M${x + d * 3} ${floor + 36 + k * 9} h${d * (ring * (k ? .84 : .62))}`} stroke="#7a1f1c" strokeWidth="2" opacity={.25 + .4 * now.outer} />)}</g>; })}</g>
    <path d={`M${side(-1, 0).map((p) => p.join(" ")).join(" L")}`} fill="none" />
    <path d={close(side(-1, 0), side(1, 0))} fill="#fbeee4" />
    {both((d) => <path d={close(side(d, 6), side(d, 22))} fill="url(#tr-muscle)" stroke={LINE} strokeWidth="1.5" />)}
    {both((d) => <path d={close(side(d, 0), side(d, 7))} fill="#f2b5a6" stroke={LINE} strokeWidth="1.1" />)}
    <g {...touch("internal-sphincter")}>{both((d) => { const a = ix(d, floor), b = ix(d, floor + 56); return <path d={`M${a} ${floor + 2} C${a + d * fat * 1.1} ${floor + 4} ${b + d * fat * 1.15} ${floor + 30} ${b + d * fat} ${end - 30} Q${b + d * fat * .6} ${end - 16} ${b} ${end - 18} C${b} ${floor + 50} ${a} ${floor + 30} ${a} ${floor + 2} Z`} fill={colorOf("internal-sphincter")} stroke={LINE} strokeWidth="1.8" />; })}</g>
    {Array.from({ length: n }, (_, i) => { const s = ((i * .5698) % 1), y0 = 350 - s * 150, w = Math.max(6, wide * (y0 > 320 ? .5 : y0 > 225 ? .8 : .55) - 12), x = C + (((i * .7549) % 1) - .5) * 2 * w, drop = Math.max(0, fall - .5 - i * .12), y = y0 + drop * 120; const cx = drop > 0 ? C + (x - C) * Math.max(.12, 1 - drop * 1.2) : x; return y > 566 ? null : <ellipse key={i} cx={cx} cy={y} rx={16 + 5 * wave(i, 2)} ry={12 + 4 * wave(i, 3)} fill="url(#tr-faeces)" stroke="#4a2d14" strokeWidth="1" opacity={y > 530 ? Math.max(0, 1 - (y - 530) / 34) : 1} pointerEvents="none" />; })}
    {now.tip > .1 && drive.hold !== "go" && [0, 1, 2].map((i) => <ellipse key={i} cx={C + (i - 1) * 7} cy={floor - 14 + (now.tip * 22) * (i === 1 ? 1 : .6)} rx="7" ry="6" fill="url(#tr-faeces)" stroke="#4a2d14" strokeWidth="1" opacity={now.tip} />)}
    <g {...touch("stretch-receptors")}>{both((d) => <>{[214, 244, 274, 304].map((y, k) => { const x = C + d * ([.78, .96, .98, .9][k] * wide + 14); return <g key={y}><circle cx={x} cy={y} r="11" fill="transparent" /><path d={`M${x - 7} ${y - 6} l5 4 l-4 4 l6 3 l-3 5`} fill="none" stroke={colorOf("stretch-receptors")} strokeWidth="3.4" strokeLinecap="round" /><circle cx={x} cy={y} r={3 + 3 * now.urge} fill={colorOf("stretch-receptors")} /></g>; })}</>)}</g>
    <g {...touch("contact-receptors")}>{both((d) => <>{[8, 22, 36].map((k) => <circle key={k} cx={ix(d, floor + k) - d * 4} cy={floor + k} r={4.4 + 1.6 * now.tip} fill={colorOf("contact-receptors")} stroke={LINE} strokeWidth="1" />)}</>)}</g>
    {now.push > .7 && <g opacity={now.push}>{[-46, 0, 46].map((x) => <path key={x} d={`M${C + x} 146 v24 m-7 -8 l7 9 l7 -9`} fill="none" stroke="#b42318" strokeWidth="4" strokeLinecap="round" />)}</g>}
    {!asking && <g pointerEvents="none"><text x="500" y="186" textAnchor="end" className="tag">Rectum</text>{lead(446, 182, C + inside[1][0] + 18, 196)}
      <text x="30" y="282" className="tag" opacity={dim("levator-ani") ? .4 : 1}>Levator ani</text>
      <text x="500" y="452" textAnchor="end" className="tag" opacity={dim("internal-sphincter") ? .4 : 1}>Internal sphincter</text>{lead(364, 446, ix(1, floor + 40) + fat * .6, floor + 44)}
      <text x="500" y="516" textAnchor="end" className="tag" opacity={dim("external-sphincter") ? .4 : 1}>External sphincter</text>{lead(362, 510, ix(1, floor + 60) + fat + ring * .7, end - 14)}</g>}
    {([["Rectum", now.rectal, "#b9772f", 546], ["Anal canal", now.anal, "#c9453c", 666]] as [string, number, string, number][]).map(([label, k, fill, x]) => <g key={label}><rect x={x} y="176" width="70" height="312" rx="16" style={{ fill: "var(--line)" }} /><rect x={x} y={488 - 312 * Math.max(.08, k)} width="70" height={312 * Math.max(.08, k)} rx="16" fill={fill} /><text x={x + 35} y="514" textAnchor="middle" className="place">{label}</text></g>)}
    <text x="646" y="160" textAnchor="middle" className="place">Pressure</text>
    {!asking && <g className="legend"><g><circle cx="32" cy="572" r="7" fill={colorOf("stretch-receptors")} /><text x="48" y="578">Stretch receptors</text></g><g><circle cx="272" cy="572" r="7" fill={colorOf("contact-receptors")} stroke={LINE} /><text x="288" y="578">Gas, liquid, solid receptors</text></g></g>}
    <g className="scale"><text x="24" y="614">{now.anal > now.rectal ? "Anal pressure is higher: continence" : "Rectal pressure is higher: the rectum empties"}</text><text x="756" y="614" textAnchor="end">Urge</text><rect x="24" y="626" width="732" height="12" rx="6" style={{ fill: "var(--line)" }} /><rect x="24" y="626" width={732 * now.urge} height="12" rx="6" style={{ fill: "var(--accent)" }} /></g>
  </svg>;
}
