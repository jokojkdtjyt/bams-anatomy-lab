import { useEffect, useRef, useState } from "react";
import type { LessonStructure } from "@/lesson/types";
import type { ViewerScene } from "@/components/ZAnatomyLessonViewer";
import { newCircuit, stepCircuit, type Circuit } from "./sim";
import type { Wall } from "./types";

type Cell = { id: string; x: number; y: number; w: number; h: number; name: [number, number] };
const CELLS: Cell[] = [
  { id: "mucous-cell", x: 84, y: 242, w: 92, h: 120, name: [84, 330] },
  { id: "chief-cell", x: 204, y: 242, w: 100, h: 120, name: [204, 330] },
  { id: "parietal-cell", x: 362, y: 246, w: 158, h: 140, name: [362, 344] },
  { id: "g-cell", x: 556, y: 246, w: 104, h: 116, name: [556, 334] },
  { id: "d-cell", x: 696, y: 246, w: 96, h: 116, name: [696, 334] },
  { id: "ecl-cell", x: 362, y: 456, w: 104, h: 84, name: [362, 526] },
];
/** From, through, to. `bar`: it stops what it touches. */
const ROADS: { id: string; path: string; bar?: string; label: string; short: string; at: [number, number]; of: (now: Circuit) => number }[] = [
  { id: "ach", path: "M150 520 C200 470 246 400 296 316", label: "Acetylcholine", short: "ACh", at: [196, 418], of: (now) => now.nerve },
  { id: "grp", path: "M168 556 C330 624 520 560 556 352", label: "GRP", short: "GRP", at: [486, 548], of: (now) => now.nerve },
  { id: "gastrin", path: "M500 246 L454 246", label: "Gastrin", short: "Gastrin", at: [478, 212], of: (now) => now.gastrin },
  { id: "histamine", path: "M362 410 L362 358", label: "Histamine", short: "Histamine", at: [424, 382], of: (now) => now.histamine },
  { id: "somatostatin", path: "M644 246 L618 246", bar: "M614 228 L614 264", label: "Somatostatin", short: "Brake", at: [628, 184], of: (now) => now.brake },
  { id: "acid-d", path: "M696 146 L696 178", label: "", short: "", at: [0, 0], of: (now) => now.brake },
  { id: "duodenum", path: "M660 520 C560 470 480 420 432 330", bar: "M416 340 L446 318", label: "Secretin, CCK", short: "Secretin, CCK", at: [640, 452], of: (now) => now.duodenum },
];

