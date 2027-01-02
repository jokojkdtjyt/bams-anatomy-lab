import { useEffect, useMemo, useState } from "react";
import type { Lesson } from "@/lesson/types";

type Zone = { id: string; also: string[]; d: string };
type Zones = { w: number; h: number; parts: Zone[] };

/** The same parts on a microscope slide. What is studied stays bright, the rest turns pale. */
export default function Slide({ lesson, focus, inset, onPick }: { lesson: Lesson; focus: string[]; inset: { left: number; top: number; bottom: number }; onPick: (id: string) => void }) {
  const [zones, setZones] = useState<Zones | null>(null), [over, setOver] = useState<string | null>(null);
  const folder = new URL(import.meta.env.BASE_URL + lesson.slide, window.location.href).href;
  useEffect(() => { let live = true; fetch(folder + "/zones.json").then((answer) => answer.json()).then((data) => live && setZones(data)).catch(() => {}); return () => { live = false; }; }, [folder]);
  const label = useMemo(() => new Map(lesson.structures.map((item) => [item.id, item.label])), [lesson]);
  if (!zones) return <div className="slide" />;
  const lit = zones.parts.filter((zone) => over ? zone.id === over : focus.includes(zone.id) || zone.also.some((id) => focus.includes(id)));
  const cajal = !over && focus.some((id) => id.startsWith("icc"));
  const all = !lit.length || (!over && focus.length > 9), { w, h } = zones, mask = "slide-mask";
  return <div className="slide" style={{ paddingLeft: inset.left, paddingTop: inset.top, paddingBottom: inset.bottom }}>
    <figure>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Microscope slide of the wall of the gut" onPointerLeave={() => setOver(null)}>
        <defs><mask id={mask}><rect width={w} height={h} fill="#fff" />{lit.map((zone) => <path key={zone.id} d={zone.d} fill="#000" />)}</mask></defs>
        <image href={folder + "/slide.webp"} width={w} height={h} />
        {!all && <rect width={w} height={h} className="pale" mask={`url(#${mask})`} />}
        {!all && lit.map((zone) => <path key={zone.id} d={zone.d} className="edge" />)}
        {zones.parts.map((zone) => <path key={zone.id} d={zone.d} data-zone={zone.id} className="zone" onPointerEnter={(event) => event.pointerType === "mouse" && setOver(zone.id)} onClick={() => { setOver(null); onPick(zone.id); }}><title>{label.get(zone.id)}</title></path>)}
      </svg>
      <figcaption>{over ? <b>{label.get(over)}</b> : cajal ? "The cells of Cajal are here, but this staining does not show them. They need the marker c-kit." : !lit.length && focus.length ? "This part cannot be seen on this slide." : "Nuclei are violet, the rest is pink. Cut along the tube, lumen at the top. Drawn by BAMS."}</figcaption>
    </figure>
  </div>;
}
