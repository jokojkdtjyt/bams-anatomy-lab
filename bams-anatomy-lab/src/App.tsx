import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity, ArrowLeft, ArrowRight, Award, BookOpen, Brain, CalendarDays,
  CheckCircle2, ChevronDown, ChevronRight, CircleHelp, Clock3, Flame, Focus, Home,
  Layers3, ListChecks, Menu, Play, RotateCcw, Search, Sparkles, Star,
  Target, Trophy, Volume2, VolumeX, X, Zap
} from "lucide-react";
import { OrganViewer, type OrganModel, type OrganViewerHandle } from "@/components/organ-viewer";
import { intestinesModel } from "@/components/intestines";
import { lungsModel } from "@/components/lungs";
import { vesselsModel } from "@/components/vessels";

type Track = "digestive" | "respiratory";
type Screen = "home" | "explore" | "practice" | "results";
type QuizMode = "choose" | "click" | "write";
type DepthTab = "Quick map" | "Relations" | "Vessels";

type Question = {
  id: string;
  track: Track;
  section: string;
  model: "intestines" | "vessels" | "lungs";
  targetId?: string;
  prompt: string;
  options: string[];
  answer: string;
  accepted?: string[];
  explanation: string;
  clickSupported: boolean;
  hint?: string;
};

const withFocusViews = (model: OrganModel): OrganModel => ({
  ...model,
  views: [
    ...model.views,
    ...model.structures.map((structure) => ({
      name: "Focus:" + structure.id,
      direction: [0, 0, 1] as const,
      structureIds: [structure.id],
    })),
  ],
});

const MODELS: Record<Question["model"], OrganModel> = {
  intestines: withFocusViews(intestinesModel),
  vessels: withFocusViews({ ...vesselsModel, defaultView: "Abdomen and pelvis" }),
  lungs: withFocusViews(lungsModel),
};

