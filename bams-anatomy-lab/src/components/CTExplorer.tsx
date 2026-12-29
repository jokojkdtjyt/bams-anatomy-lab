import { useEffect, useMemo, useRef, useState } from "react";
import { SCANS } from "@/lib/scansConfig";
import { respond } from "@/lib/feel";
import { shuffled } from "@/lesson/answers";
import MedicalViewer, { type Plane, type ScanHandle, type ScanStructure } from "./MedicalViewer";
import { Nav, Row, TypedTitle, type Tab } from "./Shell";
import XrayViewer from "./XrayViewer";

type Volume = "ct" | "mri";
const PLANES: Plane[] = ["axial", "coronal", "sagittal"];
const WINDOWS: Record<string, { label: string; range: [number, number] }> = {
  soft: { label: "Soft tissue", range: [-160, 240] }, lung: { label: "Lung", range: [-1000, 400] }, bone: { label: "Bone", range: [-300, 1500] }, brain: { label: "Brain", range: [0, 80] },
};
const TEXT = {
  ct: { title: "CT scan", lead: "A real CT with its organs outlined. Pick one to travel to it, or click the scan to name what you see.", list: "Organs", source: "TotalSegmentator, case s0024" },
  mri: { title: "Brain MRI", lead: "A reference brain with its named regions. Pick one to travel to it, or click the scan to name what you see.", list: "Regions", source: "MNI152 T1 with the AAL atlas" },
};

/** CT, MRI and X-ray stay loaded once opened, so changing between them is immediate. */
export default function CTExplorer({ modality, onTab, onLibrary, go }: { go: { id: number; at: number } | null; modality: Exclude<Tab, "3d">; onTab: (tab: Tab) => void; onLibrary: () => void }) {
  const [opened, setOpened] = useState<string[]>([modality]);
  useEffect(() => { setOpened((list) => list.includes(modality) ? list : [...list, modality]); }, [modality]);
  return <div className="lab night">
    <Nav tab={modality} onTab={onTab} onLibrary={onLibrary} action={<button className="btn out nav-btn" onClick={() => onTab("3d")}>Back to lesson</button>} />
    {(["ct", "mri"] as Volume[]).filter((kind) => opened.includes(kind) || kind === modality).map((kind) => <div key={kind} className="scan" data-testid={kind + "-screen"} hidden={modality !== kind}><VolumeScreen kind={kind} go={kind === "ct" ? go : null} /></div>)}
    {(opened.includes("xray") || modality === "xray") && <div className="scan" data-testid="xray-screen" hidden={modality !== "xray"}><XrayViewer /></div>}
  </div>;
}

/** "Precentral, left" is asked as "the left precentral region". */
function asked(name: string, kind: Volume) {
  const [base, side] = name.split(", ");
  const lower = base.charAt(0).toLowerCase() + base.slice(1);
  return kind === "ct" ? "Find the " + lower : `Find the ${side ? side + " " : ""}${lower} region`;
}

type StudyLabels = { format: string; dimensions: [number, number, number]; labels: { label: string; slice: number; x: number; y: number }[] };

