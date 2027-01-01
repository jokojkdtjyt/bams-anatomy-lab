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
import { makeTransit } from "./life";
import { ACTS, MODS, NERVES, newGut, REST, RHYTHM, type Act, type Drive, type Mod, type Move, type Nerve, type Place } from "./sim";
import { ARROWS, type TransitLesson, type Show, type View } from "./content";
import { DOOR, doorBody, doorLesson, makeDoor } from "./door";
import DoorGauges from "./DoorGauges";
import { CryptView, IncretinView, RectumView, WaveView } from "./Views";

type Panel = "discover" | "try" | "practise" | "tools";
type Play = Mode | "predict";
const VIEWS: [View, string][] = [["map", "Gut"], ["wave", "Waves"], ["crypt", "Crypt"], ["glp", "GLP-1"], ["rectum", "Rectum"]];
const PANELS: [Panel, string][] = [["discover", "Discover"], ["try", "Try it"], ["practise", "Practise"], ["tools", "Study tools"]];
const PLAYS: { id: Play; title: string; note: string }[] = [
  { id: "predict", title: "Predict", note: "Up or down?" },
  { id: "type", title: "Name it", note: "Type what lights up" },
  { id: "find", title: "Find it", note: "Click it in the picture" },
  { id: "choose", title: "Choose", note: "Pick from four answers" },
];
const NO_SCENE = { mode: "explore" as const, focus: [] as string[], answered: false, wrongId: null as string | null };
const STORE = "bams-transit-v1";
type Saved = { bets: Record<string, boolean>; goals: string[] };
const readSaved = (): Saved => { try { return { bets: {}, goals: [], ...JSON.parse(window.localStorage.getItem(STORE) || "{}") }; } catch { return { bets: {}, goals: [] }; } };

function predictions(level: Level): Question[] {
  const list = ARROWS.filter((item) => level === "Advanced" || item.level === (level === "Basics" ? 1 : 2));
  return shuffled(list.map((item) => ({ id: item.id, prompt: item.ask, answer: item.way, options: [item.way, item.other], context: "Up or down", explanation: item.why, hint: item.hint })));
}

