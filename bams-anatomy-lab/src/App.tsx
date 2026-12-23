import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Focus,
  Layers3,
  Menu,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { OrganViewer, type OrganModel, type OrganViewerHandle } from "@/components/organ-viewer";
import { intestinesModel } from "@/components/intestines";
import { lungsModel } from "@/components/lungs";
import { vesselsModel } from "@/components/vessels";

type Track = "digestive" | "respiratory";
type ModelKey = "intestines" | "vessels" | "lungs";
type QuizMode = "choose" | "click" | "write";
type DepthTab = "Basics" | "Detailed" | "Advanced";

type Question = {
  id: string;
  track: Track;
  section: string;
  model: ModelKey;
  targetId?: string;
  prompt: string;
  options: string[];
  answer: string;
  accepted?: string[];
  explanation: string;
  clickSupported: boolean;
};

const withFocusViews = (model: OrganModel): OrganModel => ({
  ...model,
  views: [
    ...model.views,
    ...model.structures.map((structure) => ({
      name: `Focus:${structure.id}`,
      direction: [0, 0, 1] as const,
      structureIds: [structure.id],
    })),
  ],
});

const MODELS: Record<ModelKey, OrganModel> = {
  intestines: withFocusViews(intestinesModel),
  vessels: withFocusViews({ ...vesselsModel, defaultView: "Abdomen and pelvis" }),
  lungs: withFocusViews(lungsModel),
};

