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
import { makePrinciples } from "./life";
import { ACTS, MAILS, NERVES, newBody, PLACES, REST, type Act, type Drive, type Mail, type Nerve, type Place } from "./sim";
import { ARROWS, type PrinciplesLesson, type Show, type View } from "./content";
import { GuardView, PostView, RhythmView, WallView } from "./Views";

type Panel = "discover" | "try" | "practise" | "tools";
type Play = Mode | "predict";
const VIEWS: [View, string][] = [["map", "Body"], ["wall", "Wall"], ["rhythm", "Rhythm"], ["post", "Messengers"], ["guard", "Defence"]];
const PANELS: [Panel, string][] = [["discover", "Discover"], ["try", "Try it"], ["practise", "Practise"], ["tools", "Study tools"]];
const PLAYS: { id: Play; title: string; note: string }[] = [
  { id: "predict", title: "Predict", note: "Up or down?" },
  { id: "type", title: "Name it", note: "Type what lights up" },
  { id: "find", title: "Find it", note: "Click it in the picture" },
  { id: "choose", title: "Choose", note: "Pick from four answers" },
];
const NO_SCENE = { mode: "explore" as const, focus: [] as string[], answered: false, wrongId: null as string | null };
const STORE = "bams-principles-v1";
type Saved = { bets: Record<string, boolean>; goals: string[] };
const readSaved = (): Saved => { try { return { bets: {}, goals: [], ...JSON.parse(window.localStorage.getItem(STORE) || "{}") }; } catch { return { bets: {}, goals: [] }; } };

function predictions(level: Level): Question[] {
  const list = ARROWS.filter((item) => level === "Advanced" || item.level === (level === "Basics" ? 1 : 2));
  return shuffled(list.map((item) => ({ id: item.id, prompt: item.ask, answer: item.way, options: [item.way, item.other], context: "Up or down", explanation: item.why, hint: item.hint })));
}

