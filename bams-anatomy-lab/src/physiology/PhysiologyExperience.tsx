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
import { makeLife } from "./life";
import { BEAT, EFFECTS, MEALS, newBody, REST, serve, total, VARIABLES, type Drive, type Meal, type Phase, type Signal, type Variable } from "./sim";
import type { Overlay, PhysiologyLesson, Show, Wall } from "./types";
import WallView from "./WallView";
import { CLOSER, DROPS, glandLesson, makeGland, type Closer } from "./gland";
import { Beat, Places, Race } from "./Overlays";

type Panel = "discover" | "try" | "practise" | "tools";
type Play = Mode | "predict";
const PANELS: [Panel, string][] = [["discover", "Discover"], ["try", "Try it"], ["practise", "Practise"], ["tools", "Study tools"]];
const PLAYS: { id: Play; title: string; note: string }[] = [
  { id: "predict", title: "Predict", note: "Does it rise or fall?" },
  { id: "type", title: "Name it", note: "Type what lights up" },
  { id: "find", title: "Find it", note: "Click it in the picture" },
  { id: "choose", title: "Choose", note: "Pick from four answers" },
];
const NO_SCENE = { mode: "explore" as const, focus: [] as string[], answered: false, wrongId: null as string | null };
const SIGNALS = Object.keys(EFFECTS) as Signal[];
const STORE = "bams-physiology-v1";

/** One question for every arrow of the course: this signal, that variable, up or down. */
function predictions(level: Level): Question[] {
  const about: Record<Level, Signal[]> = { Basics: ["vagus", "sympathetic", "stress", "gastrin", "motilin", "ghrelin"], Detailed: ["cck", "secretin", "somatostatin", "vip", "gip"], Advanced: SIGNALS };
  const all = about[level].flatMap((signal) => (Object.entries(EFFECTS[signal].does) as [Variable, number][]).map(([variable, way]) => ({
    id: signal + "." + variable, prompt: `${EFFECTS[signal].label}. What happens to ${variable === "pressure" ? "the pressure" : VARIABLES[variable].toLowerCase()}?`,
    answer: way > 0 ? (variable === "waves" ? "They get stronger" : "It rises") : (variable === "waves" ? "They get weaker" : "It falls"),
    options: variable === "waves" ? (way > 0 ? ["They get stronger", "They get weaker"] : ["They get weaker", "They get stronger"]) : (way > 0 ? ["It rises", "It falls"] : ["It falls", "It rises"]),
    context: EFFECTS[signal].group === "Nerves" ? "Nerve signal" : "Hormone", explanation: EFFECTS[signal].why, hint: EFFECTS[signal].group === "Nerves" ? "Think of rest and digest against fight or flight." : "Does this hormone come from the duodenum to slow things down?",
  })));
  return shuffled(all).slice(0, level === "Advanced" ? 14 : 12);
}

type Saved = { bets: Record<string, boolean>; goals: string[] };
const readSaved = (): Saved => { try { return { bets: {}, goals: [], ...JSON.parse(window.localStorage.getItem(STORE) || "{}") }; } catch { return { bets: {}, goals: [] }; } };