function VolumeScreen({ kind, go }: { kind: Volume; go: { id: number; at: number } | null }) {
  const config = kind === "ct" ? SCANS.unite1 : SCANS.brain;
  const view = useRef<ScanHandle>(null);
  const [items, setItems] = useState<ScanStructure[]>([]);
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  const [percent, setPercent] = useState(0);
  const [plane, setPlane] = useState<Plane>("axial");
  const [range, setRange] = useState("soft");
  const [colors, setColors] = useState(true);
  const [opacity, setOpacity] = useState(kind === "ct" ? 0.5 : 0.42);
  const [selected, setSelected] = useState<ScanStructure | null>(null);
  const [hover, setHover] = useState<{ item: ScanStructure; x: number; y: number } | null>(null);
  const [slice, setSlice] = useState({ index: 1, count: 1 });
  const [search, setSearch] = useState("");
  const [own, setOwn] = useState<File | null>(null);
  const [ownOpen, setOwnOpen] = useState(false);
  const [study, setStudy] = useState<StudyLabels | null>(null);
  const [studyError, setStudyError] = useState("");
  const [quiz, setQuiz] = useState<{ queue: ScanStructure[]; index: number; tries: number; found: number; state: "asking" | "wrong" | "right" | "shown"; last: string } | null>(null);

  const target = quiz?.queue[quiz.index];
  const answered = quiz?.state === "right" || quiz?.state === "shown";
  const text = TEXT[kind];
  const shown = useMemo(() => items.filter((item) => item.name.toLowerCase().includes(search.trim().toLowerCase())), [items, search]);

  const select = (item: ScanStructure) => {
    setSelected(item); setColors(true); view.current?.goTo(item); respond("tap");
    if (window.innerWidth <= 860) document.activeElement instanceof HTMLElement && document.activeElement.blur();
  };
  // Sent here by a lesson: travel to the same organ on the scan.
  useEffect(() => {
    const item = go && items.find((candidate) => candidate.id === go.id);
    if (!item) return;
    setQuiz(null);
    const timer = window.setTimeout(() => select(item), 350);
    return () => window.clearTimeout(timer);
  }, [go, items]);
  const ask = (next: ScanStructure) => { setSelected(null); setHover(null); view.current?.showSlice(next); };
  const startQuiz = () => {
    const queue = shuffled(items.filter((item) => item.volume > 150)).slice(0, 10);
    if (!queue.length) return;
    setQuiz({ queue, index: 0, tries: 0, found: 0, state: "asking", last: "" });
    ask(queue[0]); respond("tap");
  };
  const reveal = (state: "right" | "shown") => {
    if (!quiz || !target) return;
    setQuiz({ ...quiz, state, found: quiz.found + (state === "right" && !quiz.tries ? 1 : 0) });
    setSelected(target); setColors(true); view.current?.goTo(target); respond(state === "right" ? "right" : "tap");
  };
  const next = () => {
    if (!quiz) return;
    const index = quiz.index + 1;
    setQuiz({ ...quiz, index, tries: 0, state: "asking", last: "" });
    if (quiz.queue[index]) { ask(quiz.queue[index]); respond("tap"); } else { setSelected(null); view.current?.reset(); respond("done"); }
  };
  const pick = (item: ScanStructure | null) => {
    if (quiz && target) {
      if (answered || !item) return;
      if (item.id === target.id) return reveal("right");
      setQuiz({ ...quiz, tries: quiz.tries + 1, state: "wrong", last: item.name });
      respond("wrong");
      return;
    }
    if (item) { setSelected(item); respond("tap"); } else setSelected(null);
  };

  const openStudy = async (file?: File) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as StudyLabels;
      if (parsed.format !== "bams-study-labels-v1" || !parsed.labels?.length || parsed.dimensions?.length !== 3) throw new Error("This is not a study_labels.json file");
      setStudy(parsed); setStudyError("");
    } catch (error) { setStudyError(error instanceof Error ? error.message : "This file could not be read"); }
  };

  return <>
    <section className="stage">
      <MedicalViewer key={own ? own.name + own.lastModified : kind} ref={view} scan={own ?? config.scanUrl} mask={own ? "" : config.maskUrl} labels={config.labelsUrl}
        window={kind === "ct" ? WINDOWS[range].range : null} plane={plane} colors={colors} opacity={opacity} selected={selected?.id ?? null} cross={!quiz}
        onReady={(list) => { setItems(list); setPhase("ready"); }} onProgress={setPercent} onFail={() => setPhase("error")}
        onSlice={(index, count) => setSlice((old) => old.index === index && old.count === count ? old : { index, count })}
        onPick={pick} onHover={(item, x, y) => setHover(item && !quiz ? { item, x, y } : null)} />
      {study && <StudyPins study={study} view={view} />}
      {hover && <span className="tip" style={{ transform: `translate(${hover.x + 16}px, ${hover.y + 18}px)` }}><i style={{ background: hover.item.color }} />{hover.item.name}</span>}
      <div className="fade" />
      {phase !== "ready" && <p className="status" role="status">{phase === "error" ? "The scan did not load. Check your connection, or try a browser with 3D graphics turned on." : !percent ? "Loading the scan" : percent < 99 ? `Loading the scan, ${percent}%` : "Preparing the scan"}</p>}
      <div className="corner">
        {selected && <div className="caption swap" key={selected.id} data-testid="scan-caption"><h2><i style={{ background: selected.color }} />{selected.name}</h2></div>}
        <label className="slice"><span>Slice {slice.index} of {slice.count}</span><input type="range" aria-label="Slice" min={1} max={slice.count} value={slice.index} onChange={(event) => view.current?.setSlice(Number(event.target.value))} /></label>
        <div className="links tools" role="toolbar" aria-label="Scan view">
          {PLANES.map((item) => <button key={item} className="link" aria-pressed={plane === item} onClick={() => setPlane(item)}>{item.charAt(0).toUpperCase() + item.slice(1)}</button>)}
          {kind === "ct" && <select aria-label="Window" value={range} onChange={(event) => setRange(event.target.value)}>{Object.entries(WINDOWS).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}</select>}
          <button className="link" aria-pressed={colors} onClick={() => setColors((value) => !value)}>Colours</button>
          <input type="range" aria-label="Colour strength" min={0} max={100} value={Math.round(opacity * 100)} disabled={!colors} onChange={(event) => setOpacity(Number(event.target.value) / 100)} />
          <button className="link" aria-label="Zoom out" onClick={() => view.current?.zoom(1 / 1.4)}>−</button>
          <button className="link" aria-label="Zoom in" onClick={() => view.current?.zoom(1.4)}>+</button>
          <button className="link" onClick={() => view.current?.reset()}>Reset</button>
        </div>
      </div>
    </section>

    <div className="panel">
      {quiz ? <div className="swap" key={"q" + quiz.index} data-testid="scan-quiz" data-target={target?.name}>
        {target ? <>
          <p className="eye">{quiz.index + 1} of {quiz.queue.length}, it is on this slice</p>
          <TypedTitle text={asked(target.name, kind)} />
          <div className="say" aria-live="polite">
            {quiz.state === "asking" && <p>Click it on the scan. Scroll to move through the slices.</p>}
            {quiz.state === "wrong" && <p className="bad" key={quiz.tries}><b>Not quite.</b> That is: {quiz.last.toLowerCase()}. Try again.</p>}
            {quiz.state === "right" && <p className="good"><b>Correct.</b></p>}
            {quiz.state === "shown" && <p>Here it is, in colour.</p>}
          </div>
          <div className="cta">{answered ? <button className="btn" autoFocus onClick={next}>{quiz.index + 1 < quiz.queue.length ? "Next" : "Finish"}</button> : <button className="btn out" onClick={() => reveal("shown")}>Show me</button>}
            <button className="link" onClick={() => { setQuiz(null); setSelected(null); }}>End quiz</button></div>
        </> : <>
          <p className="eye">Quiz finished</p>
          <h1 className="title">{quiz.found} of {quiz.queue.length} found the first time</h1>
          <div className="cta"><button className="btn" onClick={startQuiz}>New quiz</button><button className="btn out" onClick={() => setQuiz(null)}>Back to the scan</button></div>
        </>}
      </div> : <div className="swap">
        <p className="eye">{own ? own.name : text.source}</p>
        <h1 className="title">{text.title}</h1>
        <p className="lead">{own ? "Your own scan, opened on this device only. It has no named structures." : text.lead}</p>
        {!own && <div className="cta"><button className="btn" onClick={startQuiz} disabled={!items.length}>Quiz me on this scan</button></div>}
        {!own && <>
          <div className="find"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={"Find in " + (items.length || "") + " " + text.list.toLowerCase()} aria-label="Find a structure" /></div>
          <ul className="list" data-testid="scan-list">{shown.map((item) => <li key={item.id}><button className={selected?.id === item.id ? "on" : ""} aria-pressed={selected?.id === item.id} data-testid={`${kind}-item-${item.id}`} onClick={() => select(item)}><i style={{ background: item.color }} />{item.name}</button></li>)}
            {phase === "ready" && !shown.length && <li><p>Nothing by that name on this scan</p></li>}</ul>
        </>}
        {kind === "ct" && <div className="rows"><Row title="Open your own scan" open={ownOpen} onClick={() => setOwnOpen((value) => !value)}>
          <p>It stays on this device. The scan and its labels must come from the same exam.</p>
          <label className="file">CT file, .nii or .nii.gz<input type="file" accept=".nii,.gz" onChange={(event) => { const file = event.target.files?.[0]; if (file) { setOwn(file); setItems([]); setSelected(null); setStudy(null); setPhase("loading"); } }} /></label>
          <label className="file">Labels, study_labels.json<input type="file" accept=".json,application/json" onChange={(event) => void openStudy(event.target.files?.[0])} /></label>
          {studyError && <p className="bad">{studyError}</p>}
          {study && <p className="small">{new Set(study.labels.map((item) => item.label)).size} labelled structures, shown on their slices</p>}
          {own && <button className="btn out small" onClick={() => { setOwn(null); setStudy(null); setPhase("loading"); }}>Back to the BAMS scan</button>}
        </Row></div>}
      </div>}
    </div>
  </>;
}

/** Names from an imported label file, held at their exact place while the scan moves. */
function StudyPins({ study, view }: { study: StudyLabels; view: React.RefObject<ScanHandle | null> }) {
  const [pins, setPins] = useState<{ label: string; x: number; y: number }[]>([]);
  useEffect(() => {
    let raf = 0;
    let before = "";
    const [nx, ny] = study.dimensions;
    const step = () => {
      raf = requestAnimationFrame(step);
      const next = study.labels.flatMap((item) => {
        const at = view.current?.project([item.x * (nx - 1), (1 - item.y) * (ny - 1), item.slice]);
        return at ? [{ label: item.label.replaceAll("_", " "), x: Math.round(at.x), y: Math.round(at.y) }] : [];
      });
      const key = JSON.stringify(next);
      if (key !== before) { before = key; setPins(next); }
    };
    step();
    return () => cancelAnimationFrame(raf);
  }, [study]);
  return <>{pins.map((pin) => <span className="pin" key={pin.label} style={{ transform: `translate(${pin.x}px, ${pin.y}px)` }}>{pin.label}</span>)}</>;
}
