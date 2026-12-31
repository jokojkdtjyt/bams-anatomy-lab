import { useEffect, useMemo, useRef } from "react";
import { outline, phase } from "./sounds";

/** The sound, drawn. The line walks with what you hear. */
export default function Trace({ data, seconds, signs, label }: { data: Float32Array; seconds: number; signs: [number, string][]; label: string }) {
  const line = useRef<SVGLineElement>(null), shape = useMemo(() => { const high = outline(data, 320), W = 640; return "M" + high.map((v, i) => `${(i / 320 * W).toFixed(1)} ${(34 - Math.min(1, v * 1.15) * 30).toFixed(1)}`).join("L") + "L" + high.map((v, i) => `${(i / 320 * W).toFixed(1)} ${(34 + Math.min(1, v * 1.15) * 30).toFixed(1)}`).reverse().join("L") + "Z"; }, [data]);
  useEffect(() => { let raf = 0; const step = () => { const x = phase(seconds) * 640; line.current?.setAttribute("x1", String(x)); line.current?.setAttribute("x2", String(x)); raf = requestAnimationFrame(step); }; step(); return () => cancelAnimationFrame(raf); }, [seconds]);
  return <svg className="trace" viewBox="0 0 640 88" role="img" aria-label={label}>
    <path d={shape} /><line ref={line} y1="2" y2="66" x1="0" x2="0" />
    {signs.map(([at, text]) => <text key={text} x={at / seconds * 640} y="84">{text}</text>)}
  </svg>;
}