export default function TransitExperience({ lesson }: { lesson: TransitLesson }) {
  const [library, setLibrary] = useState(false);
  const [panel, setPanel] = useState<Panel>("discover");
  const [view, setView] = useState<View>("map");
  const [drive, setDrive] = useState<Drive>(REST);
  const [focus, setFocus] = useState<string[]>([]);
  const [still, setStill] = useState(reducedMotion);
  const [names, setNames] = useState(false);
  const [load, setLoad] = useState<LoadState>({ phase: "loading", percent: 0, ids: [] });
  const [doorLoad, setDoorLoad] = useState<LoadState>({ phase: "loading", percent: 0, ids: [] });
  const [doorNames, setDoorNames] = useState(() => window.innerWidth > 860);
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
  const doorViewer = useRef<ViewerHandle>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const cornerRef = useRef<HTMLDivElement>(null);
  const betRef = useRef<HTMLDivElement>(null);
  const whyRef = useRef<HTMLDivElement>(null);

  const body = useRef(newGut()).current;
  const now = useRef(drive);
  const shown = useMemo<Drive>(() => ({ ...drive, paused: still }), [drive, still]);
  now.current = shown;
  const life = useRef<ReturnType<typeof makeTransit> | null>(null);
  life.current ??= makeTransit(lesson.structures, body, () => now.current);

  useEffect(() => { try { window.localStorage.setItem(STORE, JSON.stringify(saved)); } catch { /* Optional. */ } }, [saved]);
  useEffect(() => { viewer.current?.reset(); }, [load.phase, drive.act]);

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

  const show = useCallback((next: Show | undefined) => {
    setView(next?.view ?? "map"); setFocus(next?.focus ?? []);
    setDrive({ ...REST, ...next?.drive });
  }, []);

  const open = lesson.chapters.find((item) => item.id === chapter);
  const bet = open?.bets[at];
  const goTo = (id: string | null, index = 0) => {
    const next = lesson.chapters.find((item) => item.id === id);
    setChapter(id); setAt(index); setAnswer(null);
    const first = next?.bets[index];
    show(first ? first.before ?? { view: first.after.view, drive: index ? next!.bets[index - 1].after.drive : undefined } : undefined);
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
    show(next === "try" ? { view } : undefined);
    respond("tap");
  };

  /* Try it */
  const change = (more: Partial<Drive>, why = "") => { setDrive((value) => ({ ...value, ...more })); setFocus([]); setSay(why); respond("tap"); };
  const flip = <T,>(list: T[], id: T) => list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
  const act = (id: Exclude<Act, "rest">) => change(drive.act === id ? { act: "rest", caecum: false, stomach: false } : { act: id, caecum: false, stomach: false }, drive.act === id ? "" : ACTS[id].why);
  const nerve = (id: Nerve) => change({ nerves: flip(drive.nerves, id) }, drive.nerves.includes(id) ? "" : NERVES[id].why);
  const mod = (id: Mod) => change({ mods: flip(drive.mods, id) }, drive.mods.includes(id) ? "" : MODS[id].why);
  const trying = panel === "try" && !session;
  const win = useCallback((id: string) => {
    setSaved((value) => value.goals.includes(id) ? value : { ...value, goals: [...value.goals, id] });
  }, []);
  const goals = saved.goals.length;
  const before = useRef(goals);
  useEffect(() => { if (goals > before.current) respond("done"); before.current = goals; }, [goals]);
  const wins = useRef({ trying, view }); wins.current = { trying, view };
  useEffect(() => {
    if (view !== "map") return;
    const timer = window.setInterval(() => { if (!wins.current.trying) return; const to = now.current; if (to.act === "clean" && body.ring > .95) win("sweep"); if (to.act === "door" && to.caecum && body.gate < .08) win("shut"); if (to.act === "mass" && body.mass > .86) win("mass"); }, 200);
    return () => window.clearInterval(timer);
  }, [view, body, win]);
  const calm = useRef(0);
  const onWave = useCallback((state: { time: number }) => { if (!wins.current.trying || now.current.move !== "one") { calm.current = state.time; return; } if (state.time - calm.current > 12) win("silent"); }, [win]);
  const onCrypt = useCallback((state: { fluid: number }) => { if (wins.current.trying && state.fluid > .5) win("flood"); }, [win]);
  const onGlp = useCallback((state: { live: number }) => { if (wins.current.trying && state.live > .9) win("save"); }, [win]);
  const onRectum = useCallback((state: { urge: number; fill: number }) => { if (wins.current.trying && now.current.hold === "wait" && state.urge < .15 && state.fill > .7) win("wait"); }, [win]);

  /* Practise */
  const start = (play: Play) => {
    show(undefined); setScene(NO_SCENE);
    setSession({ play, level, key: Date.now(), questions: play === "predict" ? predictions(level) : undefined });
    respond("tap");
  };
  const exit = () => { setSession(null); show(undefined); };
  /** The state in which a part is best seen. */
  const driveOf = useCallback((id: string): Drive => { const to = lesson.viewFor[id] ?? "map"; void to; return { ...REST, sugar: to === "glp", hold: ["stretch-receptors", "contact-receptors", "canal", "pectinate-line", "rectal-lining"].includes(id) ? "stretch" : "rest" }; }, [lesson]);
  const goSee = useCallback((id: string) => { setView(lesson.viewFor[id] ?? "map"); setDrive(driveOf(id)); }, [lesson, driveOf]);
  const onScene = useCallback((next: Omit<ViewerScene, "hidden" | "names">) => { setScene(next); if (next.focus.length) goSee(next.focus[0]); }, [goSee]);
  const onQuestion = useCallback((id: string | null, answered: boolean) => {
    const item = ARROWS.find((one) => one.id === id);
    if (item) show(answered ? item.after : item.before);
  }, [show]);

  const pick = (id: string) => {
    setPicked({ id, at: performance.now() });
    if (!session && (!open || answer)) { setFocus([id]); respond("tap"); }
  };
  const current = session ? scene : { ...NO_SCENE, focus };
  const selected = !session && focus.length === 1 ? lesson.structures.find((item) => item.id === focus[0]) : undefined;
  const word = useNames({ lesson, view, solid: "map", load, viewer, extra: { view: "rectum", load: doorLoad, viewer: doorViewer }, moment: `${chapter} ${at} ${answer} ${panel} ${session?.key} ${scene.focus.join()} ${JSON.stringify(drive)}` });
  const viewerScene = useMemo<ViewerScene>(() => ({ ...(session ? scene : { ...NO_SCENE, focus }), hidden: [], names: names && !session, apart: view === "map" ? word.apart : undefined }), [session, scene, focus, names, word.apart, view]);
  /* The rectum has a 3D model of its own. It loads the first time it is needed. */
  const door = useRef<ReturnType<typeof doorBody> | null>(null);
  door.current ??= doorBody(lesson);
  const doorDrive = useRef<Drive>(shown);
  doorDrive.current = view === "rectum" ? shown : { ...driveOf(word.first ?? ""), paused: still };
  const doorLife = useRef<ReturnType<typeof makeDoor> | null>(null);
  doorLife.current ??= makeDoor(door.current, () => doorDrive.current);
  const doorBook = useMemo(() => doorLesson(lesson), [lesson]);
  const doorWanted = useRef(false);
  doorWanted.current ||= word.at === "rectum";
  const doorOpen = word.at === "rectum" && doorLoad.phase !== "error";
  const doorScene = useMemo<ViewerScene>(() => ({ ...(session ? scene : { ...NO_SCENE, focus }), hidden: [], names: doorNames && !session && !focus.some((id) => DOOR.includes(id)), apart: view === "rectum" ? word.apart : undefined }), [session, scene, focus, doorNames, word.apart, view]);
  const inDoor = view === "rectum" && doorLoad.phase !== "error", eye = inDoor ? doorViewer : viewer;

  if (library) return <div className="lab scroll"><header className="nav"><button className="logo" onClick={() => setLibrary(false)}>BAMS</button><span /><div className="nav-side"><FeelMenu /></div></header>
    <Library onOpen={(id) => { if (id === lesson.id) setLibrary(false); else window.location.search = "?lesson=" + id; }} /></div>;

  const count = Object.keys(saved.bets).length;
  const all = lesson.chapters.reduce((sum, item) => sum + item.bets.length, 0);

  return <TalkContext.Provider value={word.talk}><div className={session ? "lab living asking" : "lab living"}>
    <header className="nav">
      <button className="logo" onClick={session ? exit : () => setLibrary(true)} aria-label={session ? "BAMS, leave" : "BAMS, all lessons"}>BAMS</button>
      {session ? <p className="nav-links nav-now">{PLAYS.find((item) => item.id === session.play)?.title}, {session.level.toLowerCase()}</p>
        : <nav className="nav-links" aria-label="Picture">{VIEWS.map(([id, label]) => <button key={id} className="link" aria-pressed={view === id} onClick={() => { setView(id); setFocus([]); setSay(""); respond("tap"); }}>{label}</button>)}</nav>}
      <div className="nav-side"><FeelMenu />{session ? <button className="btn out nav-btn" onClick={exit}>Leave</button>
        : <button className="btn nav-btn" onClick={() => { setPanel("practise"); start("predict"); }}>Practise</button>}</div>
      {session && <div className="progress" role="progressbar" aria-label="Session progress" aria-valuenow={progress.done} aria-valuemax={progress.total}><i style={{ transform: `scaleX(${progress.done / progress.total})` }} /></div>}
    </header>

    <section className="stage">
      <div className={word.at === "map" ? "face on" : "face"} inert={word.at !== "map"}>
        <ZAnatomyLessonViewer lesson={lesson} life={life.current} ref={viewer} scene={viewerScene} inset={inset} move={false} paused={word.at !== "map"} onPick={pick} onLoad={setLoad} />
      </div>
      {doorWanted.current && doorLoad.phase !== "error" && <div className={doorOpen ? "face on" : "face"} inert={!doorOpen}>
        <ZAnatomyLessonViewer lesson={doorBook} life={doorLife.current} ref={doorViewer} scene={doorScene} inset={inset} move={false} paused={!doorOpen} onPick={pick} onLoad={setDoorLoad} />
      </div>}
      {word.flats.map(({ flat, own, front }) => { const lit = front ? word.lit : null, to: Drive = own ? shown : { ...driveOf(lit?.[0] ?? ""), paused: still, warm: true }, now = lit ? { ...NO_SCENE, focus: lit } : current; return <div key={flat + own} className={"face" + (front ? " on" : "") + (own ? " own" : "")} inert={!front}><div className="wall-box" style={{ left: inset.left ? inset.left + 40 : 14, bottom: inset.bottom + 24 }}>
        {flat === "wave" && <WaveView structures={lesson.structures} drive={to} scene={now} running={!still && front} onPick={pick} onState={onWave} />}
        {flat === "crypt" && <CryptView structures={lesson.structures} drive={to} scene={now} running={!still && front} onPick={pick} onState={onCrypt} />}
        {flat === "glp" && <IncretinView structures={lesson.structures} drive={to} scene={now} running={!still && front} onPick={pick} onState={onGlp} />}
        {flat === "rectum" && <RectumView structures={lesson.structures} drive={to} scene={now} running={!still && front} onPick={pick} onState={onRectum} />}
      </div>{lit && <Spotlight lesson={lesson} ids={lit} />}</div>; })}
      <div className="fade" />
      {word.at === "map" && load.phase !== "ready" && <p className="status" role="status">{load.phase === "error" ? (load.message === "no-3d" ? "This browser cannot show 3D graphics. The questions and the four other pictures still work." : "The 3D model did not load. Check your connection and reload the page.") : `Loading the gut, ${load.percent}%`}</p>}
      {doorOpen && doorLoad.phase === "loading" && <p className="status" role="status">{`Loading the rectum, ${doorLoad.percent}%`}</p>}
      <div className="corner" ref={cornerRef}>
        {word.apart && !selected && <p className="small apart-note">Small parts are enlarged. Click a part to read about it.</p>}
        {selected && !open && <div className="caption swap" key={selected.id}><h2>{selected.label}</h2><p><Say>{selected.description}</Say></p></div>}
        {view === "map" && !selected && drive.act !== "rest" && <p className="keys"><span><i style={{ background: "#d9a441" }} />Chyme</span><span><i style={{ background: "#8a5a2f" }} />Content of the colon</span></p>}
        {inDoor && !word.apart && !session && (!selected || open) && <DoorGauges body={door.current} hold={drive.hold} onState={onRectum} />}
        <div className="links tools" role="toolbar" aria-label="Picture controls">
          {word.held && <button className="link" onClick={word.free}>Back</button>}
          <button className="link" onClick={() => { setStill((value) => !value); respond("tap"); }}>{still ? "Play" : "Pause"}</button>
          {(view === "map" || inDoor) && <>
            <button className="link" aria-label="Zoom out" onClick={() => eye.current?.zoom(1 / 1.4)}>−</button>
            <button className="link" aria-label="Zoom in" onClick={() => eye.current?.zoom(1.4)}>+</button>
            <button className="link" onClick={() => eye.current?.reset()}>Reset</button>
            {!session && !word.apart && <button className="link" aria-pressed={inDoor ? doorNames : names} onClick={() => (inDoor ? setDoorNames : setNames)((value) => !value)}>Names</button>}
            {!session && (inDoor ? doorLoad : load).phase === "ready" && <button className="link" aria-pressed={Boolean(word.apart)} onClick={() => { setFocus([]); word.detach(); }}>{word.apart ? "Put back" : "Detach"}</button>}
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
              <p className="lead">{count ? `${count} of ${all} bets placed.` : "Place a bet first. Then watch the picture and see if you were right."}</p>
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
            {panel === "try" && (view === "map" ? <>
              <Chips title="Small intestine">{(["mix", "push", "clean"] as const).map((id) => <Chip key={id} on={drive.act === id} onClick={() => act(id)}>{ACTS[id].label}</Chip>)}</Chips>
              <Chips title="Colon">{(["haustra", "mass"] as const).map((id) => <Chip key={id} on={drive.act === id} onClick={() => act(id)}>{ACTS[id].label}</Chip>)}</Chips>
              <Chips title="Ileocaecal door"><Chip on={drive.act === "door" && !drive.caecum && !drive.stomach} onClick={() => change({ act: "door", caecum: false, stomach: false }, ACTS.door.why)}>Chyme waits</Chip>
                <Chip on={drive.act === "door" && drive.caecum} onClick={() => change({ act: "door", caecum: true, stomach: false }, "The sphincter contracts, the ileum slows down.")}>Caecum full</Chip>
                <Chip on={drive.act === "door" && drive.stomach} onClick={() => change({ act: "door", stomach: true, caecum: false }, "Gastro-ileal reflex: the ileum pushes, the sphincter relaxes.")}>Stomach full</Chip></Chips>
            </> : view === "wave" ? <>
              <Chips title="Place">{(Object.keys(RHYTHM) as Place[]).map((id) => <Chip key={id} on={drive.place === id} onClick={() => change({ place: id, move: id === "colon" ? "mix" : drive.move }, `${RHYTHM[id].label}: ${RHYTHM[id].count}.`)}>{RHYTHM[id].label}</Chip>)}</Chips>
              {drive.place !== "colon" && <Chips title="Movement">{([["mix", "Segmentation", "Rings that mix."], ["push", "Peristalsis", "A ring that pushes."], ["one", "Phase I", "Calm: slow waves, no action potentials. 45 to 60 min."], ["two", "Phase II", "Irregular contractions. 30 to 45 min."], ["three", "Phase III", "Strong and regular. 5 to 10 min."]] as [Move, string, string][]).map(([id, label, why]) => <Chip key={id} on={drive.move === id} onClick={() => change({ move: id }, why)}>{label}</Chip>)}</Chips>}
              {(drive.move === "mix" || drive.move === "push") && <Chips title="Signals">{(Object.keys(NERVES) as Nerve[]).map((id) => <Chip key={id} on={drive.nerves.includes(id)} onClick={() => nerve(id)}>{NERVES[id].label}</Chip>)}</Chips>}
            </> : view === "crypt" ? <>
              <Chips title="Working"><Chip on={drive.chyme} onClick={() => change({ chyme: !drive.chyme }, drive.chyme ? "Little chyme, little secretion." : "More chyme, more secretion.")}>Chyme</Chip>
                <Chip on={drive.cftr} onClick={() => change({ cftr: !drive.cftr }, drive.cftr ? "No chloride, no water." : "Chloride leaves, water follows.")}>CFTR channel</Chip>
                <Chip on={drive.villi} onClick={() => change({ villi: !drive.villi }, drive.villi ? "Nobody takes the water back." : "The villi take the water back.")}>Villi</Chip></Chips>
              <Chips title="Signals">{(Object.keys(MODS) as Mod[]).map((id) => <Chip key={id} on={drive.mods.includes(id)} onClick={() => mod(id)}>{MODS[id].label}</Chip>)}</Chips>
            </> : view === "glp" ? <Chips title="Switch">
              <Chip on={drive.sugar} onClick={() => change({ sugar: !drive.sugar }, drive.sugar ? "" : "The cells send GLP-1 and GIP.")}>Food in the intestine</Chip>
              <Chip on={drive.dpp} onClick={() => change({ dpp: !drive.dpp }, drive.dpp ? "GLP-1 lives longer. This is how one family of drugs works." : "GLP-1 is cut very fast.")}>DPP-IV</Chip>
            </Chips> : <>
              <Chips title="Moment">{([["rest", "At rest", "Empty rectum, closed canal."], ["stretch", "The rectum fills", "The internal sphincter relaxes, the external one contracts."], ["wait", "Not now", "The rectum adapts. The urge fades."], ["go", "Go", "Both sphincters open, the pelvic floor goes down."]] as [Drive["hold"], string, string][]).map(([id, label, why]) => <Chip key={id} on={drive.hold === id} onClick={() => change({ hold: id }, why)}>{label}</Chip>)}</Chips>
              <Chips title="Effort"><Chip on={drive.cough} onClick={() => change({ cough: !drive.cough }, drive.cough ? "" : "The external sphincter and the levator ani hold.")}>Cough</Chip></Chips>
            </>)}
            {panel === "try" && <><div className="say" aria-live="polite">{say && <p key={say}><Say>{say}</Say></p>}</div>
              <h2 className="part">Missions</h2><ul className="goals">{lesson.goals.map((goal) => {
                const done = saved.goals.includes(goal.id);
                return <li key={goal.id} className={done ? "done" : ""}><button onClick={() => { show({ view: goal.view, drive: goal.drive }); setSay(""); respond("tap"); }}><b>{goal.title}</b><span>{done ? goal.done : goal.hint}</span></button><em>{done ? "Done" : ""}</em></li>;
              })}</ul></>}
            {panel === "practise" && <>
              <div className="links depth" role="group" aria-label="Level">{(["Basics", "Detailed", "Advanced"] as Level[]).map((value) => <button key={value} className="link" aria-pressed={level === value} onClick={() => setLevel(value)}>{value}</button>)}</div>
              <p className="lead">{lesson.levels[level]}</p>
              <div className="rows">{PLAYS.map((item) => <Row key={item.id} title={item.title} note={item.note} open={false} onClick={() => start(item.id)} />)}</div>
            </>}
            {panel === "tools" && <StudyTools lesson={lesson} onFocus={(ids) => { setFocus(ids); if (ids.length) goSee(ids[0]); }} />}
          </div>
          <p className="credits">A simplified model for learning. Time is shortened, and sizes are not to scale. Paneth cells are placed by BAMS. Cells adapted from the Human Reference Atlas (HuBMAP), Rachel Bajema, CC BY 4.0. <a href="https://github.com/jokojkdtjyt/bams-anatomy-lab/blob/main/ATTRIBUTION.md" target="_blank" rel="noreferrer">Model credits and licences</a></p>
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
