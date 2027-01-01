import { useEffect, useRef, useState } from "react";
import type { LessonStructure } from "@/lesson/types";
import type { ViewerScene } from "@/components/ZAnatomyLessonViewer";
import { newGuard, newPost, newRhythm, newWall, PLACES, stepGuard, stepPost, stepRhythm, stepWall, THRESHOLD, wave as beat, type Drive, type Guard, type Post, type Rhythm, type Wall } from "./sim";

type Scene = Pick<ViewerScene, "mode" | "focus" | "answered" | "wrongId">;
type Props = { structures: LessonStructure[]; drive: Drive; scene: Scene; running: boolean; onPick: (id: string) => void };
const wave = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const LINE = "#24423f";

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
  <linearGradient id="pr-cell" x1="0" x2="1"><stop offset="0" stopColor="#7cc0bd" /><stop offset=".35" stopColor="#a9d8d2" /><stop offset="1" stopColor="#8cc7c3" /></linearGradient>
  <linearGradient id="pr-hair" x1="0" x2="1"><stop offset="0" stopColor="#9fd3cd" /><stop offset="1" stopColor="#5aa9a7" /></linearGradient>
  <radialGradient id="pr-core" cx=".38" cy=".34" r=".8"><stop offset="0" stopColor="#a68fb4" /><stop offset=".6" stopColor="#7f688f" /><stop offset="1" stopColor="#5f4b70" /></radialGradient>
  <linearGradient id="pr-mito" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#eab08e" /><stop offset="1" stopColor="#c97450" /></linearGradient>
  <linearGradient id="pr-lumen" x1="0" x2="1"><stop offset="0" stopColor="#dcebc9" stopOpacity=".55" /><stop offset="1" stopColor="#e8efc4" stopOpacity=".8" /></linearGradient>
  <linearGradient id="pr-gloss" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".16" /></linearGradient>
  <clipPath id="pr-stage"><rect x="16" y="140" width="748" height="402" rx="22" /></clipPath>
</defs>;
const Extra = () => <defs>
  <linearGradient id="pr-chyme" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f3dcae" /><stop offset="1" stopColor="#ecc98a" /></linearGradient>
  <linearGradient id="pr-villus" x1="0" x2="1"><stop offset="0" stopColor="#e89a8c" /><stop offset=".5" stopColor="#f6c3b4" /><stop offset="1" stopColor="#e28e80" /></linearGradient>
  <linearGradient id="pr-muscle" x1="0" x2="1"><stop offset="0" stopColor="#c9675c" /><stop offset=".5" stopColor="#e59a8c" /><stop offset="1" stopColor="#c9675c" /></linearGradient>
  <linearGradient id="pr-epi" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#a9d8d2" /><stop offset="1" stopColor="#6fb4b0" /></linearGradient>
  <radialGradient id="pr-cell" cx=".35" cy=".35" r=".9"><stop offset="0" stopColor="#fff3d9" /><stop offset="1" stopColor="#e6ad59" /></radialGradient>
  <radialGradient id="pr-target" cx=".35" cy=".35" r=".9"><stop offset="0" stopColor="#fbd9d0" /><stop offset="1" stopColor="#d9857a" /></radialGradient>
  <radialGradient id="pr-neuron" cx=".35" cy=".35" r=".9"><stop offset="0" stopColor="#fdf0b8" /><stop offset="1" stopColor="#d9b23a" /></radialGradient>
</defs>;
const spark = (key: string, n: number, k: number, road: [number, number][], fill: string, gap = .05) => Array.from({ length: n }, (_, i) => { const s = k - i * gap; if (s < 0 || s > 1) return null; const [x, y] = on(road, s); return <circle key={key + i} cx={x} cy={y} r={7 - i * .7} fill={fill} stroke="#fff" strokeWidth="1.6" pointerEvents="none" />; });
const Foot = ({ left, right, k, fill = "var(--accent)" }: { left: string; right: string; k: number; fill?: string }) => <g className="scale"><text x="24" y="614">{left}</text><text x="756" y="614" textAnchor="end">{right}</text><rect x="24" y="626" width="732" height="12" rx="6" style={{ fill: "var(--line)" }} /><rect x="24" y="626" width={732 * Math.max(0, Math.min(1, k))} height="12" rx="6" style={{ fill }} /></g>;

