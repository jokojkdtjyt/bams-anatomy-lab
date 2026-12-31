import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Lesson } from "@/lesson/types";
import { FeelMenu, Row } from "@/components/Shell";
import Practice from "@/components/Practice";
import Library from "@/components/Library";
import { reducedMotion, respond, shake, soundOn } from "@/lib/feel";
import { shuffled } from "@/lesson/answers";
import ChestView from "./ChestView";
import Trace from "./Trace";
import Learn from "./Learn";
import { FILM, type Film, type Seg } from "./chest";
import { CLINIC, START, type ClinicLesson, type Stage } from "./content";
import * as sound from "./sounds";
import { FLAWS, HEART_CASES, LUNG_SOUND, HEART_ORDER, HEART_SPOTS, LUNG_CASES, LUNG_ORDER, LUNG_SPOTS, loudness, lungFinding, NAMES, POSES, SPOT_NOTE, valves, ZONES, ZONE_ORDER, type Flaw, type LungCase, type Pose, type Tool } from "./patients";

type Panel = "learn" | "discover" | "desk" | "game" | "questions";
const TOOLS: [Tool, string][] = [["look", "Look"], ["feel", "Feel \"33\""], ["tap", "Tap"], ["listen", "Listen"]];
const SIDE = Math.PI / 2;
type Saved = { bets: Record<string, boolean>; goals: string[]; pages: string[] };
const nothing = () => undefined;
/** What a wide shadow hides: the small things are named first. */
const FIRST = ["clavicle", "humerus", "stomach-air", "air-out", "sternum", "spine", "ribs", "aorta", "heart", "scapula", "liver", "lung", "body"];

