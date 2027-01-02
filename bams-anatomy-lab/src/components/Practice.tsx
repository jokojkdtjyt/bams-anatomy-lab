import { useEffect, useMemo, useRef, useState } from "react";
import type { Level, Question } from "@/lesson/content";
import type { Lesson } from "@/lesson/types";
import { formatTime, isNearMiss, isRight, isTypeable, letterPattern, rightOption, shuffled } from "@/lesson/answers";
import { respond } from "@/lib/feel";
import Say from "./Say";
import type { ViewerScene } from "./ZAnatomyLessonViewer";
import { TypedTitle } from "./Shell";

export type Mode = "type" | "find" | "choose";
type State = "asking" | "wrong" | "near" | "right" | "shown";
type Rating = "again" | "hard" | "solid";

/** Wrong answers come from the same family first: a nerve among nerves, a segment among segments. */
const optionsFor = (question: Question, lesson: Lesson) => {
  if (question.options) return shuffled(question.options);
  const target = lesson.structures.find((item) => item.id === question.targetId);
  const others = shuffled(lesson.structures.filter((item) => item.id !== question.targetId && !item.word && !isRight(question, item.label) && Boolean(item.piece) === Boolean(target?.piece)));
  const near = others.filter((item) => item.group === target?.group);
  return shuffled([question.answer, ...[...near, ...others.filter((item) => !near.includes(item))].slice(0, 3).map((item) => item.label.replace(/ \(.*\)$/, ""))]);
};

type Props = {
  /** Questions made for this round. The lesson's own set when left out. */
  questions?: Question[];
  /** Tells the page which question is open, and whether it is answered. */
  onQuestion?: (id: string | null, answered: boolean) => void;
  lesson: Lesson;
  mode: Mode;
  level: Level;
  /** The last structure touched in the model. `at` changes with every touch. */
  picked: { id: string; at: number } | null;
  onScene: (scene: Pick<ViewerScene, "mode" | "focus" | "answered" | "wrongId">) => void;
  onProgress: (done: number, total: number) => void;
  onExit: () => void;
};