/** The four layers of the wall, and the two kinds of reflex. */
export function WallView({ structures, drive, scene, running, onPick, onState }: Props & { onState: (now: Wall) => void }) {
  const { asking, colorOf, touch, dim } = useTouch(structures, scene, onPick);
  const now = useRule(newWall, stepWall, drive, running, onState), E = 566;
  const lift = (x: number) => -24 * now.squeeze * Math.exp(-(((x - 320) / 96) ** 2)), xs = Array.from({ length: 56 }, (_, i) => 16 + i * (E - 16) / 55);
  const band = (a: number, b: number, ka = 1, kb = 1) => `M${xs.map((x) => `${x.toFixed(1)} ${(a + ka * lift(x)).toFixed(1)}`).join(" L")} L${[...xs].reverse().map((x) => `${x.toFixed(1)} ${(b + kb * lift(x)).toFixed(1)}`).join(" L")} Z`;
  const at = (x: number, y: number, k = 1): [number, number] => [x, y + k * lift(x)];
  const short: [number, number][] = [at(214, 236), at(232, 300), at(262, 334), at(280, 380), at(300, 418, .2)], out: [number, number][] = [at(300, 418, .2), at(330, 380), at(356, 372)], wet: [number, number][] = [at(262, 334), at(360, 320), at(410, 272)];
  const rise: [number, number][] = [at(214, 236), at(232, 300), at(290, 418, .2), at(470, 418, .2), [600, 410], [646, 330], [668, 246]], fall: [number, number][] = [[708, 246], [676, 360], [612, 440], at(470, 424, .2), at(330, 418, .2), at(338, 380)];
  const stop = drive.cut, k = now.run;
  return <svg viewBox="0 96 780 552" className="wall duct bile" role="group" aria-label="The wall of the digestive tract">
    <Extra /><Paints />
    <text className="place" x="24" y="124">Lumen</text><text className="place" x="690" y="124" textAnchor="middle">Outside the wall</text>
    <rect x="16" y="140" width={E - 16} height="150" rx="16" fill="url(#pr-chyme)" opacity=".5" />
    {drive.food && <path d="M118 150 C190 138 300 140 336 156 C352 176 332 196 290 198 C230 202 150 204 122 190 C104 178 102 160 118 150 Z" fill="#c88a45" stroke={LINE} strokeWidth="1.6" transform={`translate(0 ${10 - 10 * now.squeeze})`} />}{drive.food && Array.from({ length: 26 }, (_, i) => <circle key={i} cx={134 + ((i * .7549) % 1) * 190} cy={168 + ((i * .5698) % 1) * 30 - 10 * now.squeeze} r={2 + 3 * wave(i, 4)} fill={i % 2 ? "#a8682c" : "#e8b271"} opacity=".8" />)}
    <g {...touch("mucosa")}><path d={band(282, 300)} fill="#f0b3a5" stroke="none" />
      {Array.from({ length: 11 }, (_, i) => { const x = 41 + i * 50, h = 66 + 10 * wave(i, 2), y = 290 + lift(x), press = drive.food && x > 110 && x < 340 ? 16 : 0; return <g key={i}><path d={`M${x - 20} ${y} C${x - 19} ${y - h * .5} ${x - 17} ${y - h + press} ${x} ${y - h - 6 + press} C${x + 17} ${y - h + press} ${x + 19} ${y - h * .5} ${x + 20} ${y} Z`} fill="url(#pr-villus)" stroke={colorOf("mucosa")} strokeWidth="6" strokeLinejoin="round" /><path d={`M${x - 20} ${y} C${x - 19} ${y - h * .5} ${x - 17} ${y - h + press} ${x} ${y - h - 6 + press} C${x + 17} ${y - h + press} ${x + 19} ${y - h * .5} ${x + 20} ${y}`} fill="none" stroke={LINE} strokeWidth="6" strokeDasharray="1.4 6" opacity=".55" /><path d={`M${x - 4} ${y} C${x - 7} ${y - h * .6} ${x - 5} ${y - h + 12 + press} ${x} ${y - h + 10 + press} C${x + 5} ${y - h + 12 + press} ${x + 7} ${y - h * .6} ${x + 4} ${y}`} fill="none" stroke="#c23a4a" strokeWidth="2" opacity=".6" /></g>; })}</g>
    <g {...touch("muscularis-mucosae")}><path d={band(299, 308)} fill={colorOf("muscularis-mucosae")} stroke={LINE} strokeWidth="1.2" /></g>
    <g {...touch("submucosa")}><path d={band(308, 354)} fill={colorOf("submucosa")} stroke={LINE} strokeWidth="1.2" />{[70, 190, 400, 510].map((x, i) => <g key={x}><circle cx={x} cy={331 + lift(x)} r="8" fill={i % 2 ? "#5a7fc0" : "#cf4a42"} stroke={LINE} strokeWidth="1.2" /><circle cx={x} cy={331 + lift(x)} r="4" fill="#fff" opacity=".5" /></g>)}{Array.from({ length: 26 }, (_, i) => { const x = 30 + i * 21; return <path key={i} d={`M${x} ${316 + 26 * wave(i, 1) + lift(x)} q6 -5 12 0`} fill="none" stroke="#b98a78" strokeWidth="1.2" opacity=".6" />; })}</g>
    <g {...touch("meissner")}><path d={`M${xs.map((x) => `${x} ${344 + lift(x)}`).join(" L")}`} fill="none" stroke={colorOf("meissner")} strokeWidth="3" />{[120, 262, 440, 540].map((x) => <g key={x}><ellipse cx={x} cy={341 + lift(x)} rx="17" ry="9" fill={colorOf("meissner")} stroke={LINE} strokeWidth="1.2" />{[-7, 0, 7].map((a) => <circle key={a} cx={x + a} cy={341 + lift(x)} r="2.6" fill={LINE} opacity=".6" />)}</g>)}</g>
    <g {...touch("circular")}><path d={band(354, 408, 1, .2)} fill={colorOf("circular")} stroke={LINE} strokeWidth="1.4" />{Array.from({ length: 84 }, (_, i) => { const x = 26 + (i % 28) * 19.6 + (Math.floor(i / 28) % 2) * 9, r = Math.floor(i / 28); return x > E - 8 ? null : <ellipse key={i} cx={x} cy={366 + r * 15 + lift(x) * (.9 - r * .3)} rx={5.6} ry={4.2 + 2 * now.squeeze} fill="#a5463d" stroke="#7d2f2a" strokeWidth=".8" opacity=".55" />; })}</g>
    <path d={band(408, 426, .2, .2)} fill="#f6e3d3" stroke={LINE} strokeWidth="1" />
    <g {...touch("auerbach")}><path d={`M${xs.map((x) => `${x} ${417 + .2 * lift(x)}`).join(" L")}`} fill="none" stroke={colorOf("auerbach")} strokeWidth="3.4" />{[80, 190, 300, 420, 530].map((x) => <g key={x}><ellipse cx={x} cy={417 + .2 * lift(x)} rx="20" ry="9" fill={colorOf("auerbach")} stroke={LINE} strokeWidth="1.2" />{[-10, -3, 4, 11].map((a) => <circle key={a} cx={x + a} cy={417 + .2 * lift(x)} r="2.6" fill={LINE} opacity=".6" />)}</g>)}</g>
    <g {...touch("cajal")}>{[135, 245, 360, 475].map((x) => <rect key={`reach-${x}`} x={x - 30} y="402" width="60" height="30" fill="transparent" />)}{[135, 245, 360, 475].map((x) => { const y = 417 + .2 * lift(x), b = Math.sin(now.clock * 2.2 + x * .01) ** 6; return <g key={x}><path d={`M${x - 24} ${y + 3} Q${x - 10} ${y - 1} ${x - 3} ${y - 7} Q${x + 10} ${y - 3} ${x + 24} ${y - 4} Q${x + 10} ${y + 3} ${x + 3} ${y + 7} Q${x - 10} ${y + 3} ${x - 24} ${y + 3} Z`} fill={colorOf("cajal")} stroke={LINE} strokeWidth="1.2" /><circle cx={x} cy={y} r={2.6 + 2 * b} fill="#fff" opacity={.45 + .55 * b} /></g>; })}</g>
    <g {...touch("longitudinal")}><path d={band(426, 466, .2, .2)} fill={colorOf("longitudinal")} stroke={LINE} strokeWidth="1.4" />{Array.from({ length: 24 }, (_, i) => { const x = 30 + (i % 8) * 68 + (Math.floor(i / 8) % 2) * 30, y = 435 + Math.floor(i / 8) * 11; return x > E - 66 ? null : <path key={i} d={`M${x} ${y} Q${x + 30} ${y - 6} ${x + 60} ${y} Q${x + 30} ${y + 6} ${x} ${y} Z`} fill="#c06a5a" opacity=".5" />; })}</g>
    <g {...touch("serosa")}><path d={band(466, 478, .2, .2)} fill={colorOf("serosa")} stroke={LINE} strokeWidth="1.4" /></g>
    <g {...touch("extrinsic")}><path d={`M${E} 414 C600 412 640 360 664 250`} fill="none" stroke="#f0b400" strokeWidth="6" strokeLinecap="round" /><path d={`M712 250 C690 360 620 440 ${E} 422`} fill="none" stroke="#2c9a6c" strokeWidth="6" strokeLinecap="round" />
      <path d="M640 206 C632 168 664 150 690 152 C722 148 750 170 742 206 C746 236 718 250 706 252 L700 282 H680 L674 252 C656 250 634 236 640 206 Z" fill={colorOf("extrinsic")} stroke={LINE} strokeWidth="2" /><path d="M652 192 C668 180 676 200 690 188 M694 190 C708 178 716 200 732 188 M660 220 C676 212 690 230 716 216" fill="none" stroke={LINE} strokeWidth="1.8" opacity=".5" />
      {stop && <path d="M598 384 L636 422 M636 384 L598 422" stroke="#b42318" strokeWidth="8" strokeLinecap="round" />}</g>
    <g pointerEvents="none"><path d={`M${at(214, 236).join(" ")} m-9 -10 l6 6 l-5 5 l8 4`} fill="none" stroke="#f0b400" strokeWidth="4" strokeLinecap="round" />{drive.food && <circle cx={at(214, 236)[0]} cy={at(214, 236)[1]} r={6 + 2 * Math.sin(now.clock * 5)} fill="#f0b400" stroke={LINE} strokeWidth="1.2" />}
      {drive.food && !drive.long && <>{spark("a", 5, k % 1.6, short, "#f0b400")}{spark("b", 5, (k % 1.6) - .75, out, "#2c9a6c")}{spark("c", 5, (k % 1.6) - .55, wet, "#2c9a6c")}</>}
      {drive.food && drive.long && <>{spark("d", 6, stop ? Math.min(.62, k * 1.6 % 1.9) : (k * 1.6) % 1.9, rise, "#f0b400", .03)}{!stop && spark("e", 6, ((k * 1.6) % 1.9) - .85, fall, "#2c9a6c", .03)}</>}
      {Array.from({ length: 12 }, (_, i) => { const s = (now.clock * .5 + i / 12) % 1, x = 392 + 40 * wave(i, 1); return <circle key={i} cx={x} cy={268 + lift(x) - s * 80} r="4.4" fill="#7fc4e8" stroke={LINE} strokeWidth=".9" opacity={now.juice * seen(s)} />; })}</g>
    {!asking && <g pointerEvents="none">{([["mucosa", 282, "Mucosa"], ["submucosa", 330, "Submucosa"], ["circular", 386, "Circular muscle"], ["longitudinal", 451, "Longitudinal muscle"]] as [string, number, string][]).map(([id, y, label]) => <text key={id} x="26" y={y} className="tag" opacity={dim(id) ? .4 : 1}>{label}</text>)}<text x="26" y="500" className="place">Serosa</text><text x="690" y="236" textAnchor="middle" className="tag">CNS</text></g>}
    {!asking && <g className="legend many"><g><ellipse cx="34" cy="554" rx="11" ry="7" fill={colorOf("auerbach")} stroke={LINE} /><text x="52" y="560">Nerve plexuses</text></g><g><path d="M208 554 l12 -7 l12 7 l-12 7 Z" fill={colorOf("cajal")} stroke={LINE} /><text x="240" y="560">Cajal cells</text></g><g><path d="M346 554 h22" stroke="#f0b400" strokeWidth="5" strokeLinecap="round" /><text x="376" y="560">Going in</text></g><g><path d="M466 554 h22" stroke="#2c9a6c" strokeWidth="5" strokeLinecap="round" /><text x="496" y="560">Coming back</text></g></g>}
    <Foot left={!drive.food ? "Nothing touches the wall" : drive.long && stop ? "The long reflex is cut" : drive.long ? "Long reflex: through the CNS" : "Short reflex: it stays in the wall"} right="Answer of the muscle" k={now.squeeze} />
  </svg>;
}

