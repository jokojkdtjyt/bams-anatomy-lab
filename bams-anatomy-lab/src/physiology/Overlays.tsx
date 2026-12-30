import { useEffect, useRef, useState } from "react";
import { BEAT, HALF, left, MEALS, type Body, type Drive, type Meal } from "./sim";

const INK = "var(--text)", GREEN = "var(--accent)", LINE = "var(--edge)";

/** Slow waves of the pacemaker. Action potentials ride on their peaks. */
export function Beat({ body, drive }: { body: Body; drive: Drive }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const pen = canvas.getContext("2d")!;
    let raf = 0, seen = -1, wide = 0, ink = "", green = "";
    const colors = () => { const css = getComputedStyle(canvas); ink = css.getPropertyValue("--text"); green = css.getPropertyValue("--accent"); };
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (body.time === seen && w === wide) return;
      if (Math.floor(body.time * 4) !== Math.floor(seen * 4) || w !== wide) colors();
      seen = body.time; wide = w;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(w * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.clearRect(0, 0, w, h);
      const span = Math.max(8, w / 46);
      const line = (t: number) => {
        const slow = Math.pow((Math.cos((t / BEAT) * Math.PI * 2 - .9) + 1) / 2, 1.5);
        let spike = 0;
        for (const beat of body.beats) {
          const age = t - beat.at;
          if (beat.spikes && age > .08 && age < .92) spike = beat.spikes * Math.max(0, Math.sin(age * 44)) * Math.sin((age / 1) * Math.PI);
        }
        return { y: h - 14 - slow * h * .34 - spike * h * .5, spike };
      };
      pen.lineWidth = 2.2; pen.lineJoin = "round";
      const from = body.time - span;
      let before = line(from);
      for (let x = 1.5; x <= w - 10; x += 1.5) {
        const t = from + (x / (w - 10)) * span;
        const point = line(t);
        pen.beginPath(); pen.moveTo(x - 1.5, before.y); pen.lineTo(x, point.y);
        pen.strokeStyle = point.spike > .02 || before.spike > .02 ? green : ink;
        pen.globalAlpha = Math.min(1, x / 90);
        pen.stroke();
        before = point;
      }
      pen.globalAlpha = 1;
      pen.beginPath(); pen.arc(w - 9, before.y, 4.5, 0, 7); pen.fillStyle = green; pen.fill();
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [body]);
  const text = drive.meal ? "During a meal" : drive.silent ? "Slow waves only" : `Between meals, phase ${drive.phase}`;
  return <figure className="over"><figcaption>{text}<span><span className="calm"><i style={{ background: INK }} />Slow wave</span><i style={{ background: GREEN }} />Action potentials</span></figcaption><canvas ref={ref} role="img" aria-label={"Electrical activity. " + text} /></figure>;
}

/** One minute of rhythm at each place, with the numbers of the course. */
export function Places() {
  const places: [string, number][] = [["Oesophagus", 0], ["Fundus", 3], ["Antrum", 1.5], ["Duodenum", 12], ["Ileum", 7]];
  return <figure className="over places"><figcaption>Slow waves in one minute</figcaption>
    {places.map(([name, rate]) => <div key={name} className={rate === 0 || rate === 12 ? "on" : ""}><span>{name}</span>
      <svg viewBox="0 0 600 26" preserveAspectRatio="none" aria-hidden="true"><path pathLength={1} d={"M0 20 " + Array.from({ length: 300 }, (_, i) => `L${(i + 1) * 2} ${(20 - 16 * Math.pow((1 - Math.cos(((i + 1) / 300) * rate * Math.PI * 2)) / 2, 1.5)).toFixed(1)}`).join(" ")} vectorEffect="non-scaling-stroke" /></svg>
      <b>{rate || "None"}</b></div>)}
  </figure>;
}

const WIDE = 360;
/** How much of each meal is left as time passes. */
export function Race({ body, meal }: { body: Body; meal: Meal | null }) {
  const [minutes, setMinutes] = useState(0);
  useEffect(() => { const timer = window.setInterval(() => setMinutes(Math.min(WIDE, body.minutes)), 60); return () => window.clearInterval(timer); }, [body]);
  const x = (m: number) => 44 + (m / WIDE) * 540, y = (share: number) => 14 + (1 - share) * 130;
  const line = (kind: Meal, to: number) => "M" + Array.from({ length: 73 }, (_, i) => Math.min(to, i * 5)).map((m) => `${x(m).toFixed(1)} ${y(left(kind, m)).toFixed(1)}`).join(" L");
  const spots: Record<Meal, [number, number]> = { water: [-2, .1], solid: [84, .16], fat: [232, .42] };
  return <figure className="over race"><figcaption>Meal left in the stomach<span>{Math.round(minutes)} min</span></figcaption>
    <svg viewBox="0 0 600 176" role="img" aria-label={`After ${Math.round(minutes)} minutes`}>
      <path d={`M44 ${y(.5)} H584`} style={{ stroke: LINE }} strokeDasharray="4 5" /><path d={`M44 ${y(0)} H584`} style={{ stroke: LINE }} />
      <text x="36" y={y(1) + 6} textAnchor="end">All</text><text x="36" y={y(.5) + 6} textAnchor="end">Half</text>
      {[60, 120, 180, 240, 300].map((m) => <text key={m} x={x(m)} y="169" textAnchor="middle">{m / 60} h</text>)}
      {(Object.keys(HALF) as Meal[]).map((kind) => <g key={kind} className={kind === meal ? "run on" : "run"}>
        <path d={line(kind, WIDE)} className="track" />{kind === meal && <path d={line(kind, minutes)} className="gone" />}
        <circle cx={x(HALF[kind])} cy={y(.5)} r="4" />
        <text x={x(spots[kind][0]) + 8} y={y(spots[kind][1])}>{MEALS[kind]}</text>
      </g>)}
      {meal && <circle className="now" cx={x(minutes)} cy={y(left(meal, minutes))} r="7" />}
    </svg></figure>;
}
