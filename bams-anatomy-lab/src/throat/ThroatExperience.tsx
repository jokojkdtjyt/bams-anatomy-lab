import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Level, Question } from "@/lesson/content";
import { ZAnatomyLessonViewer, type LoadState, type ViewerHandle, type ViewerScene } from "@/components/ZAnatomyLessonViewer";
import { FeelMenu, Row } from "@/components/Shell";
import Practice, { type Mode } from "@/components/Practice";
import StudyTools from "@/components/StudyTools";
import Library from "@/components/Library";
import Say, { TalkContext } from "@/components/Say";
import { Spotlight, useNames } from "@/components/Living";
import { reducedMotion, respond } from "@/lib/feel";
import { shuffled } from "@/lesson/answers";
import { makeThroat } from "./life";
import { flowOf, FROM, moment, newBody, osmolality, REST, SIGNALS, type Drive, type Fault, type Signal, type Stage } from "./sim";
import { ARROWS, type Show, type ThroatLesson } from "./content";
import { DuctView, Tracing } from "./Views";

type Panel = "discover" | "try" | "practise" | "tools";
type Play = Mode | "predict";
type View = "throat" | "duct";
const PANELS: [Panel, string][] = [["discover", "Discover"], ["try", "Try it"], ["practise", "Practise"], ["tools", "Study tools"]];
const PLAYS: { id: Play; title: string; note: string }[] = [
  { id: "predict", title: "Predict", note: "More or less? Open or shut?" },
  { id: "type", title: "Name it", note: "Type what lights up" },
  { id: "find", title: "Find it", note: "Click it in the picture" },
  { id: "choose", title: "Choose", note: "Pick from four answers" },
];
const FAULTS: Record<Fault, { label: string; why: string }> = {
  nose: { label: "Soft palate", why: "It no longer rises. Food goes up behind it, into the nose." },
  airway: { label: "Rise of the larynx", why: "The larynx stays low and open. Food enters the airway." },
  uos: { label: "Relaxation of the upper sphincter", why: "The first gate stays at 50 mmHg. Food waits in the throat." },
  nanc: { label: "NANC fibres", why: "No VIP and no NO: the lower gate stays shut and food piles up above it." },
  weak: { label: "Tone of the lower sphincter", why: "The lower gate is weak at rest. The content of the stomach comes back up: reflux." },
};
const STAGES: [Stage, string][] = [["jaw", "Jaw"], ["throat", "Throat"], ["tube", "Whole way"]];
const CELLS = ["zymogen-cell", "mucous-cell", "myoepithelial-cell", "ductal-cell"];
const NO_SCENE = { mode: "explore" as const, focus: [] as string[], answered: false, wrongId: null as string | null };
const STORE = "bams-throat-v1";
type Saved = { bets: Record<string, boolean>; goals: string[] };
const readSaved = (): Saved => { try { return { bets: {}, goals: [], ...JSON.parse(window.localStorage.getItem(STORE) || "{}") }; } catch { return { bets: {}, goals: [] }; } };

function predictions(level: Level): Question[] {
  const saliva: Question[] = (Object.keys(SIGNALS) as Signal[]).map((id) => ({ id: "flow." + id, prompt: `${SIGNALS[id].label}. What happens to the flow of saliva?`, answer: SIGNALS[id].way > 0 ? "It rises" : "It falls", options: SIGNALS[id].way > 0 ? ["It rises", "It falls"] : ["It falls", "It rises"], context: "Saliva", explanation: SIGNALS[id].why, hint: "Would acetylcholine reach the gland?" }));
  const rest: Question[] = ARROWS.map((item) => ({ id: item.id, prompt: item.ask, answer: item.way, options: [item.way, item.other], context: "Swallowing", explanation: item.why, hint: item.hint }));
  return shuffled(level === "Basics" ? [...saliva.slice(0, 6), rest[3]] : level === "Detailed" ? [...saliva.slice(3), ...rest] : [...saliva, ...rest]);
}

