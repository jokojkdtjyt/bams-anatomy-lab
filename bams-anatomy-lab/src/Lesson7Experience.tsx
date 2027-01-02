import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Level } from "@/lesson/content";
import { lessonById } from "@/lesson/lessons";
import { ZAnatomyLessonViewer, type LoadState, type ViewerHandle, type ViewerScene, type ViewName } from "@/components/ZAnatomyLessonViewer";
import { FeelMenu, Nav, Row, type Tab } from "@/components/Shell";
import Practice, { type Mode } from "@/components/Practice";
import StudyTools from "@/components/StudyTools";
import BloodTest from "@/components/BloodTest";
import Slide from "@/components/Slide";
import Library from "@/components/Library";
import Say, { TalkContext } from "@/components/Say";
import { respond } from "@/lib/feel";
import { PHYSIOLOGY } from "@/physiology/gastric";
import { throat } from "@/throat/content";

const Scans = lazy(() => import("@/components/CTExplorer"));

const NO_SCENE = { mode: "explore" as const, focus: [] as string[], answered: false, wrongId: null as string | null };
const MODES: { id: Mode; title: string; note: string }[] = [
  { id: "type", title: "Name it", note: "Type what lights up" },
  { id: "find", title: "Find it", note: "Click it in the model" },
  { id: "choose", title: "Choose", note: "Pick from four answers" },
];
const VIEWS: ViewName[] = ["front", "right", "left", "back"];

