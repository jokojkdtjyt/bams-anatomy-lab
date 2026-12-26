import { useMemo, useRef, useState, type CSSProperties } from "react";
import NiiVue, { SLICE_TYPE } from "@niivue/niivue";
import MedicalViewer from "./MedicalViewer";
import { SCANS, type ScanId } from "../lib/scansConfig";
import XrayViewer from "./XrayViewer";

type Region = ScanId;
type Plane = "axial" | "coronal" | "sagittal";
type Modality = "ct" | "mri" | "xray";

type Drawer = "fiche" | "slice" | null;
type StudyLabel = { label: string; slice: number; x: number; y: number; peakSlice: number; volume: number };
type StudyStructure = { label: string; peakSlice: number; volume: number; bbox: number[] };
type CTStructure = { labelId: number; name: string; x: number; y: number; z: number; slice: number; voxelCount: number; coordinateSpace: "voxel" };
type StudyLabelsDocument = { format: "bams-study-labels-v1"; source: string; dimensions: [number, number, number]; labels: StudyLabel[]; structures: StudyStructure[] };

const pill: CSSProperties = {
  border: "1px solid #303030", borderRadius: 999, background: "#101010",
  color: "#d5d5d5", padding: "8px 12px", fontSize: 11, cursor: "pointer",
  whiteSpace: "nowrap", lineHeight: 1,
};
const muted = "#777";
const panel: CSSProperties = { background: "#080808", borderLeft: "1px solid #202020", minWidth: 0, minHeight: 0, overflow: "auto" };

