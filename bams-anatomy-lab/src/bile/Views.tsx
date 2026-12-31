import { useEffect, useRef, useState } from "react";
import type { LessonStructure } from "@/lesson/types";
import type { ViewerScene } from "@/components/ZAnatomyLessonViewer";
import { newCascade, newFat, step, stepCascade, stepFat, type Body, type Drive } from "./sim";

import { ACINAR, DUCTAL, ENTEROCYTES, I_CELL, S_CELL } from "./cells";

type Scene = Pick<ViewerScene, "mode" | "focus" | "answered" | "wrongId">;
type Props = { structures: LessonStructure[]; drive: Drive; scene: Scene; running: boolean; onPick: (id: string) => void };
const wave = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const JUICE = "#4f9ad8", ENZYME = "#e8862a";

/** Runs a rule about 20 times per second and gives its last state. Paused: goes straight to the end of the change. */
function useRule<T>(first: () => T, rule: (now: T, drive: Drive, dt: number) => T, drive: Drive, running: boolean, onChange?: (now: T) => void) {
  const [now, setNow] = useState(first);
  const live = useRef({ now, drive, onChange });
  live.current.drive = drive; live.current.onChange = onChange;
  useEffect(() => {
    let last = performance.now();
    if (drive.paused) { let state = live.current.now; for (let i = 0; i < 120; i++) state = rule(state, live.current.drive, .05); live.current.now = state; setNow(state); live.current.onChange?.(state); return; }
    if (!running) return;
    const timer = window.setInterval(() => {
      const time = performance.now(), dt = Math.min(.12, (time - last) / 1000); last = time;
      live.current.now = rule(live.current.now, live.current.drive, dt); setNow(live.current.now); live.current.onChange?.(live.current.now);
    }, 45);
    return () => window.clearInterval(timer);
  }, [running, drive.paused, drive.paused ? drive : null]);
  return now;
}

function useTouch(structures: LessonStructure[], scene: Scene, onPick: (id: string) => void, word: string) {
  const asking = scene.mode !== "explore" && !scene.answered;
  const book = new Map(structures.map((item) => [item.id, item]));
  const colorOf = (id: string) => scene.wrongId === id ? "#d92d20" : scene.mode === "ask" && asking && scene.focus.includes(id) ? "#1d9a6c" : book.get(id)?.color ?? "#ccc";
  const mark = (id: string) => scene.wrongId === id ? "#d92d20" : scene.mode === "ask" && asking && scene.focus.includes(id) ? "#1d9a6c" : undefined;
  const dim = (id: string) => scene.focus.length > 0 && !(scene.mode === "find" && asking) && !scene.focus.includes(id);
  const touch = (id: string) => ({
    "data-part": id, className: "cell" + (dim(id) ? " dim" : ""), role: "button", tabIndex: asking ? -1 : 0, "aria-label": asking ? word : book.get(id)?.label, onClick: () => onPick(id),
    onKeyDown: (event: React.KeyboardEvent) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onPick(id); } },
  });
  return { asking, colorOf, touch, mark, dim };
}