const QUESTIONS: Question[] = [
  {
    id: "d-jejunum", track: "digestive", section: "Jejunum and ileum", model: "intestines",
    targetId: "jejunum", prompt: "Identify the proximal part of the jejuno-ileum.",
    options: ["Jejunum", "Ileum", "Duodenum", "Caecum"], answer: "Jejunum",
    accepted: ["jejunum"], explanation: "The jejunum is the proximal part. It follows the duodenojejunal angle; the ileum is the distal part.", hint: "Look for the segment immediately following the duodenum.", clickSupported: true,
  },
  {
    id: "d-ileum", track: "digestive", section: "Jejunum and ileum", model: "intestines",
    targetId: "ileum", prompt: "Identify the distal part of the jejuno-ileum.",
    options: ["Jejunum", "Ileum", "Duodenum", "Ascending colon"], answer: "Ileum",
    accepted: ["ileum"], explanation: "The ileum is the distal part of the jejuno-ileum and ends at the ileocecal junction.", hint: "Look for the segment approaching the ileocecal junction.", clickSupported: true,
  },
  {
    id: "d-mesentery-root", track: "digestive", section: "Mesentery and root", model: "intestines",
    prompt: "The root of the mesentery crosses which structure immediately after the uncinate process of the pancreas?",
    options: ["Third part of the duodenum (D3)", "Inferior vena cava", "Right ureter", "Right gonadal vessels"],
    answer: "Third part of the duodenum (D3)", accepted: ["d3", "third part of duodenum", "third part of the duodenum", "3rd part of duodenum"],
    explanation: "The sequence in Lesson 7 is: uncinate process → D3 → inferior vena cava → right ureter → right gonadal vessels.", clickSupported: false,
  },
  {
    id: "d-sma", track: "digestive", section: "Vascularisation", model: "vessels",
    targetId: "superior-mesenteric-artery", prompt: "Identify the artery that supplies the jejuno-ileum through its intestinal branches.",
    options: ["Superior mesenteric artery", "Inferior mesenteric artery", "Splenic artery", "Renal artery"],
    answer: "Superior mesenteric artery", accepted: ["superior mesenteric artery", "sma"],
    explanation: "The intestinal branches of the superior mesenteric artery supply the jejuno-ileum. They pass between the two layers of the mesentery.", hint: "Think of the unpaired abdominal artery that gives the intestinal branches.", clickSupported: true,
  },
  {
    id: "d-veins", track: "digestive", section: "Vascularisation", model: "vessels",
    targetId: "splenic-mesenteric-veins", prompt: "Identify the venous group shown draining the intestine toward the portal system.",
    options: ["Splenic and mesenteric veins", "Renal veins", "Pulmonary veins", "Common iliac veins"],
    answer: "Splenic and mesenteric veins", accepted: ["splenic and mesenteric veins", "spleno-mesenteric veins"],
    explanation: "Venous drainage follows the arterial arrangement and continues toward the portal vein.", hint: "Follow the venous return from the intestine toward the portal system.", clickSupported: true,
  },
  {
    id: "d-mesentery", track: "digestive", section: "Mesentery and root", model: "intestines",
    prompt: "What is the mesentery, according to the lesson?",
    options: [
      "A double-layered peritoneal fold connecting the loops to the posterior wall",
      "A muscular band inside the intestinal wall", "A single vessel running to the ileum", "A fixed part of the duodenum"
    ],
    answer: "A double-layered peritoneal fold connecting the loops to the posterior wall",
    accepted: ["double peritoneal fold", "double layered peritoneal fold"],
    explanation: "The mesentery is a two-layer peritoneal fold. It connects the jejuno-ileal loops to the posterior abdominal wall and carries their vasculonervous pedicle.", clickSupported: false,
  },
  {
    id: "d-root-course", track: "digestive", section: "Mesentery and root", model: "intestines",
    prompt: "Which sequence matches the structures crossed by the root of the mesentery?",
    options: [
      "Uncinate process → D3 → IVC → right ureter → right gonadal vessels",
      "D3 → uncinate process → right ureter → IVC → right gonadal vessels",
      "IVC → D3 → uncinate process → right gonadal vessels → right ureter",
      "Uncinate process → IVC → D3 → right gonadal vessels → right ureter"
    ],
    answer: "Uncinate process → D3 → IVC → right ureter → right gonadal vessels",
    accepted: ["uncinate process d3 ivc right ureter right gonadal vessels"],
    explanation: "The lesson gives this order from the duodenojejunal angle toward the ileocecal junction.", clickSupported: false,
  },
  {
    id: "d-posterior-relations", track: "digestive", section: "Relations", model: "intestines",
    prompt: "Which group is listed among the posterior relations of the jejuno-ileum?",
    options: [
      "Aorta, inferior vena cava, kidneys and ureters",
      "Greater omentum and anterior abdominal wall", "Transverse colon and its meso", "Sigmoid colon and pelvic organs"
    ],
    answer: "Aorta, inferior vena cava, kidneys and ureters",
    accepted: ["aorta inferior vena cava kidneys ureters"],
    explanation: "Posteriorly, the lesson lists the posterior abdominal wall, retroperitoneal region and its organs, including the aorta, IVC, kidneys and ureters.", clickSupported: false,
  },
  {
    id: "d-vasa-recta", track: "digestive", section: "Vascularisation", model: "vessels",
    prompt: "The last arterial arcades give rise to which vessels that reach the intestinal loops?",
    options: ["Vasa recta", "Portal venules", "Gonadal arteries", "Lymphatic trunks"],
    answer: "Vasa recta", accepted: ["vasa recta", "straight vessels"],
    explanation: "The terminal arcades give rise to the vasa recta. These fine branches are not separately selectable in the stock vessels model.", clickSupported: false,
  },
  {
    id: "r-trachea", track: "respiratory", section: "Airway tree", model: "lungs",
    targetId: "FMA7394", prompt: "Identify the airway that conducts air toward the right and left main bronchi.",
    options: ["Trachea", "Right bronchial tree", "Left bronchial tree", "Right apical segment"],
    answer: "Trachea", accepted: ["trachea"],
    explanation: "The trachea is the central airway that divides into the right and left main bronchi.", hint: "This is the single midline airway before it divides.", clickSupported: true,
  },
  {
    id: "r-right-tree", track: "respiratory", section: "Airway tree", model: "lungs",
    targetId: "FMA26661", prompt: "Identify the bronchial tree entering the right lung.",
    options: ["Left bronchial tree", "Right bronchial tree", "Trachea", "Left apicoposterior segment"],
    answer: "Right bronchial tree", accepted: ["right bronchial tree"],
    explanation: "The right bronchial tree is the grouped set of available airway branches entering the right lung in this model.", hint: "Identify the branching airway entering the patient's right lung.", clickSupported: true,
  },
  {
    id: "r-left-tree", track: "respiratory", section: "Airway tree", model: "lungs",
    targetId: "FMA26662", prompt: "Identify the bronchial tree entering the left lung.",
    options: ["Right bronchial tree", "Left bronchial tree", "Trachea", "Right lateral segment"],
    answer: "Left bronchial tree", accepted: ["left bronchial tree"],
    explanation: "The left bronchial tree is the grouped set of available airway branches entering the left lung in this model.", hint: "Identify the branching airway entering the patient's left lung.", clickSupported: true,
  },
  {
    id: "r-apical", track: "respiratory", section: "Bronchopulmonary segments", model: "lungs",
    targetId: "FMA7338", prompt: "Identify the apical segment of the right upper lobe.",
    options: ["Right apical segment", "Right posterior segment", "Right anterior segment", "Right superior segment"],
    answer: "Right apical segment", accepted: ["right apical segment"],
    explanation: "This is the right apical segment, listed in the model under the right upper lobe.", hint: "Look at the most superior segment of the right upper lobe.", clickSupported: true,
  },
];

const TRACK_QUESTIONS: Record<Track, Question[]> = {
  digestive: QUESTIONS.filter((q) => q.track === "digestive"),
  respiratory: QUESTIONS.filter((q) => q.track === "respiratory"),
};

const TRACK_META: Record<Track, { title: string; subtitle: string; color: string; model: string }> = {
  digestive: { title: "Jejunum, ileum & mesentery", subtitle: "Digestive anatomy · Lesson 7", color: "#e99b43", model: "intestines" },
  respiratory: { title: "Lungs & bronchial tree", subtitle: "Respiratory anatomy · model test", color: "#5c91d0", model: "lungs" },
};

const MODEL_TITLES: Record<Question["model"], string> = {
  intestines: "Jejunum · ileum · intestine",
  vessels: "Mesenteric vessels",
  lungs: "Respiratory system",
};

