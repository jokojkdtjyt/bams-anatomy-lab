import { useEffect, useMemo, useRef, useState } from "react";
import NiiVue from "@niivue/niivue";
import MedicalViewer from "./MedicalViewer";

type Language = "en" | "fr" | "ar";
type Plane = "axial" | "coronal" | "sagittal";
type ViewMode = "single" | "multiplanar";
type ScanId = "abdomen" | "chest" | "brain" | "upload";
type Pin = { id:string; scan:Exclude<ScanId,"upload">; label:Record<Language,string>; slice:number; x:number; y:number; region:string };
type Case = { id:string; title:string; scan:Exclude<ScanId,"upload">; slice:number; summary:string; target:string; x:number; y:number; limitation:string };

const SCANS:Record<Exclude<ScanId,"upload">,{label:string;url:string;window:string;description:string}> = {
 abdomen:{label:"Thorax & Abdomen CT",url:"https://niivue.github.io/niivue-demo-images/CT_Abdo.nii.gz",window:"mediastinum",description:"Cardio-respiratory and digestive anatomy · default"},
 chest:{label:"Chest CT — Lung & Mediastinum",url:"https://niivue.github.io/niivue-demo-images/CT_AVM.nii.gz",window:"lung",description:"Lungs, mediastinum and great vessels"},
 brain:{label:"Brain MRI — Neuroanatomy",url:"https://niivue.github.io/niivue-demo-images/mni152.nii.gz",window:"brain",description:"MNI152 brain MRI reference"},
};
const N=(en:string,fr:string,ar:string):Record<Language,string>=>({en,fr,ar});
const PINS:Pin[]=[
 {id:"thoracic-aorta",scan:"chest",label:N("Thoracic aorta","Aorte thoracique","الأبهر الصدري"),slice:90,x:.59,y:.43,region:"Thorax"},
 {id:"pulmonary-trunk",scan:"chest",label:N("Pulmonary trunk","Tronc pulmonaire","الجذع الرئوي"),slice:90,x:.48,y:.43,region:"Thorax"},
 {id:"svc",scan:"chest",label:N("Superior vena cava","Veine cave supérieure","الوريد الأجوف العلوي"),slice:90,x:.42,y:.35,region:"Thorax"},
 {id:"lung-upper",scan:"chest",label:N("Upper lung lobe","Lobe supérieur du poumon","الفص العلوي للرئة"),slice:115,x:.28,y:.29,region:"Thorax"},
 {id:"lung-lower",scan:"chest",label:N("Lower lung lobe","Lobe inférieur du poumon","الفص السفلي للرئة"),slice:70,x:.28,y:.67,region:"Thorax"},
 {id:"vertebra",scan:"chest",label:N("Vertebral body","Corps vertébral","جسم الفقرة"),slice:90,x:.5,y:.72,region:"Thorax"},
 {id:"sternum",scan:"chest",label:N("Sternum","Sternum","عظم القص"),slice:90,x:.5,y:.18,region:"Thorax"},
 {id:"thoracic-aorta-abdo",scan:"abdomen",label:N("Thoracic aorta","Aorte thoracique","الأبهر الصدري"),slice:70,x:.58,y:.42,region:"Thorax"},
 {id:"heart-ventricles",scan:"abdomen",label:N("Heart / ventricles","Cœur / ventricules","القلب / البطينان"),slice:70,x:.48,y:.34,region:"Thorax"},
 {id:"lung-lobes-abdo",scan:"abdomen",label:N("Lung lobes","Lobes pulmonaires","فصوص الرئتين"),slice:45,x:.3,y:.25,region:"Thorax"},
 {id:"vertebra-abdo",scan:"abdomen",label:N("Vertebral body","Corps vertébral","جسم الفقرة"),slice:110,x:.5,y:.73,region:"Abdomen"},
 {id:"liver",scan:"abdomen",label:N("Liver","Foie","الكبد"),slice:95,x:.68,y:.38,region:"Abdomen"},
 {id:"spleen",scan:"abdomen",label:N("Spleen","Rate","الطحال"),slice:95,x:.29,y:.4,region:"Abdomen"},
 {id:"stomach",scan:"abdomen",label:N("Stomach","Estomac","المعدة"),slice:105,x:.43,y:.43,region:"Abdomen"},
 {id:"small-bowel",scan:"abdomen",label:N("Duodenum / jejuno-ileum","Duodénum / jéjuno-iléon","الاثنا عشر / الصائم واللفائفي"),slice:125,x:.51,y:.58,region:"Abdomen"},
 {id:"right-kidney",scan:"abdomen",label:N("Right kidney","Rein droit","الكلية اليمنى"),slice:105,x:.69,y:.59,region:"Abdomen"},
 {id:"left-kidney",scan:"abdomen",label:N("Left kidney","Rein gauche","الكلية اليسرى"),slice:105,x:.31,y:.59,region:"Abdomen"},
 {id:"abdominal-aorta",scan:"abdomen",label:N("Abdominal aorta","Aorte abdominale","الأبهر البطني"),slice:105,x:.51,y:.62,region:"Abdomen"},
];
const CASES:Case[]=[
 {id:"07",title:"07 — Signe du bronchogramme aérien",scan:"chest",slice:108,summary:"Thoracic CT teaching case · air bronchogram sign.",target:"Illustrative pulmonary target region",x:.31,y:.48,limitation:"The supplied CT_AVM demo volume is not verified as a pneumonia case. Marker is a teaching locator, not a confirmed finding."},
 {id:"09",title:"09 — Atélectasie lobaire",scan:"chest",slice:76,summary:"Thoracic CT teaching case · lobar atelectasis.",target:"Illustrative lobar target region",x:.68,y:.61,limitation:"The supplied CT_AVM demo volume is not verified as a lobar atelectasis case. Marker is a teaching locator, not a confirmed finding."},
 {id:"10",title:"10 — Épanchement pleural & Pneumothorax",scan:"chest",slice:86,summary:"Thoracic CT teaching case · pleural space.",target:"Illustrative pleural target region",x:.76,y:.42,limitation:"The supplied CT_AVM demo volume is not verified as an effusion or pneumothorax case. Marker is a teaching locator, not a confirmed finding."},
];