type Point = [number, number];
const file = (name: string) => import.meta.env.BASE_URL + "cells/" + name + ".webp";
/** The atlas draws the duct upwards. Here it is turned, so that it leads to the duodenum. */
const GLAND = "translate(-25 34) scale(.56) translate(1080 0) rotate(90)";
const turned = ([x, y]: Point): Point => [(1080 - y) * .56 - 25, x * .56 + 34];
/** Middle of the lumen, from the acinus to the end of the duct, then to the duodenum. */
const LUMEN = [...([[398, 790], [425, 690], [462, 600], [510, 520], [560, 440], [606, 372], [600, 290], [576, 190], [562, 96]] as Point[]).map(turned), [592, 352] as Point, [640, 356] as Point];
const BRANCH = [...([[776, 566], [716, 486], [650, 400]] as Point[]).map(turned), ...LUMEN.slice(6)];
/** The granules of each acinar cell, and the place where they enter the lumen. */
const GRANULES = ([[415, 560], [370, 640], [345, 705], [350, 790], [390, 850], [440, 830], [455, 765], [478, 690], [505, 615]] as Point[]).map(turned);
const along = (line: Point[]) => {
  const long = [0]; for (let i = 1; i < line.length; i++) long.push(long[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  return (u: number, lane: number): Point => {
    const at = Math.max(0, Math.min(.9999, u)) * long[long.length - 1]; let i = 1; while (long[i] < at) i++;
    const [a, b] = [line[i - 1], line[i]], k = (at - long[i - 1]) / (long[i] - long[i - 1]), size = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [a[0] + (b[0] - a[0]) * k - ((b[1] - a[1]) / size) * lane, a[1] + (b[1] - a[1]) * k + ((b[0] - a[0]) / size) * lane];
  };
};
const main = along(LUMEN), side = along(BRANCH);
const DOORS = GRANULES.map((g) => { let best = 0, near = 1e9; for (let u = 0; u < .4; u += .01) { const p = main(u, 0), d = Math.hypot(p[0] - g[0], p[1] - g[1]); if (d < near) { near = d; best = u; } } return best; });

/** The wall of the small intestine, from the atlas: brush border on the left, enterocytes, then the inside of a villus. */
function Wall({ faded, children }: { faded: boolean; children?: React.ReactNode }) {
  return <><defs><clipPath id="bile-wall"><rect x="640" y="146" width="112" height="384" rx="18" /></clipPath></defs>
    <g clipPath="url(#bile-wall)"><image href={file("villus")} x="640" y="146" width="116" height="385" preserveAspectRatio="none" opacity={faded ? .32 : 1} style={{ transition: "opacity .45s" }} /></g>{children}</>;
}
const WALL = "translate(640 146) scale(1.094) translate(-205 -455)";

/** An acinus, its duct and the duodenum. The body is shared with the 3D picture. */
export function GlandView({ structures, drive, scene, running, onPick, body }: Props & { body: Body }) {
  const { asking, colorOf, touch, mark } = useTouch(structures, scene, onPick, "A cell");
  const now = useRule(() => ({ ...body }), (_, to, dt) => { step(body, to, dt); return { ...body }; }, drive, running);
  const drops = Array.from({ length: 54 }, (_, i) => {
    const s = (now.clock * (.08 + .1 * now.juice) + i * .618) % 1, line = i % 3 ? main : side, from = i % 3 ? .3 + .34 * wave(i, 1) : .02 + .3 * wave(i, 1);
    const in_ = Math.min(1, s * 7), lane = (i % 2 ? 1 : -1) * (23 * (1 - in_) + in_ * wave(i, 2) * 9), [x, y] = line(from + (1 - from) * s, lane);
    return { x, y, show: wave(i, 3) < now.juice ? Math.min(1, s * 9) * Math.min(1, (1 - s) * 12) : 0 };
  });
  const grains = Array.from({ length: 40 }, (_, i) => {
    const s = (now.clock * (.07 + .06 * now.enzymes) + i * .381) % 1, n = i % GRANULES.length, out = Math.min(1, s * 5), [x, y] = main(DOORS[n] + (1 - DOORS[n]) * Math.max(0, s - .12) / .88, (wave(i, 2) - .5) * 14), [gx, gy] = GRANULES[n];
    return { x: gx + (wave(i, 4) - .5) * 26 * (1 - out) + (x - gx) * out, y: gy + (wave(i, 5) - .5) * 26 * (1 - out) + (y - gy) * out, show: wave(i, 3) < now.enzymes ? Math.min(1, s * 9) * Math.min(1, (1 - s) * 12) : 0 };
  });
  const food = [["acid", "#d6392f", 8], ["fat", "#f2cf45", 12], ["peptides", "#a566c0", 9]] as const;
  const ph = Math.max(0, Math.min(1, (now.ph - 2) / 7));
  const px = (value: number) => 24 + ((value - 2) / 7) * 732;
  const faded = scene.focus.length > 0 && !(scene.mode === "find" && asking);
  const lit = (id: string) => faded && scene.focus.includes(id);
  const stored = 1 - .7 * now.enzymes;
  const cell = (id: string, d: string, clip: string) => <g key={id} {...touch(id)} style={{ opacity: 1 }}>
    {lit(id) && <g clipPath={`url(#${clip})`}><image href={file("acinus")} width="960.7" height="1080" /><image href={file("acinus-granules")} width="960.7" height="1080" opacity={stored} /></g>}
    <path d={d} fill={mark(id) ?? "transparent"} fillOpacity={mark(id) ? .55 : 0} pointerEvents="all" /></g>;
  /** A hormone cell: narrow towards the lumen, its granules on the side of the blood. */
  const sensor = (id: string, d: string, y: number) => <g key={id} {...touch(id)}>
    <rect x="640" y={y - 26} width="112" height="52" fill="transparent" pointerEvents="all" />
    <g transform={WALL}><g transform={`translate(0 ${(y - 146) / 1.094 + 455}) scale(1 2.3) translate(0 ${id === "s-cell" ? -549 : -667})`}><path d={d} fill={colorOf(id)} stroke="#14241d" strokeOpacity=".55" strokeWidth=".9" /></g></g>
    <ellipse cx="684" cy={y} rx="10" ry="7" fill="#14241d" opacity=".38" />{[0, 1, 2, 3, 4, 5].map((k) => <circle key={k} cx={698 + (k % 3) * 5} cy={y - 4 + Math.floor(k / 3) * 8} r="2.1" fill="#fff" opacity=".9" />)}</g>;
  return <svg viewBox="0 96 780 552" className="wall duct bile" role="group" aria-label="A lobule of the pancreas and the duodenum">
    <defs><clipPath id="bile-acinar"><path d={ACINAR} /></clipPath><clipPath id="bile-ductal"><path d={DUCTAL} /></clipPath></defs>
    <text className="place" x="24" y="124">Acinus</text><text className="place" x="440" y="124" textAnchor="middle">Duct</text><text className="place" x="756" y="124" textAnchor="end">Duodenum</text>
    <rect x="584" y="146" width="66" height="384" rx="18" fill="#f3dccf" opacity=".5" />
    <path d="M530 332 H584 M530 374 H584" fill="none" stroke="#58b6dc" strokeWidth="4" strokeDasharray="3 7" strokeLinecap="round" />
    <g transform={GLAND}>
      <g opacity={faded ? .3 : 1} style={{ transition: "opacity .45s" }}><image href={file("acinus")} width="960.7" height="1080" /><image href={file("acinus-granules")} width="960.7" height="1080" opacity={stored} /></g>
      {cell("acinar-cell", ACINAR, "bile-acinar")}{cell("ductal-cell", DUCTAL, "bile-ductal")}
    </g>
    <Wall faded={faded}>{sensor("s-cell", S_CELL, 214)}{sensor("i-cell", I_CELL, 462)}</Wall>
    {!asking && <><text x="758" y="220">S</text><text x="760" y="468">I</text></>}
    {/* Blood roads of the two hormones */}
    <g opacity={.14 + .86 * now.secretin}><path d="M716 206 C716 118 476 128 446 304" fill="none" stroke={JUICE} strokeWidth="4" strokeDasharray="9 9" strokeDashoffset={-now.clock * 46} /><path d="M435 292 L445 308 L457 295" fill="none" stroke={JUICE} strokeWidth="4" />{!asking && <text x="540" y="188" textAnchor="middle" className="sign">Secretin</text>}</g>
    <g opacity={.14 + .86 * now.cck}><path d="M716 474 C700 588 210 590 122 346" fill="none" stroke={ENZYME} strokeWidth="4" strokeDasharray="9 9" strokeDashoffset={-now.clock * 46} /><path d="M115 361 L121 342 L136 355" fill="none" stroke={ENZYME} strokeWidth="4" />{!asking && <text x="452" y="506" textAnchor="middle" className="sign">CCK</text>}</g>
    {food.map(([id, color, r], n) => drive.foods.includes(id) && Array.from({ length: 5 }, (_, i) => { const s = (now.clock * .12 + i / 5 + n * .07) % 1; return <circle key={id + i} cx={600 + n * 14 + 5 * Math.sin(s * 9 + i)} cy={160 + s * 356} r={r * (id === "acid" ? 1 - .7 * s * Math.min(1, now.juice * 1.3) : 1 - .6 * s * Math.min(1, now.enzymes * 1.3))} fill={color} opacity={Math.min(1, s * 8, (1 - s) * 8)} />; }))}
    {drops.map((dot, i) => <circle key={i} cx={dot.x.toFixed(1)} cy={dot.y.toFixed(1)} r="4.2" fill="#2f7fc4" stroke="#fff" strokeWidth="1" opacity={Math.max(0, dot.show).toFixed(2)} pointerEvents="none" />)}
    {grains.map((dot, i) => <circle key={i} cx={dot.x.toFixed(1)} cy={dot.y.toFixed(1)} r="4.6" fill={ENZYME} stroke="#fff" strokeWidth="1" opacity={Math.max(0, dot.show).toFixed(2)} pointerEvents="none" />)}
    <g className="scale"><text x="24" y="578">Duodenal pH</text><text x="756" y="578" textAnchor="end">{now.ph < 4.5 ? "Acid: secretin is released" : now.ph < 6.4 ? "Rising" : "Good for the enzymes"}</text>
      <rect x="24" y="592" width="732" height="12" rx="6" style={{ fill: "var(--line)" }} /><rect x={px(6.5)} y="592" width={px(8) - px(6.5)} height="12" style={{ fill: "var(--accent)" }} opacity=".45" />
      <circle cx={24 + ph * 732} cy="598" r="11" style={{ fill: "var(--accent)" }} stroke="var(--page)" strokeWidth="3" />
      {[4.5, 6.5, 8].map((value) => <text key={value} x={px(value)} y="634" textAnchor="middle">{value}</text>)}</g>
  </svg>;
}

/** What happens to fat: big drops, small drops, micelles, enterocyte. */
export function FatView({ structures, drive, scene, running, onPick, onDone }: Props & { onDone: () => void }) {
  const { asking, colorOf, touch, mark, dim } = useTouch(structures, scene, onPick, "A part of the picture");
  const said = useRef(false);
  const now = useRule(newFat, stepFat, drive, running, (state) => { if (state.done >= 1 && !said.current) { said.current = true; onDone(); } if (state.done < .5) said.current = false; });
  const N = 12;
  const drops = Array.from({ length: N }, (_, i) => {
    const big = i % 2, ox = big ? 300 : 160, oy = big ? 380 : 290;
    const tx = 92 + (i % 4) * 92 + (Math.floor(i / 4) % 2) * 40, ty = 218 + Math.floor(i / 4) * 116;
    const k = now.split, x = ox + (tx - ox) * k + 4 * Math.sin(now.clock * .9 + i), y = oy + (ty - oy) * k + 4 * Math.cos(now.clock * .8 + i * 2);
    return { x, y, r: (62 + (30 - 62) * k) * (1 - .82 * now.done), first: i < 2 };
  });
  const held = drive.lipase && (drive.colipase || !drive.salts);
  const micelles = Array.from({ length: 9 }, (_, i) => { const s = (now.clock * .11 + i / 9) % 1, on = held && drive.salts && now.split > .7 && now.done > .06 && now.done < 1 ? 1 : 0; return { x: 440 + s * 200, y: 210 + ((i * 97) % 250) + 10 * Math.sin(s * 8), show: on * Math.min(1, s * 6, (1 - s) * 8) }; });
  const state = now.done >= 1 ? "The drop is digested and absorbed" : !drive.salts ? "Big drops: little surface" : !drive.lipase ? "Small drops, but nobody cuts them" : !drive.colipase ? "Lipase cannot hold on" : "Lipase works on a large surface";
  const names = !asking;
  return <svg viewBox="0 96 780 552" className="wall duct bile" role="group" aria-label="The digestion of fat in the small intestine">
    <text className="place" x="24" y="124">In the lumen, in water</text><text className="place" x="756" y="124" textAnchor="end">Enterocyte</text>
    <defs><radialGradient id="bile-shine" cx=".35" cy=".3" r=".75"><stop offset="0" stopColor="#fff" stopOpacity=".75" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#8a5a00" stopOpacity=".32" /></radialGradient></defs><rect x="16" y="146" width="646" height="384" rx="26" fill="#cfe5f2" opacity=".4" />
    <Wall faded={dim("enterocyte")}><g {...touch("enterocyte")} style={{ opacity: 1 }}><g transform={WALL}><path d={ENTEROCYTES} fill={mark("enterocyte") ?? "transparent"} fillOpacity={mark("enterocyte") ? .5 : 0} /></g><rect x="640" y="146" width="112" height="384" fill="transparent" pointerEvents="all" /></g></Wall>
    {drops.map((drop, i) => <g key={i} opacity={now.split < .3 && !drop.first ? now.split * 3.3 : 1}>
      <g {...touch("fat-drop")}><circle cx={drop.x} cy={drop.y} r={Math.max(3, drop.r)} fill={colorOf("fat-drop")} /><circle cx={drop.x} cy={drop.y} r={Math.max(3, drop.r)} fill="url(#bile-shine)" /></g>
      {now.split > .08 && drop.r > 9 && <g {...touch("bile-salt")} style={{ opacity: now.split }}>{Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * 6.283 + i, r = drop.r + 3; return <g key={k}><path d={`M${drop.x + r * Math.cos(a)} ${drop.y + r * Math.sin(a)} L${drop.x + (r - 9) * Math.cos(a)} ${drop.y + (r - 9) * Math.sin(a)}`} stroke="#6f7a16" strokeWidth="2" /><circle cx={drop.x + r * Math.cos(a)} cy={drop.y + r * Math.sin(a)} r="4.4" fill={colorOf("bile-salt")} /></g>; })}</g>}
      {drive.lipase && i % 2 === 0 && (() => { const a = -.9 + i * .5, far = held ? 13 : 30 + 8 * Math.sin(now.clock * 2 + i), x = drop.x + (drop.r + far) * Math.cos(a), y = drop.y + (drop.r + far) * Math.sin(a), turn = (a * 180) / Math.PI;
        return <g key="l" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(turn + 180).toFixed(0)})`}>
          <g {...touch("lipase")}><path d="M-13 -13 A18 18 0 1 0 -13 13 L-4 0 Z" transform="rotate(180) translate(-2 0)" fill={colorOf("lipase")} /></g>
          {drive.colipase && <g {...touch("colipase")}><circle cx="13" cy="9" r="6.5" fill={colorOf("colipase")} stroke="var(--page)" strokeWidth="2" /></g>}
        </g>; })()}
    </g>)}
    {micelles.map((dot, i) => <g key={i} {...touch("micelle")} style={{ opacity: Math.max(0, dot.show), pointerEvents: dot.show > .2 ? "auto" : "none" }}><circle cx={dot.x} cy={dot.y} r="9" fill={colorOf("fat-drop")} />{Array.from({ length: 8 }, (_, k) => <circle key={k} cx={dot.x + 11 * Math.cos(k * .785)} cy={dot.y + 11 * Math.sin(k * .785)} r="3.4" fill={colorOf("micelle")} />)}</g>)}
    {names && <g className="legend">{([["fat-drop", "Fat", 24], ["bile-salt", "Bile salts", 104], ["lipase", "Lipase", 252], ["colipase", "Colipase", 366], ["micelle", "Micelles", 500]] as const).map(([id, label, x]) => <g key={id}><circle cx={x + 8} cy="556" r="8" fill={colorOf(id)} /><text x={x + 24} y="562">{label}</text></g>)}</g>}
    <g className="scale"><text x="24" y="606">{state}</text><rect x="24" y="620" width="732" height="12" rx="6" style={{ fill: "var(--line)" }} /><rect x="24" y="620" width={732 * now.done} height="12" rx="6" style={{ fill: "var(--accent)" }} /></g>
  </svg>;
}

const SLEEP: [string, string, string, number, number][] = [
  ["chymotrypsin", "Chymotrypsinogen", "Chymotrypsin", 300, 372], ["carboxypeptidase", "Procarboxypeptidase", "Carboxypeptidase", 538, 372],
  ["phospholipase", "Prophospholipase A2", "Phospholipase A2", 300, 444], ["colipase", "Procolipase", "Colipase", 538, 444],
];
/** Enzymes leave the pancreas asleep. Enterokinase wakes the first one, and trypsin wakes the others. */
export function CascadeView({ structures, drive, scene, running, onPick, onState }: Props & { onState: (now: { all: boolean; safe: boolean; burn: boolean }) => void }) {
  const { asking, colorOf, touch } = useTouch(structures, scene, onPick, "An enzyme");
  const clock = useRef(0);
  const now = useRule(newCascade, stepCascade, drive, running, (state) => { clock.current = drive.early && drive.inhibitor ? clock.current + .045 : 0; onState({ all: state.others > .9, safe: clock.current > 2, burn: state.inside > .8 }); });
  const box = (id: string, off: string, on: string, x: number, y: number, level: number, wide = 208) => <g key={id} {...touch(id)}>
    <rect x={x} y={y} width={wide} height="50" rx="14" fill={level > .5 ? colorOf(id) : "var(--page)"} stroke={level > .5 ? colorOf(id) : "var(--edge)"} strokeWidth="2.5" strokeDasharray={level > .5 ? undefined : "7 6"} />
    <text x={x + wide / 2} y={y + 32} textAnchor="middle" className="box" style={level > .5 ? { fill: "#fff", fontWeight: 600 } : undefined}>{asking ? "" : level > .5 ? on : off}</text></g>;
  const road = (d: string, level: number, color: string) => <path d={d} fill="none" stroke={color} strokeWidth="4" strokeDasharray="9 9" strokeDashoffset={-now.clock * 46} opacity={.14 + .86 * level} />;
  return <svg viewBox="0 96 780 552" className="wall duct bile" role="group" aria-label="The activation of the pancreatic enzymes">
    <text className="place" x="24" y="124">Pancreas</text><text className="place" x="756" y="124" textAnchor="end">Duodenum</text>
    <rect x="16" y="146" width="236" height="384" rx="26" fill={now.inside > .5 ? "#d92d20" : "#ecc684"} opacity={now.inside > .5 ? .3 + .3 * now.inside : .35} />
    <rect x="276" y="146" width="488" height="384" rx="26" fill="#f3dccf" opacity=".5" />
    {Array.from({ length: 9 }, (_, i) => <g key={i}><circle cx={62 + (i % 3) * 70} cy={200 + Math.floor(i / 3) * 56} r="20" fill="none" stroke="#b07a2a" strokeWidth="2.5" /><circle cx={62 + (i % 3) * 70} cy={200 + Math.floor(i / 3) * 56} r="10" fill={i % 9 < now.inside * 9 ? "#d92d20" : ENZYME} opacity={i % 9 < now.inside * 9 ? 1 : .55} /></g>)}
    <g {...touch("trypsin-inhibitor")} style={{ opacity: drive.inhibitor ? 1 : .15 }}><rect x="40" y="384" width="188" height="46" rx="14" fill={colorOf("trypsin-inhibitor")} /><text x="134" y="414" textAnchor="middle" className="box" style={{ fill: "#fff", fontWeight: 600 }}>{asking ? "" : "Trypsin inhibitor"}</text></g>
    <text x="134" y="470" textAnchor="middle">{now.inside > .5 ? "Self-digestion" : drive.early && drive.inhibitor ? "Trypsin is blocked" : "Enzymes asleep"}</text>
    <g {...touch("enterokinase")} style={{ opacity: drive.enterokinase ? 1 : .15 }}><rect x="548" y="166" width="198" height="50" rx="14" fill={colorOf("enterokinase")} /><text x="647" y="198" textAnchor="middle" className="box" style={{ fill: "#fff", fontWeight: 600 }}>{asking ? "" : "Enterokinase"}</text></g>
    {road("M548 192 C500 192 470 204 446 226", drive.enterokinase ? 1 : 0, "#1d7a57")}
    {road("M508 246 C560 236 560 296 508 278", now.trypsin, "#c9342f")}
    {road("M404 286 V366", now.trypsin, "#c9342f")}{road("M440 286 C520 320 620 320 640 366", now.trypsin, "#c9342f")}
    {box("trypsin", "Trypsinogen", "Trypsin", 300, 236, now.trypsin)}
    {SLEEP.map(([id, off, on, x, y]) => box(id, off, on, x, y, now.others))}
    <text x="24" y="566">Already awake when they leave</text>
    {box("amylase", "Amylase", "Amylase", 24, 582, 1, 150)}{box("lipase", "Lipase", "Lipase", 190, 582, 1, 150)}{box("ester-hydrolase", "", "Carboxylic ester hydrolase", 356, 582, 1, 290)}
  </svg>;
}