function normalizeAnswer(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}
function formatTime(value: number) {
  const minutes = Math.floor(value / 60).toString().padStart(2, "0");
  const seconds = (value % 60).toString().padStart(2, "0");
  return minutes + ":" + seconds;
}

function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [track, setTrack] = useState<Track>("digestive");
  const [mode, setMode] = useState<QuizMode>("choose");
  const [depth, setDepth] = useState<DepthTab>("Quick map");
  const [questionIndex, setQuestionIndex] = useState<Record<Track, number>>({ digestive: 0, respiratory: 0 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedOption, setSelectedOption] = useState("");
  const [typedAnswer, setTypedAnswer] = useState("");
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(null);
  const [search, setSearch] = useState("");
  const [sessionScore, setSessionScore] = useState(0);
  const [sessionStreak, setSessionStreak] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [xp, setXp] = useState(() => {
    try { return Number(window.localStorage.getItem("bams-anatomy-xp") || 0); } catch { return 0; }
  });
  const [elapsed, setElapsed] = useState(0);
  const [currentView, setCurrentView] = useState<string | null>(null);
  const [activeNav, setActiveNav] = useState("Home");
  const [hintOpen, setHintOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => {
    try { return window.localStorage.getItem("bams-anatomy-sound") !== "off"; } catch { return true; }
  });
  const viewerRef = useRef<OrganViewerHandle>(null);
  const autoAdvanceRef = useRef<number | null>(null);
  const feedbackRef = useRef<"correct" | "incorrect" | null>(null);
  const viewRef = useRef<string | null>(null);

  const allQuestions = TRACK_QUESTIONS[track];
  const questions = screen === "practice" && mode !== "choose"
    ? allQuestions.filter((item) => item.targetId && item.clickSupported)
    : allQuestions;
  const index = questionIndex[track];
  const question = questions[index] || questions[0];
  const model = MODELS[question.model];
  const canClick = Boolean(question.targetId && question.clickSupported);
  const desiredView = question.targetId ? "Focus:" + question.targetId : (question.model === "vessels" ? "Abdomen and pelvis" : model.defaultView);
  const structures = model.structures;
  const isolatedVisibility = useMemo(() => {
    if (screen !== "practice" || mode !== "write" || !question.targetId) return undefined;
    return Object.fromEntries(model.structures.map((structure) => [structure.id, structure.id === question.targetId]));
  }, [screen, mode, question.targetId, model]);

  useEffect(() => {
    try { window.localStorage.setItem("bams-anatomy-sound", soundEnabled ? "on" : "off"); } catch { /* storage may be unavailable */ }
  }, [soundEnabled]);

  const playFeedbackSound = useCallback((kind: "correct" | "incorrect") => {
    if (!soundEnabled || typeof window === "undefined" || !window.AudioContext) return;
    try {
      const context = new window.AudioContext();
      const tones = kind === "correct" ? [660, 880] : [210];
      tones.forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const start = context.currentTime + index * 0.12;
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(kind === "correct" ? 0.045 : 0.025, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.13);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + 0.14);
      });
      window.setTimeout(() => { void context.close(); }, 450);
    } catch { /* audio is an optional enhancement */ }
  }, [soundEnabled]);
  const today = new Date();
  const todayLabel = today.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }).toUpperCase();
  const weekDays = useMemo(() => {
    const base = new Date();
    const mondayOffset = (base.getDay() + 6) % 7;
    const monday = new Date(base);
    monday.setDate(base.getDate() - mondayOffset);
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + i);
      return { label: date.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 1), day: date.getDate(), today: date.toDateString() === base.toDateString() };
    });
  }, []);

  useEffect(() => {
    try { window.localStorage.setItem("bams-anatomy-xp", String(xp)); } catch { /* storage may be unavailable */ }
  }, [xp]);

  useEffect(() => {
    if (screen !== "practice") return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [screen]);

  useEffect(() => () => {
    if (autoAdvanceRef.current !== null) window.clearTimeout(autoAdvanceRef.current);
  }, []);

  useEffect(() => {
    if (screen === "home" || screen === "results") return;
    feedbackRef.current = null;
    setFeedback(null);
    setSelectedOption("");
    setTypedAnswer("");
    setSelectedId(mode === "click" ? null : (question.targetId || null));
    setHintOpen(false);

    let attempts = 0;
    let timer = 0;
    const focusTarget = () => {
      if (viewRef.current === desiredView) return;
      viewerRef.current?.setView(desiredView);
      attempts += 1;
      if (attempts < 28) timer = window.setTimeout(focusTarget, 400);
    };
    timer = window.setTimeout(focusTarget, 300);
    return () => window.clearTimeout(timer);
  }, [question.id, desiredView, mode, screen]);

  useEffect(() => {
    if (screen === "practice" && mode === "click" && !canClick) setMode("choose");
  }, [screen, mode, canClick]);

  const handleViewChange = useCallback((view: string | null) => {
    viewRef.current = view;
    setCurrentView(view);
  }, []);

  const nextQuestion = useCallback(() => {
    if (index + 1 >= questions.length) {
      setScreen("results");
      setActiveNav("Home");
      return;
    }
    setQuestionIndex((value) => ({ ...value, [track]: value[track] + 1 }));
  }, [index, questions.length, track]);

  const markCorrect = useCallback(() => {
    if (feedbackRef.current === "correct") return;
    feedbackRef.current = "correct";
    setFeedback("correct");
    playFeedbackSound("correct");
    setSessionScore((value) => value + 1);
    setSessionStreak((value) => value + 1);
    setXp((value) => value + 12);
    if (autoAdvanceRef.current !== null) window.clearTimeout(autoAdvanceRef.current);
    autoAdvanceRef.current = window.setTimeout(nextQuestion, 1800);
  }, [nextQuestion, playFeedbackSound]);

  const markIncorrect = useCallback(() => {
    if (feedbackRef.current === "correct") return;
    feedbackRef.current = "incorrect";
    setFeedback("incorrect");
    playFeedbackSound("incorrect");
    setSessionStreak(0);
    setMistakes((value) => value + 1);
  }, [playFeedbackSound]);

  const checkAnswer = useCallback((raw: string) => {
    if (!raw.trim()) return;
    const acceptable = [question.answer, ...(question.accepted || [])].map(normalizeAnswer);
    if (acceptable.includes(normalizeAnswer(raw))) markCorrect();
    else markIncorrect();
  }, [markCorrect, markIncorrect, question]);

  const onModelSelection = useCallback((id: string) => {
    setSelectedId(id);
    if (screen === "practice" && mode === "click" && canClick && feedbackRef.current !== "correct") {
      if (id === question.targetId) markCorrect();
      else markIncorrect();
    }
  }, [screen, mode, canClick, question.targetId, markCorrect, markIncorrect]);

  const startPractice = useCallback((selectedTrack: Track, selectedMode: QuizMode = "choose") => {
    if (autoAdvanceRef.current !== null) window.clearTimeout(autoAdvanceRef.current);
    setTrack(selectedTrack);
    setMode(selectedMode === "click" && !TRACK_QUESTIONS[selectedTrack][0].clickSupported ? "choose" : selectedMode);
    setQuestionIndex((value) => ({ ...value, [selectedTrack]: 0 }));
    setSessionScore(0);
    setSessionStreak(0);
    setMistakes(0);
    setElapsed(0);
    feedbackRef.current = null;
    setFeedback(null);
    setSelectedOption("");
    setTypedAnswer("");
    setSelectedId(null);
    setHintOpen(false);
    setScreen("practice");
    setActiveNav("Practice");
    viewRef.current = null;
    setCurrentView(null);
  }, []);

  const skipQuestion = () => {
    if (autoAdvanceRef.current !== null) window.clearTimeout(autoAdvanceRef.current);
    feedbackRef.current = null;
    nextQuestion();
  };

  const focusStructure = (id: string) => {
    setSelectedId(id);
    viewerRef.current?.setView("Focus:" + id);
  };

  const filteredStructures = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return structures.filter((item) => !needle || (item.label + " " + item.group).toLowerCase().includes(needle));
  }, [search, structures]);

  const groupedStructures = useMemo(() => filteredStructures.reduce<Record<string, typeof structures[number][]>>((acc, item) => {
    (acc[item.group] ||= []).push(item);
    return acc;
  }, {}), [filteredStructures]);

  const renderViewer = (practice = false) => (
    <OrganViewer
      key={question.model}
      ref={viewerRef}
      model={model}
      defaultView={desiredView}
      selectedId={selectedId}
      onSelectionChange={onModelSelection}
      onViewChange={handleViewChange}
      visibility={isolatedVisibility}
      controls={false}
      attribution={true}
      label={MODEL_TITLES[question.model]}
      className={practice ? "organ-viewer practice-organ-viewer" : "organ-viewer"}
    />
  );

  const startExplore = (selectedTrack: Track) => {
    setTrack(selectedTrack);
    setQuestionIndex((value) => ({ ...value, [selectedTrack]: 0 }));
    setScreen("explore");
    setActiveNav("Explore");
    setDepth("Quick map");
    setSelectedId(null);
    setSearch("");
    viewRef.current = null;
  };

  const homeScreen = (
    <div className="dashboard">
      <div className="welcome-row">
        <div><div className="eyebrow">{"YOUR ANATOMY SPACE · " + todayLabel}</div><h1>Make anatomy <em>click.</em></h1><p>Learn a structure. Understand its place. Remember it when it matters.</p></div>
        <div className="welcome-stats"><div className="stat-pill"><Flame size={16} /><strong>{sessionStreak}</strong><span>run streak</span></div><div className="stat-pill"><Zap size={16} /><strong>{xp}</strong><span>XP earned</span></div></div>
      </div>

      <section className="daily-hero">
        <div className="daily-copy"><div className="daily-tag"><Sparkles size={14} /> TODAY'S ANATOMY MISSION</div><h2>Ten minutes. One stronger memory.</h2><p>A short focused session beats another passive reread. Pick up where your anatomy curiosity takes you.</p><button className="button-primary" onClick={() => startPractice("digestive", "choose")}>Start today's challenge <ArrowRight size={16} /></button><div className="daily-caption"><span className="daily-dot" /> Digestive anatomy · 9 questions · lesson 7</div></div>
        <div className="daily-art" aria-hidden="true"><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-core"><Brain size={54} /></div><div className="art-chip chip-one"><Target size={17} /> Identify</div><div className="art-chip chip-two"><Zap size={17} /> +12 XP</div><div className="art-chip chip-three"><Star size={17} /> Keep your streak</div></div>
      </section>

      <div className="dashboard-grid">
        <div className="dashboard-main">
          <div className="section-heading"><div><span className="eyebrow">PICK UP YOUR LEARNING</span><h2>Continue exploring</h2></div><button className="text-button" onClick={() => startExplore(track)}>Open explorer <ArrowRight size={14} /></button></div>
          <div className="track-cards">
            <article className="track-card digestive-card"><div className="track-card-top"><span className="track-badge digest-badge"><Activity size={14} /> DIGESTIVE</span><span className="track-index">01</span></div><h3>Jejunum, ileum & mesentery</h3><p>Lesson 7 · Loops, mesentery root, relations and vascularisation.</p><div className="track-card-footer"><span>9 learning prompts</span><button onClick={() => startExplore("digestive")}>Explore <ArrowRight size={14} /></button></div></article>
            <article className="track-card respiratory-card"><div className="track-card-top"><span className="track-badge resp-badge"><Activity size={14} /> RESPIRATORY</span><span className="track-index">02</span></div><h3>Lungs & bronchial tree</h3><p>Model test · Trachea, bronchial trees and selected segments.</p><div className="track-card-footer"><span>4 learning prompts</span><button onClick={() => startExplore("respiratory")}>Explore <ArrowRight size={14} /></button></div></article>
          </div>

          <div className="section-heading progress-heading"><div><span className="eyebrow">YOUR MOMENTUM</span><h2>Small steps add up</h2></div></div>
          <div className="progress-panel">
            <div className="progress-main"><div className="progress-icon"><Trophy size={19} /></div><div><strong>{xp} XP</strong><span>Learning points collected on this device</span></div><div className="progress-level"><span>LEVEL 01</span><strong>Curious learner</strong></div></div>
            <div className="system-progress"><div className="system-progress-row"><span><i className="progress-dot digest-dot" /> Digestive anatomy</span><span>Lesson 7 practice set</span></div><div className="progress-track"><span style={{ width: Math.min(100, (questionIndex.digestive / TRACK_QUESTIONS.digestive.length) * 100) + "%" }} /></div><div className="system-progress-row second"><span><i className="progress-dot resp-dot" /> Respiratory anatomy</span><span>Model test</span></div><div className="progress-track blue-track"><span style={{ width: Math.min(100, (questionIndex.respiratory / TRACK_QUESTIONS.respiratory.length) * 100) + "%" }} /></div></div>
          </div>
        </div>

        <aside className="dashboard-side">
          <div className="side-card streak-card"><div className="side-card-title"><span><Flame size={17} /> Your rhythm</span><span className="streak-value">{sessionStreak} <small>streak</small></span></div><p>Show up for a little anatomy every day.</p><div className="week-row">{weekDays.map((day, i) => <div key={day.label + i} className={day.today ? "week-day today" : "week-day"}><span>{day.label}</span><b>{day.day}</b></div>)}</div></div>
          <div className="side-card collection-card"><div className="side-card-title"><span><Award size={17} /> Your anatomy collection</span><span className="muted-count">{(xp >= 12 ? 1 : 0) + (xp >= 36 ? 1 : 0)} / 2 unlocked</span></div><div className="collection-row"><div className={xp >= 12 ? "reward-token unlocked-token" : "reward-token"}><Star size={17} /></div><div><strong>First identification</strong><small>Earned after your first correct structure.</small></div><span className="lock-mark">{xp >= 12 ? "UNLOCKED" : "LOCKED"}</span></div><div className="collection-row"><div className={xp >= 36 ? "reward-token blue-token unlocked-token" : "reward-token blue-token"}><Layers3 size={17} /></div><div><strong>Three in a row</strong><small>Collect 36 XP from correct answers.</small></div><span className="lock-mark">{xp >= 36 ? "UNLOCKED" : "LOCKED"}</span></div></div>
          <div className="side-card quick-start"><div className="side-card-title"><span><Play size={16} /> Jump into a challenge</span></div><button onClick={() => startPractice("respiratory", "click")}><span className="quick-start-icon"><Focus size={16} /></span><span><strong>Find it in 3D</strong><small>Practice with the respiratory model</small></span><ChevronRight size={16} /></button><button onClick={() => startPractice("digestive", "write")}><span className="quick-start-icon amber-icon"><BookOpen size={16} /></span><span><strong>Name it from memory</strong><small>Test your digestive anatomy</small></span><ChevronRight size={16} /></button></div>
        </aside>
      </div>
    </div>
  );

  const exploreScreen = (
    <div className="explore-layout">
      <aside className="anatomy-sidebar">
        <div className="sidebar-top"><div><span className="eyebrow">ANATOMY LIBRARY</span><h2>Explore</h2></div><button className="icon-button" aria-label="Menu"><Menu size={17} /></button></div>
        <label className="search-field"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a structure" /><kbd>/</kbd></label>
        <div className="sidebar-section-label">AVAILABLE STUDY UNITS <span>02</span></div>
        <button className={track === "digestive" ? "unit-nav active" : "unit-nav"} onClick={() => startExplore("digestive")}><span className="unit-colour digest-unit" /><span><strong>Digestive</strong><small>Lesson 7 · Small intestine</small></span><ChevronRight size={15} /></button>
        <button className={track === "respiratory" ? "unit-nav active" : "unit-nav"} onClick={() => startExplore("respiratory")}><span className="unit-colour resp-unit" /><span><strong>Respiratory</strong><small>Airway tree · Model test</small></span><ChevronRight size={15} /></button>
        <div className="sidebar-section-label structure-title">{track === "digestive" ? "MODEL STRUCTURES" : "RESPIRATORY STRUCTURES"} <span>{structures.length}</span></div>
        <div className="structure-tree">
          {Object.entries(groupedStructures).map(([group, items]) => <div className="tree-group" key={group}><div className="tree-group-title"><ChevronDown size={13} />{group}<small>{items.length}</small></div>{items.map((item) => <button className={selectedId === item.id ? "tree-item selected" : "tree-item"} key={item.id} onClick={() => focusStructure(item.id)}><i style={{ background: item.color }} />{item.label}{selectedId === item.id && <span className="selected-dot" />}</button>)}</div>)}
          {filteredStructures.length === 0 && <div className="empty-search">No matching structures.</div>}
        </div>
        <div className="sidebar-bottom"><div className="sidebar-progress-label"><span>LEARNING PROGRESS</span><strong>{index}/{questions.length}</strong></div><div className="progress-track"><span style={{ width: ((index / questions.length) * 100) + "%" }} /></div><small>Keep exploring. Your next discovery is one click away.</small></div>
      </aside>

      <main className="explore-main">
        <div className="page-heading"><div><div className="breadcrumb"><span>Explore</span><ChevronRight size={13} /><b>{TRACK_META[track].subtitle}</b></div><h1>{TRACK_META[track].title}</h1><p>Rotate the model, select a structure, and connect what you see with what you learn.</p></div><button className="button-primary compact" onClick={() => startPractice(track, "choose")}><Play size={15} /> Start practice</button></div>

        <section className="model-card">
          <div className="model-card-head"><div className="model-title"><span className="model-live-dot" /><div><strong>Interactive 3D anatomy</strong><small>{MODEL_TITLES[question.model]}</small></div></div><div className="model-tools"><button onClick={() => viewerRef.current?.reset()} title="Reset camera"><RotateCcw size={15} /></button><span className="view-indicator">{currentView?.startsWith("Focus:") ? "Focused view" : "Explore view"}</span></div></div>
          <div className="viewer-wrap"><div className="viewer-grid" />{renderViewer()}<div className="viewer-corner-note"><Layers3 size={14} /> Selectable structures · model attribution available</div></div>
          <div className="model-footer"><span><i className="legend-blue" /> Select a structure from the model or the anatomy tree.</span><button onClick={() => viewerRef.current?.reset()}>Reset view <RotateCcw size={13} /></button></div>
        </section>

        <section className="lesson-companion">
          <div className="companion-heading"><div><span className="eyebrow">LEARN WHAT YOU'RE LOOKING AT</span><h2>Lesson companion</h2></div><div className="companion-source">Based on your course lesson</div></div>
          <div className="companion-tabs">{(["Quick map", "Relations", "Vessels"] as DepthTab[]).map((tab) => <button key={tab} onClick={() => setDepth(tab)} className={depth === tab ? "active" : ""}>{tab}</button>)}</div>
          {track === "digestive" ? (
            <div className="companion-content">
              {depth === "Quick map" && <><div className="companion-lead"><span className="companion-number">01</span><div><strong>Jejuno-ileum</strong><p>The second part of the small intestine. The jejunum is proximal and the ileum is distal; there is no clear anatomical border between them.</p></div></div><div className="fact-row"><div><small>EXTENT</small><strong>DJ angle → Ileocecal valve</strong></div><div><small>LENGTH</small><strong>5–6 m</strong></div><div><small>POSITION</small><strong>Inframesocolic compartment</strong></div></div><div className="mini-flow"><span>Duodenojejunal angle</span><ArrowRight size={15} /><b>Jejuno-ileum</b><ArrowRight size={15} /><span>Ileocecal junction</span></div></>}
              {depth === "Relations" && <><div className="relations-grid"><div><span className="relation-tag anterior">ANTERIOR</span><strong>Greater omentum</strong><small>Anterior abdominal wall</small></div><div><span className="relation-tag posterior">POSTERIOR</span><strong>Aorta · IVC · kidneys</strong><small>Ureters and retroperitoneal region</small></div><div><span className="relation-tag superior">SUPERIOR</span><strong>Transverse colon</strong><small>And its mesocolon</small></div><div><span className="relation-tag inferior">INFERIOR</span><strong>Sigmoid colon</strong><small>And pelvic organs</small></div><div><span className="relation-tag right">RIGHT</span><strong>Ascending colon</strong><small>And caecum</small></div><div><span className="relation-tag left">LEFT</span><strong>Descending colon</strong><small>Left abdominal side</small></div></div><div className="note-callout"><Sparkles size={15} /><span>Use the directions as reference points. They describe the position of the jejuno-ileum as a whole, not individual loop-by-loop contacts.</span></div></>}
              {depth === "Vessels" && <><div className="vessel-flow"><div><span>01</span><strong>Superior mesenteric artery</strong><small>Main arterial supply</small></div><ArrowRight size={15} /><div><span>02</span><strong>Intestinal branches</strong><small>Run within the mesentery</small></div><ArrowRight size={15} /><div><span>03</span><strong>Arterial arcades</strong><small>Successive arcade orders</small></div><ArrowRight size={15} /><div><span>04</span><strong>Vasa recta</strong><small>Terminal vessels reaching the loops</small></div></div><p className="companion-footnote">Venous drainage follows the arterial pattern toward the portal vein. The fine arcades and vasa recta are course concepts and are not all individually selectable in this stock model.</p></>}
            </div>
          ) : (
            <div className="companion-content respiratory-notes"><div className="companion-lead"><span className="companion-number blue-number">01</span><div><strong>Airway tree</strong><p>The current test model exposes the trachea, right bronchial tree, left bronchial tree and selected bronchopulmonary segments as separate selectable structures.</p></div></div><div className="fact-row"><div><small>MAIN AIRWAY</small><strong>Trachea</strong></div><div><small>DIVISION</small><strong>Right + left bronchial trees</strong></div><div><small>FOCUS</small><strong>Selected segments</strong></div></div><div className="note-callout"><Sparkles size={15} /><span>This is a model demonstration, not a complete respiratory course. We will expand the content against the official lessons.</span></div></div>
          )}
        </section>
      </main>

      <aside className="learning-rail">
        <div className="rail-title"><div><span className="eyebrow">YOUR LEARNING TOOLS</span><h2>Build recall</h2></div><span className="rail-counter">{index + 1}/{questions.length}</span></div>
        <div className="rail-unit"><span className={track === "digestive" ? "unit-colour digest-unit" : "unit-colour resp-unit"} /><div><strong>{TRACK_META[track].title}</strong><small>{TRACK_META[track].subtitle}</small></div></div>
        <div className="rail-mode-list">
          <button onClick={() => startPractice(track, "choose")}><span className="mode-icon amber-mode"><Target size={17} /></span><span><strong>Choose the answer</strong><small>Recognise the structure from a question.</small></span><ChevronRight size={15} /></button>
          <button onClick={() => startPractice(track, "click")}><span className="mode-icon blue-mode"><Focus size={17} /></span><span><strong>Find it in 3D</strong><small>Identify the named part on the model.</small></span><ChevronRight size={15} /></button>
          <button onClick={() => startPractice(track, "write")}><span className="mode-icon violet-mode"><BookOpen size={17} /></span><span><strong>Name it from memory</strong><small>Type the anatomical name yourself.</small></span><ChevronRight size={15} /></button>
        </div>
        <div className="rail-divider" />
        <div className="rail-section-title">THIS UNIT</div>
        <div className="rail-facts"><div><span>Questions</span><strong>{questions.length}</strong></div><div><span>Sections</span><strong>{new Set(questions.map((q) => q.section)).size}</strong></div><div><span>3D models</span><strong>{track === "digestive" ? "2" : "1"}</strong></div></div>
        <div className="rail-challenge"><div className="challenge-sticker"><Flame size={19} /></div><strong>Make it stick.</strong><p>One focused round turns a familiar picture into something you can retrieve.</p><button onClick={() => startPractice(track, "choose")}>Play a round <ArrowRight size={14} /></button></div>
      </aside>
    </div>
  );

  const practiceScreen = (
    <div className="practice-screen">
      <header className="practice-header"><button className="back-button" onClick={() => { setScreen("explore"); setActiveNav("Explore"); }}><X size={18} /><span>Exit session</span></button><div className="practice-session-title"><span className={track === "digestive" ? "unit-colour digest-unit" : "unit-colour resp-unit"} /><div><strong>{TRACK_META[track].title}</strong><small>{mode === "choose" ? "Choose the answer" : mode === "click" ? "Find it in 3D" : "Name it from memory"}</small></div></div><div className="practice-metrics"><span><Flame size={15} /> {sessionStreak}</span><span><Target size={15} /> {sessionScore}/{questions.length}</span><span><Clock3 size={15} /> {formatTime(elapsed)}</span><span className="xp-chip"><Zap size={14} /> {xp} XP</span><button className="sound-toggle" onClick={() => setSoundEnabled((value) => !value)} title={soundEnabled ? "Mute feedback sounds" : "Enable feedback sounds"} aria-label={soundEnabled ? "Mute feedback sounds" : "Enable feedback sounds"}>{soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}</button></div></header>
      <div className="practice-progress"><span style={{ width: ((index + 1) / questions.length * 100) + "%" }} /></div>
      <main className="practice-main">
        <div className="practice-stage"><div className="practice-stage-halo" /><div className="practice-stage-label"><span className="live-pulse" />{question.targetId ? (mode === "write" ? "IDENTIFY THE HIGHLIGHTED STRUCTURE" : "STRUCTURE IN FOCUS") : "ANATOMICAL RELATIONSHIP"}</div>{renderViewer(true)}<div className="practice-stage-foot"><span>Drag to rotate</span><span>Scroll to zoom</span><button onClick={() => viewerRef.current?.reset()}><RotateCcw size={13} /> Reset view</button></div></div>
        <section className="challenge-tray">
          <div className="question-meta"><span>{track === "digestive" ? "DIGESTIVE ANATOMY" : "RESPIRATORY ANATOMY"}</span><span>QUESTION {index + 1} OF {questions.length}</span></div>
          <div className="question-body"><div className="question-copy"><div className="question-icon"><Target size={19} /></div><div><h1>{mode === "write" ? "Name the highlighted structure." : mode === "click" && question.targetId ? "Find the " + question.answer : question.prompt}</h1><p>{mode === "click" ? "The model shows the full anatomy. Click the requested structure." : mode === "write" ? "One structure is isolated in the 3D model. Type its anatomical name below." : "Choose the best answer. The next question appears automatically when you're correct."}</p></div></div>
            {mode === "choose" && <div className="practice-options">{question.options.map((option, i) => <button key={option} className={selectedOption === option ? "practice-option selected" : "practice-option"} onClick={() => { setSelectedOption(option); checkAnswer(option); }} disabled={feedback === "correct"}><span>{String.fromCharCode(65 + i)}</span>{option}<i>{selectedOption === option && <CheckCircle2 size={16} />}</i></button>)}</div>}
            {mode === "write" && <form className="type-answer" onSubmit={(event) => { event.preventDefault(); checkAnswer(typedAnswer); }}><input value={typedAnswer} onChange={(event) => { setTypedAnswer(event.target.value); if (feedbackRef.current !== "correct") { feedbackRef.current = null; setFeedback(null); } }} placeholder="Name this structure…" autoFocus/><button className="button-primary" type="submit" disabled={!typedAnswer.trim() || feedback === "correct"}>Check <ArrowRight size={15} /></button></form>}
            {mode === "click" && <div className="find-instruction"><Focus size={18} /><span>Click the matching structure in the model above. If your selection is wrong, you'll get another attempt.</span></div>}
          </div>
          {feedback && <div className={feedback === "correct" ? "answer-feedback correct-feedback" : "answer-feedback incorrect-feedback"}>{feedback === "correct" ? <CheckCircle2 size={18} /> : <X size={18} />}<div><strong>{feedback === "correct" ? "Exactly right!" : "Not quite — try again."}</strong><p>{feedback === "correct" ? question.explanation : "Take another look at the highlighted area and try once more."}</p></div>{feedback === "correct" && <span className="xp-earned">+12 XP</span>}</div>}
          {hintOpen && <div className="practice-hint"><CircleHelp size={15} /><span>{question.hint || "Use the highlighted structure and its anatomical position as your clue."}</span></div>}
          <div className="tray-footer"><span><Sparkles size={14} /> {feedback === "correct" ? "Moving to the next structure…" : "Correct answers move you forward automatically."}</span><div><button className="hint-button" onClick={() => setHintOpen((value) => !value)}><CircleHelp size={13} /> {hintOpen ? "Hide hint" : "Hint"}</button><button onClick={skipQuestion}>Skip <ArrowRight size={13} /></button></div></div>
        </section>
      </main>
    </div>
  );

  const resultsScreen = (
    <div className="results-screen"><div className="results-card"><div className="results-medal"><Trophy size={35} /></div><span className="eyebrow">SESSION COMPLETE</span><h1>Another layer of anatomy unlocked.</h1><p>You made it through the {TRACK_META[track].title} challenge.</p><div className="results-stats"><div><strong>{sessionScore}/{questions.length}</strong><span>Correct answers</span></div><div><strong>{formatTime(elapsed)}</strong><span>Time spent</span></div><div><strong>+{sessionScore * 12} XP</strong><span>Points earned</span></div></div><div className="results-note">{sessionScore === questions.length ? "Perfect run. Your recall is getting sharper." : "Good work. Review the missed concepts, then take another round."}</div><div className="results-actions"><button className="button-primary" onClick={() => startPractice(track, mode)}><RotateCcw size={15} /> Play again</button><button className="button-secondary" onClick={() => { setScreen("explore"); setActiveNav("Explore"); }}>Return to anatomy <ArrowRight size={15} /></button></div></div></div>
  );

  if (screen === "practice") return practiceScreen;
  if (screen === "results") return resultsScreen;

  return (
    <div className="app-shell">
      <header className="topbar"><div className="brand-block"><div className="brand-mark">B</div><span className="brand-name">BAMS</span><span className="brand-divider" /><span className="product-name">Anatomy Lab</span><span className="prototype-pill">Learning studio</span></div><div className="top-actions"><span className="top-status"><span className="status-dot" /> Your anatomy workspace</span><span className="top-divider" /><div className="avatar">S</div></div></header>
      <div className="app-body">
        <aside className="app-navigation"><div className="nav-top-label">STUDY SPACE</div><button className={screen === "home" ? "nav-item active" : "nav-item"} onClick={() => { setScreen("home"); setActiveNav("Home"); }}><Home size={17} />Home</button><button className="nav-item" onClick={() => startPractice("digestive", "choose")}><CalendarDays size={17} />Daily challenge<span className="new-pill">NEW</span></button><button className="nav-item" onClick={() => startPractice("respiratory", "click")}><Target size={17} />Games</button><button className="nav-item" onClick={() => startPractice("digestive", "write")}><Trophy size={17} />Challenges</button><div className="nav-divider" /><div className="nav-top-label">ANATOMY</div><button className={screen === "explore" && track === "digestive" ? "nav-item active" : "nav-item"} onClick={() => startExplore("digestive")}><Activity size={17} />Digestive</button><button className={screen === "explore" && track === "respiratory" ? "nav-item active" : "nav-item"} onClick={() => startExplore("respiratory")}><Brain size={17} />Respiratory</button><div className="nav-bottom"><div className="nav-bottom-icon"><Sparkles size={16} /></div><strong>Curiosity is a skill.</strong><p>Build it one structure at a time.</p></div></aside>
        {screen === "home" ? homeScreen : exploreScreen}
      </div>
    </div>
  );
}

export default App;