export default function Lesson7Experience() {
  const [lesson, setLesson] = useState(() => lessonById(new URLSearchParams(window.location.search).get("lesson")));
  const [go, setGo] = useState<{ id: number; at: number } | null>(null);
  const [library, setLibrary] = useState(false);
  const [tab, setTab] = useState<Tab>("3d");
  const [panel, setPanel] = useState<"lesson" | "desk" | "practise" | "tools">("lesson");
  const [section, setSection] = useState<number | null>(0);
  const [level, setLevel] = useState<Level>("Basics");
  const [session, setSession] = useState<{ mode: Mode; level: Level; key: number } | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 1 });
  const [practiceScene, setPracticeScene] = useState<Omit<ViewerScene, "hidden" | "names">>(NO_SCENE);
  const [focus, setFocus] = useState<string[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [names, setNames] = useState(false);
  const [apart, setApart] = useState<string[] | null>(null);
  const [move, setMove] = useState(false);
  const [slide, setSlide] = useState(false);
  const [glance, setGlance] = useState<string[] | null>(null);
  const [picked, setPicked] = useState<{ id: string; at: number } | null>(null);
  const [load, setLoad] = useState<LoadState>({ phase: "loading", percent: 0, ids: [] });
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [inset, setInset] = useState({ left: 0, top: 0, bottom: 0 });
  const viewer = useRef<ViewerHandle>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const cornerRef = useRef<HTMLDivElement>(null);

  // The model is centred in the space the text leaves free.
  useLayoutEffect(() => {
    const measure = () => {
      const wide = window.innerWidth > 860;
      const next = {
        left: wide ? Math.round(panelRef.current?.getBoundingClientRect().right ?? 0) : 0,
        top: wide ? 84 : 8,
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
  }, [session === null]);

  // On a phone the keyboard covers half the page. Keep the question above it.
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const fit = () => document.documentElement.style.setProperty("--screen", Math.round(view.height) + "px");
    fit();
    view.addEventListener("resize", fit);
    return () => view.removeEventListener("resize", fit);
  }, []);

  const available = useMemo(() => lesson.structures.filter((item) => !load.ids.length || load.ids.includes(item.id)), [lesson, load.ids]);
  const results = available.filter((item) => (item.label + " " + item.group).toLowerCase().includes(search.trim().toLowerCase()));
  const selected = !session && focus.length === 1 ? lesson.structures.find((item) => item.id === focus[0]) : undefined;
  const scene = useMemo<ViewerScene>(() => session
    ? { ...practiceScene, hidden: [], names: false }
    : { ...NO_SCENE, focus, hidden, names, apart: apart ?? undefined }, [session, practiceScene, focus, hidden, names, apart]);

  const select = useCallback((ids: string[]) => {
    setFocus(ids);
    setHidden((list) => list.filter((id) => !ids.includes(id)));
    // A detached part can be studied where it is. Anything else puts the model back together.
    setApart((list) => list && ids.length === 1 && list.includes(ids[0]) ? list : null);
  }, []);
  /** Pulls apart what is being studied now: the section, or the main organs of the lesson. */
  const detach = () => {
    respond("tap");
    if (apart) { setApart(null); setFocus(section !== null && panel === "lesson" ? lesson.sections[section].ids : []); return; }
    const book = new Map(lesson.structures.map((item) => [item.id, item]));
    const usable = (group: string[]) => {
      const pieces = group.some((id) => book.get(id)?.piece);
      return group.filter((id) => load.ids.includes(id) && !hidden.includes(id) && !(pieces && (book.get(id)?.whole || book.get(id)?.swap)));
    };
    // What is on show, then its section, then the main organs, then the pieces of the only organ.
    const list = [focus, section !== null && panel === "lesson" ? lesson.sections[section].ids : [], lesson.home, lesson.structures.filter((item) => item.piece).map((item) => item.id)]
      .map(usable).find((group) => group.length > 1);
    if (!list) return;
    setFocus(list);
    setApart(list);
  };
  const talk = useMemo(() => ({
    lesson,
    has: (id: string) => load.ids.includes(id),
    peek: (ids: string[] | null) => { viewer.current?.peek(ids); setGlance(ids?.length ? ids : null); },
    choose: (ids: string[]) => {
      if (session) { viewer.current?.peek(ids); return; }
      // The same word again goes back to the whole section.
      select(ids.join() === focus.join() && section !== null && panel === "lesson" ? lesson.sections[section].ids : ids);
      respond("tap");
    },
  }), [lesson, load.ids, session, focus, section, panel, select]);
  const pick = (id: string) => {
    setPicked({ id, at: performance.now() });
    if (!session) { select([id]); respond("tap"); }
  };
  const openSection = (index: number) => {
    const next = section === index ? null : index;
    setSection(next);
    select(next === null ? [] : lesson.sections[next].ids);
    respond("tap");
  };
  const start = (mode: Mode) => { setPracticeScene(NO_SCENE); setSession({ mode, level, key: Date.now() }); setMove(false); setApart(null); respond("tap"); };
  const exit = () => { setSession(null); setFocus([]); };
  const openLesson = (id: string) => {
    // A physiology lesson has its own page.
    if (id === throat.id || PHYSIOLOGY.some((item) => item.id === id)) { window.location.search = "?lesson=" + id; return; }
    const next = lessonById(id);
    setTab("3d"); setLibrary(false); setSession(null);
    if (next === lesson) return;
    setLesson(next); setSlide(false); setFocus([]); setApart(null); setHidden([]); setSection(0); setPanel("lesson"); setSearch("");
    setLoad({ phase: "loading", percent: 0, ids: [] });
    window.history.replaceState(null, "", "?lesson=" + next.id);
  };
  const seeOnCt = (id: number) => { setGo({ id, at: Date.now() }); setTab("ct"); respond("tap"); };
  const changeTab = (next: Tab) => { setTab(next); setSlide(false); setLibrary(false); };

  if (library) return <div className="lab scroll"><Nav tab={"" as Tab} onTab={changeTab} onLibrary={() => setLibrary(true)} /><Library onOpen={openLesson} /></div>;

  return <TalkContext.Provider value={talk}>
    <div className={session ? "lab asking" : "lab"} inert={tab !== "3d"}>
      {session ? <header className="nav">
        <button className="logo" onClick={exit}>BAMS</button>
        <p className="nav-links nav-now">{MODES.find((item) => item.id === session.mode)?.title}, {session.level.toLowerCase()}</p>
        <div className="nav-side"><FeelMenu /><button className="btn out nav-btn" onClick={exit}>Leave</button></div>
        <div className="progress" role="progressbar" aria-label="Session progress" aria-valuenow={progress.done} aria-valuemax={progress.total}><i style={{ transform: `scaleX(${progress.done / progress.total})` }} /></div>
      </header> : <Nav tab={tab} onTab={changeTab} onLibrary={() => setLibrary(true)} action={<button className="btn nav-btn" onClick={() => { setPanel("practise"); start("type"); }}>Practise</button>} />}

      <section className="stage">
        <ZAnatomyLessonViewer key={lesson.id} lesson={lesson} ref={viewer} scene={scene} inset={inset} move={move} paused={tab !== "3d"} onPick={pick} onLoad={setLoad} />
        <div className="fade" />
        {slide && !session && lesson.slide && <Slide lesson={lesson} focus={glance ?? focus} inset={inset} onPick={pick} />}
        {load.phase !== "ready" && <p className="status" role="status">{load.phase === "error" ? (load.message === "no-3d" ? "This browser cannot show 3D graphics. The lesson still works. To see the model, turn on hardware acceleration in the browser settings or use another device." : "The 3D model did not load. Check your connection and reload the page.") : `Loading the model, ${load.percent}%`}</p>}
        <div className="corner" ref={cornerRef}>
          {apart && !selected && <p className="small apart-note">Small parts are enlarged. Click a part to read about it.</p>}
          {selected && <div className="caption swap" key={selected.id}><h2>{selected.label}</h2><p><Say>{selected.description}</Say></p></div>}
          <div className="links tools" role="toolbar" aria-label="Camera">
            {!session && lesson.slide && <button className="link go" aria-pressed={slide} onClick={() => { setSlide((value) => !value); setApart(null); respond("tap"); }}>{slide ? "Back to 3D" : "Slide"}</button>}
            {!(slide && !session) && <><span className="views">{VIEWS.map((name) => <button className="link" key={name} onClick={() => viewer.current?.view(name)}>{name.charAt(0).toUpperCase() + name.slice(1)}</button>)}</span>
            <button className="link" aria-label="Zoom out" onClick={() => viewer.current?.zoom(1 / 1.4)}>−</button>
            <button className="link" aria-label="Zoom in" onClick={() => viewer.current?.zoom(1.4)}>+</button>
            <button className="link" onClick={() => viewer.current?.reset()}>Reset</button>
            <button className="link" aria-pressed={move} onClick={() => setMove((value) => !value)}>Move</button></>}
            {!session && !slide && <>
              {!apart && <button className="link" aria-pressed={names} onClick={() => setNames((value) => !value)}>Names</button>}
              {load.phase === "ready" && <button className="link" aria-pressed={Boolean(apart)} onClick={detach}>{apart ? "Put back" : "Detach"}</button>}
              {selected?.ct && <button className="link go" onClick={() => seeOnCt(selected.ct!)}>See it on the CT</button>}
              {selected && <button className="link" onClick={() => { setHidden((list) => [...list, selected.id]); setFocus([]); setApart(null); }}>Hide</button>}
              {hidden.length > 0 && <button className="link" onClick={() => setHidden([])}>Show all</button>}
              {focus.length > 0 && !apart && <button className="link" onClick={() => select([])}>Whole model</button>}
            </>}
          </div>
        </div>
      </section>

      <div className="panel" ref={panelRef}>
        {session ? <Practice key={session.key} lesson={lesson} mode={session.mode} level={session.level} picked={picked} onScene={setPracticeScene} onProgress={(done, total) => setProgress({ done, total })} onExit={exit} />
          : <div className="swap">
            <p className="eye"><button onClick={() => setLibrary(true)}>All systems</button> <span>{lesson.eyebrow}</span></p>
            <h1 className="title">{lesson.title}</h1>
            <div className="links tabs">
              {([["lesson", "Lesson"], ...(lesson.desk ? [["desk", "Blood test"]] as const : []), ["practise", "Practise"], ["tools", "Study tools"]] as const).map(([id, label]) => <button key={id} className="link" aria-pressed={panel === id} onClick={() => { setPanel(id); if (id !== "lesson") select([]); }}>{label}</button>)}
            </div>
            <div className="swap" key={panel}>
              {panel === "lesson" && <>
                <div className="find" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setSearching(false); }}>
                  <input value={search} onChange={(event) => setSearch(event.target.value)} onFocus={() => setSearching(true)} onKeyDown={(event) => { if (event.key === "Escape") setSearching(false); if (event.key === "Enter" && results[0]) { select([results[0].id]); setSearch(""); setSearching(false); } }} placeholder="Find a structure" aria-label="Find a structure" />
                  {searching && <div className="found">{results.map((item) => <button key={item.id} onClick={() => { select([item.id]); setSearch(""); setSearching(false); respond("tap"); }}><i style={{ background: item.color }} />{item.label}</button>)}{!results.length && <p>Nothing by that name in this lesson</p>}</div>}
                </div>
                <p className="hint small"><span className="with-mouse">Point at an underlined name to see it on the model.</span><span className="with-finger">Tap an underlined name to see it on the model.</span></p>
                <div className="rows">{lesson.sections.map((item, index) => <Row key={item.title} title={item.title} open={section === index} onClick={() => openSection(index)}>
                  <p className="strong"><Say>{item.summary}</Say></p>
                  <p><Say>{item.detail}</Say></p>
                  {item.exam && <p className="exam"><b>Asked in the exam.</b> <Say>{item.exam}</Say></p>}
                  {item.missing && <p className="small"><Say>{item.missing}</Say></p>}
                </Row>)}</div>
              </>}
              {panel === "desk" && <BloodTest onFocus={select} />}
              {panel === "practise" && <>
                <div className="links depth" role="group" aria-label="Level">{(["Basics", "Detailed", "Advanced"] as Level[]).map((value) => <button key={value} className="link" aria-pressed={level === value} onClick={() => setLevel(value)}>{value}</button>)}</div>
                <p className="lead">{lesson.levels[level]}</p>
                <div className="rows">{MODES.map((item) => <Row key={item.id} title={item.title} note={item.note} open={false} onClick={() => start(item.id)} />)}</div>
              </>}
              {panel === "tools" && <StudyTools lesson={lesson} onFocus={select} />}
            </div>
            <p className="credits"><a href="https://github.com/jokojkdtjyt/bams-anatomy-lab/blob/main/ATTRIBUTION.md" target="_blank" rel="noreferrer">Model credits and licences</a></p>
          </div>}
      </div>
    </div>
    {tab !== "3d" && <Suspense fallback={<div className="lab night" />}><Scans go={go} modality={tab} onTab={changeTab} onLibrary={() => { setLibrary(true); }} /></Suspense>}
  </TalkContext.Provider>;
}