export default function ClinicExperience({ lesson }: { lesson: ClinicLesson }) {
  const { kind } = lesson, radio = kind === "xray" || kind === "silhouette", key = "bams-" + lesson.id + "-v1";
  const [library, setLibrary] = useState(false);
  const [panel, setPanel] = useState<Panel>(kind === "lungs" ? "learn" : "discover");
  const [stage, setStage] = useState<Stage>(START);
  const [turn, setTurn] = useState(0);
  const [beat, setBeat] = useState(0);
  const [load, setLoad] = useState<{ phase: string; percent: number }>({ phase: "loading", percent: 0 });
  const [saved, setSaved] = useState<Saved>(() => { try { return { bets: {}, goals: [], pages: [], ...JSON.parse(window.localStorage.getItem(key) || "{}") }; } catch { return { bets: {}, goals: [], pages: [] }; } });
  const [chapter, setChapter] = useState<string | null>(null);
  const [at, setAt] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [ray, setRay] = useState<{ name: string; cm: number }[] | null>(null);
  const [asking, setAsking] = useState(0);
  const [game, setGame] = useState<{ who: string; guess: string | null; options: string[]; right: number; seen: number } | null>(null);
  const [quiet, setQuiet] = useState(false);
  const betRef = useRef<HTMLDivElement>(null), whyRef = useRef<HTMLDivElement>(null), endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { try { window.localStorage.setItem(key, JSON.stringify(saved)); } catch { /* Optional. */ } }, [saved, key]);
  useEffect(() => { document.title = lesson.title + ", BAMS"; }, [lesson]);

  /* The picture */
  const show = useCallback((next: Partial<Stage> | undefined) => { setStage({ ...START, ...next }); setTurn(0); setBeat((n) => n + 1); setQuiet(false); setRay(null); }, []);
  const change = useCallback((more: Partial<Stage>) => { setStage((old) => ({ ...old, only: undefined, ...more })); setBeat((n) => n + 1); setQuiet(false); }, []);
  const paint = (more: Partial<Film>) => { setStage((old) => ({ ...old, film: { ...old.film, ...more } })); if (more.yaw !== undefined) setTurn(0); respond("tap"); };
  const spots = kind === "lungs" ? LUNG_SPOTS : kind === "heart" ? HEART_SPOTS : [];
  const spot = spots.find((item) => item.id === stage.spot);
  const film = useMemo<Film>(() => {
    const own = kind === "lungs" ? LUNG_CASES[stage.who as LungCase]?.film : kind === "xray" ? FLAWS[stage.who as Flaw]?.film : kind === "silhouette" && stage.who !== "normal" ? { fill: { [stage.who]: 1 } } : {};
    const lean: Partial<Film> = kind === "heart" ? { zoom: 1.12, yaw: stage.pose === "side" ? -.42 : 0, pitch: stage.pose === "forward" ? .26 : 0 } : {};
    const all: Film = { ...FILM, mix: radio ? 1 : 0, zoom: radio ? 1.1 : 1, ...own, ...lean, ...(spot?.back && !stage.film.mix ? { yaw: Math.PI } : {}), ...stage.film };
    if (!radio && all.mix < .5) { all.breath = 1; all.dose = 0; }
    return { ...all, yaw: all.yaw + turn };
  }, [kind, radio, stage, spot, turn]);
  const dark = film.mix > .5;

  /* What the student hears and feels */
  const finding = kind === "lungs" && spot && stage.tool !== "look" ? (() => { const found = lungFinding(stage.who as LungCase, spot.id); return stage.only ? { ...found, sound: stage.only, says: { ...found.says, listen: LUNG_SOUND[stage.only] } } : found; })() : null;
  const near = kind === "heart" && spot ? loudness(stage.who as sound.HeartSound, spot.id, stage.pose) : 0;
  const wave = useMemo(() => finding && stage.tool === "listen" ? sound.lungs(finding.sound) : kind === "heart" && spot ? sound.heart(stage.who as sound.HeartSound, near, ...valves(spot.id)) : null, [finding?.sound, stage.tool, kind, spot?.id, stage.who, near]);
  const on = !library && !asking && !dark;
  useEffect(() => { if (wave && on && !quiet && soundOn()) { sound.play(wave, true, .85); return () => sound.stop(); } sound.stop(); }, [wave, on, quiet, beat]);
  useEffect(() => () => sound.stop(), []);
  useEffect(() => {
    if (!finding || !on || !beat) return;
    if (stage.tool === "tap" && soundOn()) sound.play(sound.tap(finding.note), false, .9);
    if (stage.tool === "feel") shake(finding.voice === "more" ? [120, 40, 220] : finding.voice === "normal" ? [50, 50, 60] : 0);
  }, [beat]);
  const ring = finding ? (stage.tool === "feel" ? "voice " + finding.voice : stage.tool === "tap" ? "note " + finding.note : "ear") : kind === "heart" && spot ? "ear" : "";

  /* Discover */
  const open = lesson.chapters.find((item) => item.id === chapter), bet = open?.bets[at];
  const options = useMemo(() => (bet ? shuffled(bet.options) : []), [bet]);
  const goTo = (id: string | null, index = 0) => {
    const next = lesson.chapters.find((item) => item.id === id); setChapter(id); setAt(index); setAnswer(null);
    const first = next?.bets[index]; if (first) show(first.before); else if (!next) show(undefined);
    respond("tap");
  };
  const toggle = (id: string) => { if (chapter === id) return goTo(null); const first = lesson.chapters.find((item) => item.id === id)!.bets.findIndex((item) => !(item.id in saved.bets)); goTo(id, Math.max(0, first)); };
  const place = (option: string) => {
    if (!bet || answer) return; const right = option === bet.options[0]; setAnswer(option);
    setSaved((old) => ({ ...old, bets: { ...old.bets, [bet.id]: old.bets[bet.id] ?? right } })); show(bet.after); respond(right ? "right" : "wrong");
  };
  useEffect(() => { (answer ? whyRef : betRef).current?.scrollIntoView({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" }); }, [answer, at, chapter]);

  /* Missions */
  const win = useCallback((id: string) => setSaved((old) => old.goals.includes(id) ? old : { ...old, goals: [...old.goals, id] }), []);
  const count = useRef(saved.goals.length); useEffect(() => { if (saved.goals.length > count.current) respond("done"); count.current = saved.goals.length; }, [saved.goals.length]);
  const steps = useRef<string[]>([]);
  useEffect(() => {
    if (panel !== "desk") { steps.current = []; return; }
    if (kind === "lungs" && finding && spot) {
      const step = `${stage.who}|${stage.tool}|${spot.id}`, twin = spot.id.replace(/-(l|r)-/, (_, side) => side === "l" ? "-r-" : "-l-"); steps.current.push(step);
      if (stage.tool === "tap" && twin !== spot.id && steps.current.includes(`${stage.who}|tap|${twin}`)) win("compare");
      if (stage.tool === "tap" && finding.note === "skodic") win("skodism"); if (stage.tool === "listen" && finding.sound === "amphoric") win("amphoric");
      if (["normal|tap|f-liver", "normal|tap|f-heart"].every((one) => steps.current.includes(one)) && stage.tool === "tap" && (finding.note === "wood" || (finding.note === "dull" && spot.back))) win("three");
    }
    if (kind === "heart" && spot) {
      steps.current.push(spot.id); if (HEART_SPOTS.every((item) => steps.current.includes(item.id))) win("round");
      if (stage.who === "ms" && near > .9) win("purr"); if (stage.who === "ar" && near > .9) win("leak"); if (stage.who === "ms" && near < .09) win("far");
    }
    if (kind === "xray") { if (Math.abs(Math.sin(film.yaw)) > .97) win("side"); if (film.dose > .4) win("burn"); if (film.tube > 0) win("wide"); }
    if (kind === "silhouette") { const fill = film.fill; if (fill.ml) win("heart-r"); if (fill.rll || fill.lll) win("keep"); if (fill["lul-apicoposterior"]) win("knob"); if (Object.values(fill).some(Boolean) && Math.abs(Math.sin(film.yaw)) > .97) win("prove"); }
  }, [panel, stage, film, beat]);
  useEffect(() => { if (panel === "desk" && kind === "xray" && ray) { const has = (rx: RegExp) => ray.some((hit) => rx.test(hit.name)); if (has(/rib|spine|sternum/) && has(/lung/) && has(/heart/)) win("ray"); } }, [ray, panel, kind, win]);

  /* The unknown patient */
  const pool = kind === "lungs" ? LUNG_ORDER : kind === "heart" ? HEART_ORDER : kind === "xray" ? Object.keys(FLAWS) as Flaw[] : ZONE_ORDER;
  const nameOf = (id: string) => kind === "lungs" ? LUNG_CASES[id as LungCase].label : kind === "heart" ? HEART_CASES[id as sound.HeartSound].label : kind === "xray" ? FLAWS[id as Flaw].label : ZONES[id as Seg]!.label;
  const deal = (old = game) => {
    const left = pool.filter((id) => id !== old?.who), who = left[Math.floor(Math.random() * left.length)];
    const near4 = kind === "heart" ? shuffled([who, ...shuffled(pool.filter((id) => id !== who)).slice(0, 3)]) : kind === "silhouette" ? pool.filter((id) => ZONES[id as Seg]!.group === ZONES[who as Seg]!.group) : pool;
    setGame({ who, guess: null, options: near4 as string[], right: old?.right ?? 0, seen: old?.seen ?? 0 });
    show({ who, tool: "look", spot: kind === "heart" ? "mitral" : null }); respond("tap");
  };
  const guess = (id: string) => {
    if (!game || game.guess) return; const right = id === game.who; setGame({ ...game, guess: id, right: game.right + (right ? 1 : 0), seen: game.seen + 1 }); respond(right ? "right" : "wrong");
    if (kind === "lungs") show({ who: game.who, film: { mix: 1 } });
    if (kind === "heart") show({ who: game.who, spot: HEART_CASES[game.who as sound.HeartSound].best, pose: HEART_CASES[game.who as sound.HeartSound].pose });
    if (kind === "silhouette") show({ who: game.who, film: { mark: ["seg-" + game.who] } });
  };
  useEffect(() => { if (game?.guess) endRef.current?.scrollIntoView({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" }); }, [game?.guess]);

  const read = useCallback((id: string) => setSaved((old) => old.pages.includes(id) ? old : { ...old, pages: [...old.pages, id] }), []);
  const go = (next: Panel) => { setPanel(next); setChapter(null); setAnswer(null); setAsking(0); setGame(null); if (next === "game") deal(null); else { show(next === "desk" && kind === "heart" ? { spot: "mitral" } : next === "desk" && kind === "lungs" ? { tool: "tap", spot: "f-r-mid" } : undefined); respond("tap"); } };
  if (library) return <div className="lab scroll"><header className="nav"><button className="logo" onClick={() => setLibrary(false)}>BAMS</button><span /><div className="nav-side"><FeelMenu /></div></header><Library onOpen={(id) => { window.location.search = "?lesson=" + id; }} /></div>;

  const done = Object.keys(saved.bets).length, all = lesson.chapters.reduce((sum, item) => sum + item.bets.length, 0), hiding = panel === "game" && !game?.guess;
  const free = (panel === "desk" || panel === "learn" || (panel === "discover" && (!bet || answer !== null)) || panel === "game");
  /* The words under the picture */
  const caption = (): [string, string] | null => {
    if (kind === "lungs") {
      const who = LUNG_CASES[stage.who as LungCase]; if (dark) return hiding ? null : [who.label, who.seen];
      if (panel === "discover" && bet && !answer) return spot ? [spot.label, ""] : null;
      return finding && spot ? [spot.label, finding.says[stage.tool as "tap"]] : stage.tool === "look" && !(panel === "learn" && (film.glass || !beat)) && (panel !== "discover" || stage.who !== "normal" || answer) ? ["Look", who.look] : null;
    }
    if (kind === "heart") {
      if (!spot) return null; const who = HEART_CASES[stage.who as sound.HeartSound]; if (panel === "discover" && bet && !answer) return [spot.label, ""];
      return [spot.label, hiding || stage.who === "normal" ? SPOT_NOTE[spot.id] : near > .72 ? who.hears : near > .2 ? "The extra sound is here, but weaker. Try another place or position." : "Almost only B1 and B2 here."];
    }
    if (ray) { const names = [...new Set(ray.map((hit) => hit.name))], main = names.slice().sort((a, b) => FIRST.findIndex((one) => a.startsWith(one)) - FIRST.findIndex((one) => b.startsWith(one)))[0], list = [...new Set(names.filter((one) => one !== "body").map((one) => NAMES[one]?.[0].toLowerCase()).filter(Boolean))]; return NAMES[main] ? [NAMES[main][0], NAMES[main][1] + (list.length > 1 ? ` This ray crosses: ${list.join(", ")}.` : "")] : null; }
    if (kind === "silhouette" && stage.who !== "normal" && !hiding) { const zone = ZONES[stage.who as Seg]!; return [zone.label, Math.abs(Math.sin(film.yaw)) > .7 ? zone.side : zone.borders]; }
    return null;
  };
  const words = caption();

  return <div className={"lab living clinic" + (radio || dark ? " night" : "") + (asking ? " asking" : "")}>
    <header className="nav">
      <button className="logo" onClick={() => setLibrary(true)} aria-label="BAMS, all lessons">BAMS</button>
      <p className="nav-links nav-now">Prototype, 3rd year</p>
      <div className="nav-side"><FeelMenu /></div>
    </header>
    <section className="stage">
      <ChestView film={film} spots={stage.tool === "look" && kind === "lungs" ? [] : spots} spot={stage.spot} ring={ring} beat={beat} rate={kind === "lungs" ? LUNG_CASES[stage.who as LungCase].rate : 0} move={kind === "lungs" ? LUNG_CASES[stage.who as LungCase].move : [0, 0]}
        onSpot={(id) => { if (free) { change({ spot: id }); respond("tap"); } }} onTurn={hiding && kind === "xray" ? undefined : (by) => setTurn((old) => old + by)} onRay={radio && dark && !hiding ? setRay : undefined} onLoad={setLoad} />
      {load.phase !== "ready" && <p className="status" role="status">{load.phase === "error" ? "This browser could not show the 3D body. The questions still work." : `The patient is coming in, ${load.percent}%`}</p>}
      {!asking && (words || (wave && on)) && <div className="shade" />}
      <div className="corner">
        {words && !asking && <div className="caption swap" key={words[0]}><h2>{words[0]}</h2><p>{words[1]}</p></div>}
        {wave && on && <Trace data={wave} seconds={kind === "heart" ? sound.BEAT : sound.BREATH} label="The sound, drawn" signs={kind === "heart" ? [[sound.S1, "B1"], [sound.S2, "B2"]] : [[.55, "Breath in"], [2.15, "Breath out"]]} />}
        {!asking && load.phase === "ready" && <div className="links tools" role="toolbar" aria-label="Picture controls">
          {wave && on && <button className="link" onClick={() => { setQuiet((old) => !old); respond("tap"); }}>{quiet ? "Play the sound" : "Stop the sound"}</button>}
          {kind === "lungs" && !dark && free && <button className="link" onClick={() => { change({ spot: null, film: { ...stage.film, yaw: Math.abs(Math.cos(film.yaw) + 1) < .3 ? 0 : Math.PI } }); setTurn(0); }}>{Math.cos(film.yaw) < -.7 ? "Front" : "Back"}</button>}
          {turn !== 0 && <button className="link" onClick={() => setTurn(0)}>Straighten</button>}
        </div>}
      </div>
    </section>

    <div className="panel">
      <div className="swap">
        <p className="eye"><button onClick={() => setLibrary(true)}>{lesson.module}</button> <span>{lesson.eyebrow}</span></p>
        <h1 className="title">{lesson.title}</h1>
        <div className="links tabs">{([...(kind === "lungs" ? [["learn", "Learn"]] : []), ["discover", kind === "lungs" ? "Bets" : "Discover"], ["desk", lesson.desk], ["game", lesson.game.tab], ["questions", "Questions"]] as [Panel, string][]).map(([id, label]) => <button key={id} className="link" aria-pressed={panel === id} onClick={() => go(id)}>{label}</button>)}</div>
        <div className="swap" key={panel}>
          {panel === "learn" && <Learn seen={saved.pages} onSeen={read} show={show} onDone={() => go("discover")} first={START_AT} />}
          {panel === "discover" && <>
            <p className="lead">{done ? `${done} of ${all} bets placed.` : lesson.lead}</p>
            <div className="rows">{lesson.chapters.map((item, index) => {
              const n = item.bets.filter((one) => one.id in saved.bets).length;
              return <Row key={item.id} title={item.title} note={n === item.bets.length ? "Done" : n ? `${n} of ${item.bets.length}` : `${item.bets.length} bets`} open={chapter === item.id} onClick={() => toggle(item.id)}>
                {chapter === item.id && <div ref={betRef} className="swap bet" key={item.id + at}>{bet ? <>
                  <p className="ask">{bet.ask}</p>
                  <div className="choices">{options.map((option, i) => <button key={option} disabled={answer !== null} onClick={() => place(option)} className={"choice" + (answer && option === bet.options[0] ? " good" : answer === option ? " bad" : "")}><span>{i + 1}</span>{option}</button>)}</div>
                  <div aria-live="polite">{answer && <div className="swap why" ref={whyRef}><p><b className={answer === bet.options[0] ? "yes" : "no"}>{answer === bet.options[0] ? "You called it." : "Not this time."}</b> {bet.why}</p>
                    <button className="btn small" onClick={() => goTo(item.id, at + 1)}>{at + 1 < item.bets.length ? "Next bet" : "What to keep"}</button></div>}</div>
                </> : <>
                  <p className="strong">What to keep</p><ul className="keep">{item.keep.map((line) => <li key={line}>{line}</li>)}</ul>
                  {item.exam && <p className="exam"><b>Do not mix up.</b> {item.exam}</p>}
                  <div className="cta">{index + 1 < lesson.chapters.length ? <button className="btn small" onClick={() => goTo(lesson.chapters[index + 1].id)}>Next chapter</button> : <button className="btn small" onClick={() => go("game")}>{lesson.game.tab}</button>}<button className="link" onClick={() => goTo(item.id)}>Play it again</button></div>
                </>}</div>}
              </Row>;
            })}</div>
          </>}

          {(panel === "desk" || (panel === "game" && game)) && <>
            {panel === "game" && <><p className="lead">{kind === "lungs" ? LUNG_CASES[game!.who as LungCase].story : kind === "heart" ? HEART_CASES[game!.who as sound.HeartSound].story : lesson.game.lead}</p></>}
            {kind === "lungs" && <>
              {panel === "desk" && <Chips title="Patient">{LUNG_ORDER.map((id) => <Chip key={id} on={stage.who === id} onClick={() => { change({ who: id, film: {} }); respond("tap"); }}>{LUNG_CASES[id].label}</Chip>)}</Chips>}
              {!game?.guess && <Chips title="Gesture">{TOOLS.map(([id, label]) => <Chip key={id} on={stage.tool === id && !dark} onClick={() => { change({ tool: id, film: { ...stage.film, mix: 0 } }); respond("tap"); }}>{label}</Chip>)}</Chips>}
              {panel === "desk" && <Chips title="See">{<><Chip on={film.glass && !dark} onClick={() => paint({ glass: !film.glass, mix: 0 })}>Inside</Chip><Chip on={dark} onClick={() => { setTurn(0); paint({ mix: dark ? 0 : 1, yaw: 0 }); }}>His X-ray</Chip></>}</Chips>}
            </>}
            {kind === "heart" && <>
              {panel === "desk" && <Chips title="Patient">{HEART_ORDER.map((id) => <Chip key={id} on={stage.who === id} onClick={() => { change({ who: id }); respond("tap"); }}>{HEART_CASES[id].label}</Chip>)}</Chips>}
              {!game?.guess && <Chips title="Position">{(Object.keys(POSES) as Pose[]).map((id) => <Chip key={id} on={stage.pose === id} onClick={() => { change({ pose: id }); respond("tap"); }}>{POSES[id].label}</Chip>)}</Chips>}
              <Chips title="See"><Chip on={film.glass} onClick={() => paint({ glass: !film.glass })}>Inside</Chip></Chips>
              {panel === "desk" && <div className="say"><p><b>{HEART_CASES[stage.who as sound.HeartSound].french}.</b> {HEART_CASES[stage.who as sound.HeartSound].sign}</p></div>}
            </>}
            {kind === "xray" && panel === "desk" && <>
              <Chips title="View"><Chip on={!turn && film.yaw === 0 && film.tube < 0} onClick={() => paint({ yaw: 0, tube: -1, bubble: true, breath: 1 })}>Frontal</Chip><Chip on={Math.abs(film.yaw - SIDE) < .05} onClick={() => paint({ yaw: SIDE, tube: -1, bubble: true, breath: 1 })}>Lateral</Chip><Chip on={film.tube > 0} onClick={() => paint({ yaw: 0, tube: 1, bubble: false, breath: .3 })}>Lying in bed</Chip></Chips>
              <Chips title="Rays"><Chip on={film.dose < -.2} onClick={() => paint({ dose: -.62 })}>Too few</Chip><Chip on={Math.abs(film.dose) < .2} onClick={() => paint({ dose: 0 })}>Right</Chip><Chip on={film.dose > .2} onClick={() => paint({ dose: .62 })}>Too many</Chip></Chips>
              <Chips title="Breath"><Chip on={film.breath > .5} onClick={() => paint({ breath: 1 })}>In, and held</Chip><Chip on={film.breath <= .5} onClick={() => paint({ breath: 0 })}>Out</Chip></Chips>
              <Mix value={film.mix} onChange={(mix) => setStage((old) => ({ ...old, film: { ...old.film, mix, glass: true } }))} />
            </>}
            {kind === "silhouette" && <>
              {panel === "desk" && (["right", "left"] as const).map((group) => <Chips key={group} title={group === "right" ? "Right lung" : "Left lung"}>{ZONE_ORDER.filter((id) => ZONES[id]!.group === group).map((id) => <Chip key={id} on={stage.who === id} onClick={() => { change({ who: stage.who === id ? "normal" : id, film: { ...stage.film, mark: [] } }); respond("tap"); }}>{ZONES[id]!.label}</Chip>)}</Chips>)}
              <Chips title="View"><Chip on={!turn && !film.yaw} onClick={() => paint({ yaw: 0 })}>From the front</Chip><Chip on={Math.abs(film.yaw - SIDE) < .05} onClick={() => paint({ yaw: SIDE })}>From the side</Chip>{!hiding && stage.who !== "normal" && <Chip on={film.mark.length > 0} onClick={() => paint({ mark: film.mark.length ? [] : ["seg-" + stage.who] })}>Outline it</Chip>}</Chips>
              {panel === "desk" && <Mix value={film.mix} onChange={(mix) => setStage((old) => ({ ...old, film: { ...old.film, mix, glass: true } }))} />}
            </>}
            {panel === "desk" && <><h2 className="part">Missions</h2><ul className="goals">{lesson.goals.map((goal) => { const ok = saved.goals.includes(goal.id); return <li key={goal.id} className={ok ? "done" : ""}><div><b>{goal.title}</b><span>{ok ? goal.done : goal.hint}</span></div><em>{ok ? "Done" : ""}</em></li>; })}</ul></>}
            {panel === "game" && game && <div className="bet"><p className="ask">{lesson.game.title}</p>
              <div className="choices">{game.options.map((id, i) => <button key={id} disabled={game.guess !== null} onClick={() => guess(id)} className={"choice" + (game.guess && id === game.who ? " good" : game.guess === id ? " bad" : "")}><span>{i + 1}</span>{nameOf(id)}</button>)}</div>
              <div aria-live="polite">{game.guess && <div className="swap why" ref={endRef}><p><b className={game.guess === game.who ? "yes" : "no"}>{game.guess === game.who ? "Yes." : `It was: ${nameOf(game.who)}.`}</b> {kind === "lungs" ? LUNG_CASES[game.who as LungCase].why : kind === "heart" ? HEART_CASES[game.who as sound.HeartSound].hears + " " + HEART_CASES[game.who as sound.HeartSound].why : kind === "xray" ? `${FLAWS[game.who as Flaw].why} ${FLAWS[game.who as Flaw].danger}` : `${ZONES[game.who as Seg]!.borders} ${ZONES[game.who as Seg]!.front}`}</p>
                <div className="cta"><button className="btn small" onClick={() => deal()}>{radio ? "Next film" : "Next patient"}</button></div></div>}</div>
              <p className="tally"><span>{game.right} right</span><span>{game.seen} seen</span></p></div>}
          </>}

          {panel === "questions" && (asking ? <Practice key={asking} lesson={BLANK} questions={lesson.questions} mode="choose" level="Basics" picked={null} onScene={nothing} onProgress={nothing} onExit={() => setAsking(0)} />
            : <><p className="lead">{lesson.questions.length} questions in the style of the exam. New ones, written for this prototype.</p><div className="cta"><button className="btn" onClick={() => { setAsking(Date.now()); respond("tap"); }}>Start</button></div>
              <h2 className="part">The other prototypes</h2><div className="rows">{CLINIC.filter((item) => item.id !== lesson.id).map((item) => <Row key={item.id} title={item.title} note={item.module} open={false} onClick={() => { window.location.search = "?lesson=" + item.id; }} />)}</div></>)}
        </div>
        <p className="credits">{lesson.note} For learning, not for diagnosis. <a href="https://github.com/jokojkdtjyt/bams-anatomy-lab/blob/main/ATTRIBUTION.md" target="_blank" rel="noreferrer">Model credits and licences</a></p>
      </div>
    </div>
  </div>;
}

/** A link from the written lesson opens the right step. */
const START_AT = new URLSearchParams(window.location.search).get("step");
const BLANK = { id: "clinic", title: "", structures: [], sets: { Basics: [], Detailed: [], Advanced: [] } } as unknown as Lesson;
function Chips({ title, children }: { title: string; children: React.ReactNode }) { return <div className="chips" role="group" aria-label={title}><p>{title}</p><div>{children}</div></div>; }
function Chip({ on, onClick, children }: { on?: boolean; onClick: () => void; children: React.ReactNode }) { return <button className="chip" aria-pressed={Boolean(on)} onClick={onClick}>{children}</button>; }
/** From the body to its shadow. */
function Mix({ value, onChange }: { value: number; onChange: (value: number) => void }) { return <label className="mix"><span>Body</span><input type="range" min="0" max="1" step=".01" value={value} aria-label="From the body to the X-ray" onChange={(event) => onChange(Number(event.target.value))} /><span>X-ray</span></label>; }