export default function CTExplorer() {
  const viewerRef = useRef<NiiVue | null>(null);
  const mriViewerRef = useRef<NiiVue | null>(null);
  const [region, setRegion] = useState<Region>("unite1");
  const [modality, setModality] = useState<Modality>("ct");
  const [mriAtlasVisible, setMriAtlasVisible] = useState(true);
  const [mriOpacity, setMriOpacity] = useState(0.48);
  const [plane, setPlane] = useState<Plane>("axial");
  const [windowPreset, setWindowPreset] = useState("soft");
  const [display, setDisplay] = useState<"masks" | "clean" | "pins">("masks");
  const [quiz, setQuiz] = useState(false);
  const [quizAnswer, setQuizAnswer] = useState("");
  const [selected, setSelected] = useState("");
  const [studyLabels, setStudyLabels] = useState<StudyLabelsDocument | null>(null);
  const [ctStructures, setCtStructures] = useState<CTStructure[]>([]);
  const [mriStructures, setMriStructures] = useState<CTStructure[]>([]);
  const [studyError, setStudyError] = useState("");
  const [studyFileName, setStudyFileName] = useState("");
  const [customScan, setCustomScan] = useState<File | null>(null);
  const [slice, setSlice] = useState(100);
  const [zoom, setZoom] = useState(1);
  const [drawer, setDrawer] = useState<Drawer>(null);
  const [status, setStatus] = useState("Initialisation…");
  const [hoveredLabel, setHoveredLabel] = useState("");
  const [showTools, setShowTools] = useState(true);

  const scan = SCANS[region];
  const structures = studyLabels?.structures ?? [];
  const active = useMemo(() => structures.find((item) => item.label === selected) || structures[0] || null, [selected, studyLabels]);
  const activeSlice = studyLabels ? Math.round((slice / 200) * Math.max(0, studyLabels.dimensions[2] - 1)) : 0;
  const slicePins = studyLabels?.labels.filter((item) => item.slice === activeSlice) ?? [];
  const handleStudyLabels = async (file?: File) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as StudyLabelsDocument;
      if (parsed.format !== "bams-study-labels-v1" || !Array.isArray(parsed.labels) || !Array.isArray(parsed.structures) || !Array.isArray(parsed.dimensions) || parsed.dimensions.length !== 3) throw new Error("Format study_labels.json non reconnu.");
      if (!parsed.structures.length || !parsed.labels.length) throw new Error("Aucune structure exploitable dans ce fichier.");
      setStudyLabels(parsed); setStudyFileName(file.name); setSelected(parsed.structures[0].label); setStudyError("");
      setStatus("Atlas chargé · " + parsed.structures.length + " structures");
    } catch (error) { setStudyError(error instanceof Error ? error.message : "Impossible de lire ce fichier."); }
  };

  const changeModality = (value: Modality) => {
    setModality(value);
    if (value === "ct") { changeRegion("unite1"); setStatus("CT + TotalSegmentator organ segmentation loaded"); }
    if (value === "mri") { changeRegion("brain"); setStatus("MRI + AAL atlas loading…"); }
    if (value === "xray") setStatus("JSRT chest X-ray + bilateral lung segmentation");
  };
  const changeRegion = (value: Region) => {
    setRegion(value); setWindowPreset(SCANS[value].window); setSlice(100); setSelected(""); setHoveredLabel(""); setStatus("Chargement du volume…");
  };
  const jumpToSlice = (value: number) => {
    setSlice(value);
    const nv = viewerRef.current as any;
    const volume = nv?.volumes?.[0];
    if (!volume?.vox2mm) return;
    const dims = volume.dims || [];
    const zCount = Number(dims[3] ?? dims[2] ?? 200);
    const z = Math.round((Math.max(1, zCount) - 1) * (value / 200));
    const mm = volume.vox2mm([Math.round((dims[1] || 1) / 2), Math.round((dims[2] || 1) / 2), z]);
    if (mm) nv.crosshairPos = mm;
  };
  const changePlane = (value: Plane) => {
    setPlane(value);
    const nv = viewerRef.current as any;
    if (nv) nv.sliceType = value === "axial" ? SLICE_TYPE.AXIAL : value === "coronal" ? SLICE_TYPE.CORONAL : SLICE_TYPE.SAGITTAL;
  };
  const jumpMriSlice = (value: number) => {
    setSlice(value);
    const nv = mriViewerRef.current as any;
    const volume = nv?.volumes?.[0];
    if (!volume?.vox2mm) return;
    const dims = volume.dims || [];
    const axis = plane === "axial" ? 3 : plane === "coronal" ? 2 : 1;
    const count = Number(dims[axis] || 1);
    const voxel = [Math.round((dims[1] || 1)/2), Math.round((dims[2] || 1)/2), Math.round((dims[3] || 1)/2)];
    voxel[axis-1] = Math.round((count-1) * value / 200);
    const mm = volume.vox2mm(voxel);
    if (mm) nv.crosshairPos = mm;
  };
  const jumpToStructure = (item: CTStructure, target: { current: NiiVue | null }) => {
    setPlane("axial");
    setSlice(item.slice);
    const nv = target.current as any;
    const volume = nv?.volumes?.[0];
    if (!volume?.vox2mm) return;
    nv.sliceType = SLICE_TYPE.AXIAL;
    const mm = volume.vox2mm([Math.round(item.x), Math.round(item.y), Math.round(item.z)]);
    if (mm) { nv.crosshairPos = mm; nv.drawScene?.(); }
  };
  const changeWindow = (value: string) => {
    setWindowPreset(value);
    const nv = viewerRef.current as any;
    const limits: Record<string, [number, number]> = { soft: [-160, 240], lung: [-1000, 400], bone: [-300, 1500], brain: [0, 100] };
    const volume = nv?.volumes?.[0];
    if (volume) { [volume.cal_min, volume.cal_max] = limits[value] || limits.soft; nv.updateGLVolume?.(); }
  };

  return (
    <section className="ct-explorer" style={{ position: "fixed", inset: 0, zIndex: 9999, width: "100vw", height: "100dvh", overflow: "hidden", background: "#000", color: "#eee", display: "flex", flexDirection: "column", fontFamily: "Inter, system-ui, sans-serif" }}>
      <style>{`
        .ct-workspace { display:grid; grid-template-columns:minmax(0,1fr) 340px; flex:1; min-height:0; }
        .ct-scan { position:relative; min-width:0; min-height:0; overflow:hidden; background:#000; }
        .ct-side { background:#080808; border-left:1px solid #202020; min-width:0; min-height:0; overflow:auto; }
        .ct-toolbar { position:absolute; left:50%; bottom:20px; transform:translateX(-50%); display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:6px; max-width:calc(100% - 28px); padding:9px 11px; border:1px solid #333; border-radius:16px; background:rgba(12,12,12,.94); backdrop-filter:blur(18px); box-shadow:0 12px 45px #000; }
        .ct-toolbar button { padding:8px 10px; }
        .ct-side-button { display:flex; width:100%; align-items:center; gap:10px; padding:12px 14px; border:0; border-top:1px solid #1c1c1c; background:transparent; color:#aaa; text-align:left; cursor:pointer; font-size:12px; }
        .ct-side-button.active { background:#171717; color:#fff; box-shadow:inset 2px 0 #eee; }
        .ct-side-button:hover { background:#151515; color:#fff; }
        @media(max-width:760px) {
          .ct-workspace { grid-template-columns:minmax(0,1fr) 245px; }
          .ct-side-button { padding:10px; }
        }
        @media(max-width:560px) {
          .ct-workspace { grid-template-columns:minmax(0,1fr); grid-template-rows:minmax(0,1fr) 38%; }
          .ct-side { border-left:0; border-top:1px solid #222; }
          .ct-toolbar { bottom:10px; gap:4px; padding:7px; }
          .ct-toolbar button { padding:7px 8px; font-size:10px; }
        }
      `}</style>

      <header style={{ height:54, minHeight:54, display:"flex", alignItems:"center", gap:12, padding:"0 16px", background:"#050505", borderBottom:"1px solid #202020", overflowX:"auto" }}>
        <button style={pill} onClick={() => window.dispatchEvent(new CustomEvent("bams:ct-exit"))}>← Retour</button>
        <span style={{ fontSize:12, fontWeight:600, letterSpacing:".04em", whiteSpace:"nowrap" }}>IMAGING EXPLORER</span>
        <select aria-label="Modality" value={modality} onChange={e=>changeModality(e.target.value as Modality)} style={{...pill, background:"#090909"}}><option value="ct">CT</option><option value="mri">MRI</option><option value="xray">X-ray</option></select>
        <span style={{ color:"#555", fontSize:11 }}>·</span>
        <div style={{ marginLeft:"auto", color:"#777", fontSize:10, letterSpacing:".08em" }}>BAMS · MEDICAL IMAGING</div>
      </header>

      <main className="ct-workspace">
        <section className="ct-scan">
          <div style={{ position:"absolute", inset:0, transform:`scale(${zoom})`, transformOrigin:"center center" }}>
            <div data-testid="ct-viewer-layer" style={{position:"absolute",inset:0,display:modality==="ct"?"block":"none"}}>
              <MedicalViewer scanFile={SCANS.unite1.scanUrl} maskUrl={SCANS.unite1.maskUrl} labelsUrl={SCANS.unite1.labelsUrl} pinsUrl={SCANS.unite1.pinsUrl} fallbackScanUrl="" fallbackMaskUrl="" showMasks={display !== "clean"} maskOpacity={0.48} viewerRef={viewerRef} windowPreset={modality === "ct" ? windowPreset : "soft"} viewMode="single" plane={plane} onSliceChange={setSlice} onIdentified={setHoveredLabel} onStructuresReady={setCtStructures} onStatus={value=>{if(modality==="ct")setStatus(value);}} />
            </div>
            {modality === "mri" && <div data-testid="mri-viewer-layer" style={{position:"absolute",inset:0}}>
              <MedicalViewer scanFile={SCANS.brain.scanUrl} maskUrl={SCANS.brain.maskUrl} labelsUrl={SCANS.brain.labelsUrl} pinsUrl={SCANS.brain.pinsUrl} fallbackScanUrl="" fallbackMaskUrl="" showMasks={mriAtlasVisible} maskOpacity={mriOpacity} maskColormap="aal" viewerRef={mriViewerRef} windowPreset="brain" viewMode="single" plane={plane} onSliceChange={setSlice} onIdentified={setHoveredLabel} onStructuresReady={setMriStructures} onStatus={setStatus} />
            </div>}
            {modality === "xray" ? <XrayViewer /> : null}
          </div>
          {display === "pins" && studyLabels && plane === "axial" && <svg viewBox="0 0 1000 700" preserveAspectRatio="none" style={{ position:"absolute", inset:0, width:"100%", height:"100%", pointerEvents:"none" }} aria-label="Repères issus de la segmentation">
            {slicePins.map((item) => {
              const x=item.x*1000, y=item.y*700, side=x>520?-1:1, labelX=x+side*34, labelY=y-24;
              return <g key={item.label+"-"+item.slice} onClick={() => setSelected(item.label)} style={{ cursor:"pointer", pointerEvents:"auto" }}>
                <path d={"M "+x+" "+y+" L "+(x+side*18)+" "+(y-8)+" L "+labelX+" "+labelY} stroke={selected===item.label?"#fff":"#b8c0ca"} strokeWidth="1.2" fill="none" />
                <circle cx={x} cy={y} r={selected===item.label?5:3.5} fill="#fff" stroke="#090909" strokeWidth="1.5" />
                <rect x={side>0?labelX:labelX-132} y={labelY-11} width="132" height="22" rx="11" fill="#090909" stroke="#555" />
                <text x={side>0?labelX+7:labelX-125} y={labelY+4} fill="#eee" fontSize="10">{item.label.replaceAll("_"," ")}</text>
              </g>;
            })}
          </svg>}
          <div style={{ position:"absolute", top:14, left:16, zIndex:5, color:"#999", fontSize:10, letterSpacing:".08em", textTransform:"uppercase", pointerEvents:"none" }}>
            {modality === "xray" ? "Chest X-ray · JSRT reference + lung masks" : modality === "mri" ? "MRI · MNI152 T1 + AAL atlas" : scan.label} <span style={{ marginLeft:8, color:"#555" }}>· {status}</span>
          </div>
          <div className="ct-toolbar" style={{ zIndex:10 }}>{modality === "xray" ? null : modality === "mri" ? <>{(["axial","coronal","sagittal"] as Plane[]).map(item=><button key={item} style={{...pill,background:plane===item?"#292929":"#101010",color:plane===item?"#fff":"#888"}} onClick={()=>{setPlane(item);}}>{item[0].toUpperCase()+item.slice(1)}</button>)}<button style={{...pill,background:mriAtlasVisible?"#292929":"#101010"}} onClick={()=>setMriAtlasVisible(v=>!v)}>{mriAtlasVisible?"Hide AAL atlas":"Show AAL atlas"}</button><input aria-label="MRI atlas opacity" type="range" min="0" max="100" value={Math.round(mriOpacity*100)} onChange={e=>setMriOpacity(Number(e.target.value)/100)} style={{width:75}}/></> : <>
            <button style={{ ...pill, background:display==="pins"?"#292929":"#101010", color:display==="pins"?"#fff":"#888" }} onClick={() => setDisplay("pins")}>Repères</button>
            <button style={{ ...pill, background:display==="clean"?"#292929":"#101010", color:display==="clean"?"#fff":"#888" }} onClick={() => setDisplay("clean")}>Clean</button>
            <button style={{ ...pill, background:display==="masks"?"#292929":"#101010", color:display==="masks"?"#fff":"#888" }} onClick={() => setDisplay("masks")}>Masks</button>
            <button data-testid="ct-quiz-toggle" style={{ ...pill, background:quiz?"#292929":"#101010", color:quiz?"#fff":"#888" }} onClick={() => {setQuiz(v=>!v);setQuizAnswer("");}}>Quiz</button>
            <span style={{ width:1, height:22, background:"#333", margin:"0 2px" }} />
            {(["axial","coronal","sagittal"] as Plane[]).map(item=><button key={item} style={{ ...pill, background:plane===item?"#292929":"#101010", color:plane===item?"#fff":"#888" }} onClick={()=>changePlane(item)}>{item[0].toUpperCase()+item.slice(1)}</button>)}
            <select aria-label="Fenêtre" value={windowPreset} onChange={e=>changeWindow(e.target.value)} style={{ ...pill, background:"#101010" }}>
              <option value="soft">Tissus</option><option value="lung">Poumon</option><option value="bone">Os</option><option value="brain">Cerveau</option>
            </select>
            <button style={pill} onClick={()=>setZoom(v=>Math.max(.5,v-.1))}>−</button>
            <span style={{ fontSize:10, color:"#aaa", minWidth:34, textAlign:"center" }}>{Math.round(zoom*100)}%</span>
            <button style={pill} onClick={()=>setZoom(v=>Math.min(2,v+.1))}>＋</button>
            <button style={pill} onClick={()=>setShowTools(v=>!v)}>{showTools?"Masquer":"Outils"}</button></>}
          </div>
          {modality === "mri" && <div style={{position:"absolute",top:14,right:14,zIndex:8,display:"flex",alignItems:"center",gap:8,padding:"8px 11px",border:"1px solid #292929",borderRadius:12,background:"#090909ef"}}>
            <span style={{fontSize:9,color:"#888"}}>SLICE {slice}</span><input aria-label="MRI slice position" type="range" min="0" max="200" value={slice} onChange={e=>jumpMriSlice(Number(e.target.value))} style={{width:120,accentColor:"#ddd"}}/>
          </div>}
          {modality === "mri" && hoveredLabel && <div style={{position:"absolute",top:52,left:14,zIndex:8,padding:"8px 12px",border:"1px solid #333",borderRadius:9,background:"#080808",color:"#eee",fontSize:11}}>Atlas region: {hoveredLabel.replaceAll("_"," ")}</div>}
          {modality === "ct" && showTools && <div style={{ position:"absolute", top:14, right:14, zIndex:8, display:"flex", alignItems:"center", gap:8, padding:"8px 11px", border:"1px solid #292929", borderRadius:12, background:"#090909eF" }}>
            <span style={{ fontSize:9, color:"#888", whiteSpace:"nowrap" }}>COUPE {slice}</span>
            <input aria-label="Défilement des coupes" type="range" min="0" max="200" value={slice} onChange={e=>jumpToSlice(Number(e.target.value))} style={{ width:105, accentColor:"#ddd" }} />
          </div>}
          {modality === "ct" && display==="masks" && <div style={{ position:"absolute", top:52, left:"50%", transform:"translateX(-50%)", zIndex:8, padding:"8px 12px", border:"1px solid #333", borderRadius:9, background:"#080808", color:"#aaa", fontSize:10, whiteSpace:"nowrap" }}>Segmentation couleur · opacité 48%</div>}
          {modality === "ct" && hoveredLabel && <div style={{ position:"absolute", top:52, left:14, zIndex:8, padding:"8px 12px", border:"1px solid #333", borderRadius:9, background:"#080808", color:"#eee", fontSize:11 }}>Structure sous le curseur : {hoveredLabel.replaceAll("_"," ")}</div>}
          {modality === "ct" && display==="pins" && !studyLabels && <div style={{ position:"absolute", top:52, left:"50%", transform:"translateX(-50%)", zIndex:8, padding:"8px 12px", border:"1px solid #333", borderRadius:9, background:"#080808", color:"#aaa", fontSize:10 }}>Importez study_labels.json pour afficher les vrais repères</div>}
          {modality==="ct" && quiz && <div data-testid="ct-quiz-prompt" style={{position:"absolute",top:55,left:"50%",transform:"translateX(-50%)",zIndex:8,padding:"9px 13px",border:"1px solid #444",borderRadius:9,background:"#090909",color:"#eee",fontSize:11,whiteSpace:"nowrap"}}>Find the liver · select it in the segmented-organ list</div>}
        </section>

        <aside className="ct-side">
          <div style={{ padding:"18px 16px 14px" }}>
            <div style={{ color:"#666", fontSize:9, letterSpacing:".16em" }}>IMAGING · {modality.toUpperCase()}</div>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginTop:9 }}>
              <h2 style={{ margin:0, fontSize:19, fontWeight:550, color:"#f1f1f1" }}>Structures</h2>

            </div>
            <p style={{ margin:"7px 0 0", color:"#666", fontSize:11 }}>{modality === "xray" ? "JSRT chest radiograph · bilateral lung segmentation" : modality === "mri" ? "MNI152 T1 MRI · AAL anatomical atlas" : studyLabels ? structures.length+" structures · "+slicePins.length+" repères sur cette coupe" : "TotalSegmentator CT · organ segmentation overlay"}</p>
          </div>
          <div style={{ padding:"0 14px 14px" }}>
            {modality === "ct" && <><label style={{ display:"block", color:"#aaa", fontSize:10, marginBottom:7 }}>VOLUME CT (NIFTI)</label>
            <input type="file" accept=".nii,.nii.gz,.gz" onChange={e=>{const file=e.target.files?.[0] ?? null; setCustomScan(file); if(file) setStatus("Chargement du CT · "+file.name);}} style={{ width:"100%", color:"#888", fontSize:10 }} />
            {customScan && <p style={{ color:"#8b9", fontSize:10, margin:"5px 0 12px" }}>✓ {customScan.name}</p>}
            <label style={{ display:"block", color:"#aaa", fontSize:10, margin:"12px 0 7px" }}>DONNÉES DE SEGMENTATION</label>
            <input type="file" accept=".json,application/json" onChange={e=>handleStudyLabels(e.target.files?.[0])} style={{ width:"100%", color:"#888", fontSize:10 }} />
            <p style={{ color:"#777", fontSize:9, lineHeight:1.5, marginTop:7 }}>Le CT et la segmentation doivent provenir exactement du même examen.</p>
            {studyFileName && <p style={{ color:"#8b9", fontSize:10, margin:"7px 0" }}>✓ {studyFileName}</p>}
            {studyError && <p style={{ color:"#f88", fontSize:10, margin:"7px 0" }}>{studyError}</p>}
            {studyLabels && <p style={{ color:"#777", fontSize:9, lineHeight:1.5 }}>Source : {studyLabels.source}<br/>Dimensions : {studyLabels.dimensions.join(" × ")} voxels<br/>Coupe active : {activeSlice}</p>}</>}
            {modality === "mri" && <div style={{color:"#aaa",fontSize:11,lineHeight:1.7}}>Interactive MNI152 T1 MRI volume with the AAL atlas. Click a region in the scan or select a named region below. Change plane and slice, toggle the atlas and adjust opacity.<br/><a href="https://niivue.github.io/mono/docs/guide/atlases" target="_blank" rel="noreferrer" style={{color:"#9bbce0"}}>Atlas interaction guide</a></div>}
            {modality === "mri" && <div data-testid="mri-structure-list" style={{padding:"14px 0 8px"}}>
              <div style={{fontSize:9,color:"#777",letterSpacing:".12em",padding:"4px 0 8px"}}>AAL ANATOMICAL REGIONS · {mriStructures.length}</div>
              {mriStructures.map(item=><button key={item.labelId} data-testid={"mri-region-"+item.labelId} className={"ct-side-button "+(selected===item.name?"active":"")} onClick={()=>{setSelected(item.name);setHoveredLabel(item.name);setMriAtlasVisible(true);jumpToStructure(item,mriViewerRef);}}>
                <span style={{width:7,height:7,borderRadius:"50%",background:"#a98bd8",flexShrink:0}}/>
                <span style={{flex:1}}>{item.name}</span>
                <span style={{color:"#666",fontSize:9}}>{item.voxelCount.toLocaleString()} vox</span>
              </button>)}
              {!mriStructures.length && <p style={{fontSize:10,color:"#777"}}>Loading atlas region coordinates…</p>}
            </div>}
            {modality === "xray" && <div style={{color:"#aaa",fontSize:11,lineHeight:1.7}}>Chest X-ray sample with its paired ground-truth lung mask. Click the image to identify right lung, left lung, or outside the segmented fields; add notes to each point. <a href="https://github.com/AshEshghi/Deep-Learning-Implementation-of-U-Net-for-Lung-Segmentation-in-Chest-X-ray-Images" target="_blank" rel="noreferrer" style={{color:"#9bbce0"}}>Sample data source</a></div>}
          </div>
          {modality === "mri" && <div style={{margin:"0 14px 16px",padding:14,border:"1px solid #292929",borderRadius:11,background:"#0d0d0d"}}>
            <div style={{fontSize:9,color:"#777",letterSpacing:".12em"}}>AAL ATLAS · CLICK IDENTIFICATION</div>
            <div style={{fontSize:14,color:"#eee",marginTop:9}}>{hoveredLabel ? hoveredLabel.replaceAll("_"," ") : "Click a colored brain region"}</div>
            <p style={{fontSize:10,color:"#888",lineHeight:1.6,margin:"7px 0 0"}}>{hoveredLabel ? "Region identified from the voxel label in the AAL segmentation volume." : "The colored overlay is a voxel-level anatomical atlas, not a decorative illustration."}</p>
          </div>}
          {modality === "ct" && <div style={{padding:"0 14px 14px"}}>
            <div style={{fontSize:9,color:"#777",letterSpacing:".12em",padding:"8px 0"}}>SEGMENTED ORGANS · {ctStructures.length}</div>
            {quiz && <div data-testid="ct-quiz-feedback" style={{fontSize:11,color:quizAnswer==="Liver"?"#9dce9d":"#aaa",padding:"7px 0"}}>{quizAnswer ? (quizAnswer==="Liver"?"Correct — liver identified.":"Not quite — try again.") : "Quiz active · find the liver."}</div>}
            {ctStructures.map(item=><button key={item.labelId} data-testid={"ct-organ-"+item.labelId} className={"ct-side-button "+(selected===item.name?"active":"")} onClick={()=>{setSelected(item.name);setDisplay("masks");jumpToStructure(item,viewerRef);setHoveredLabel(item.name);if(quiz)setQuizAnswer(item.name);}}>
              <span style={{width:7,height:7,borderRadius:"50%",background:"#8fc6d8",flexShrink:0}}/>
              <span style={{flex:1}}>{item.name}</span>
              <span style={{color:"#666",fontSize:9}}>{item.voxelCount.toLocaleString()} vox</span>
            </button>)}
          </div>}
          <div>
            {structures.map(item=><button key={item.label} className={"ct-side-button "+(selected===item.label?"active":"")} onClick={()=>{setSelected(item.label); jumpToSlice(Math.round((item.peakSlice/Math.max(1,(studyLabels?.dimensions[2] ?? 1)-1))*200));}}>
              <span style={{ width:6, height:6, borderRadius:"50%", background:selected===item.label?"#eee":"#444", flexShrink:0 }} />
              <span style={{ flex:1 }}>{item.label.replaceAll("_"," ")}</span>
              <span style={{ color:"#555", fontSize:10 }}>{item.volume.toLocaleString()} vox</span>
            </button>)}
          </div>
          {active && <div style={{ margin:"18px 14px", padding:"15px 14px", border:"1px solid #262626", borderRadius:12, background:"#0d0d0d" }}>
            <div style={{ color:"#666", fontSize:9, letterSpacing:".14em" }}>STRUCTURE SÉLECTIONNÉE</div>
            <h3 style={{ margin:"10px 0 5px", color:"#f2f2f2", fontSize:16, fontWeight:550 }}>{active.label.replaceAll("_"," ")}</h3>
            <div style={{ color:"#777", fontSize:10, marginBottom:10 }}>Volume segmenté : {active.volume.toLocaleString()} voxels</div>
            <p style={{ margin:0, color:"#aaa", fontSize:11, lineHeight:1.6 }}>Coupe centrale : {active.peakSlice}. Boîte voxel : {active.bbox.join(", ")}.</p>
            <button style={{ ...pill, marginTop:14, width:"100%", textAlign:"center" }} onClick={()=>setDrawer("fiche")}>Ouvrir la fiche anatomique ↗</button>
          </div>}
          <div style={{ padding:"0 14px 18px" }}>
            <button style={{...pill,width:"100%"}} onClick={()=>setDrawer("slice")}>Organes & points de cette coupe</button>
          </div>
        </aside>
      </main>

      {drawer && <div onClick={()=>setDrawer(null)} style={{ position:"fixed", inset:0, zIndex:30, display:"flex", alignItems:"flex-end", justifyContent:"center", background:"#000b", backdropFilter:"blur(5px)" }}>
        <section onClick={e=>e.stopPropagation()} style={{ width:"min(560px,100vw)", maxHeight:"70dvh", overflow:"auto", padding:22, border:"1px solid #333", borderBottom:0, borderRadius:"16px 16px 0 0", background:"#090909", color:"#eee" }}>
          <button style={{ ...pill, float:"right" }} onClick={()=>setDrawer(null)}>Fermer ×</button>
          <div style={{ color:"#666", fontSize:9, letterSpacing:".14em", marginTop:22 }}>{drawer==="fiche"?"FICHE ANATOMIQUE":"ORGANES & POINTS"}</div>
          <h2 style={{ fontSize:21, fontWeight:550, margin:"10px 0" }}>{drawer==="fiche"?(active?.label.replaceAll("_"," ") ?? "Structure"):"Structures segmentées"}</h2>
          <p style={{ color:"#aaa", fontSize:12, lineHeight:1.7 }}>{drawer==="fiche"?(active ? "Structure issue de "+(studyLabels?.source ?? "la segmentation importée")+". Volume : "+active.volume+" voxels. Coupe centrale : "+active.peakSlice+"." : "Importez un fichier study_labels.json pour consulter les structures.") : "Sélectionnez un organe pour afficher sa coupe centrale dans le volume CT."}</p>
          {drawer==="slice" && ctStructures.map(item=><button key={item.labelId} className="ct-side-button" onClick={()=>{setSelected(item.name);setHoveredLabel(item.name);jumpToSlice(item.slice);setDrawer(null);}}>{item.name}<span style={{ marginLeft:"auto", color:"#666" }}>Slice {item.slice}</span></button>)}
        </section>
      </div>}
    </section>
  );
}