const QUESTIONS: Question[] = [
  {
    id: "d-jejunum",
    track: "digestive",
    section: "Jejunum and ileum",
    model: "intestines",
    targetId: "jejunum",
    prompt: "Identify the proximal part of the jejuno-ileum.",
    options: ["Jejunum", "Ileum", "Duodenum", "Caecum"],
    answer: "Jejunum",
    accepted: ["jejunum"],
    explanation: "The jejunum is the proximal part. It follows the duodenojejunal angle; the ileum is the distal part.",
    clickSupported: true,
  },
  {
    id: "d-ileum",
    track: "digestive",
    section: "Jejunum and ileum",
    model: "intestines",
    targetId: "ileum",
    prompt: "Identify the distal part of the jejuno-ileum.",
    options: ["Jejunum", "Ileum", "Duodenum", "Ascending colon"],
    answer: "Ileum",
    accepted: ["ileum"],
    explanation: "The ileum is the distal part of the jejuno-ileum and ends at the ileocecal junction.",
    clickSupported: true,
  },
  {
    id: "d-mesentery-root",
    track: "digestive",
    section: "Mesentery and root",
    model: "intestines",
    prompt: "The root of the mesentery crosses which structure immediately after the uncinate process of the pancreas?",
    options: ["Third part of the duodenum (D3)", "Inferior vena cava", "Right ureter", "Right gonadal vessels"],
    answer: "Third part of the duodenum (D3)",
    accepted: ["d3", "third part of duodenum", "third part of the duodenum", "3rd part of duodenum"],
    explanation: "According to your Lesson 7 source, the sequence is: uncinate process → D3 → inferior vena cava → right ureter → right gonadal vessels.",
    clickSupported: false,
  },
  {
    id: "d-sma",
    track: "digestive",
    section: "Vascularisation",
    model: "vessels",
    targetId: "superior-mesenteric-artery",
    prompt: "Identify the artery that supplies the jejuno-ileum through its intestinal branches.",
    options: ["Superior mesenteric artery", "Inferior mesenteric artery", "Splenic artery", "Renal artery"],
    answer: "Superior mesenteric artery",
    accepted: ["superior mesenteric artery", "sma"],
    explanation: "The intestinal branches of the superior mesenteric artery supply the jejuno-ileum. They pass between the two layers of the mesentery.",
    clickSupported: true,
  },
  {
    id: "d-veins",
    track: "digestive",
    section: "Vascularisation",
    model: "vessels",
    targetId: "splenic-mesenteric-veins",
    prompt: "Identify the venous group shown draining the intestine toward the portal system.",
    options: ["Splenic and mesenteric veins", "Renal veins", "Pulmonary veins", "Common iliac veins"],
    answer: "Splenic and mesenteric veins",
    accepted: ["splenic and mesenteric veins", "spleno-mesenteric veins"],
    explanation: "Your lesson describes the venous drainage as following the arterial pattern, with the mesenteric venous trunk joining the spleno-mesenteric pathway toward the portal vein.",
    clickSupported: true,
  },
  {
    id: "d-mesentery",
    track: "digestive",
    section: "Mesentery and root",
    model: "intestines",
    prompt: "What is the mesentery, according to the lesson?",
    options: ["A double-layered peritoneal fold connecting the loops to the posterior wall", "A muscular band inside the intestinal wall", "A single vessel running to the ileum", "A fixed part of the duodenum"],
    answer: "A double-layered peritoneal fold connecting the loops to the posterior wall",
    accepted: ["double peritoneal fold", "double layered peritoneal fold", "a double-layered peritoneal fold connecting the loops to the posterior wall"],
    explanation: "The mesentery is a two-layer peritoneal fold. It connects the jejuno-ileal loops to the posterior abdominal wall and carries their vasculonervous pedicle.",
    clickSupported: false,
  },
  {
    id: "d-root-course",
    track: "digestive",
    section: "Mesentery and root",
    model: "intestines",
    prompt: "Which sequence matches the structures crossed by the root of the mesentery?",
    options: [
      "Uncinate process → D3 → IVC → right ureter → right gonadal vessels",
      "D3 → uncinate process → right ureter → IVC → right gonadal vessels",
      "IVC → D3 → uncinate process → right gonadal vessels → right ureter",
      "Uncinate process → IVC → D3 → right gonadal vessels → right ureter",
    ],
    answer: "Uncinate process → D3 → IVC → right ureter → right gonadal vessels",
    accepted: ["uncinate process d3 ivc right ureter right gonadal vessels"],
    explanation: "The lesson gives this order from the duodenojejunal angle toward the ileocecal junction. Learn it as one continuous crossing sequence.",
    clickSupported: false,
  },
  {
    id: "d-posterior-relations",
    track: "digestive",
    section: "Relations",
    model: "intestines",
    prompt: "Which group is listed among the posterior relations of the jejuno-ileum?",
    options: ["Aorta, inferior vena cava, kidneys and ureters", "Greater omentum and anterior abdominal wall", "Transverse colon and its meso", "Sigmoid colon and pelvic organs"],
    answer: "Aorta, inferior vena cava, kidneys and ureters",
    accepted: ["aorta inferior vena cava kidneys ureters"],
    explanation: "Posteriorly, the lesson lists the posterior abdominal wall, retroperitoneal region and its organs, including the aorta, IVC, kidneys and ureters.",
    clickSupported: false,
  },
  {
    id: "d-vasa-recta",
    track: "digestive",
    section: "Vascularisation",
    model: "vessels",
    prompt: "The last arterial arcades give rise to which vessels that reach the intestinal loops?",
    options: ["Vasa recta", "Portal venules", "Gonadal arteries", "Lymphatic trunks"],
    answer: "Vasa recta",
    accepted: ["vasa recta", "straight vessels"],
    explanation: "The lesson describes successive arterial arcades; the last arcades give rise to the vasa recta, which distribute to the intestinal loops. This fine branching is not separately selectable in the stock vessels model.",
    clickSupported: false,
  },
  {
    id: "r-trachea",
    track: "respiratory",
    section: "Airway tree",
    model: "lungs",
    targetId: "FMA7394",
    prompt: "Identify the airway that conducts air toward the right and left main bronchi.",
    options: ["Trachea", "Right bronchial tree", "Left bronchial tree", "Right apical segment"],
    answer: "Trachea",
    accepted: ["trachea"],
    explanation: "The trachea is the central airway that divides into the right and left main bronchi.",
    clickSupported: true,
  },
  {
    id: "r-right-tree",
    track: "respiratory",
    section: "Airway tree",
    model: "lungs",
    targetId: "FMA26661",
    prompt: "Identify the bronchial tree entering the right lung.",
    options: ["Left bronchial tree", "Right bronchial tree", "Trachea", "Left apicoposterior segment"],
    answer: "Right bronchial tree",
    accepted: ["right bronchial tree"],
    explanation: "The right bronchial tree is the grouped set of available airway branches entering the right lung in this model.",
    clickSupported: true,
  },
  {
    id: "r-left-tree",
    track: "respiratory",
    section: "Airway tree",
    model: "lungs",
    targetId: "FMA26662",
    prompt: "Identify the bronchial tree entering the left lung.",
    options: ["Right bronchial tree", "Left bronchial tree", "Trachea", "Right lateral segment"],
    answer: "Left bronchial tree",
    accepted: ["left bronchial tree"],
    explanation: "The left bronchial tree is the grouped set of available airway branches entering the left lung in this model.",
    clickSupported: true,
  },
  {
    id: "r-apical",
    track: "respiratory",
    section: "Bronchopulmonary segments",
    model: "lungs",
    targetId: "FMA7338",
    prompt: "Identify the apical segment of the right upper lobe.",
    options: ["Right apical segment", "Right posterior segment", "Right anterior segment", "Right superior segment"],
    answer: "Right apical segment",
    accepted: ["right apical segment"],
    explanation: "This is the right apical segment, listed in the model under the right upper lobe.",
    clickSupported: true,
  },
];

