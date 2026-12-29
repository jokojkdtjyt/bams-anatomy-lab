import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from "react";
import { respond } from "@/lib/feel";

const PA_IMAGE = `${import.meta.env.BASE_URL}scans/jsrt_chest.png`;
const LATERAL_IMAGE = "https://upload.wikimedia.org/wikipedia/commons/8/8f/Normal_lateral_chest_radiograph_%28X-ray%29.jpg";
const MASK = `${import.meta.env.BASE_URL}scans/jsrt_lung_overlay.png`;
type Projection = "pa" | "lateral";
type Point = { id: number; view: Projection; x: number; y: number; structure: string; note: string };
const LUNGS = [{ side: "right", name: "Right lung", color: "rgb(55,205,220)" }, { side: "left", name: "Left lung", color: "rgb(238,166,76)" }] as const;

export default function XrayViewer() {
  const image = useRef<HTMLImageElement>(null);
  const mask = useRef<HTMLImageElement>(null);
  const sampler = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<Projection>("pa");
  const [colors, setColors] = useState(true);
  const [opacity, setOpacity] = useState(0.48);
  const [showPoints, setShowPoints] = useState(true);
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  const [points, setPoints] = useState<Point[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const [camera, setCamera] = useState({ x: 0, y: 0, zoom: 1, smooth: true });
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  const change = (next: Projection) => { setView(next); setPhase("loading"); setActive(null); setCamera({ x: 0, y: 0, zoom: 1, smooth: true }); };
  const loaded = () => {
    if (!image.current?.complete || !image.current.naturalWidth) return;
    if (view === "lateral") return setPhase("ready");
    const canvas = sampler.current, source = mask.current;
    if (!canvas || !source?.complete || !source.naturalWidth) return;
    canvas.width = source.naturalWidth; canvas.height = source.naturalHeight;
    canvas.getContext("2d", { willReadFrequently: true })?.drawImage(source, 0, 0);
    setPhase("ready");
  };
  useEffect(loaded, [view]);

  const add = (x: number, y: number, structure: string) => {
    const id = Date.now() + Math.random();
    setPoints((list) => [...list, { id, view, x, y, structure, note: "" }]);
    setActive(id); setShowPoints(true); respond("tap");
  };
  const alphaAt = (x: number, y: number) => {
    const canvas = sampler.current!;
    return canvas.getContext("2d", { willReadFrequently: true })!.getImageData(Math.min(canvas.width - 1, Math.floor(x * canvas.width)), Math.min(canvas.height - 1, Math.floor(y * canvas.height)), 1, 1).data[3];
  };
  const addLung = (side: "right" | "left") => {
    const canvas = sampler.current;
    if (!canvas?.width || phase !== "ready") return;
    const data = canvas.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, canvas.width, canvas.height).data;
    let sx = 0, sy = 0, n = 0;
    for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
      if (data[(y * canvas.width + x) * 4 + 3] > 10 && (side === "right") === (x < canvas.width / 2)) { sx += x; sy += y; n++; }
    }
    if (n) add(sx / n / canvas.width, sy / n / canvas.height, side === "right" ? "Right lung" : "Left lung");
  };

  const zoomBy = (factor: number, at = { x: 0, y: 0 }, smooth = true) => setCamera((old) => {
    const zoom = Math.min(6, Math.max(1, old.zoom * factor));
    const k = zoom / old.zoom;
    return zoom === 1 ? { x: 0, y: 0, zoom, smooth } : { x: at.x - (at.x - old.x) * k, y: at.y - (at.y - old.y) * k, zoom, smooth };
  });
  const onWheel = (event: WheelEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    zoomBy(Math.exp(-event.deltaY * 0.0016), { x: event.clientX - box.left - box.width / 2, y: event.clientY - box.top - box.height / 2 }, false);
  };
  const onDown = (event: PointerEvent<HTMLDivElement>) => { event.currentTarget.setPointerCapture(event.pointerId); drag.current = { x: event.clientX, y: event.clientY, moved: false }; };
  const onMove = (event: PointerEvent) => {
    const start = drag.current;
    if (!start) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (!start.moved && Math.hypot(dx, dy) < 6) return;
    drag.current = { x: event.clientX, y: event.clientY, moved: true };
    if (camera.zoom > 1) setCamera((old) => ({ ...old, x: old.x + dx, y: old.y + dy, smooth: false }));
  };
  const onUp = (event: PointerEvent) => {
    const start = drag.current;
    drag.current = null;
    if (!start || start.moved || phase !== "ready") return;
    const box = image.current!.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width, y = (event.clientY - box.top) / box.height;
    if (x < 0 || y < 0 || x > 1 || y > 1) return;
    add(x, y, view === "lateral" ? "Your point" : alphaAt(x, y) > 10 ? (x < 0.5 ? "Right lung" : "Left lung") : "Outside the lungs");
  };

  const shown = points.filter((point) => point.view === view);
  return <>
    <section className="stage">
      <div className="xray" onWheel={onWheel} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { drag.current = null; }}>
        <div className={phase === "ready" ? "film on" : "film"} data-testid="xray-image-stage" style={{ aspectRatio: view === "pa" ? "1" : "1769 / 2453", transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})`, transition: camera.smooth ? undefined : "opacity .5s" }}>
          <img key={view} ref={image} data-testid="xray-image" src={view === "pa" ? PA_IMAGE : LATERAL_IMAGE} alt={view === "pa" ? "Chest X-ray, front view" : "Chest X-ray, side view"} draggable={false} onLoad={loaded} onError={() => setPhase("error")} />
          {view === "pa" && <img ref={mask} data-testid="xray-mask" src={MASK} alt="" draggable={false} onLoad={loaded} onError={() => setPhase("error")} style={{ opacity: colors ? opacity : 0 }} />}
          {showPoints && shown.map((point, index) => <span key={point.id} data-testid="xray-point" className={active === point.id ? "dot on" : "dot"} style={{ left: point.x * 100 + "%", top: point.y * 100 + "%", transform: `translate(-50%, -50%) scale(${1 / camera.zoom})` }}>{index + 1}</span>)}
        </div>
      </div>
      <canvas ref={sampler} data-testid="xray-mask-sampler" hidden />
      <div className="fade" />
      {phase !== "ready" && <p className="status" role="status">{phase === "error" ? "The X-ray did not load. Check your connection and reload the page." : "Loading the X-ray"}</p>}
      <div className="corner">
        <div className="links tools" role="toolbar" aria-label="X-ray view">
          <button className="link" data-testid="xray-pa" aria-pressed={view === "pa"} onClick={() => change("pa")}>Front</button>
          <button className="link" data-testid="xray-lateral" aria-pressed={view === "lateral"} onClick={() => change("lateral")}>Side</button>
          {view === "pa" && <><button className="link" aria-pressed={colors} onClick={() => setColors((value) => !value)}>Colours</button>
            <input type="range" aria-label="Colour strength" min={0} max={100} value={Math.round(opacity * 100)} disabled={!colors} onChange={(event) => setOpacity(Number(event.target.value) / 100)} /></>}
          <button className="link" aria-pressed={showPoints} onClick={() => setShowPoints((value) => !value)}>Points</button>
          <button className="link" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.4)}>−</button>
          <button className="link" aria-label="Zoom in" onClick={() => zoomBy(1.4)}>+</button>
          <button className="link" onClick={() => setCamera({ x: 0, y: 0, zoom: 1, smooth: true })}>Reset</button>
        </div>
      </div>
    </section>
    <div className="panel"><div className="swap" key={view}>
      <p className="eye">{view === "pa" ? "JSRT chest X-ray" : "Side view, Wikimedia Commons"}</p>
      <h1 className="title">Chest X-ray</h1>
      <p className="lead">{view === "pa" ? "The patient faces you, so the right lung is on the left of the picture. Click the X-ray to mark a point and add a note." : "This view has no outlined structures. Click the X-ray to mark a point and add a note."}</p>
      {view === "pa" && <ul className="list">{LUNGS.map((lung) => <li key={lung.side}><button data-testid={`xray-select-${lung.side}-lung`} onClick={() => addLung(lung.side)}><i style={{ background: lung.color }} />{lung.name}</button></li>)}</ul>}
      {shown.length > 0 && <>
        <h2 className="part">Your points</h2>
        <ul className="list notes">{shown.map((point, index) => <li key={point.id} data-testid="xray-point-card">
          <button className={active === point.id ? "on" : ""} onClick={() => setActive(active === point.id ? null : point.id)}><b>{index + 1}</b>{point.structure}</button>
          {active === point.id && <div className="note"><textarea aria-label={`Note for point ${index + 1}`} rows={2} value={point.note} placeholder="Add a note" onChange={(event) => setPoints((list) => list.map((item) => item.id === point.id ? { ...item, note: event.target.value } : item))} />
            <button className="link" onClick={() => setPoints((list) => list.filter((item) => item.id !== point.id))}>Delete this point</button></div>}
        </li>)}</ul>
        <button className="link" onClick={() => { setPoints((list) => list.filter((point) => point.view !== view)); setActive(null); }}>Clear all points</button>
      </>}
      <p className="credits"><a href={view === "pa" ? "https://github.com/AshEshghi/Deep-Learning-Implementation-of-U-Net-for-Lung-Segmentation-in-Chest-X-ray-Images" : "https://commons.wikimedia.org/wiki/File:Normal_lateral_chest_radiograph_(X-ray).jpg"} target="_blank" rel="noreferrer">Where this X-ray comes from</a></p>
    </div></div>
  </>;
}