/** Slow waves, threshold, spikes, contraction. */
export function RhythmView({ structures, drive, scene, running, onPick, onState }: Props & { onState: (now: Rhythm) => void }) {
  const { asking, colorOf, touch, dim } = useTouch(structures, scene, onPick);
  const now = useRule(newRhythm, stepRhythm, drive, running, onState), W = 60, T0 = now.time - W, none = drive.place === "oesophagus";
  const Y = (mv: number) => 456 - (mv + 72) * 4.3, X = (t: number) => 24 + 732 * (t - T0) / W;
  const N = 420, points = Array.from({ length: N + 1 }, (_, i) => { const t = T0 + W * i / N; return { t, ...beat(drive, now.push, t) }; });
  const line = points.map((p) => `${X(p.t).toFixed(1)} ${Y(p.mv).toFixed(1)}`).join(" L");
  const spikes: string[] = []; const gap = none ? .28 : PLACES[drive.place].every / 26; let count = 0, before = false;
  for (let i = Math.ceil(T0 / gap); i * gap < now.time; i++) { const t = i * gap, b = beat(drive, now.push, t); if (b.burst) { const x = X(t), y = Y(b.mv); spikes.push(`M${(x - 1.8).toFixed(1)} ${y.toFixed(1)} L${x.toFixed(1)} ${(y - 60 - 10 * wave(i, 3)).toFixed(1)} L${(x + 1.8).toFixed(1)} ${y.toFixed(1)}`); if (!before) count++; } before = b.burst; }
  let force = 0; const pull = points.map((p) => { force += ((p.burst ? 1 : 0) - force) * (W / N) / (none ? .8 : PLACES[drive.place].every * .1); return `${X(p.t).toFixed(1)} ${(540 - 40 * force).toFixed(1)}`; }).join(" L");
  const lit = (i: number) => { const lag = none ? 0 : i * .035 * PLACES[drive.place].every; return beat(drive, now.push, now.time - lag).burst ? 1 : 0; };
  return <svg viewBox="0 96 780 552" className="wall duct bile" role="group" aria-label="The electrical rhythm of the gut">
    <Extra /><text className="place" x="24" y="124">{PLACES[drive.place].label}</text><text className="place" x="756" y="124" textAnchor="end">{none ? "Each cell alone, with its nerve" : "Cells joined together"}</text>
    <g {...touch("nexus")}>{!none && Array.from({ length: 7 }, (_, i) => <rect key={`reach-${i}`} x={100 + i * 91} y="172" width="48" height="42" fill="transparent" />)}{!none && Array.from({ length: 7 }, (_, i) => <rect key={i} x={116 + i * 91} y="186" width="16" height="13" rx="4" fill={colorOf("nexus")} stroke={LINE} strokeWidth="1.2" />)}{none && <rect x="112" y="184" width="1" height="1" fill="transparent" />}</g>
    <g {...touch("muscle-cell")}>{Array.from({ length: 8 }, (_, i) => { const x = 24 + i * 91, on_ = lit(i), s = 1 - .12 * on_ * now.force; return <g key={i}><path d={`M${x + 3} 192 C${x + 24} ${174 - 5 * on_} ${x + 70} ${174 - 5 * on_} ${x + 92} 192 C${x + 70} ${210 + 5 * on_} ${x + 24} ${210 + 5 * on_} ${x + 3} 192 Z`} fill={on_ ? "#d23b30" : "url(#pr-muscle)"} stroke={LINE} strokeWidth="1.6" transform={`translate(${(x + 47) * (1 - s)} 0) scale(${s} 1)`} /><ellipse cx={x + 47} cy="192" rx="13" ry="5" fill="#6d2a35" opacity=".7" /></g>; })}</g>
    {none ? <g>{Array.from({ length: 8 }, (_, i) => { const x = 71 + i * 91, shot = lit(i) && drive.nerves.includes("vagus") && !drive.cut; return <g key={i}><path d={`M${x} 142 C${x - 6} 152 ${x + 6} 162 ${x} 172`} fill="none" stroke="#e0b32c" strokeWidth="4" opacity={drive.cut ? .25 : 1} /><circle cx={x} cy="173" r={shot ? 7 : 5} fill={shot ? "#2c9a6c" : "#e0b32c"} stroke={LINE} strokeWidth="1.2" opacity={drive.cut ? .25 : 1} /></g>; })}</g>
      : <g {...touch("cajal")}>{[118, 390, 662].map((x) => { const b = Math.sin((((now.time / PLACES[drive.place].every) % 1) + 1) % 1 * Math.PI) ** 4; return <g key={x}><path d={`M${x - 62} 158 Q${x - 24} 154 ${x - 8} 144 Q${x + 18} 148 ${x + 62} 152 Q${x + 22} 160 ${x + 9} 166 Q${x - 18} 162 ${x - 62} 158 Z`} fill={colorOf("cajal")} stroke={LINE} strokeWidth="1.5" /><path d={`M${x - 20} 160 L${x - 32} 176 M${x + 20} 158 L${x + 34} 176`} stroke={colorOf("cajal")} strokeWidth="4" strokeLinecap="round" /><circle cx={x} cy="155" r={4 + 4 * b} fill="#fff" opacity={.35 + .65 * b} /></g>; })}</g>}
    <rect x="16" y="226" width="748" height="232" rx="16" style={{ fill: "var(--line)" }} opacity=".4" />
    <g {...touch("threshold")}><rect x="24" y={Y(THRESHOLD) - 9} width="732" height="18" fill="transparent" /><path d={`M24 ${Y(THRESHOLD)} H756`} stroke={colorOf("threshold")} strokeWidth="2.6" strokeDasharray="9 7" /></g>
    <g {...touch("slow-wave")}><rect x="24" y="400" width="732" height="54" fill="transparent" /><path d={`M${line}`} fill="none" stroke={colorOf("slow-wave")} strokeWidth="3.4" strokeLinejoin="round" /></g>
    <g {...touch("spikes")}><rect x="24" y="232" width="732" height="66" fill="transparent" /><path d={spikes.join(" ") || "M0 0"} fill="none" stroke={colorOf("spikes")} strokeWidth="2" strokeLinejoin="round" /></g>
    <g {...touch("contraction")}><rect x="16" y="470" width="748" height="78" rx="14" style={{ fill: "var(--line)" }} opacity=".4" /><path d={`M${pull}`} fill="none" stroke={colorOf("contraction")} strokeWidth="3.4" strokeLinejoin="round" /></g>
    {!asking && <g pointerEvents="none"><text x="34" y="490" className="legend" opacity={dim("contraction") ? .4 : 1}>Contraction</text></g>}
    {!asking && <g className="legend many">{([[24, "slow-wave", none ? "Membrane" : "Slow waves", ""], [162, "spikes", "Spikes", ""], [266, "contraction", "Contraction", ""], [410, "threshold", "Threshold", "6 5"]] as [number, string, string, string][]).map(([x, id, label, dash]) => <g key={id}><path d={`M${x} 570 h24`} stroke={colorOf(id)} strokeWidth="4" strokeDasharray={dash || undefined} strokeLinecap={dash ? "butt" : "round"} /><text x={x + 32} y="576">{label}</text></g>)}{!none && <g><rect x="544" y="563" width="16" height="13" rx="4" fill={colorOf("nexus")} stroke={LINE} /><text x="568" y="576">Nexus</text></g>}</g>}
    <Foot left={none ? (spikes.length ? "The nerve orders, the muscle answers" : drive.cut ? "No nerve, no movement" : "No slow waves here") : spikes.length ? "The threshold is crossed: contraction" : "Slow waves alone: no contraction"} right={none ? "No rhythm of its own" : PLACES[drive.place].count} k={count / 12} />
  </svg>;
}