const TRACK_QUESTIONS: Record<Track, Question[]> = {
  digestive: QUESTIONS.filter((question) => question.track === "digestive"),
  respiratory: QUESTIONS.filter((question) => question.track === "respiratory"),
};

const MODEL_TITLES: Record<ModelKey, string> = {
  intestines: "Jejunum · ileum · intestine",
  vessels: "Mesenteric vessels",
  lungs: "Respiratory system",
};

function normalizeAnswer(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function App() {
  const [track, setTrack] = useState<Track>("digestive");
  const [mode, setMode] = useState<QuizMode>("choose");
  const [depth, setDepth] = useState<DepthTab>("Basics");
  const [questionIndexes, setQuestionIndexes] = useState<Record<Track, number>>({ digestive: 0, respiratory: 0 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedOption, setSelectedOption] = useState("");
  const [typedAnswer, setTypedAnswer] = useState("");
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(null);
  const [search, setSearch] = useState("");
  const [showStructureList, setShowStructureList] = useState(true);
  const viewerRef = useRef<OrganViewerHandle>(null);
  const viewerStageRef = useRef<HTMLDivElement>(null);

  const questions = TRACK_QUESTIONS[track];
  const questionIndex = questionIndexes[track];
  const question = questions[questionIndex] ?? questions[0];
  const model = MODELS[question.model];
  const structures = model.structures;
  const clickModeUnavailable = !question.clickSupported || !question.targetId;

  useEffect(() => {
    if (mode === "click" && clickModeUnavailable) setMode("choose");
  }, [mode, clickModeUnavailable]);

  useEffect(() => {
    setSelectedOption("");
    setTypedAnswer("");
    setFeedback(null);
    setSelectedId(null);
    const nextView = question.targetId ? `Focus:${question.targetId}` : question.model === "vessels" ? "Abdomen and pelvis" : model.defaultView;
    // OrganViewer exposes its camera handle once the GLB has loaded and the
    // WebGL engine exists. Wait for its canvas before requesting a focus view.
    const stage = viewerStageRef.current;
    let timeout = 0;
    let observer: MutationObserver | undefined;
    const applyView = () => {
      if (!stage?.querySelector("canvas")) return false;
      timeout = window.setTimeout(() => viewerRef.current?.setView(nextView), 90);
      return true;
    };
    if (!applyView() && stage) {
      observer = new MutationObserver(() => {
        if (applyView()) observer?.disconnect();
      });
      observer.observe(stage, { childList: true, subtree: true });
    }
    return () => {
      if (timeout) window.clearTimeout(timeout);
      observer?.disconnect();
    };
  }, [question.id, question.model, question.targetId, mode, model.defaultView]);

  const focusStructure = useCallback((id: string) => {
    setSelectedId(id);
    setFeedback(null);
    viewerRef.current?.setView(`Focus:${id}`);
  }, []);

  const goToQuestion = useCallback((delta: number) => {
    setQuestionIndexes((current) => ({
      ...current,
      [track]: (current[track] + delta + questions.length) % questions.length,
    }));
  }, [questions.length, track]);

  const handleCheck = useCallback((candidate?: string) => {
    const raw = candidate ?? (mode === "choose" ? selectedOption : typedAnswer);
    if (!raw.trim()) return;
    const acceptable = [question.answer, ...(question.accepted ?? [])].map(normalizeAnswer);
    const correct = acceptable.includes(normalizeAnswer(raw));
    setFeedback(correct ? "correct" : "incorrect");
    if (correct && question.targetId) setSelectedId(question.targetId);
  }, [mode, question, selectedOption, typedAnswer]);

  const handle3DSelection = useCallback((id: string) => {
    setSelectedId(id);
    if (mode === "click" && question.clickSupported && question.targetId) {
      if (feedback !== "correct") handleCheck(id === question.targetId ? question.answer : id);
    }
  }, [feedback, handleCheck, mode, question]);

  const filteredStructures = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return structures.filter((structure) =>
      !needle || `${structure.label} ${structure.group}`.toLowerCase().includes(needle),
    );
  }, [search, structures]);

  const groupedStructures = useMemo(() => {
    return filteredStructures.reduce<Record<string, typeof structures[number][]>>((acc, structure) => {
      (acc[structure.group] ??= []).push(structure);
      return acc;
    }, {});
  }, [filteredStructures]);

  const modelName = track === "digestive" ? "Digestive · Lesson 7" : "Respiratory · Model test";
  const selectedStructure = structures.find((structure) => structure.id === selectedId);

  const renderModel = () => (
    <OrganViewer
      key={question.model}
      ref={viewerRef}
      model={model}
      defaultView={question.targetId ? `Focus:${question.targetId}` : question.model === "vessels" ? "Abdomen and pelvis" : model.defaultView}
      selectedId={selectedId}
      onSelectionChange={handle3DSelection}
      controls={false}
      attribution={true}
      label={MODEL_TITLES[question.model]}
      className="bams-organ-viewer"
    />
  );

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-block">
          <button className="icon-button mobile-menu" aria-label="Menu"><Menu size={18} /></button>
          <div className="brand-mark">B</div>
          <span className="brand-name">BAMS</span>
          <span className="brand-divider" />
          <span className="product-name">Anatomy Lab</span>
          <span className="prototype-pill">Prototype</span>
        </div>
        <div className="top-actions">
          <span className="top-status"><span className="status-dot" /> Learning mode</span>
          <span className="top-divider" />
          <button className="top-icon" title="Study guide"><BookOpen size={17} /></button>
          <button className="top-icon" title="Help"><CircleHelp size={17} /></button>
          <div className="avatar">J</div>
        </div>
      </header>

      <div className="workspace">
        <aside className="left-panel">
          <div className="left-heading">
            <div>
              <div className="eyebrow">ANATOMY EXPLORER</div>
              <h2>Explore</h2>
            </div>
            <button className="quiet-icon" aria-label="Collapse navigation"><ChevronDown size={17} /></button>
          </div>

          <label className="search-box">
            <Search size={16} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a structure" />
            <kbd>/</kbd>
          </label>

          <div className="track-switcher">
            <button className={track === "digestive" ? "track-choice active" : "track-choice"} onClick={() => { setTrack("digestive"); setMode("choose"); }}>
              <span className="track-icon digest"><Activity size={16} /></span>
              <span><strong>Digestive</strong><small>Lesson 7</small></span>
              <ChevronRight size={15} />
            </button>
            <button className={track === "respiratory" ? "track-choice active" : "track-choice"} onClick={() => { setTrack("respiratory"); setMode("choose"); }}>
              <span className="track-icon resp"><Activity size={16} /></span>
              <span><strong>Respiratory</strong><small>Model test</small></span>
              <ChevronRight size={15} />
            </button>
          </div>

          <div className="tree-heading">
            <span>{track === "digestive" ? "LESSON STRUCTURES" : "RESPIRATORY STRUCTURES"}</span>
            <span>{structures.length}</span>
          </div>
          <div className="structure-tree">
            {Object.entries(groupedStructures).map(([group, items]) => (
              <div className="tree-group" key={group}>
                <div className="tree-group-title"><ChevronDown size={14} /><span>{group}</span><small>{items.length}</small></div>
                {items.map((structure) => (
                  <button key={structure.id} className={selectedId === structure.id ? "tree-item selected" : "tree-item"} onClick={() => focusStructure(structure.id)}>
                    <span className="tree-color" style={{ background: structure.color }} />
                    <span>{structure.label}</span>
                    {selectedId === structure.id && <span className="tree-selected-dot" />}
                  </button>
                ))}
              </div>
            ))}
            {filteredStructures.length === 0 && <div className="empty-search">No matching structures.</div>}
          </div>

          <div className="left-bottom">
            <div className="mini-progress-head"><span>Question sequence</span><strong>{questionIndex + 1}/{questions.length}</strong></div>
            <div className="progress-track"><span style={{ width: `${Math.min(100, (questionIndex + 1) / questions.length * 100)}%` }} /></div>
            <div className="left-bottom-note"><Clock3 size={13} /> Your practice stays on this page.</div>
          </div>
        </aside>

        <main className="center-panel">
          <div className="stage-topline">
            <div className="crumbs"><span>Explore</span><ChevronRight size={14} /><strong>{modelName}</strong></div>
            <div className="stage-tools">
              <button className="stage-tool" onClick={() => viewerRef.current?.reset()} title="Reset view"><RotateCcw size={15} /><span>Reset</span></button>
              <button className="stage-tool" onClick={() => viewerRef.current?.zoom(0.85)} title="Zoom in"><ZoomIn size={15} /><span>Zoom in</span></button>
              <button className="stage-tool" onClick={() => viewerRef.current?.zoom(1.18)} title="Zoom out"><ZoomOut size={15} /><span>Zoom out</span></button>
            </div>
          </div>

          <div className="viewer-stage" ref={viewerStageRef}>
            <div className="viewer-grid" />
            <div className="model-caption">
              <span className="model-kicker">3D ANATOMY</span>
              <strong>{MODEL_TITLES[question.model]}</strong>
              <small>Drag to rotate · scroll to zoom · click a structure</small>
            </div>
            <div className="viewer-view-chip"><span className="green-pip" />{question.targetId ? "Target focused" : "Regional overview"}</div>
            {renderModel()}
            {mode === "click" && question.clickSupported && !feedback && (
              <div className="stage-instruction"><Target size={16} /> Click the target structure in the 3D model.</div>
            )}
            {!question.clickSupported && (
              <div className="stage-notice"><Layers3 size={15} /> This lesson concept is not a separate mesh in the supplied model.</div>
            )}
            {selectedStructure && mode !== "click" && (
              <div className="selected-float"><span className="tree-color" style={{ background: selectedStructure.color }} />{selectedStructure.label}<button onClick={() => setSelectedId(null)} aria-label="Clear selection"><X size={13} /></button></div>
            )}
          </div>

          <div className="stage-footer">
            <div className="stage-footer-left"><span className="legend-dot" /><span>Selectable structures</span><span className="footer-separator" /><span>Model credit and licence are available in the viewer.</span></div>
            <button className="subtle-link" onClick={() => setShowStructureList((value) => !value)}>{showStructureList ? "Hide" : "Show"} structure list <ChevronDown size={14} /></button>
          </div>
          {showStructureList && (
            <div className="quick-parts">
              <div className="quick-parts-title">{question.model === "vessels" ? "Mesenteric vascular structures" : question.model === "lungs" ? "Airway and lung structures" : "Small intestine"}</div>
              <div className="quick-part-list">
                {structures.slice(0, question.model === "vessels" ? 7 : question.model === "lungs" ? 8 : 6).map((structure) => (
                  <button key={structure.id} className={selectedId === structure.id ? "quick-part selected" : "quick-part"} onClick={() => focusStructure(structure.id)}>
                    <span className="tree-color" style={{ background: structure.color }} />{structure.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </main>

        <aside className="right-panel">
          <div className="lesson-header">
            <div className="lesson-kicker"><span className="lesson-dot" />{track === "digestive" ? "DIGESTIVE ANATOMY" : "RESPIRATORY ANATOMY"}<span className="free-pill">Study</span></div>
            <h1>{track === "digestive" ? "Jejunum, ileum & mesentery" : "Lungs & bronchial tree"}</h1>
            <p>{track === "digestive" ? "Anatomy · Lesson 7" : "Interactive model · test module"}</p>
          </div>

          <div className="depth-tabs">
            {(["Basics", "Detailed", "Advanced"] as DepthTab[]).map((tab) => (
              <button key={tab} className={depth === tab ? "depth-tab active" : "depth-tab"} onClick={() => setDepth(tab)}>{tab}</button>
            ))}
          </div>

          {depth === "Basics" ? (
            <>
              <section className="challenge-section">
                <div className="section-label"><span>YOUR CHALLENGE</span><span>{questionIndex + 1} / {questions.length}</span></div>
                <div className="question-prompt">{question.prompt}</div>
                <div className="mode-picker" role="group" aria-label="Answer mode">
                  <button className={mode === "choose" ? "mode-option active" : "mode-option"} onClick={() => setMode("choose")}>
                    <span className="mode-icon"><Target size={17} /></span><strong>Choose</strong><small>Pick an answer</small>
                  </button>
                  <button className={mode === "click" ? "mode-option active" : "mode-option"} onClick={() => setMode("click")} disabled={clickModeUnavailable} title={clickModeUnavailable ? "This concept is not a separate selectable mesh in this model." : "Click the target in the 3D model"}>
                    <span className="mode-icon"><Focus size={17} /></span><strong>3D click</strong><small>Pick the part</small>
                  </button>
                  <button className={mode === "write" ? "mode-option active" : "mode-option"} onClick={() => setMode("write")}>
                    <span className="mode-icon"><BookOpen size={17} /></span><strong>Write</strong><small>Name it yourself</small>
                  </button>
                </div>

                {mode === "choose" && (
                  <div className="answer-options">
                    {question.options.map((option, index) => (
                      <button key={option} className={`answer-option ${selectedOption === option ? "selected" : ""} ${feedback === "correct" && normalizeAnswer(option) === normalizeAnswer(question.answer) ? "correct" : ""}`} onClick={() => { setSelectedOption(option); setFeedback(null); }}>
                        <span className="option-letter">{String.fromCharCode(65 + index)}</span><span>{option}</span>{selectedOption === option && <Check size={16} />}
                      </button>
                    ))}
                    <button className="primary-button" disabled={!selectedOption || feedback === "correct"} onClick={() => handleCheck()}>Check answer <ArrowRight size={15} /></button>
                  </div>
                )}

                {mode === "write" && (
                  <div className="write-answer">
                    <label htmlFor="typed-answer">Your answer</label>
                    <input id="typed-answer" value={typedAnswer} onChange={(event) => { setTypedAnswer(event.target.value); setFeedback(null); }} onKeyDown={(event) => { if (event.key === "Enter") handleCheck(); }} placeholder="Type the anatomical name…" />
                    <div className="write-hint">Spelling and approved synonyms are checked.</div>
                    <button className="primary-button" disabled={!typedAnswer.trim() || feedback === "correct"} onClick={() => handleCheck()}>Check answer <ArrowRight size={15} /></button>
                  </div>
                )}

                {mode === "click" && (
                  <div className="click-help">
                    <div className="click-help-icon"><Target size={19} /></div>
                    <div><strong>Choose the structure in the 3D model</strong><p>The target is framed, but its name is not highlighted. Click the matching structure in the model.</p></div>
                  </div>
                )}

                {feedback && (
                  <div className={feedback === "correct" ? "feedback correct-feedback" : "feedback incorrect-feedback"}>
                    <div className="feedback-title">{feedback === "correct" ? <><CheckCircle2 size={17} /> Correct</> : <><X size={17} /> Not quite — try again</>}</div>
                    {feedback === "correct" && <p>{question.explanation}</p>}
                    {feedback === "incorrect" && <p>Look carefully at the model and try another answer.</p>}
                  </div>
                )}

                <div className="question-navigation">
                  <button className="quiet-nav" onClick={() => goToQuestion(-1)}><ArrowLeft size={14} /> Previous</button>
                  <button className="quiet-nav next" onClick={() => goToQuestion(1)}>{feedback === "correct" ? "Next question" : "Skip question"} <ArrowRight size={14} /></button>
                </div>
              </section>
            </>
          ) : depth === "Detailed" ? (
            <section className="content-pane">
              <div className="section-label"><span>LESSON NOTES</span><span>FROM LESSON 7</span></div>
              {track === "digestive" ? (
                <>
                  <h3>Jejuno-ileum</h3>
                  <p>It extends from the duodenojejunal angle to the ileocecal junction. The jejunum is proximal; the ileum is distal. The lesson states that there is no precise anatomical boundary between them. The short handout gives a total length of 5–6 m and an average diameter of about 3 cm.</p>
                  <h3>Position and configuration</h3>
                  <p>The jejuno-ileum occupies the inframesocolic compartment. Your source describes about 16 mobile loops: the jejunal group is mainly left-sided and transverse, while the ileal group is mainly right-sided and vertical.</p>
                  <h3>Wall structure</h3>
                  <p>The handout lists four tunics: serosa, muscular layer, submucosa and mucosa (which bears intestinal villi).</p>
                  <h3>Fixity and mesentery</h3>
                  <p>The loops are mobile. They are held at their two ends and attached to the posterior abdominal wall by the mesentery, a double-layered peritoneal fold carrying the vasculonervous pedicle.</p>
                  <h3>Root of the mesentery</h3>
                  <p>Runs obliquely from the duodenojejunal angle toward the ileocecal junction. The source describes a length of approximately 15 cm.</p>
                  <div className="sequence-card"><strong>Structures crossed, in order</strong><ol><li>Uncinate process of pancreas</li><li>Third part of duodenum (D3)</li><li>Inferior vena cava</li><li>Right ureter</li><li>Right gonadal vessels</li></ol></div>
                  <h3>Vascularisation</h3>
                  <p>Intestinal branches of the superior mesenteric artery form successive arterial arcades. The terminal arcades give rise to the vasa recta, which reach the intestinal loops.</p>
                  <p>Venous drainage follows the arterial arrangement. Lymphatics pass through juxta-intestinal, intermediate and central groups before reaching the mesenteric and aortic groups described in the handout.</p>
                </>
              ) : (
                <>
                  <h3>Airway tree</h3><p>The OrganUI model provides selectable trachea, right bronchial tree and left bronchial tree structures.</p>
                  <h3>Bronchopulmonary segments</h3><p>Use the tree to explore the segmented lung model. This test currently includes the apical segment of the right upper lobe plus the main airway structures.</p>
                </>
              )}
            </section>
          ) : (
            <section className="content-pane">
              <div className="section-label"><span>ANATOMICAL RELATIONSHIPS</span><span>ADVANCED</span></div>
              {track === "digestive" ? (
                <>
                  <h3>Root of the mesentery</h3>
                  <div className="relationship-flow">
                    {[
                      "Duodenojejunal angle",
                      "Uncinate process",
                      "D3",
                      "Inferior vena cava",
                      "Right ureter",
                      "Right gonadal vessels",
                      "Ileocecal junction",
                    ].map((item, index) => <div className="flow-step" key={item}><span>{index + 1}</span><strong>{item}</strong>{index < 6 && <ArrowDown size={14} />}</div>)}
                  </div>
                  <h3>Relations of the jejuno-ileum</h3>
                  <div className="relation-grid">
                    <div><b>Anterior</b><span>Greater omentum and anterior abdominal wall</span></div>
                    <div><b>Posterior</b><span>Posterior wall and retroperitoneal structures</span></div>
                    <div><b>Superior</b><span>Transverse colon and its mesocolon</span></div>
                    <div><b>Inferior</b><span>Sigmoid colon and pelvic organs</span></div>
                    <div><b>Right</b><span>Ascending colon and caecum</span></div>
                    <div><b>Left</b><span>Descending colon</span></div>
                  </div>
                </>
              ) : (
                <><h3>What this prototype covers</h3><p>Trachea, right and left bronchial trees, and selected bronchopulmonary segments. The left and right model structures are grouped where the source model groups them.</p></>
              )}
            </section>
          )}

          <div className="right-bottom-note"><Sparkles size={14} /><span>Learn the structure, then retrieve it from memory.</span></div>
        </aside>
      </div>
    </div>
  );
}

export default App;