const dots = (list: [number, number][], r: number, fill: string, opacity = .9) => list.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={r} fill={fill} opacity={opacity} />);
const LINE = "#3d2a2c";
/** What a histologist sees in each cell. x and y go from -1 to 1 inside the cell. */
function Inside({ id, x, y, w, h, active }: { id: string; x: number; y: number; w: number; h: number; active: number }) {
  const at = (a: number, b: number): [number, number] => [x + a * w / 2, y + b * h / 2];
  const nucleus = (a: number, b: number, rx: number, ry: number) => { const [cx, cy] = at(a, b); return <><ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#8d4a4a" opacity=".78" stroke={LINE} strokeWidth="1.4" /><circle cx={cx - rx * .25} cy={cy - ry * .2} r={Math.min(rx, ry) * .28} fill={LINE} opacity=".55" /></>; };
  const grid = (n: number, from: number, to: number, half: number): [number, number][] => Array.from({ length: n }, (_, i) => at(((i * .7549) % 1) * 2 * half - half, from + (to - from) * ((i * .5698 + .13) % 1)));
  if (id === "mucous-cell") return <>{dots(grid(26, -.82, .3, .58), 6.5, "#fff", .62)}{nucleus(0, .74, 20, 8)}</>;
  if (id === "chief-cell") return <>{[.34, .46, .58, .7, .82].map((b) => <path key={b} d={`M${at(-.72, b).join(" ")} Q${at(0, b + .1).join(" ")} ${at(.72, b).join(" ")}`} fill="none" stroke={LINE} strokeWidth="1.6" opacity=".28" />)}{dots(grid(24, -.84, .02, .56), 5, "#7a3f66", .85 - .4 * active)}{nucleus(0, .42, 15, 14)}</>;
  if (id === "parietal-cell") { const roads = [[at(0, -1), at(0, -.62)], [at(0, -.62), at(-.42, -.4), at(-.56, .02), at(-.46, .4)], [at(0, -.62), at(.42, -.4), at(.56, .02), at(.46, .4)]].map((list) => "M" + list.map((p) => p.join(" ")).join(" L")).join(" ");
    return <>{grid(46, -.62, .86, .82).map(([cx, cy], i) => <ellipse key={i} cx={cx} cy={cy} rx="5.4" ry="2.7" transform={`rotate(${(i * 53) % 180} ${cx} ${cy})`} fill="#7c2d25" opacity=".42" />)}
      <path d={roads} fill="none" stroke={LINE} strokeWidth={11 + 6 * active} strokeLinecap="round" strokeLinejoin="round" opacity=".5" /><path d={roads} fill="none" stroke="#fff4dc" strokeWidth={8 + 6 * active} strokeLinecap="round" strokeLinejoin="round" />{nucleus(0, .22, 21, 19)}</>; }
  return <>{dots(grid(id === "ecl-cell" ? 18 : 22, id === "ecl-cell" ? -.5 : .28, .86, .7), 3.6, id === "g-cell" ? "#5c3d00" : LINE, .8 - .45 * active)}{nucleus(0, id === "ecl-cell" ? -.1 : -.12, 14, 13)}</>;
}

/** The gastric wall as a circuit: who pushes the parietal cell and who brakes it. */
export default function WallView({ structures, wall, scene, running, onPick, onAcid }: { structures: LessonStructure[]; wall: Wall; scene: Pick<ViewerScene, "mode" | "focus" | "answered" | "wrongId">; running: boolean; onPick: (id: string) => void; onAcid: (level: number) => void }) {
  const [now, setNow] = useState<Circuit>(newCircuit);
  const latest = useRef({ wall, now });
  latest.current.wall = wall;
  useEffect(() => {
    if (!running) return;
    let raf = 0, last = performance.now(), shown = 0;
    const loop = (time: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(.05, (time - last) / 1000);
      last = time;
      const next = stepCircuit(latest.current.now, latest.current.wall, dt);
      latest.current.now = next;
      if (time - shown > 60) { shown = time; setNow(next); onAcid(next.acid); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  const asking = scene.mode !== "explore" && !scene.answered;
  const picked = scene.focus.filter((id) => CELLS.some((cell) => cell.id === id) || id === "vagus");
  const labelOf = (id: string) => structures.find((item) => item.id === id)?.label ?? id;
  const colorOf = (id: string) => scene.wrongId === id ? "#d92d20" : scene.mode === "ask" && asking && picked.includes(id) ? "#1d9a6c" : structures.find((item) => item.id === id)?.color;
  const dim = (id: string) => picked.length > 0 && !(scene.mode === "find" && asking) && !picked.includes(id);
  const named = !asking;
  const touch = (id: string) => ({
    "data-part": id, role: "button", tabIndex: 0, "aria-label": named ? labelOf(id) : "Cell",
    onClick: () => onPick(id), onKeyDown: (event: React.KeyboardEvent) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onPick(id); } },
  });
  const work: Record<string, number> = { "parietal-cell": now.push, "g-cell": now.gastrin, "d-cell": now.brake, "ecl-cell": now.histamine, "chief-cell": now.nerve, "mucous-cell": 0 };

  return <svg className="wall" viewBox="0 0 780 640" role="group" aria-label="The wall of the stomach, with the cells that control acid">
    <defs>
      <linearGradient id="acid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e8a33a" stopOpacity="0" /><stop offset="1" stopColor="#e8a33a" stopOpacity=".62" /></linearGradient>
      <linearGradient id="tissue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#efc9bd" stopOpacity=".6" /><stop offset="1" stopColor="#efc9bd" stopOpacity="0" /></linearGradient>
      <linearGradient id="side"><stop offset="0" stopColor="#000" /><stop offset=".1" stopColor="#fff" /><stop offset=".9" stopColor="#fff" /><stop offset="1" stopColor="#000" /></linearGradient>
      <marker id="tip" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.4" markerHeight="4.4" orient="auto-start-reverse"><path d="M0 0 L9 5 L0 10 Z" style={{ fill: "var(--accent)" }} /></marker>
    </defs>
    <mask id="soft"><rect width="780" height="640" fill="url(#side)" /></mask>
    <g mask="url(#soft)"><rect x="0" y="0" width="780" height="150" fill="url(#acid)" opacity={.12 + now.acid} />
    <rect x="0" y="152" width="780" height="330" fill="url(#tissue)" /></g>
    {Array.from({ length: 26 }, (_, i) => <text key={i} className="proton" x={24 + (i * 197) % 740} y={128 - (i * 53) % 96} opacity={Math.max(0, Math.min(1, now.acid * 28 - i))}>H⁺</text>)}
    <path d="M0 158 C60 150 110 166 170 158 S290 150 350 158 S480 166 540 158 S690 150 780 158" fill="none" stroke="#a9c9bc" strokeWidth="13" strokeLinecap="round" opacity={scene.focus.includes("mucous-cell") ? 1 : .55} />
    <text className="place" x="0" y="26">Inside the stomach</text>

    <g className={"nerve" + (dim("vagus") ? " dim" : "")} {...touch("vagus")}>
      <path d="M20 640 C40 590 70 560 118 548" fill="none" stroke={colorOf("vagus")} strokeWidth="15" strokeLinecap="round" />
      {wall.cut && <path d="M44 566 L82 610" style={{ stroke: "var(--page)" }} strokeWidth="18" />}
      <circle cx="136" cy="540" r="25" fill={colorOf("vagus")} />
      {named && <text x="136" y="600" textAnchor="middle">Vagus{wall.cut ? ", cut" : ""}</text>}
    </g>
    {named && <g className="duo" opacity={wall.duodenum ? 1 : .5}><rect x="600" y="522" width="180" height="58" rx="29" fill="#d8b08a" opacity=".55" /><text x="690" y="558" textAnchor="middle">Duodenum</text></g>}

    {named && ROADS.map((road) => {
      const force = road.of(now);
      return <g key={road.id} className={road.bar ? "road stop" : "road"} style={{ opacity: .16 + .84 * Math.min(1, force * 1.3) }}>
        <path d={road.path} markerEnd={road.bar ? undefined : "url(#tip)"} />
        {road.bar && <path d={road.bar} className="bar" />}
        {force > .15 && running && <path d={road.path} className="pulse" />}
      </g>;
    })}

    {CELLS.filter((cell) => !(cell.id === "d-cell" && wall.noBrake) && !(cell.id === "ecl-cell" && wall.noHistamine)).map((cell) => {
      const { id, x, y, w, h } = cell;
      const active = work[id];
      return <g key={id} className={"cell" + (dim(id) ? " dim" : "")} {...touch(id)}>
        <path d={`M${x - w * .36} ${y - h / 2} Q${x} ${y - h * .56} ${x + w * .36} ${y - h / 2} Q${x + w * .52} ${y - h * .1} ${x + w * .5} ${y + h * .26} Q${x + w * .46} ${y + h * .52} ${x} ${y + h * .52} Q${x - w * .46} ${y + h * .52} ${x - w * .5} ${y + h * .26} Q${x - w * .52} ${y - h * .1} ${x - w * .36} ${y - h / 2} Z`} fill={colorOf(id)} stroke={LINE} strokeWidth="2.2" strokeLinejoin="round" style={{ transform: `scale(${1 + active * .07})`, transformOrigin: `${x}px ${y}px` }} />
<Inside id={id} x={x} y={y} w={w} h={h} active={active} />
        {named && <text x={cell.name[0]} y={cell.name[1]} textAnchor="middle"><tspan className="long">{labelOf(id)}</tspan><tspan className="brief" x={cell.name[0]}>{labelOf(id).replace(/^(Mucous|Chief) cell/, "$1")}</tspan></text>}
      </g>;
    })}
    {named && ROADS.filter((road) => road.label).map((road) => <text key={road.id} className={"sign" + (road.bar ? " stop" : "")} x={road.at[0]} y={road.at[1]} textAnchor="middle" opacity={road.of(now) > .15 ? 1 : 0}><tspan className="long">{road.label}</tspan><tspan className="brief" x={road.at[0]}>{road.short}</tspan></text>)}
    {named && <g className="road" style={{ opacity: .16 + .84 * now.push }}><path d="M362 170 L362 112" markerEnd="url(#tip)" /></g>}
  </svg>;
}