/** Three ways to deliver a message. */
export function PostView({ structures, drive, scene, running, onPick, onState }: Props & { onState: (now: Post) => void }) {
  const { asking, colorOf, touch } = useTouch(structures, scene, onPick);
  const now = useRule(newPost, stepPost, drive, running, onState);
  const send = (key: string, n: number, level: number, road: [number, number][], fill: string, speed = .2, wide = 12) => Array.from({ length: n }, (_, i) => { const s = (now.clock * speed + i / n) % 1, [x, y] = on(road, s); return wave(i, 9) < level * 1.1 ? <circle key={key + i} cx={x + (wave(i, 2) - .5) * wide} cy={y + (wave(i, 3) - .5) * wide} r="5.4" fill={fill} stroke={LINE} strokeWidth="1.1" opacity={seen(s) * Math.min(1, level * 1.5)} pointerEvents="none" /> : null; });
  const cell = (x: number, y: number, id: string, seed: number) => <g><path d={`M${x - 20} ${y - 48} C${x - 6} ${y - 56} ${x + 10} ${y - 54} ${x + 20} ${y - 46} C${x + 34} ${y - 16} ${x + 58} ${y + 8} ${x + 50} ${y + 36} C${x + 38} ${y + 56} ${x - 36} ${y + 56} ${x - 50} ${y + 36} C${x - 58} ${y + 8} ${x - 32} ${y - 16} ${x - 20} ${y - 48} Z`} fill="url(#pr-cell)" stroke={LINE} strokeWidth="2" /><ellipse cx={x} cy={y - 6} rx="17" ry="15" fill="#7f688f" stroke={LINE} strokeWidth="1.4" />{Array.from({ length: 18 }, (_, i) => <circle key={i} cx={x - 36 + 72 * wave(i, seed)} cy={y + 18 + 24 * wave(i, seed + 1)} r="4" fill={colorOf(id)} stroke={LINE} strokeWidth=".8" />)}</g>;
  const target = (x: number, y: number, lit: number) => <g><path d={`M${x - 58} ${y - 30} Q${x - 62} ${y - 44} ${x - 44} ${y - 44} H${x + 44} Q${x + 62} ${y - 44} ${x + 58} ${y - 30} V${y + 30} Q${x + 60} ${y + 44} ${x + 44} ${y + 44} H${x - 44} Q${x - 60} ${y + 44} ${x - 58} ${y + 30} Z`} fill="url(#pr-target)" stroke={lit > .4 ? "#1d7a57" : LINE} strokeWidth={2 + 3 * lit} /><ellipse cx={x} cy={y + 8} rx="19" ry="16" fill="#7f688f" stroke={LINE} strokeWidth="1.4" />{[-34, -11, 12, 35].map((a) => <path key={a} d={`M${x + a - 7} ${y - 54} v7 a7 7 0 0 0 14 0 v-7 M${x + a} ${y - 40} v9`} fill="none" stroke="#1d7a57" strokeWidth="3.4" strokeLinecap="round" />)}</g>;
  const card = (x: number) => <rect x={x} y="140" width="240" height="402" rx="22" fill="#f0c4ba" opacity=".32" />;
  const off = (level: number) => ({ opacity: asking || scene.focus.length || !drive.mail.length ? 1 : .32 + .68 * level });
  return <svg viewBox="0 96 780 552" className="wall duct bile" role="group" aria-label="Three ways to send a message">
    <Extra /><Paints />{["Endocrine", "Paracrine", "Neurocrine"].map((label, i) => !asking && <text key={label} className="place" x={136 + i * 254} y="124" textAnchor="middle">{label}</text>)}
    {[16, 270, 524].map((x) => <g key={x}>{card(x)}</g>)}
    <g {...touch("endocrine")} style={off(now.endocrine)}><rect x="16" y="140" width="240" height="402" rx="22" fill="transparent" />{cell(76, 214, "endocrine", 3)}
      <path d="M16 300 C80 292 180 308 256 300 V366 C180 374 80 358 16 366 Z" fill="#f3b3ac" stroke="none" /><path d="M16 300 C80 292 180 308 256 300 M16 366 C80 358 180 374 256 366" fill="none" stroke="#c9675c" strokeWidth="5" />
      {[0, 1, 2, 3, 4].map((i) => { const s = (now.clock * .16 + i / 5) % 1; return <g key={i} opacity={seen(s)}><ellipse cx={24 + s * 224} cy={324 + 18 * wave(i, 2)} rx="13" ry="7" fill="#cf4a42" stroke="#8d2a26" strokeWidth="1" /><ellipse cx={24 + s * 224} cy={324 + 18 * wave(i, 2)} rx="6" ry="2.6" fill="#a83730" /></g>; })}{target(178, 474, now.endocrine)}</g>
    {send("e", 13, now.endocrine, [[76, 262], [80, 318], [120, 334], [170, 336], [178, 380], [178, 424]], colorOf("endocrine"))}
    <g {...touch("paracrine")} style={off(now.paracrine)}><rect x="270" y="140" width="240" height="402" rx="22" fill="transparent" />{cell(390, 240, "paracrine", 5)}{target(390, 400, now.paracrine)}</g>
    {send("p", 11, now.paracrine, [[390, 292], [390, 318], [390, 350]], colorOf("paracrine"), .4, 60)}
    <g {...touch("neurocrine")} style={off(now.neurocrine)}><rect x="524" y="140" width="240" height="402" rx="22" fill="transparent" />
      <path d="M644 238 C652 280 634 310 644 344" fill="none" stroke="#d9b23a" strokeWidth="11" strokeLinecap="round" /><path d="M644 238 C652 280 634 310 644 344" fill="none" stroke={LINE} strokeWidth="1" opacity=".3" /><path d="M620 344 Q644 330 668 344 Q678 364 660 370 H628 Q610 364 620 344 Z" fill="url(#pr-neuron)" stroke={LINE} strokeWidth="1.8" />
      <path d="M644 162 L650 184 L676 170 L668 192 L696 198 L670 210 L684 232 L656 224 L644 246 L632 224 L604 232 L618 210 L592 198 L620 192 L612 170 L638 184 Z" fill="url(#pr-neuron)" stroke={LINE} strokeWidth="1.8" strokeLinejoin="round" /><circle cx="644" cy="204" r="12" fill="#7f688f" stroke={LINE} strokeWidth="1.3" />
      {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={626 + 36 * wave(i, 5)} cy={350 + 12 * wave(i, 6)} r="3.8" fill={colorOf("neurocrine")} stroke={LINE} strokeWidth=".8" />)}{target(644, 460, now.neurocrine)}</g>
    {now.neurocrine > .2 && [0, 1, 2].map((i) => { const s = (now.clock * .7 + i / 3) % 1; return <circle key={i} cx={644 + 4 * Math.sin(s * 6)} cy={238 + s * 104} r="5" fill="#fff" stroke="#b58a10" strokeWidth="2" opacity={seen(s)} pointerEvents="none" />; })}
    {send("n", 9, now.neurocrine, [[644, 372], [644, 392], [644, 412]], colorOf("neurocrine"), .7, 40)}
    {!asking && <g className="legend">{([[16, "By the blood, far away"], [270, "The cell next door"], [524, "From a neuron"]] as [number, string][]).map(([x, label]) => <text key={x} x={x + 120} y="574" textAnchor="middle">{label}</text>)}</g>}
    <Foot left={!drive.mail.length ? "Choose a messenger" : [now.endocrine, now.paracrine, now.neurocrine].filter((k) => k > .5).length > 1 ? "The same molecule, several ways" : "One way only"} right="Ways used" k={(now.endocrine + now.paracrine + now.neurocrine) / 3} />
  </svg>;
}