/** What Detach lays out in each stage: chewing, swallowing, the oesophagus. */
const TRAYS: Record<string, string[]> = {
  jaw: ["maxilla", "mandible", "tongue", "lips", "masseter", "temporalis", "medial-pterygoid", "lateral-pterygoid", "depressors", "parotid", "submandibular", "sublingual", "trigeminal"],
  throat: ["tongue", "soft-palate", "epiglottis", "hyoid", "larynx", "trachea", "pharynx", "uos", "pons", "medulla"],
  tube: ["uos", "upper-oesophagus", "lower-oesophagus", "los", "stomach", "diaphragm", "trachea", "vagus"],
};
export default function ThroatExperience({ lesson }: { lesson: ThroatLesson }) {
  const [library, setLibrary] = useState(false);
  const [panel, setPanel] = useState<Panel>("discover");
  const [view, setView] = useState<View>("throat");
  const [drive, setDrive] = useState<Drive>(REST);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [tracing, setTracing] = useState(false);
  const [focus, setFocus] = useState<string[]>([]);
  const [still, setStill] = useState(reducedMotion);
  const [names, setNames] = useState(false);
  const [load, setLoad] = useState<LoadState>({ phase: "loading", percent: 0, ids: [] });
  const [inset, setInset] = useState({ left: 0, top: 0, bottom: 0 });
  const [saved, setSaved] = useState<Saved>(readSaved);
  const [chapter, setChapter] = useState<string | null>(null);
  const [at, setAt] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [say, setSay] = useState("");
  const [level, setLevel] = useState<Level>("Basics");
  const [session, setSession] = useState<{ play: Play; level: Level; key: number; questions?: Question[] } | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 1 });
  const [scene, setScene] = useState<Omit<ViewerScene, "hidden" | "names">>(NO_SCENE);
  const [picked, setPicked] = useState<{ id: string; at: number } | null>(null);
  const viewer = useRef<ViewerHandle>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const cornerRef = useRef<HTMLDivElement>(null);
  const betRef = useRef<HTMLDivElement>(null);
  const whyRef = useRef<HTMLDivElement>(null);

  const body = useRef(newBody()).current;
  // Lets the tests jump to a moment of the swallow.
  if (import.meta.env.DEV) (window as unknown as { throatBody: typeof body }).throatBody = body;
  const now = useRef(drive);
  // Paused, or with less motion asked for: the picture keeps its moment instead of running.
  now.current = still ? { ...drive, pace: 0, ...(drive.act === "chew" ? { bite: drive.bite ?? "open" } : {}) } : drive;
  const life = useRef<ReturnType<typeof makeThroat> | null>(null);
  life.current ??= makeThroat(lesson.structures, body, () => now.current);

  useEffect(() => { try { window.localStorage.setItem(STORE, JSON.stringify(saved)); } catch { /* Optional. */ } }, [saved]);
  useEffect(() => { viewer.current?.reset(); }, [drive.stage, drive.close, load.phase]);

  useLayoutEffect(() => {
    const measure = () => {
      const wide = window.innerWidth > 860;
      const next = { left: wide ? Math.round(panelRef.current?.getBoundingClientRect().right ?? 0) : 0, top: wide ? 84 : 4, bottom: Math.round(cornerRef.current?.offsetHeight ?? 0) + (wide ? 30 : 4) };
      setInset((old) => old.left === next.left && old.top === next.top && Math.abs(old.bottom - next.bottom) < 24 ? old : next);
    };
    const observer = new ResizeObserver(measure);
    if (panelRef.current) observer.observe(panelRef.current);
    if (cornerRef.current) observer.observe(cornerRef.current);
    window.addEventListener("resize", measure);
    measure();
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); };
  }, [library, session === null]);

  const restart = useCallback((next: Drive) => {
    // With less motion, show the moment the question is about.
    body.t = next.act === "swallow" && reducedMotion() ? next.holdAt ?? (next.stage === "tube" ? 6 : .5) : FROM;
    body.cycle = 0; body.crushed = 0; body.runs = 0;
  }, [body]);
  const show = useCallback((next: Show | undefined) => {
    const to: Drive = { ...REST, ...next?.drive };
    if (next?.view === "duct") to.stage = now.current.stage;
    setView(next?.view ?? "throat"); setSignals(next?.signals ?? []); setTracing(Boolean(next?.tracing)); setFocus(next?.focus ?? []);
    restart(to); setDrive(to);
  }, [restart]);

  const open = lesson.chapters.find((item) => item.id === chapter);
  const bet = open?.bets[at];
  const goTo = (id: string | null, index = 0) => {
    const next = lesson.chapters.find((item) => item.id === id);
    setChapter(id); setAt(index); setAnswer(null);
    show(next?.bets[index]?.before ?? (next?.bets[index] ? { view: next.bets[index].after.view, drive: { stage: next.bets[index].after.drive?.stage ?? "throat" } } : undefined));
    respond("tap");
  };
  const toggleChapter = (id: string) => {
    if (chapter === id) return goTo(null);
    const first = lesson.chapters.find((item) => item.id === id)!.bets.findIndex((item) => !(item.id in saved.bets));
    goTo(id, first < 0 ? 0 : first);
  };
  const place = (option: string) => {
    if (!bet || answer) return;
    const right = option === bet.options[0];
    setAnswer(option);
    setSaved((value) => ({ ...value, bets: { ...value.bets, [bet.id]: value.bets[bet.id] ?? right } }));
    show(bet.after);
    respond(right ? "right" : "wrong");
  };
  const options = useMemo(() => (bet ? shuffled(bet.options) : []), [bet]);
  useEffect(() => { (answer ? whyRef : betRef).current?.scrollIntoView({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" }); }, [answer, at, chapter]);

  const changePanel = (next: Panel) => {
    setPanel(next); setChapter(null); setAnswer(null); setSay("");
    show(next === "try" ? { drive: { stage: "throat", act: "swallow", pace: .5 }, tracing: true } : undefined);
    respond("tap");
  };

  /* Try it */
  const change = (more: Partial<Drive>) => { const next = { ...drive, holdAt: undefined, bite: undefined, ...more }; restart(next); setDrive(next); setFocus([]); respond("tap"); };
  const breakIt = (fault: Fault) => {
    const on = drive.faults[0] === fault;
    setSay(on ? "" : FAULTS[fault].why);
    change({ faults: on ? [] : [fault], act: fault === "weak" && !on ? "rest" : "swallow", stage: fault === "nanc" || fault === "weak" ? "tube" : "throat" });
  };
  const flow = flowOf(signals);
  const toggleSignal = (id: Signal) => { const on = signals.includes(id); setSignals(on ? signals.filter((item) => item !== id) : [...signals, id]); setSay(on ? "" : SIGNALS[id].why); respond("tap"); };
  const trying = panel === "try" && !session;
  const win = useCallback((id: string) => {
    setSaved((value) => value.goals.includes(id) ? value : { ...value, goals: [...value.goals, id] });
  }, []);
  const goals = saved.goals.length;
  const before = useRef(goals);
  useEffect(() => { if (goals > before.current) respond("done"); before.current = goals; }, [goals]);
  useEffect(() => {
    if (!trying) return;
    if (view === "duct") { if (osmolality(flow) > 120) win("salty"); if (signals.includes("drug")) win("dry"); return; }
    const timer = window.setInterval(() => {
      if (now.current.act !== "swallow") return;
      const state = moment(body.t, now.current.faults);
      if (!now.current.faults.length && state.at > 2.1) win("clean");
      if (state.road === "nose" && state.at > .6) win("nose");
      if (state.road === "airway" && state.at > .6) win("airway");
      if (now.current.faults.includes("nanc") && state.stuck) win("achalasia");
    }, 200);
    return () => window.clearInterval(timer);
  }, [trying, view, flow, signals, body, win]);

  /* Practise */
  const start = (play: Play) => {
    show(undefined); setScene(NO_SCENE);
    setSession({ play, level, key: Date.now(), questions: play === "predict" ? predictions(level) : undefined });
    respond("tap");
  };
  const exit = () => { setSession(null); show(undefined); };
  const goSee = useCallback((id: string) => {
    if (CELLS.includes(id)) return setView("duct");
    setView("throat");
    setDrive((value) => ({ ...REST, stage: lesson.stageFor[id] ?? (id ? "throat" : value.stage), close: id === "submandibular" ? "floor" : id === "los" ? "gate" : undefined }));
  }, [lesson]);
  const onScene = useCallback((next: Omit<ViewerScene, "hidden" | "names">) => { setScene(next); if (next.focus.length) goSee(next.focus[0]); }, [goSee]);
  const onQuestion = useCallback((id: string | null, answered: boolean) => {
    if (!id?.includes(".")) return;
    const [kind, what] = id.split(".");
    if (kind === "flow" || kind === "osm") return show({ view: "duct", signals: answered ? (kind === "osm" ? ["parasympathetic", "chewing"] : [what as Signal]) : [] });
    show({ drive: { stage: kind === "larynx" ? "throat" : "tube", act: answered ? "swallow" : "rest", pace: kind === "larynx" ? .4 : 1.4 }, tracing: answered && kind !== "larynx" });
  }, [show]);

  const pick = (id: string) => {
    setPicked({ id, at: performance.now() });
    if (!session && (!open || answer)) { setFocus([id]); respond("tap"); }
  };
  const current = session ? scene : { ...NO_SCENE, focus };
  const selected = !session && focus.length === 1 ? lesson.structures.find((item) => item.id === focus[0]) : undefined;
  const word = useNames({ lesson, view, solid: "throat", load, viewer, tray: TRAYS[drive.stage], moment: `${chapter} ${at} ${answer} ${panel} ${session?.key} ${scene.focus.join()} ${JSON.stringify(drive)}` });
  const viewerScene = useMemo<ViewerScene>(() => ({ ...(session ? scene : { ...NO_SCENE, focus }), hidden: [], names: names && !session, apart: word.apart }), [session, scene, focus, names, word.apart]);

  if (library) return <div className="lab scroll"><header className="nav"><button className="logo" onClick={() => setLibrary(false)}>BAMS</button><span /><div className="nav-side"><FeelMenu /></div></header>
    <Library onOpen={(id) => { if (id === lesson.id) setLibrary(false); else window.location.search = "?lesson=" + id; }} /></div>;

  const count = Object.keys(saved.bets).length;
  const all = lesson.chapters.reduce((sum, item) => sum + item.bets.length, 0);

  return <TalkContext.Provider value={word.talk}><div className={session ? "lab living asking" : "lab living"}>
    <header className="nav">
      <button className="logo" onClick={session ? exit : () => setLibrary(true)} aria-label={session ? "BAMS, leave" : "BAMS, all lessons"}>BAMS</button>
      {session ? <p className="nav-links nav-now">{PLAYS.find((item) => item.id === session.play)?.title}, {session.level.toLowerCase()}</p>
        : <nav className="nav-links" aria-label="Picture">
          <button className="link" aria-pressed={view === "throat"} onClick={() => { setView("throat"); respond("tap"); }}>Living throat</button>
          <button className="link" aria-pressed={view === "duct"} onClick={() => { setView("duct"); respond("tap"); }}>Inside a gland</button>
        </nav>}
      <div className="nav-side"><FeelMenu />{session ? <button className="btn out nav-btn" onClick={exit}>Leave</button>
        : <button className="btn nav-btn" onClick={() => { setPanel("practise"); start("predict"); }}>Practise</button>}</div>
      {session && <div className="progress" role="progressbar" aria-label="Session progress" aria-valuenow={progress.done} aria-valuemax={progress.total}><i style={{ transform: `scaleX(${progress.done / progress.total})` }} /></div>}
    </header>

    <section className="stage">
      <div className={word.at === "throat" ? "face on" : "face"} inert={word.at !== "throat"}>
        <ZAnatomyLessonViewer lesson={lesson} life={life.current} ref={viewer} scene={viewerScene} inset={inset} move={false} paused={word.at !== "throat"} onPick={pick} onLoad={setLoad} />
      </div>
      <div className={word.at === "duct" ? "face own on" : "face own"} inert={word.at !== "duct"}>
        <div className="wall-box" style={{ left: inset.left ? inset.left + 40 : 14, bottom: inset.bottom + 34 }}>
          <DuctView structures={lesson.structures} duct={{ flow, mucous: signals.includes("sympathetic") }} scene={word.lit ? { ...NO_SCENE, focus: word.lit } : current} running={word.at === "duct" && !still} onPick={pick} />
        </div>
        {word.lit && <Spotlight lesson={lesson} ids={word.lit} />}
      </div>
      <div className="fade" />
      {word.at === "throat" && load.phase !== "ready" && <p className="status" role="status">{load.phase === "error" ? (load.message === "no-3d" ? "This browser cannot show 3D graphics. The questions, the tracing and the salivary gland still work." : "The 3D model did not load. Check your connection and reload the page.") : `Loading the throat, ${load.percent}%`}</p>}
      <div className="corner" ref={cornerRef}>
        {word.apart && !selected && <p className="small apart-note">Small parts are enlarged. Click a part to read about it.</p>}
        {selected && !open && drive.act !== "swallow" && <div className="caption swap" key={selected.id}><h2>{selected.label}</h2><p><Say>{selected.description}</Say></p></div>}
        {view === "throat" && drive.act === "swallow" && (tracing || drive.stage === "tube" || trying || !open) && <Tracing body={body} drive={drive} brief={drive.stage !== "tube"} />}
        <div className="links tools" role="toolbar" aria-label="Picture controls">
          {word.held && <button className="link" onClick={word.free}>Back</button>}
          <button className="link" onClick={() => { setStill((value) => !value); respond("tap"); }}>{still ? "Play" : "Pause"}</button>
          {view === "throat" && <>
            <button className="link" aria-label="Zoom out" onClick={() => viewer.current?.zoom(1 / 1.4)}>−</button>
            <button className="link" aria-label="Zoom in" onClick={() => viewer.current?.zoom(1.4)}>+</button>
            <button className="link" onClick={() => viewer.current?.reset()}>Reset</button>
            {!session && !word.apart && <button className="link" aria-pressed={names} onClick={() => setNames((value) => !value)}>Names</button>}
            {!session && load.phase === "ready" && <button className="link" aria-pressed={Boolean(word.apart)} onClick={() => { setFocus([]); word.detach(); }}>{word.apart ? "Put back" : "Detach"}</button>}
          </>}
          {!session && focus.length > 0 && !open && <button className="link" onClick={() => setFocus([])}>Show all</button>}
        </div>
      </div>
    </section>

    <div className="panel" ref={panelRef}>
      {session ? <Practice key={session.key} lesson={lesson} questions={session.questions} onQuestion={onQuestion} mode={session.play === "predict" ? "choose" : session.play} level={session.level} picked={picked} onScene={onScene} onProgress={(done, of) => setProgress({ done, total: of })} onExit={exit} />
        : <div className="swap">
          <p className="eye"><button onClick={() => setLibrary(true)}>Physiology</button> <span>{lesson.eyebrow}</span></p>
          <h1 className="title">{lesson.title}</h1>
          <div className="links tabs">{PANELS.map(([id, label]) => <button key={id} className="link" aria-pressed={panel === id} onClick={() => changePanel(id)}>{label}</button>)}</div>
          <div className="swap" key={panel}>
            {panel === "discover" && <>
              <p className="lead">{count ? `${count} of ${all} bets placed.` : "Place a bet first. Then watch the throat and see if you were right."}</p>
              <p className="hint small"><span className="with-mouse">Point at an underlined name to see it in the picture.</span><span className="with-finger">Tap an underlined name to see it in the picture.</span></p>
              <div className="rows">{lesson.chapters.map((item) => {
                const done = item.bets.filter((one) => one.id in saved.bets).length;
                return <Row key={item.id} title={item.title} note={done === item.bets.length ? "Done" : done ? `${done} of ${item.bets.length}` : `${item.bets.length} bets`} open={chapter === item.id} onClick={() => toggleChapter(item.id)}>
                  {chapter === item.id && <div ref={betRef} className="swap bet" key={item.id + at}>
                    {bet ? <>
                      <p className="ask"><Say>{bet.ask}</Say></p>
                      <div className="choices">{options.map((option, index) => <button key={option} disabled={answer !== null} onClick={() => place(option)}
                        className={"choice" + (answer && option === bet.options[0] ? " good" : answer === option ? " bad" : "")}><span>{index + 1}</span>{option}</button>)}</div>
                      <div aria-live="polite">{answer && <div className="swap why" ref={whyRef}>
                        <p><b className={answer === bet.options[0] ? "yes" : "no"}>{answer === bet.options[0] ? "You called it." : "Not this time."}</b> <Say>{bet.why}</Say></p>
                        <button className="btn small" onClick={() => goTo(item.id, at + 1)}>{at + 1 < item.bets.length ? "Next bet" : "What to keep"}</button>
                      </div>}</div>
                    </> : <>
                      <p className="strong">What to keep</p>
                      <ul className="keep">{item.keep.map((line) => <li key={line}><Say>{line}</Say></li>)}</ul>
                      {item.exam && <p className="exam"><b>Asked in the exam.</b> <Say>{item.exam}</Say></p>}
                      {item.note && <p className="small"><Say>{item.note}</Say></p>}
                      <div className="cta">{lesson.chapters.indexOf(item) + 1 < lesson.chapters.length
                        ? <button className="btn small" onClick={() => goTo(lesson.chapters[lesson.chapters.indexOf(item) + 1].id)}>Next chapter</button>
                        : <button className="btn small" onClick={() => changePanel("practise")}>Practise it</button>}
                        <button className="link" onClick={() => goTo(item.id)}>Play it again</button></div>
                    </>}
                  </div>}
                </Row>;
              })}</div>
            </>}
            {panel === "try" && (view === "throat" ? <>
              <Chips title="Do"><Chip on={drive.act === "chew"} onClick={() => change({ act: "chew", stage: "jaw", close: undefined, faults: [] })}>Chew</Chip><Chip on={drive.act === "swallow"} onClick={() => change({ act: "swallow", stage: drive.stage === "jaw" ? "throat" : drive.stage })}>Swallow</Chip><Chip on={drive.act === "rest"} onClick={() => change({ act: "rest" })}>Rest</Chip></Chips>
              <Chips title="Look at">{STAGES.map(([id, label]) => <Chip key={id} on={drive.stage === id} onClick={() => { setDrive({ ...drive, stage: id, close: undefined }); respond("tap"); }}>{label}</Chip>)}</Chips>
              <Chips title="Speed"><Chip on={drive.pace === .2} onClick={() => change({ pace: .2 })}>Slow motion</Chip><Chip on={drive.pace === .5} onClick={() => change({ pace: .5 })}>Half</Chip><Chip on={drive.pace === 1} onClick={() => change({ pace: 1 })}>True speed</Chip></Chips>
              <Chips title="Take away">{(Object.keys(FAULTS) as Fault[]).map((id) => <Chip key={id} on={drive.faults[0] === id} onClick={() => breakIt(id)}>{FAULTS[id].label}</Chip>)}</Chips>
            </> : <Chips title="Send">{(Object.keys(SIGNALS) as Signal[]).map((id) => <Chip key={id} on={signals.includes(id)} onClick={() => toggleSignal(id)}>{SIGNALS[id].label}</Chip>)}</Chips>)}
            {panel === "try" && <><div className="say" aria-live="polite">{say && <p key={say}><Say>{say}</Say></p>}</div>
              <h2 className="part">Missions</h2><ul className="goals">{lesson.goals.map((goal) => {
                const done = saved.goals.includes(goal.id);
                return <li key={goal.id} className={done ? "done" : ""}><button onClick={() => { setView(goal.view); setSay(""); respond("tap"); }}><b>{goal.title}</b><span>{done ? goal.done : goal.hint}</span></button><em>{done ? "Done" : ""}</em></li>;
              })}</ul></>}
            {panel === "practise" && <>
              <div className="links depth" role="group" aria-label="Level">{(["Basics", "Detailed", "Advanced"] as Level[]).map((value) => <button key={value} className="link" aria-pressed={level === value} onClick={() => setLevel(value)}>{value}</button>)}</div>
              <p className="lead">{lesson.levels[level]}</p>
              <div className="rows">{PLAYS.map((item) => <Row key={item.id} title={item.title} note={item.note} open={false} onClick={() => start(item.id)} />)}</div>
            </>}
            {panel === "tools" && <StudyTools lesson={lesson} onFocus={(ids) => { setFocus(ids); if (ids.length) goSee(ids[0]); }} />}
          </div>
          <p className="credits">A simplified model for learning. Salivary gland adapted from the Human Reference Atlas (HuBMAP), Rachel Bajema, CC BY 4.0. Swallowing runs at true speed unless you slow it down. <a href="https://github.com/jokojkdtjyt/bams-anatomy-lab/blob/main/ATTRIBUTION.md" target="_blank" rel="noreferrer">Model credits and licences</a></p>
        </div>}
    </div>
  </div></TalkContext.Provider>;
}

function Chips({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="chips" role="group" aria-label={title}><p>{title}</p><div>{children}</div></div>;
}
function Chip({ on, onClick, children }: { on?: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button className="chip" aria-pressed={Boolean(on)} onClick={onClick}>{children}</button>;
}
