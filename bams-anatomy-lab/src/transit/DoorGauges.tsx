import { useEffect, useState } from "react";
import type { Door, Drive } from "./sim";

/** The two pressures and the urge, under the 3D rectum. They show the direction, not measured values. */
export default function DoorGauges({ body, hold, onState }: { body: { now: Door }; hold: Drive["hold"]; onState: (now: Door) => void }) {
  const [now, setNow] = useState(body.now);
  useEffect(() => { const timer = window.setInterval(() => { setNow(body.now); onState(body.now); }, 100); return () => window.clearInterval(timer); }, [body, onState]);
  const safe = now.anal > now.rectal;
  return <div className="door">
    <p className="small" role="status">{hold === "rest" ? "At rest" : hold === "stretch" ? "The rectum is stretched" : hold === "wait" ? "Not now" : "Defaecation"}. {safe ? "Anal pressure is higher: continence." : "Rectal pressure is higher: the rectum empties."}</p>
    <dl className="gauges three">{([["Pressure, rectum", now.rectal, !safe], ["Pressure, anal canal", now.anal, safe], ["Urge", now.urge, now.urge > .3]] as [string, number, boolean][]).map(([label, k, on]) => <div key={label} className={on ? "on" : ""}><dt>{label}</dt><dd><i style={{ transform: `scaleX(${Math.max(.04, k)})` }} /></dd></div>)}</dl>
  </div>;
}