/** The three lines of defence. */
export function GuardView({ structures, drive, scene, running, onPick, onState }: Props & { onState: (now: Guard) => void }) {
  const { asking, colorOf, touch, dim } = useTouch(structures, scene, onPick);
  const now = useRule(newGuard, stepGuard, drive, running, onState), TOP = 262, BOT = 340;
  const bug = (x: number, y: number, r: number, bad: boolean, key: string | number, o = 1) => <g key={key} transform={`translate(${x} ${y}) rotate(${r})`} opacity={o}><rect x="-12" y="-5.5" width="24" height="11" rx="5.5" fill={bad ? "#c23a2c" : "#6fa84a"} stroke={LINE} strokeWidth="1.2" />{bad && <path d="M12 0 q7 -5 12 0 t10 0" fill="none" stroke="#c23a2c" strokeWidth="2" />}</g>;
  const Y = ({ x, y, r, k = 1 }: { x: number; y: number; r: number; k?: number }) => <path d="M0 9 V0 L-7 -8 M0 0 L7 -8" transform={`translate(${x} ${y}) rotate(${r}) scale(${k})`} fill="none" stroke={colorOf("iga")} strokeWidth="3.6" strokeLinecap="round" />;
  const cells = Array.from({ length: 15 }, (_, i) => 198 + i * 38.4), slip = [1, 9, 12];
  const wall = (i: number) => i === 5 ? null : <g key={i}>{Array.from({ length: 6 }, (_, k) => <path key={k} d={`M${cells[i] - 14 + k * 5.8} ${TOP} v-9`} stroke="#4f9a97" strokeWidth="3.4" strokeLinecap="round" />)}<path d={`M${cells[i] - 18} ${TOP + 4} Q${cells[i] - 18} ${TOP} ${cells[i] - 13} ${TOP} H${cells[i] + 13} Q${cells[i] + 18} ${TOP} ${cells[i] + 18} ${TOP + 4} V${BOT - 5} Q${cells[i] + 18} ${BOT} ${cells[i] + 13} ${BOT} H${cells[i] - 13} Q${cells[i] - 18} ${BOT} ${cells[i] - 18} ${BOT - 5} Z`} fill={i === 3 || i === 10 ? "#e6e9c8" : "url(#pr-epi)"} stroke={LINE} strokeWidth="1.5" />{(i === 3 || i === 10) ? <>{Array.from({ length: 12 }, (_, k) => <circle key={k} cx={cells[i] - 10 + (k % 4) * 6.6} cy={TOP + 11 + Math.floor(k / 4) * 9} r="3.8" fill="#fff" stroke="#a9ab76" strokeWidth=".8" />)}</> : null}<ellipse cx={cells[i]} cy={BOT - 20} rx="9" ry="12" fill="#7f688f" stroke={LINE} strokeWidth="1.1" /></g>;
  return <svg viewBox="0 96 780 552" className="wall duct bile" role="group" aria-label="How the gut defends itself">
    <Extra /><text className="place" x="24" y="124">Lumen, the outside world</text><text className="place" x="756" y="124" textAnchor="end">{drive.tight ? "" : "Open wall"}</text>
    <rect x="16" y="140" width="748" height="160" rx="20" fill="url(#pr-chyme)" opacity=".34" /><path d="M16 300 H764 V524 Q764 542 746 542 H34 Q16 542 16 524 Z" fill="#f0c4ba" opacity=".42" />
    <g {...touch("flora")}>{Array.from({ length: 11 }, (_, i) => bug(46 + i * 67 + 8 * Math.sin(now.clock * .8 + i), 152 + ((i * .5698) % 1) * 40, 60 * wave(i, 2) + 8 * Math.sin(now.clock + i), false, i))}</g>
    <g {...touch("mucus")} style={{ opacity: drive.mucus ? 1 : .12 }}><path d={`M16 214 ${Array.from({ length: 20 }, (_, i) => `Q${16 + i * 37.4 + 18.7} ${208 + 7 * Math.sin(now.clock + i)} ${16 + (i + 1) * 37.4} 214`).join(" ")} V252 H16 Z`} fill={colorOf("mucus")} opacity=".78" stroke="#b9a35a" strokeWidth="1.4" /></g>
    {Array.from({ length: 7 }, (_, i) => { const stuck = drive.mucus, x = 60 + i * 104 + 14 * Math.sin(now.clock * .5 + i * 2), y = stuck ? 212 + 8 * wave(i, 3) : 212 + 34 * now.touch + 3 * Math.sin(now.clock * 2 + i), held = now.iga > .5 && i % 2 === 0; return <g key={i}>{bug(x, y, 40 * wave(i, 5) - 20, true, "b" + i)}{held && <><Y x={x - 8} y={y - 13} r={160} k={.8} /><Y x={x + 9} y={y + 13} r={-20} k={.8} /></>}</g>; })}
    {/* The crypt with Paneth cells */}
    <g {...touch("paneth")}><path d="M52 262 V430 Q54 486 104 488 Q154 486 156 430 V262" fill="none" stroke="#6fb4b0" strokeWidth="34" /><path d="M36 262 V432 Q38 504 104 505 Q170 504 172 432 V262 M70 262 V426 Q72 468 104 470 Q136 468 138 426 V262" fill="none" stroke={LINE} strokeWidth="1.5" />{Array.from({ length: 5 }, (_, i) => <g key={i}>{[37, 139].map((x) => <path key={x} d={`M${x} ${288 + i * 30} h32`} stroke={LINE} strokeWidth="1.2" opacity=".6" />)}</g>)}
      {[-62, -31, 0, 31, 62].map((a) => { const t = (90 + a) * Math.PI / 180, x = 104 + 50 * Math.cos(t), y = 436 + 51 * Math.sin(t); return <g key={a} transform={`rotate(${a} ${x} ${y})`} opacity={drive.paneth ? 1 : .3}><path d={`M${x - 12} ${y - 15} H${x + 12} L${x + 15} ${y + 17} H${x - 15} Z`} fill={colorOf("paneth")} stroke={LINE} strokeWidth="1.4" />{Array.from({ length: 7 }, (_, k) => <circle key={k} cx={x - 7 + (k % 3) * 7} cy={y - 9 + Math.floor(k / 3) * 6} r="2.6" fill="#a3182c" />)}</g>; })}</g>
    {drive.paneth && Array.from({ length: 10 }, (_, i) => { const s = (now.clock * .16 + i / 10) % 1; return <circle key={i} cx={104 + (wave(i, 1) - .5) * 26} cy={452 - s * 230} r="3.4" fill="#a3182c" opacity={seen(s) * .9} pointerEvents="none" />; })}
    {cells.map((_, i) => wall(i))}
    <g {...touch("tight-junction")}>{cells.slice(0, -1).map((x, i) => <g key={i}><rect x={x + 13} y={TOP + 2} width="13" height="24" fill="transparent" /><path d={`M${x + 19.2} ${TOP + 5} v16`} stroke={drive.tight ? colorOf("tight-junction") : "#c9b7b2"} strokeWidth="6" strokeLinecap="round" strokeDasharray={drive.tight ? undefined : "2 9"} /></g>)}</g>
    <g {...touch("m-cell")} style={{ opacity: drive.mcell ? 1 : .3 }}><path d={`M${cells[5] - 18} ${TOP + 2} Q${cells[5]} ${TOP + 12} ${cells[5] + 18} ${TOP + 2} V${BOT - 4} C${cells[5] + 16} ${BOT - 34} ${cells[5] - 16} ${BOT - 34} ${cells[5] - 18} ${BOT - 4} Z`} fill={colorOf("m-cell")} stroke={LINE} strokeWidth="1.8" /></g>
    <g {...touch("peyer")}><path d="M300 366 C300 344 470 344 474 368 C488 440 470 512 388 514 C304 512 288 440 300 366 Z" fill={colorOf("peyer")} opacity=".55" stroke={LINE} strokeWidth="1.4" />{Array.from({ length: 34 }, (_, i) => { const a = i * 2.39996, r = 5 + 10.2 * Math.sqrt(i); return <g key={i}><circle cx={388 + r * Math.cos(a)} cy={452 + r * .86 * Math.sin(a)} r="8" fill="#b9a5dc" stroke={LINE} strokeWidth="1" /><circle cx={388 + r * Math.cos(a)} cy={452 + r * .86 * Math.sin(a)} r="5.4" fill="#6d55a0" /></g>; })}</g>
    <g {...touch("dendritic")}><path d="M388 352 L396 366 L416 360 L406 376 L424 390 L402 388 L396 406 L386 390 L364 398 L372 380 L354 368 L376 368 Z" fill={colorOf("dendritic")} stroke={LINE} strokeWidth="1.6" strokeLinejoin="round" /><circle cx="388" cy="378" r="7" fill="#5b3a2a" /></g>
    {drive.mcell && [0, 1, 2].map((i) => { const s = (now.clock * .22 + i / 3) % 1, [x, y] = on([[390, 226], [390, 270], [390, 316], [389, 352]], s); return <rect key={i} x={x - 4} y={y - 4} width="8" height="8" rx="2" fill="#c23a2c" stroke={LINE} strokeWidth="1" transform={`rotate(${s * 200} ${x} ${y})`} opacity={seen(s)} pointerEvents="none" />; })}
    <g {...touch("plasma-cell")} style={{ opacity: .3 + .7 * now.iga }}>{[[600, 424], [668, 472], [566, 484]].map(([x, y]) => <g key={x}><ellipse cx={x} cy={y} rx="27" ry="20" fill={colorOf("plasma-cell")} stroke={LINE} strokeWidth="1.7" /><circle cx={x + 10} cy={y} r="10" fill="#7f688f" stroke={LINE} strokeWidth="1.2" />{Array.from({ length: 6 }, (_, k) => <circle key={k} cx={x + 10 + 6 * Math.cos(k * 1.047)} cy={y + 6 * Math.sin(k * 1.047)} r="2" fill="#3f2f4d" />)}</g>)}</g>
    {drive.mcell && <path d="M478 440 C510 424 530 424 560 428" fill="none" stroke={LINE} strokeWidth="2.4" strokeDasharray="6 6" opacity=".6" markerEnd="" />}
    <g {...touch("iga")}>{Array.from({ length: 13 }, (_, i) => { const s = (now.clock * .13 + i / 13) % 1, x0 = 560 + 130 * wave(i, 1), [x, y] = on([[620, 440], [x0, 366], [x0, 300], [x0 - 20 + 40 * wave(i, 4), 214]], s); return wave(i, 8) < now.iga ? <g key={i} opacity={seen(s)}><Y x={x} y={y} r={30 * Math.sin(now.clock + i)} /></g> : null; })}</g>
    {now.breach > .1 && slip.flatMap((c, j) => [0, 1].map((i) => { const s = (now.clock * .12 + i / 2 + j * .21) % 1, [x, y] = on([[cells[c] + 19, 236], [cells[c] + 19, 300], [cells[c] + 19, 348], [cells[c] + 30 - 40 * wave(i, 7), 420]], s); return s < now.breach + .1 ? bug(x, y, 90 + 30 * Math.sin(s * 9), true, "s" + j + i, seen(s)) : null; }))}
    {!asking && <g pointerEvents="none">{([["mucus", 24, 238, "Mucus", "start"], ["paneth", 104, 530, "Paneth cells", "middle"], ["peyer", 388, 532, "Peyer's patch", "middle"], ["plasma-cell", 634, 516, "Plasma cells", "middle"], ["m-cell", 390, 256, "M cell", "middle"]] as [string, number, number, string, "start" | "middle"][]).map(([id, x, y, label, anchor]) => <text key={id} x={x} y={y} textAnchor={anchor} className="tag" opacity={dim(id) ? .4 : 1}>{label}</text>)}</g>}
    {!asking && <g className="legend many"><g><rect x="24" y="566" width="22" height="11" rx="5.5" fill="#6fa84a" stroke={LINE} /><text x="54" y="578">Useful flora</text></g><g><rect x="172" y="566" width="22" height="11" rx="5.5" fill="#c23a2c" stroke={LINE} /><text x="202" y="578">Pathogens</text></g><g><Y x={330} y={573} r={0} /><text x="346" y="578">IgA</text></g><g><path d="M406 564 v14" stroke={colorOf("tight-junction")} strokeWidth="6" strokeLinecap="round" /><text x="420" y="578">Tight junction</text></g><g><circle cx="562" cy="572" r="4" fill="#a3182c" /><text x="576" y="578">Antibacterial</text></g></g>}
    <Foot left={now.breach > .3 ? "Microbes pass between the cells" : now.touch > .5 ? "Microbes touch the cells" : now.iga > .6 ? "The wall is closed, IgA is ready" : "Little IgA"} right="IgA" k={now.iga} fill={colorOf("iga")} />
  </svg>;
}