export default function CTExplorer(){
 const viewerRef=useRef<NiiVue|null>(null);
 const [workspace,setWorkspace]=useState<"atlas"|"cases">("atlas");
 const [scanId,setScanId]=useState<ScanId>("abdomen");
 const [upload,setUpload]=useState<File|null>(null);
 const [language,setLanguage]=useState<Language>("en");
 const [plane,setPlane]=useState<Plane>("axial");
 const [viewMode,setViewMode]=useState<ViewMode>("single");
 const [windowPreset,setWindowPreset]=useState("mediastinum");
 const [showData,setShowData]=useState(false);
 const [showTools,setShowTools]=useState(false);
 const [showIndex,setShowIndex]=useState(false);
 const [status,setStatus]=useState("Starting default abdominal CT…");
 const [slice,setSlice]=useState(0);
 const [activePin,setActivePin]=useState<string|null>(null);
 const [query,setQuery]=useState("");
 const [selectedCase,setSelectedCase]=useState(CASES[0].id);
 const [revealed,setRevealed]=useState(false);
 const currentCase=CASES.find(c=>c.id===selectedCase)||CASES[0];
 const scanFile=scanId==="upload"?upload:SCANS[scanId].url;
 const visiblePins=useMemo(()=>PINS.filter(p=>p.scan===scanId&&(scanId==="abdomen"?(slice===0||(slice>=20&&slice<=180)):Math.abs(p.slice-slice)<=8)&&(!query||p.label.en.toLowerCase().includes(query.toLowerCase())||p.label.fr.toLowerCase().includes(query.toLowerCase()))),[scanId,slice,query]);

 useEffect(()=>{if(scanId!=="upload"&&scanId!=="brain")setWindowPreset(SCANS[scanId].window);if(scanId==="brain")setWindowPreset("brain");},[scanId]);
 const selectScan=(id:ScanId)=>{setScanId(id);setRevealed(false);setActivePin(null);setStatus(id==="upload"?"Choose a local NIfTI file":"Loading "+SCANS[id].label+"…");};
 const chooseCase=(item:Case)=>{setWorkspace("cases");setSelectedCase(item.id);selectScan(item.scan);setShowIndex(false);};
 const revealCase=()=>{setRevealed(true);setActivePin(currentCase.id);const nv=viewerRef.current as any;try{const volume=nv?.volumes?.[0];if(volume&&nv.setCrosshairPos){const mm=volume.vox2mm?.([Math.round(volume.dims?.[1]*currentCase.x)||0,Math.round(volume.dims?.[2]*currentCase.y)||0,currentCase.slice]);if(mm)nv.setCrosshairPos(mm);}}catch{/* Some NIfTI volumes expose no voxel-to-mm helper. */}};
 const selectPin=(pin:Pin)=>{setActivePin(pin.id);const nv=viewerRef.current as any;try{const volume=nv?.volumes?.[0];const mm=volume?.vox2mm?.([Math.round((volume.dims?.[1]||1)*pin.x),Math.round((volume.dims?.[2]||1)*pin.y),pin.slice]);if(mm)nv?.setCrosshairPos?.(mm);}catch{/* Pin remains selectable if the volume lacks voxel geometry metadata. */}};
 const setUploadFile=(file:File|null)=>{setUpload(file);if(file){setScanId("upload");setStatus("Loading uploaded scan…");}};
 const title=workspace==="atlas"?"Normal Atlas":"Clinical Cases";
 return <section className="ct-explorer ct-imaios ct-unified ct-clean">
  <header className="ct-explorer-heading"><div><span className="ct-kicker">BAMS · CROSS-SECTIONAL ANATOMY</span><h2>{title}</h2><p>{workspace==="atlas"?"Explore the course scans with anatomical reference pins.":"Select a case, load its scan and reveal the teaching target."}</p></div><span className="ct-status" role="status">{status}</span></header>
  <nav className="ct-workspace-tabs"><button className={workspace==="atlas"?"active":""} onClick={()=>{setWorkspace("atlas");setRevealed(false);}}>Normal Atlas</button><button className={workspace==="cases"?"active":""} onClick={()=>{setWorkspace("cases");setShowIndex(false);}}>Clinical Cases</button></nav>
  <div className="ct-scan-summary"><div><span>ACTIVE SCAN</span><strong>{scanId==="upload"?(upload?.name||"No local scan"):SCANS[scanId].label}</strong><small>{scanId==="upload"?"Local NIfTI volume":SCANS[scanId].description}</small></div><label className="ct-library-select"><span>COURSE SCAN LIBRARY</span><select value={scanId==="upload"?"upload":scanId} onChange={e=>e.target.value==="upload"?setShowData(true):selectScan(e.target.value as ScanId)}><option value="abdomen">Thorax &amp; Abdomen CT · Default</option><option value="chest">Chest CT — Lung &amp; Mediastinum</option><option value="brain">Brain MRI — Neuroanatomy</option><option value="upload">Upload .nii.gz file…</option></select></label><button onClick={()=>setShowData(v=>!v)} aria-expanded={showData}>{showData?"Close scan library":"Load / change data"} <b>{showData?"−":"＋"}</b></button></div>
  {showData&&<section className="ct-data-library ct-optional-panel"><div className="ct-library-heading"><strong>Course Scan Library</strong><small>Public NIfTI demo volumes · loaded directly from their hosts</small></div><div className="ct-library-grid">{(Object.entries(SCANS) as [Exclude<ScanId,"upload">,typeof SCANS[Exclude<ScanId,"upload">]][]).map(([id,scan])=><button key={id} className={scanId===id?"selected":""} onClick={()=>selectScan(id)}><strong>{scan.label}</strong><small>{scan.description}</small><span>{scan.window==="lung"?"Lung window":scan.window==="brain"?"Brain window":"Soft tissue window"}</span></button>)}</div><label className="ct-upload-local">Upload .nii.gz file<input type="file" accept=".nii,.nii.gz" onChange={e=>setUploadFile(e.target.files?.[0]||null)}/></label></section>}
  {workspace==="cases"&&<section className="ct-case-list"><div className="ct-library-heading"><strong>Clinical case library</strong><small>Three course-aligned teaching scenarios</small></div><div className="ct-case-grid">{CASES.map(item=><button key={item.id} className={selectedCase===item.id?"selected":""} onClick={()=>chooseCase(item)}><span>{item.id}</span><strong>{item.title}</strong><small>{item.summary}</small></button>)}</div><div className="ct-case-actions"><button className="ct-reveal-button" onClick={revealCase}>Reveal Findings</button>{revealed&&<p>{currentCase.limitation}</p>}</div></section>}
  <section className="ct-control-groups">
   <div className="ct-control-row"><div className="ct-control-group"><span>PLANE</span>{(["axial","coronal","sagittal"] as Plane[]).map(p=><button key={p} className={viewMode==="single"&&plane===p?"active":""} onClick={()=>{setPlane(p);setViewMode("single");}}>{p[0].toUpperCase()+p.slice(1)}</button>)}<button className={viewMode==="multiplanar"?"active":""} onClick={()=>setViewMode("multiplanar")}>Multi-View (MPR + 3D)</button></div><label className="ct-select-control"><span>WINDOW</span><select value={windowPreset} onChange={e=>setWindowPreset(e.target.value)}><option value="mediastinum">Mediastinum / Soft tissue</option><option value="lung">Lung</option><option value="bone">Bone</option><option value="brain">Brain MRI</option></select></label><label className="ct-select-control"><span>LANGUAGE</span><select value={language} onChange={e=>setLanguage(e.target.value as Language)}><option value="en">English</option><option value="fr">Français</option><option value="ar">العربية</option></select></label><button className="ct-secondary-toggle" onClick={()=>setShowTools(v=>!v)}>{showTools?"Hide tools":"More tools"} {showTools?"−":"＋"}</button></div>
   {showTools&&<div className="ct-extra-tools ct-optional-panel"><label>Structure search<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search thorax or abdominal structures"/></label><button onClick={()=>setShowIndex(v=>!v)}>{showIndex?"Hide structure index":"Open structure index"}</button><button onClick={()=>{setPlane("axial");setWindowPreset(scanId==="chest"?"lung":scanId==="brain"?"brain":"mediastinum");}}>Reset view</button></div>}
  </section>
  <div className="ct-viewer-layout">
   {showIndex&&<aside className="ct-index"><strong>Structures near current slice</strong>{PINS.filter(p=>p.scan===scanId&&(!query||p.label.en.toLowerCase().includes(query.toLowerCase()))).map(p=><button key={p.id} className={activePin===p.id?"active":""} onClick={()=>selectPin(p)}><span>{p.label[language]}</span><small>slice {p.slice}</small></button>)}</aside>}
   <main className="ct-scan-panel"><div className="ct-scan-stage"><MedicalViewer scanFile={scanFile} viewerRef={viewerRef} windowPreset={windowPreset} viewMode={viewMode} plane={plane} onSliceChange={setSlice} onStatus={setStatus}/>{workspace==="atlas"&&<svg className="ct-pin-layer" viewBox="0 0 1000 700" preserveAspectRatio="none" aria-label="Approximate anatomical reference pins">{visiblePins.map((p,i)=>{const x=p.x*1000,y=p.y*700,side=x<500?1:-1,tx=side===1?Math.min(940,x+125):Math.max(60,x-125),ty=Math.max(35,Math.min(665,y+(i%2?30:-30)));return <g key={p.id} className={activePin===p.id?"ct-pin-active":""} onClick={()=>selectPin(p)}><path d={`M ${x} ${y} L ${x+side*35} ${ty} L ${tx} ${ty}`} fill="none" stroke="#d9e5ef" strokeWidth="1.8"/><circle cx={x} cy={y} r="5" fill="#fff" stroke="#477fbf" strokeWidth="2"/><rect x={side===1?tx:tx-150} y={ty-13} width="150" height="26" rx="5" fill="#17283c" fillOpacity=".96"/><text x={side===1?tx+8:tx-142} y={ty+4} fill="#fff" fontSize="12" fontWeight="600">{p.label[language].length>22?p.label[language].slice(0,21)+"…":p.label[language]}</text></g>;})}</svg>}{workspace==="cases"&&revealed&&<svg className="ct-pin-layer ct-case-marker" viewBox="0 0 1000 700" preserveAspectRatio="none"><g><path d={`M ${currentCase.x*1000-25} ${currentCase.y*700-25} L ${currentCase.x*1000+25} ${currentCase.y*700+25} M ${currentCase.x*1000-25} ${currentCase.y*700+25} L ${currentCase.x*1000+25} ${currentCase.y*700-25}`} stroke="#ff6658" strokeWidth="5" fill="none"/><text x={currentCase.x*1000+32} y={currentCase.y*700-16} fill="#ffb7a9" fontSize="17" fontWeight="700">{currentCase.target}</text></g></svg>}</div><footer className="ct-scan-footer"><span>{plane.toUpperCase()} · VOXEL SLICE {slice}</span><span>{workspace==="atlas"?visiblePins.length+" reference pins visible":revealed?"Teaching target revealed":"Findings concealed"}</span></footer></main>
  </div>
  <div className="ct-selection-strip"><span>SELECTED STRUCTURE / CASE</span><strong>{workspace==="cases"?currentCase.title:activePin?PINS.find(p=>p.id===activePin)?.label[language]||"Selected": "Explore the scan"}</strong><small>{workspace==="cases"&&revealed?currentCase.limitation:"Pins are approximate teaching locators, not automated segmentation or diagnostic labels."}</small></div>
  <p className="ct-disclaimer">Educational prototype only — not for diagnosis. The public demo scans are reference volumes. Clinical pathology markers are illustrative until matched abnormal case volumes and verified coordinates are added.</p>
 </section>;
}