export default function Practice({ questions, onQuestion, lesson, mode, level, picked, onScene, onProgress, onExit }: Props) {
  const first = useMemo(() => {
    const list = questions ?? lesson.sets[level];
    if (mode !== "find") return list;
    if (questions) return list.filter((item) => item.targetId);
    // Each part is asked once in a round, even when several questions are about it.
    const once = (items: Question[]) => { const seen = new Set<string>(); return items.filter((item) => item.targetId && !seen.has(item.targetId) && seen.add(item.targetId)); };
    const targets = once(list);
    // A level that asks mostly about ideas has too little to find: it plays every part of the lesson instead.
    return targets.length > 3 ? targets : shuffled(once(Object.values(lesson.sets).flat()));
  }, [questions, lesson, level, mode]);
  const [queue, setQueue] = useState<Question[]>(first);
  const [index, setIndex] = useState(0);
  const [state, setState] = useState<State>("asking");
  const [typed, setTyped] = useState("");
  const [tried, setTried] = useState<string[]>([]);
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [hint, setHint] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [missed, setMissed] = useState(false);
  const [repeated, setRepeated] = useState<string[]>([]);
  const [ratings, setRatings] = useState({ again: 0, hard: 0, solid: 0 });
  const [seconds, setSeconds] = useState(0);
  const [shake, setShake] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const finished = index >= queue.length;
  const question = queue[Math.min(index, queue.length - 1)];
  const answered = state === "right" || state === "shown";
  const kind: Mode = mode === "type" && !isTypeable(question) ? "choose" : mode;
  const options = useMemo(() => optionsFor(question, lesson), [question, index]);
  // A question with choices is about a part, but its answer may be a number or a sentence: ask for the part itself.
  const part = mode === "find" && question?.options ? lesson.structures.find((item) => item.id === question.targetId)?.label.replace(/ \(.*\)$/, "") : undefined;
  const asked = part ?? question?.answer;
  const prompt = finished ? "" : mode === "find" ? "Find: " + asked
    : question.targetId && kind === "choose" ? "Which structure is highlighted?" : question.prompt;

  useEffect(() => {
    if (finished) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [finished]);
  useEffect(() => { onProgress(Math.min(index + (answered ? 1 : 0), queue.length), queue.length); }, [index, answered, queue.length]);
  useEffect(() => {
    onScene(finished
      ? { mode: "explore", focus: [], answered: false, wrongId: null }
      : { mode: mode === "find" ? "find" : "ask", focus: question.targetId ? [question.targetId] : [], answered, wrongId });
  }, [question, answered, wrongId, finished, mode]);
  useEffect(() => { onQuestion?.(finished ? null : question.id, answered); }, [question, answered, finished]);
  useEffect(() => {
    if (!wrongId) return;
    const timer = window.setTimeout(() => setWrongId(null), 1100);
    return () => window.clearTimeout(timer);
  }, [wrongId]);
  useEffect(() => {
    if (answered) nextRef.current?.focus({ preventScroll: true });
    else if (kind === "type" && window.matchMedia("(hover: hover)").matches) inputRef.current?.focus({ preventScroll: true });
  }, [index, answered, kind]);

  const succeed = () => {
    setState("right");
    setHint(0);
    if (!missed) { setCorrect((value) => value + 1); setStreak((value) => value + 1); }
    respond("right");
  };
  const fail = (next: State = "wrong") => {
    setState(next);
    setShake((value) => value + 1);
    if (next === "wrong") { setMissed(true); setStreak(0); }
    respond("wrong");
  };

  const check = () => {
    if (answered || !typed.trim()) return;
    if (isRight(question, typed)) succeed();
    else fail(isNearMiss(question, typed) ? "near" : "wrong");
  };
  // A right name is accepted as soon as it is complete. No need to press Enter.
  useEffect(() => {
    if (kind !== "type" || answered || !typed.trim() || !isRight(question, typed)) return;
    const timer = window.setTimeout(succeed, 320);
    return () => window.clearTimeout(timer);
  }, [typed, kind, answered, question]);

  const choose = (option: string) => {
    if (answered || tried.includes(option)) return;
    if (option === rightOption(question) || isRight(question, option)) succeed();
    else { setTried((list) => [...list, option]); fail(); }
  };

  const seenPick = useRef(picked?.at);
  useEffect(() => {
    if (!picked || picked.at === seenPick.current) return;
    seenPick.current = picked.at;
    if (mode !== "find" || answered || finished) return;
    if (picked.id === question.targetId) succeed();
    else { setWrongId(picked.id); setTried([picked.id]); fail(); }
  }, [picked]);

  // The flat pictures have small drawings, as small as a transporter: a click beside the asked one counts too, as in the 3D.
  const near = useRef<(event: MouseEvent) => boolean>(() => false);
  near.current = (event) => {
    if (mode !== "find" || answered || finished || !question.targetId || !(event.target as Element).closest?.("svg.wall")) return false;
    const at = `[data-part="${question.targetId}"]`;
    for (const r of [0, 6, 12, 18]) for (let i = 0; i < (r ? 12 : 1); i++) {
      const under = document.elementsFromPoint(event.clientX + Math.cos(i * Math.PI / 6) * r, event.clientY + Math.sin(i * Math.PI / 6) * r);
      if (under.some((item) => item.closest(at))) return true;
    }
    return false;
  };
  const right = useRef(() => {});
  right.current = () => succeed();
  useEffect(() => {
    const onClick = (event: MouseEvent) => { if (near.current(event)) { event.stopPropagation(); right.current(); } };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, []);

  const reveal = () => { setState("shown"); setHint(0); setStreak(0); respond("tap"); };
  const clear = (next: number, length: number) => {
    setTyped(""); setTried([]); setWrongId(null); setHint(0); setMissed(false); setState("asking"); setIndex(next);
    respond(next >= length ? "done" : "tap");
  };
  const rate = (rating: Rating) => {
    setRatings((value) => ({ ...value, [rating]: value[rating] + 1 }));
    const again = rating === "again" && !repeated.includes(question.id);
    if (again) { setQueue((list) => [...list, question]); setRepeated((list) => [...list, question.id]); }
    clear(index + 1, queue.length + (again ? 1 : 0));
  };
  const restart = () => {
    setQueue(first); setRepeated([]); setRatings({ again: 0, hard: 0, solid: 0 }); setSeconds(0); setCorrect(0); setStreak(0);
    clear(0, first.length);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.metaKey || event.ctrlKey || event.altKey || finished) return;
      const n = Number(event.key);
      if (answered && n >= 1 && n <= 3) rate((["again", "hard", "solid"] as const)[n - 1]);
      else if (!answered && kind === "choose" && n >= 1 && n <= options.length) choose(options[n - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (finished) return <div className="swap" key="done">
    <p className="eye">Session finished</p>
    <h1 className="title">{correct} of {first.length} right the first time</h1>
    <p className="lead">{formatTime(seconds)} in total. You rated {ratings.solid} solid, {ratings.hard} hard and {ratings.again} to see again.</p>
    <div className="cta"><button className="btn" onClick={restart}>Practise again</button><button className="btn out" onClick={onExit}>Back to the lesson</button></div>
  </div>;

  return <div className="swap" key={index}>
    <p className="eye">{question.context}</p>
    <TypedTitle text={prompt} />

    {kind === "type" && <form className={"answer " + state} key={"s" + shake} onSubmit={(event) => { event.preventDefault(); check(); }}>
      <input ref={inputRef} value={answered ? question.answer : typed} readOnly={answered}
        onChange={(event) => { setTyped(event.target.value); if (state !== "asking") setState("asking"); }}
        placeholder="Type its name" aria-label="Your answer" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="done" />
    </form>}

    {kind === "choose" && <div className="choices">{options.map((option, i) => {
      const right = answered && (option === rightOption(question) || isRight(question, option));
      return <button key={option} className={right ? "choice good" : tried.includes(option) ? "choice bad" : "choice"} disabled={answered || tried.includes(option)} onClick={() => choose(option)}>
        <span>{i + 1}</span>{option}</button>;
    })}</div>}

    <div className="say" aria-live="polite">
      {state === "asking" && mode === "find" && !hint && <p>Click it in the model. Turn and zoom to look behind.</p>}
      {state === "near" && <p><b>Almost.</b> Check the spelling.</p>}
      {state === "wrong" && <p className="bad"><b>Not quite.</b> {mode === "find" && tried[0] ? `That is: ${(lesson.structures.find((item) => item.id === tried[0])?.label ?? "wrong structure")}. Try again.` : "Try again."}</p>}
      {answered && <p className={state === "right" ? "good" : ""}><b>{state === "right" ? "Correct." : asked + "."}</b> <Say>{question.explanation}</Say></p>}
      {hint === 1 && <p>{question.hint}</p>}
      {hint > 1 && <p className="letters" aria-label="Letter clue">{letterPattern(question.answer, hint - 1)}</p>}
    </div>

    {!answered ? <div className="cta">
      {kind === "type" && <button className="btn" onClick={check} disabled={!typed.trim()}>Check</button>}
      <button className="btn out" onClick={() => { setHint((value) => value >= (kind === "type" ? 5 : 1) ? 0 : value + 1); respond("tap"); }}>
        {hint === 0 ? "Hint" : kind !== "type" || hint >= 5 ? "Hide hint" : hint === 1 ? "Show letters" : "More letters"}</button>
      <button className="link" onClick={reveal}>Show answer</button>
      <button className="link" onClick={() => clear(index + 1, queue.length)}>Skip</button>
    </div> : <div className="rate">
      <p>How well did you remember it?</p>
      <div className="cta">
        <button className="btn out" onClick={() => rate("again")}>Again</button>
        <button className="btn out" onClick={() => rate("hard")}>Hard</button>
        <button className="btn" ref={nextRef} onClick={() => rate("solid")}>Solid</button>
      </div>
    </div>}

    <p className="tally"><span>{index + 1} of {queue.length}</span><span>{streak} in a row</span><span>{formatTime(seconds)}</span></p>
  </div>;
}