export default function PrinciplesExperience({ lesson }: { lesson: PrinciplesLesson }) {
  const [library, setLibrary] = useState(false);
  const [panel, setPanel] = useState<Panel>("discover");
  const [view, setView] = useState<View>("map");
  const [drive, setDrive] = useState<Drive>(REST);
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
  const now = useRef(drive);
  const shown = useMemo<Drive>(() => ({ ...drive, paused: still }), [drive, still]);
  now.current = shown;
  const life = useRef<ReturnType<typeof makePrinciples> | null>(null);
  life.current ??= makePrinciples(lesson.structures, body, () => now.current);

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
  const act = (id: Exclude<Act, "rest">) => change({ act: drive.act === id ? "rest" : id }, drive.act === id ? "" : ACTS[id].why);
  const nerve = (id: Nerve) => change({ nerves: flip(drive.nerves, id) }, drive.nerves.includes(id) ? "" : NERVES[id].why);
  const mail = (id: Mail) => change({ mail: flip(drive.mail, id) }, drive.mail.includes(id) ? "" : MAILS[id].why);
  const cut = () => change({ cut: !drive.cut }, drive.cut ? "" : "Only what the wall can do alone is left.");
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
    const timer = window.setInterval(() => { if (!wins.current.trying) return; const to = now.current; if (to.act === "meal" && body.road > .985) win("meal"); if (to.act === "fundus" && body.effect > .8) win("room"); }, 200);
    return () => window.clearInterval(timer);
  }, [view, body, win]);
  const onWall = useCallback((state: { alone: number }) => { if (wins.current.trying && state.alone > 1) win("alone"); }, [win]);
  const onRhythm = useCallback((state: { force: number }) => { if (wins.current.trying && now.current.place === "stomach" && state.force > .7) win("cross"); }, [win]);
  const onPost = useCallback((state: { endocrine: number; paracrine: number; neurocrine: number }) => { if (wins.current.trying && now.current.mail.length === 1 && Math.min(state.endocrine, state.paracrine, state.neurocrine) > .8) win("three"); }, [win]);
  const low = useRef(false);
  const onGuard = useCallback((state: { iga: number; breach: number }) => { if (!wins.current.trying) return; if (state.breach > .8) win("breach"); if (state.iga < .16 && !now.current.mcell) low.current = true; if (low.current && state.iga > .8) win("iga"); }, [win]);

  /* Practise */
  const start = (play: Play) => {
    show(undefined); setScene(NO_SCENE);
    setSession({ play, level, key: Date.now(), questions: play === "predict" ? predictions(level) : undefined });
    respond("tap");
  };
  const exit = () => { setSession(null); show(undefined); };
  /** The state in which a part is best seen. */
  const driveOf = useCallback((id: string): Drive => { const to = lesson.viewFor[id] ?? "map"; void to; return { ...REST, food: to === "wall", place: to === "rhythm" ? "duodenum" : "stomach", nerves: to === "rhythm" ? ["stretch"] : [], mail: to === "post" ? ["somatostatin"] : [] }; }, [lesson]);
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
  const word = useNames({ lesson, view, solid: "map", load, viewer, moment: `${chapter} ${at} ${answer} ${panel} ${session?.key} ${scene.focus.join()} ${JSON.stringify(drive)}` });
  const viewerScene = useMemo<ViewerScene>(() => ({ ...(session ? scene : { ...NO_SCENE, focus }), hidden: [], names: names && !session, apart: word.apart }), [session, scene, focus, names, word.apart]);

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
      {word.flats.map(({ flat, own, front }) => { const lit = front ? word.lit : null, to: Drive = own ? shown : { ...driveOf(lit?.[0] ?? ""), paused: still, warm: true }, now = lit ? { ...NO_SCENE, focus: lit } : current; return <div key={flat + own} className={"face" + (front ? " on" : "") + (own ? " own" : "")} inert={!front}><div className="wall-box" style={{ left: inset.left ? inset.left + 40 : 14, bottom: inset.bottom + 24 }}>
        {flat === "wall" && <WallView structures={lesson.structures} drive={to} scene={now} running={!still && front} onPick={pick} onState={onWall} />}
        {flat === "rhythm" && <RhythmView structures={lesson.structures} drive={to} scene={now} running={!still && front} onPick={pick} onState={onRhythm} />}
        {flat === "post" && <PostView structures={lesson.structures} drive={to} scene={now} running={!still && front} onPick={pick} onState={onPost} />}
        {flat === "guard" && <GuardView structures={lesson.structures} drive={to} scene={now} running={!still && front} onPick={pick} onState={onGuard} />}
      </div>{lit && <Spotlight lesson={lesson} ids={lit} />}</div>; })}
      <div className="fade" />
      {word.at === "map" && load.phase !== "ready" && <p className="status" role="status">{load.phase === "error" ? (load.message === "no-3d" ? "This browser cannot show 3D graphics. The questions and the four other pictures still work." : "The 3D model did not load. Check your connection and reload the page.") : `Loading the body, ${load.percent}%`}</p>}
      <div className="corner" ref={cornerRef}>
        {word.apart && !selected && <p className="small apart-note">Small parts are enlarged. Click a part to read about it.</p>}
        {selected && !open && <div className="caption swap" key={selected.id}><h2>{selected.label}</h2><p><Say>{selected.description}</Say></p></div>}
        {view === "map" && !selected && drive.act !== "rest" && drive.act !== "meal" && <p className="keys">{(drive.act === "juices" ? [["#8fd0ec", "Saliva"], ["#e2574c", "Gastric juice"], ["#9aa828", "Bile"], ["#f0b24a", "Pancreatic juice"], ["#5fb29a", "Intestinal juice"]] : [["#ffb400", "Going up"], ["#17a673", "Coming down"]]).map(([fill, label]) => <span key={label}><i style={{ background: fill }} />{label}</span>)}</p>}
        <div className="links tools" role="toolbar" aria-label="Picture controls">
          {word.held && <button className="link" onClick={word.free}>Back</button>}
          <button className="link" onClick={() => { setStill((value) => !value); respond("tap"); }}>{still ? "Play" : "Pause"}</button>
          {view === "map" && <>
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
              <Chips title="The meal">{(["meal", "juices"] as const).map((id) => <Chip key={id} on={drive.act === id} onClick={() => act(id)}>{ACTS[id].label}</Chip>)}</Chips>
              <Chips title="Long reflexes">{(["fundus", "colon", "brake"] as const).map((id) => <Chip key={id} on={drive.act === id} onClick={() => act(id)}>{ACTS[id].label}</Chip>)}</Chips>
              <Chips title="Nerves"><Chip on={drive.cut} onClick={cut}>Cut the vagus</Chip></Chips>
            </> : view === "wall" ? <>
              <Chips title="Send"><Chip on={drive.food} onClick={() => change({ food: !drive.food }, drive.food ? "" : "Food stretches the wall.")}>Food</Chip></Chips>
              <Chips title="Reflex"><Chip on={!drive.long} onClick={() => change({ long: false }, "It stays in the wall.")}>Short</Chip><Chip on={drive.long} onClick={() => change({ long: true }, "It goes to the CNS and comes back.")}>Long</Chip></Chips>
              <Chips title="Nerves"><Chip on={drive.cut} onClick={cut}>Cut the extrinsic nerves</Chip></Chips>
            </> : view === "rhythm" ? <>
              <Chips title="Place">{(Object.keys(PLACES) as Place[]).map((id) => <Chip key={id} on={drive.place === id} onClick={() => change({ place: id }, `${PLACES[id].label}: ${PLACES[id].count}.`)}>{PLACES[id].label}</Chip>)}</Chips>
              <Chips title="Signals">{(Object.keys(NERVES) as Nerve[]).filter((id) => drive.place !== "oesophagus" || id === "vagus").map((id) => <Chip key={id} on={drive.nerves.includes(id)} onClick={() => nerve(id)}>{drive.place === "oesophagus" ? "Its nerve" : NERVES[id].label}</Chip>)}</Chips>
              <Chips title="Nerves"><Chip on={drive.cut} onClick={cut}>Cut the extrinsic nerves</Chip></Chips>
            </> : view === "post" ? <Chips title="Messenger">{(Object.keys(MAILS) as Mail[]).map((id) => <Chip key={id} on={drive.mail.includes(id)} onClick={() => mail(id)}>{MAILS[id].label}</Chip>)}</Chips>
            : <Chips title="Working">
              <Chip on={drive.mucus} onClick={() => change({ mucus: !drive.mucus }, drive.mucus ? "Microbes can touch the cells." : "")}>Mucus</Chip>
              <Chip on={drive.tight} onClick={() => change({ tight: !drive.tight }, drive.tight ? "The space between the cells is open." : "")}>Tight junctions</Chip>
              <Chip on={drive.mcell} onClick={() => change({ mcell: !drive.mcell }, drive.mcell ? "Nobody brings the antigen. IgA falls." : "It shows antigens to the immune system.")}>M cell</Chip>
              <Chip on={drive.paneth} onClick={() => change({ paneth: !drive.paneth }, drive.paneth ? "No antibacterial substances." : "")}>Paneth cells</Chip>
            </Chips>)}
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
          <p className="credits">A simplified model for learning. Time is shortened, and sizes are not to scale. The four pictures are drawn by BAMS. <a href="https://github.com/jokojkdtjyt/bams-anatomy-lab/blob/main/ATTRIBUTION.md" target="_blank" rel="noreferrer">Model credits and licences</a></p>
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