export default function PhysiologyExperience({ lesson }: { lesson: PhysiologyLesson }) {
  const [library, setLibrary] = useState(false);
  const [panel, setPanel] = useState<Panel>("discover");
  const [view, setView] = useState<"stomach" | "wall" | "gland">("stomach");
  const [closer, setCloser] = useState<Closer>("wall");
  const glandViewer = useRef<ViewerHandle>(null);
  const [glandLoad, setGlandLoad] = useState<LoadState>({ phase: "loading", percent: 0, ids: [] });
  const [drive, setDrive] = useState<Drive>(REST);
  const [wall, setWall] = useState<Wall>({});
  const [overlay, setOverlay] = useState<Overlay | undefined>();
  const [focus, setFocus] = useState<string[]>([]);
  const [still, setStill] = useState(reducedMotion);
  const [names, setNames] = useState(false);
  const [load, setLoad] = useState<LoadState>({ phase: "loading", percent: 0, ids: [] });
  const [inset, setInset] = useState({ left: 0, top: 0, bottom: 0 });
  const [saved, setSaved] = useState<Saved>(readSaved);
  const [chapter, setChapter] = useState<string | null>(null);
  const [at, setAt] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [signal, setSignal] = useState<Signal | null>(null);
  const [level, setLevel] = useState<Level>("Basics");
  const [session, setSession] = useState<{ play: Play; level: Level; key: number; questions?: Question[] } | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 1 });
  const [scene, setScene] = useState<Omit<ViewerScene, "hidden" | "names">>(NO_SCENE);
  const [picked, setPicked] = useState<{ id: string; at: number } | null>(null);
  const [acid, setAcid] = useState(0);
  const viewer = useRef<ViewerHandle>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const cornerRef = useRef<HTMLDivElement>(null);
  const betRef = useRef<HTMLDivElement>(null);
  const whyRef = useRef<HTMLDivElement>(null);

  const body = useRef(newBody()).current;
  const now = useRef(drive);
  now.current = { ...drive, on: drive.on && !still };
  const life = useRef<ReturnType<typeof makeLife> | null>(null);
  life.current ??= makeLife(lesson.structures, body, () => now.current);

  useEffect(() => { try { window.localStorage.setItem(STORE, JSON.stringify(saved)); } catch { /* Optional. */ } }, [saved]);

  useLayoutEffect(() => {
    const measure = () => {
      const wide = window.innerWidth > 860;
      const next = {
        left: wide ? Math.round(panelRef.current?.getBoundingClientRect().right ?? 0) : 0,
        top: wide ? 84 : 4,
        bottom: Math.round(cornerRef.current?.offsetHeight ?? 0) + (wide ? 30 : 4),
      };
      setInset((old) => old.left === next.left && old.top === next.top && Math.abs(old.bottom - next.bottom) < 24 ? old : next);
    };
    const observer = new ResizeObserver(measure);
    if (panelRef.current) observer.observe(panelRef.current);
    if (cornerRef.current) observer.observe(cornerRef.current);
    window.addEventListener("resize", measure);
    measure();
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); };
  }, [library, session === null]);

  /** Puts the stomach or its wall in the state a question talks about. */
  const show = useCallback((next: Show | undefined) => {
    const to: Drive = { ...REST, ...next?.drive };
    setView(next?.view ?? "stomach");
    setWall(next?.wall ?? {});
    setOverlay(next?.overlay);
    setFocus(next?.focus ?? []);
    // Start a clean tracing, unless a wave was only being held for a closer look.
    if (now.current.holdAt === undefined) { body.beats = []; body.waves = []; body.time = Math.ceil(body.time / BEAT) * BEAT - .3; }
    const same = to.meal === now.current.meal;
    if (!same || next?.overlay === "race" || (to.meal && body.food < .6)) serve(body, to.meal);
    if (!to.meal && !to.on) body.waves = [];
    setDrive(to);
  }, [body]);

  const open = lesson.chapters.find((item) => item.id === chapter);
  const bet = open?.bets[at];
  const goTo = (id: string | null, index = 0) => {
    const next = lesson.chapters.find((item) => item.id === id);
    setChapter(id); setAt(index); setAnswer(null);
    show(next?.bets[index]?.before);
    respond("tap");
  };
  const toggleChapter = (id: string) => {
    if (chapter === id) return goTo(null);
    const next = lesson.chapters.find((item) => item.id === id)!;
    const first = next.bets.findIndex((item) => !(item.id in saved.bets));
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
  // The answer must be readable without scrolling, also on a phone.
  useEffect(() => { (answer ? whyRef : betRef).current?.scrollIntoView({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" }); }, [answer, at, chapter]);

  const changePanel = (next: Panel) => {
    setPanel(next); setChapter(null); setAnswer(null); setSignal(null);
    show(next === "try" ? { drive: { on: true, phase: "I" }, overlay: "beat" } : undefined);
    respond("tap");
  };

  /* Try it */
  const giveMeal = (meal: Meal | null) => { serve(body, meal); setDrive((value) => ({ ...value, on: true, meal })); respond("tap"); };
  const toggleSignal = (id: Signal) => {
    setDrive((value) => ({ ...value, on: true, signals: value.signals.includes(id) ? value.signals.filter((item) => item !== id) : [...value.signals, id] }));
    setSignal(drive.signals.includes(id) ? null : id);
    respond("tap");
  };
  const flip = (key: keyof Wall) => { setWall((value) => ({ ...value, [key]: !value[key] })); respond("tap"); };
  const trying = panel === "try" && !session;
  const hormones = drive.signals.filter((id) => EFFECTS[id].group === "Hormones");
  const only = hormones.length === 1 && drive.signals.length === 1 ? EFFECTS[hormones[0]].does : null;
  const reached: Record<string, boolean> = {
    fast: Boolean(drive.meal && only?.emptying === 1), trap: Boolean(only?.waves === 1 && only.emptying === -1),
    quiet: Boolean(only && (["pressure", "waves", "emptying", "acid"] as const).every((item) => only[item] === -1)),
    smell: Boolean(wall.smell && !wall.food && acid > .35), runaway: Boolean(wall.food && wall.noBrake && acid > .85),
  };
  const won = trying ? lesson.goals.filter((goal) => goal.view === view && reached[goal.id] && !saved.goals.includes(goal.id)).map((goal) => goal.id).join() : "";
  useEffect(() => {
    if (!won) return;
    setSaved((value) => ({ ...value, goals: [...new Set([...value.goals, ...won.split(",")])] }));
    respond("done");
  }, [won]);

  /* Practise */
  const start = (play: Play) => {
    show(undefined); setScene(NO_SCENE);
    setSession({ play, level, key: Date.now(), questions: play === "predict" ? predictions(level) : undefined });
    respond("tap");
  };
  const exit = () => { setSession(null); show(undefined); };
  const isCell = (id?: string) => Boolean(id?.endsWith("-cell"));
  const onScene = useCallback((next: Omit<ViewerScene, "hidden" | "names">) => {
    setScene(next);
    if (next.focus.length) setView(isCell(next.focus[0]) ? "wall" : "stomach");
  }, []);
  const onQuestion = useCallback((id: string | null, answered: boolean) => {
    if (!id?.includes(".")) return;
    const [from, variable] = id.split(".") as [Signal, Variable];
    show({ drive: { on: true, meal: "solid", pace: 3, signals: answered ? [from] : [] }, overlay: answered && variable === "waves" ? "beat" : undefined });
  }, [show]);

  const pick = (id: string) => {
    setPicked({ id, at: performance.now() });
    if (!session && (!open || answer)) { setFocus([id]); respond("tap"); }
  };
  const current = session ? scene : { ...NO_SCENE, focus };
  const selected = !session && focus.length === 1 ? lesson.structures.find((item) => item.id === focus[0]) : undefined;
  const word = useNames({ lesson, view, solid: "stomach", load, viewer, extra: { view: "gland", load: glandLoad, viewer: glandViewer }, moment: `${chapter} ${at} ${answer} ${panel} ${session?.key} ${scene.focus.join()} ${JSON.stringify(drive)}` });
  const viewerScene = useMemo<ViewerScene>(() => ({ ...(session ? scene : { ...NO_SCENE, focus }), hidden: [], names: names && !session, apart: view === "stomach" ? word.apart : undefined }), [session, scene, focus, names, word.apart, view]);
  /* The gland has a 3D model of its own. It loads the first time it is needed. */
  const near = useRef(closer); near.current = closer;
  const resting = useRef(still); resting.current = still;
  const glandLife = useRef<ReturnType<typeof makeGland> | null>(null);
  glandLife.current ??= makeGland(() => resting.current, () => near.current);
  const glandBook = useMemo(() => glandLesson(lesson), [lesson]);
  const glandWanted = useRef(false); glandWanted.current ||= word.at === "gland";
  const glandOpen = word.at === "gland" && glandLoad.phase !== "error";
  const glandScene = useMemo<ViewerScene>(() => ({ ...(session ? scene : { ...NO_SCENE, focus }), hidden: [], names: names && !session, apart: view === "gland" ? word.apart : undefined }), [session, scene, focus, names, word.apart, view]);
  const inGland = view === "gland" && glandLoad.phase !== "error", eye = inGland ? glandViewer : viewer;
  useEffect(() => { glandViewer.current?.reset(); }, [closer]);
  const gauges = view === "stomach" && (trying || drive.signals.length > 0) && !(open && !answer);

  if (library) return <div className="lab scroll"><header className="nav"><button className="logo" onClick={() => setLibrary(false)}>BAMS</button><span /><div className="nav-side"><FeelMenu /></div></header>
    <Library onOpen={(id) => { if (id === lesson.id) setLibrary(false); else window.location.search = "?lesson=" + id; }} /></div>;

  const count = Object.keys(saved.bets).length;
  const all = lesson.chapters.reduce((sum, item) => sum + item.bets.length, 0);

  return <TalkContext.Provider value={word.talk}><div className={session ? "lab living asking" : "lab living"}>
    <header className="nav">
      <button className="logo" onClick={session ? exit : () => setLibrary(true)} aria-label={session ? "BAMS, leave" : "BAMS, all lessons"}>BAMS</button>
      {session ? <p className="nav-links nav-now">{PLAYS.find((item) => item.id === session.play)?.title}, {session.level.toLowerCase()}</p>
        : <nav className="nav-links" aria-label="Picture">
          <button className="link" aria-pressed={view === "stomach"} onClick={() => { setView("stomach"); setFocus([]); respond("tap"); }}>Living stomach</button>
          <button className="link" aria-pressed={view === "wall"} onClick={() => { setView("wall"); setFocus([]); respond("tap"); }}>Inside the wall</button>
          <button className="link" aria-pressed={view === "gland"} onClick={() => { setView("gland"); setFocus([]); respond("tap"); }}>Gland</button>
        </nav>}
      <div className="nav-side"><FeelMenu />{session ? <button className="btn out nav-btn" onClick={exit}>Leave</button>
        : <button className="btn nav-btn" onClick={() => { setPanel("practise"); start("predict"); }}>Practise</button>}</div>
      {session && <div className="progress" role="progressbar" aria-label="Session progress" aria-valuenow={progress.done} aria-valuemax={progress.total}><i style={{ transform: `scaleX(${progress.done / progress.total})` }} /></div>}
    </header>

    <section className="stage">
      <div className={word.at === "stomach" ? "face on" : "face"} inert={word.at !== "stomach"}>
        <ZAnatomyLessonViewer lesson={lesson} life={life.current} ref={viewer} scene={viewerScene} inset={inset} move={false} paused={word.at !== "stomach"} onPick={pick} onLoad={setLoad} />
      </div>
      <div className={word.at === "wall" ? "face own on" : "face own"} inert={word.at !== "wall"}>
        <div className="wall-box" style={{ left: inset.left ? inset.left + 76 : 14, bottom: inset.bottom + 6 }}>
          <WallView structures={lesson.structures} wall={wall} scene={word.lit ? { ...NO_SCENE, focus: word.lit } : current} running={word.at === "wall" && !still} onPick={pick} onAcid={setAcid} />
        </div>
        {word.lit && <Spotlight lesson={lesson} ids={word.lit} />}
      </div>
      {glandWanted.current && glandLoad.phase !== "error" && <div className={glandOpen ? "face on" : "face"} inert={!glandOpen}>
        <ZAnatomyLessonViewer lesson={glandBook} life={glandLife.current} ref={glandViewer} scene={glandScene} inset={inset} move={false} paused={!glandOpen} onPick={pick} onLoad={setGlandLoad} />
      </div>}
      <div className="fade" />
      {word.at === "gland" && glandLoad.phase !== "ready" && <p className="status" role="status">{glandLoad.phase === "error" ? "The gland did not load. Check your connection and reload the page." : `Loading the gland, ${glandLoad.percent}%`}</p>}
      {word.at === "stomach" && load.phase !== "ready" && <p className="status" role="status">{load.phase === "error" ? (load.message === "no-3d" ? "This browser cannot show 3D graphics. The questions, the tracings and the wall of the stomach still work." : "The 3D model did not load. Check your connection and reload the page.") : `Loading the stomach, ${load.percent}%`}</p>}
      <div className="corner" ref={cornerRef}>
        {word.apart && !selected && <p className="small apart-note">Small parts are enlarged. Click a part to read about it.</p>}
        {selected && !open && !overlay && !gauges && <div className="caption swap" key={selected.id}><h2>{selected.label}</h2><p><Say>{selected.description}</Say></p></div>}
        {gauges && !word.apart && <dl className="gauges">{(Object.keys(VARIABLES) as Variable[]).map((id) => {
          const way = total(drive.signals, id);
          return <div key={id} className={way ? "on" : ""}><dt>{VARIABLES[id]}</dt><dd><i style={{ transform: `scaleX(${way > 0 ? .92 : way < 0 ? .2 : .55})` }} /></dd><dd>{way > 0 ? "Higher" : way < 0 ? "Lower" : "Usual"}</dd></div>;
        })}</dl>}
        {view === "gland" && !selected && !word.apart && <p className="keys">{Object.values(DROPS).map((item) => <span key={item.label}><i style={{ background: item.color }} />{item.label}</span>)}</p>}
        {view === "stomach" && overlay === "beat" && <Beat body={body} drive={drive} />}
        {view === "stomach" && overlay === "places" && <Places />}
        {view === "stomach" && overlay === "race" && <Race body={body} meal={drive.meal} />}
        <div className="links tools" role="toolbar" aria-label="Picture controls">
          {word.held && <button className="link" onClick={word.free}>Back</button>}
          <button className="link" onClick={() => { setStill((value) => !value); respond("tap"); }}>{still ? "Play" : "Pause"}</button>
          {inGland && !word.apart && CLOSER.map(([id, label]) => <button key={id} className="link" aria-pressed={closer === id} onClick={() => { setCloser(id); setFocus([]); respond("tap"); }}>{label}</button>)}
          {(view === "stomach" || inGland) && <>
            <button className="link" aria-label="Zoom out" onClick={() => eye.current?.zoom(1 / 1.4)}>−</button>
            <button className="link" aria-label="Zoom in" onClick={() => eye.current?.zoom(1.4)}>+</button>
            <button className="link" onClick={() => eye.current?.reset()}>Reset</button>
            {!session && !word.apart && <button className="link" aria-pressed={names} onClick={() => setNames((value) => !value)}>Names</button>}
            {!session && (inGland ? glandLoad : load).phase === "ready" && <button className="link" aria-pressed={Boolean(word.apart)} onClick={() => { setFocus([]); word.detach(); }}>{word.apart ? "Put back" : "Detach"}</button>}
          </>}
          {!session && focus.length > 0 && !open && <button className="link" onClick={() => setFocus([])}>{view === "stomach" ? "Whole stomach" : "Whole wall"}</button>}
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
              <p className="lead">{count ? `${count} of ${all} bets placed.` : "Place a bet first. Then watch the stomach and see if you were right."}</p>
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
            {panel === "try" && (view === "gland" ? <div className="say"><p>Acid leaves the parietal cells and pepsinogen leaves the chief cells. Both go up the gland to the stomach, where acid turns pepsinogen into pepsin. To send signals to these cells, open "Inside the wall".</p></div> : view === "stomach" ? <>
              <Chips title="Serve"><Chip on={!drive.meal} onClick={() => giveMeal(null)}>Nothing</Chip>{(Object.keys(MEALS) as Meal[]).map((meal) => <Chip key={meal} on={drive.meal === meal} onClick={() => giveMeal(meal)}>{MEALS[meal]}</Chip>)}</Chips>
              {!drive.meal && <Chips title="Cleaning cycle">{(["I", "II", "III"] as Phase[]).map((phase) => <Chip key={phase} on={drive.phase === phase} onClick={() => { setDrive((value) => ({ ...value, on: true, phase })); respond("tap"); }}>Phase {phase}</Chip>)}</Chips>}
              {(["Nerves", "Hormones"] as const).map((group) => <Chips key={group} title={group}>{SIGNALS.filter((id) => EFFECTS[id].group === group).map((id) => <Chip key={id} on={drive.signals.includes(id)} onClick={() => toggleSignal(id)}>{EFFECTS[id].label}</Chip>)}</Chips>)}
              <div className="say" aria-live="polite">{signal && <p key={signal}><Say>{EFFECTS[signal].why}</Say></p>}</div>
            </> : <>
              <Chips title="Send"><Chip on={wall.smell} onClick={() => flip("smell")}>Smell of food</Chip><Chip on={wall.food} onClick={() => flip("food")}>Food in the stomach</Chip><Chip on={wall.duodenum} onClick={() => flip("duodenum")}>Acid in the duodenum</Chip></Chips>
              <Chips title="Take away"><Chip on={wall.cut} onClick={() => flip("cut")}>Vagus</Chip><Chip on={wall.noHistamine} onClick={() => flip("noHistamine")}>ECL cell</Chip><Chip on={wall.noBrake} onClick={() => flip("noBrake")}>D cell</Chip></Chips>
              <div className="say"><p>Acid is {acid > .8 ? "very high" : acid > .5 ? "high" : acid > .2 ? "rising above rest" : "low"}.</p></div>
            </>)}
            {panel === "try" && <><h2 className="part">Missions</h2><ul className="goals">{lesson.goals.map((goal) => {
              const done = saved.goals.includes(goal.id);
              return <li key={goal.id} className={done ? "done" : ""}><button onClick={() => { setView(goal.view); if (goal.view === "stomach" && !overlay) setOverlay("beat"); respond("tap"); }}><b>{goal.title}</b><span>{done ? goal.done : goal.hint}</span></button><em>{done ? "Done" : ""}</em></li>;
            })}</ul></>}
            {panel === "practise" && <>
              <div className="links depth" role="group" aria-label="Level">{(["Basics", "Detailed", "Advanced"] as Level[]).map((value) => <button key={value} className="link" aria-pressed={level === value} onClick={() => setLevel(value)}>{value}</button>)}</div>
              <p className="lead">{lesson.levels[level]}</p>
              <div className="rows">{PLAYS.map((item) => <Row key={item.id} title={item.title} note={item.note} open={false} onClick={() => start(item.id)} />)}</div>
            </>}
            {panel === "tools" && <StudyTools lesson={lesson} onFocus={(ids) => { setFocus(ids); if (ids.length) setView(isCell(ids[0]) ? "wall" : "stomach"); }} />}
          </div>
          <p className="credits">A simplified model for learning. Movements are faster than in the body. <a href="https://github.com/jokojkdtjyt/bams-anatomy-lab/blob/main/ATTRIBUTION.md" target="_blank" rel="noreferrer">Model credits and licences</a></p>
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
