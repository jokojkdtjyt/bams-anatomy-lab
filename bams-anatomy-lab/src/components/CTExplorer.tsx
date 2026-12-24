import { useEffect, useMemo, useRef, useState } from "react";
import NiiVue from "@niivue/niivue";
import MedicalViewer from "./MedicalViewer";

type Language = "en" | "fr" | "ar";
type Plane = "axial" | "coronal" | "sagittal";
type ViewMode = "single" | "multiplanar";
type DisplayMode = "masks" | "clean" | "pins";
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
 const [status,setStatus]=useState("Starting default abdominal CT…");
 const [slice,setSlice]=useState(100);
 const [activePin,setActivePin]=useState<string|null>(null);
 const [query,setQuery]=useState("");
 const [selectedCase,setSelectedCase]=useState(CASES[0].id);
 const [revealed,setRevealed]=useState(false);
 const currentCase=CASES.find(c=>c.id===selectedCase)||CASES[0];
 const scanFile=scanId==="upload"?upload:SCANS[scanId].url;
 const visiblePins=useMemo(()=>PINS.filter(p=>p.scan===scanId&&p.slice>=30&&p.slice<=170&&Math.abs((p.slice/200)-(slice/200))<=0.36&&(!query||p.label.en.toLowerCase().includes(query.toLowerCase())||p.label.fr.toLowerCase().includes(query.toLowerCase()))),[scanId,slice,query]);

 useEffect(()=>{if(scanId!=="upload"&&scanId!=="brain")setWindowPreset(SCANS[scanId].window);if(scanId==="brain")setWindowPreset("brain");},[scanId]);
 const selectScan=(id:ScanId)=>{setScanId(id);setRevealed(false);setActivePin(null);setStatus(id==="upload"?"Choose a local NIfTI file":"Loading "+SCANS[id].label+"…");};
 const chooseCase=(item:Case)=>{setWorkspace("cases");setSelectedCase(item.id);selectScan(item.scan);};
 const revealCase=()=>{setRevealed(true);setActivePin(currentCase.id);const nv=viewerRef.current as any;try{const volume=nv?.volumes?.[0];if(volume&&nv.setCrosshairPos){const mm=volume.vox2mm?.([Math.round(volume.dims?.[1]*currentCase.x)||0,Math.round(volume.dims?.[2]*currentCase.y)||0,currentCase.slice]);if(mm)nv.setCrosshairPos(mm);}}catch{/* Some NIfTI volumes expose no voxel-to-mm helper. */}};
 const selectPin=(pin:Pin)=>{setActivePin(pin.id);const nv=viewerRef.current as any;try{const volume=nv?.volumes?.[0];const mm=volume?.vox2mm?.([Math.round((volume.dims?.[1]||1)*pin.x),Math.round((volume.dims?.[2]||1)*pin.y),pin.slice]);if(mm)nv?.setCrosshairPos?.(mm);}catch{/* Pin remains selectable if the volume lacks voxel geometry metadata. */}};
 const setUploadFile=(file:File|null)=>{setUpload(file);if(file){setScanId("upload");setStatus("Loading uploaded scan…");}};
 const [category,setCategory]=useState("All");
 const [showUpload,setShowUpload]=useState(false);
 const [pinsOn,setPinsOn]=useState(true);
 const [masksOn,setMasksOn]=useState(false);
 const [quizOn,setQuizOn]=useState(false);
 const [quizRevealed,setQuizRevealed]=useState<string[]>([]);
 const [maskOpacity,setMaskOpacity]=useState(45);
 const [zoom,setZoom]=useState(1);
 const [displayMode,setDisplayMode]=useState<DisplayMode>("pins");
 const [detailsOpen,setDetailsOpen]=useState(false);
 const [sliceListOpen,setSliceListOpen]=useState(false);

 const activeScanLabel=scanId==="upload"?(upload?.name||"Local scan"):SCANS[scanId].label;
 const categorizedPins=visiblePins.filter(p=>category==="All"||(category==="Bones"&&/vertebra|sternum/.test(p.id))||(category==="Vessels"&&/aorta|svc|pulmonary/.test(p.id))||(category==="Organs"&&!/vertebra|sternum|aorta|svc|pulmonary/.test(p.id))||(category==="Muscles"&&/muscle/.test(p.id)));
 const activeStructure=categorizedPins.find(p=>p.id===activePin)||categorizedPins[0]||null;
 const moveSlice=(value:number)=>{setSlice(value);const nv=viewerRef.current as any;const volume=nv?.volumes?.[0];if(!volume?.vox2mm)return;const dims=volume.dims||[];const z=Math.round((Math.max(1,Number(dims[3]||dims[2]||200))-1)*(value/200));const mm=volume.vox2mm([Math.round((dims[1]||1)/2),Math.round((dims[2]||1)/2),z]);if(mm)nv.setCrosshairPos?.(mm);};
 return <section className="ct-explorer ct-rad-workspace ct-black-screen">
  <header className="ct-rad-toolbar">
   <div className="ct-rad-brand"><button className="ct-rad-back" onClick={()=>window.dispatchEvent(new CustomEvent("bams:ct-exit"))}>←</button><strong>ANATOMY / CT</strong></div>
   <div className="ct-rad-mode"><button className={workspace==="atlas"?"active":""} onClick={()=>{setWorkspace("atlas");setRevealed(false);}}>Normal Atlas</button><button className={workspace==="cases"?"active":""} onClick={()=>{setWorkspace("cases");}}>Clinical Cases</button></div>
   <label className="ct-rad-select"><span>REGION</span><select value={scanId==="upload"?"upload":scanId} onChange={e=>e.target.value==="upload"?setShowUpload(true):selectScan(e.target.value as ScanId)}><option value="abdomen">Tronc / Abdomen</option><option value="chest">Thorax / Poumon</option><option value="abdomen">Bassin · volume abdomino-pelvien</option><option value="brain">Tête / Cerveau</option><option value="upload">Uploaded scan</option></select></label>
   <div className="ct-rad-planes">{(["axial","coronal","sagittal"] as Plane[]).map(p=><button key={p} className={viewMode==="single"&&plane===p?"active":""} onClick={()=>{setPlane(p);setViewMode("single");}}>{p[0].toUpperCase()+p.slice(1)}</button>)}<button className={viewMode==="multiplanar"?"active":""} onClick={()=>setViewMode("multiplanar")}>Multi-View</button></div>
   <label className="ct-rad-select"><span>WINDOW</span><select value={windowPreset} onChange={e=>setWindowPreset(e.target.value)}><option value="mediastinum">Soft tissue</option><option value="lung">Lung</option><option value="bone">Bone</option><option value="brain">Brain</option></select></label>
   <div className="ct-rad-overlays"><button className={pinsOn?"active":""} onClick={()=>setPinsOn(v=>!v)}>IMAIOS Pins</button><button className={masksOn?"active":""} onClick={()=>setMasksOn(v=>!v)}>Organ Masks</button><button className={quizOn?"active":""} onClick={()=>{setQuizOn(v=>!v);setQuizRevealed([]);}}>Quiz Mode</button></div>
   <label className="ct-rad-lang"><button className={language==="fr"?"active":""} onClick={()=>setLanguage("fr")}>FR</button><button className={language==="en"?"active":""} onClick={()=>setLanguage("en")}>EN</button><button className={language==="ar"?"active":""} onClick={()=>setLanguage("ar")}>AR</button></label>
   <button className="ct-rad-upload" onClick={()=>setShowUpload(true)}>Upload</button>
  </header>
  <div className="ct-rad-body">
   <main className="ct-rad-main">
    <div className="ct-rad-scan-head"><span>{activeScanLabel}</span><span className="ct-rad-orientation"><b>A</b><b>P</b><b>D</b><b>G</b></span><span className="ct-rad-status"><i/> {status}</span><span className="ct-rad-active-structure" onClick={()=>setDetailsOpen(true)}>● {activeStructure?.label[language]||"Select structure"} <button>Détails / Fiche</button></span></div>
    <div className="ct-rad-canvas-wrap">
     <div className="ct-rad-canvas-stage" style={{transform:`scale(${zoom})`,transformOrigin:"center center"}}>
      <MedicalViewer scanFile={scanFile} viewerRef={viewerRef} windowPreset={windowPreset} viewMode={viewMode} plane={plane} onSliceChange={setSlice} onStatus={setStatus}/>
      {workspace==="atlas"&&displayMode==="masks"&&<div className="ct-mask-unavailable">Segmentation labels not loaded · TotalSegmentator masks required</div>}
      {workspace==="atlas"&&(pinsOn||displayMode==="pins")&&<svg className="ct-pin-layer" viewBox="0 0 1000 700" preserveAspectRatio="none" aria-label="Anatomical reference pins">{categorizedPins.map((p,i)=>{const x=p.x*1000,y=p.y*700,side=x<500?1:-1,tx=side===1?Math.min(940,x+125):Math.max(60,x-125),ty=Math.max(35,Math.min(665,y+(i%2?30:-30)));return <g key={p.id} className={activePin===p.id?"ct-pin-active":""} onMouseEnter={()=>setActivePin(p.id)} onClick={()=>{selectPin(p);if(quizOn)setQuizRevealed(v=>v.includes(p.id)?v:[...v,p.id]);}}><path d={`M ${x} ${y} L ${x+side*35} ${ty} L ${tx} ${ty}`} fill="none" stroke="#e5edf6" strokeWidth="1.8"/><circle cx={x} cy={y} r="5" fill="#fff" stroke="#63a8ef" strokeWidth="2"/><rect x={side===1?tx:tx-150} y={ty-13} width="150" height="26" rx="5" fill="#172235" fillOpacity=".96"/><text x={side===1?tx+8:tx-142} y={ty+4} fill="#fff" fontSize="12" fontWeight="600">{quizOn&&!quizRevealed.includes(p.id)?"?":(p.label[language].length>22?p.label[language].slice(0,21)+"…":p.label[language])}</text></g>;})}</svg>}
      {workspace==="cases"&&revealed&&<svg className="ct-pin-layer ct-case-marker" viewBox="0 0 1000 700" preserveAspectRatio="none"><g><path d={`M ${currentCase.x*1000-25} ${currentCase.y*700-25} L ${currentCase.x*1000+25} ${currentCase.y*700+25} M ${currentCase.x*1000-25} ${currentCase.y*700+25} L ${currentCase.x*1000+25} ${currentCase.y*700-25}`} stroke="#ff6658" strokeWidth="5" fill="none"/><text x={currentCase.x*1000+32} y={currentCase.y*700-16} fill="#ffb7a9" fontSize="17" fontWeight="700">{currentCase.target}</text></g></svg>}
     </div>
     <div className="ct-rad-slice"><span>{plane.toUpperCase()} · SLICE {slice} / 200</span><input type="range" min="0" max="200" value={slice} onChange={e=>moveSlice(Number(e.target.value))}/><button onClick={()=>setZoom(z=>Math.max(.5,z-.1))}>−</button><span>{Math.round(zoom*100)}%</span><button onClick={()=>setZoom(z=>Math.min(2,z+.1))}>＋</button></div>
    </div>
    <footer className="ct-rad-footer"><div className="ct-rad-display-modes"><button className={displayMode==="masks"?"active":""} onClick={()=>{setDisplayMode("masks");setMasksOn(false);setPinsOn(false);}}>Couleur / Masks</button><button className={displayMode==="clean"?"active":""} onClick={()=>{setDisplayMode("clean");setMasksOn(false);setPinsOn(false);}}>Scanner / Clean</button><button className={displayMode==="pins"?"active":""} onClick={()=>{setDisplayMode("pins");setPinsOn(true);setMasksOn(false);}}>IMAIOS Pins</button></div><div><button onClick={()=>setSliceListOpen(v=>!v)}>Sur la coupe</button><button onClick={()=>setDetailsOpen(true)}>Fiche</button></div></footer>
   </main>
   <aside className="ct-rad-dock">
    {workspace==="atlas"?<>
     <div className="ct-rad-dock-head"><span>ANATOMY INDEX</span><strong>Structures</strong></div>
     <input className="ct-rad-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search structures…"/>
     <div className="ct-rad-categories">{["All","Bones","Vessels","Organs","Muscles"].map(c=><button key={c} className={category===c?"active":""} onClick={()=>setCategory(c)}>{c}</button>)}</div>
     <div className="ct-rad-structure-list">{categorizedPins.map(p=><button key={p.id} className={activePin===p.id?"active":""} onClick={()=>selectPin(p)}><span className="ct-rad-dot"/><span>{p.label[language]}<small>{p.region} · reference slice {p.slice}</small></span><b>›</b></button>)}</div>
     <div className="ct-rad-dock-note">Reference labels are teaching locators, not automated segmentation.</div>
    </>:<>
     <div className="ct-rad-dock-head"><span>CASE LIBRARY</span><strong>Clinical cases</strong></div>
     <div className="ct-rad-case-list">{CASES.map(item=><button key={item.id} className={selectedCase===item.id?"active":""} onClick={()=>chooseCase(item)}><b>{item.id}</b><span>{item.title}<small>{item.summary}</small></span></button>)}</div>
     <div className="ct-rad-vignette"><span>PATIENT VIGNETTE</span><p>{currentCase.summary}</p><button onClick={revealCase}>Reveal Findings &amp; Arrows</button>{revealed&&<div className="ct-rad-teaching"><strong>Teaching note</strong><p>{currentCase.limitation}</p></div>}</div>
    </>}
   </aside>
  </div>
  {detailsOpen&&<div className="ct-rad-sheet-backdrop" onClick={()=>setDetailsOpen(false)}><section className="ct-rad-sheet" onClick={e=>e.stopPropagation()}><button onClick={()=>setDetailsOpen(false)}>Close ×</button><span>STRUCTURE PROFILE</span><h2>{activeStructure?.label[language]||"Select a structure"}</h2><p>Detailed anatomical content is not yet authored and verified for this structure.</p><div className="ct-rad-sheet-sections">{["Essentiel","Origine","Trajet","Rapports","Branches collatérales","Pathologie et clinique"].map(s=><details key={s}><summary>{s}</summary><p>Content not yet verified.</p></details>)}</div></section></div>}
  {sliceListOpen&&<div className="ct-rad-sheet-backdrop" onClick={()=>setSliceListOpen(false)}><section className="ct-rad-sheet" onClick={e=>e.stopPropagation()}><button onClick={()=>setSliceListOpen(false)}>Close ×</button><span>STRUCTURES ON THIS SLICE</span><h2>Reference structures</h2>{categorizedPins.map(p=><button className="ct-rad-slice-item" key={p.id} onClick={()=>{selectPin(p);moveSlice(p.slice);setSliceListOpen(false);}}>{p.label[language]} <small>{p.region} · {p.slice}</small></button>)}</section></div>}
  {showUpload&&<div className="ct-rad-modal-backdrop" role="presentation" onClick={()=>setShowUpload(false)}><section className="ct-rad-upload-modal" role="dialog" aria-modal="true" aria-label="Upload medical scan" onClick={e=>e.stopPropagation()}><button className="ct-rad-modal-close" onClick={()=>setShowUpload(false)}>×</button><span>LOCAL NIFTI VOLUME</span><h3>Upload a scan</h3><p>Choose a compressed .nii.gz volume (recommended under 25 MB).</p><label className="ct-rad-file-picker">Choose .nii.gz file<input type="file" accept=".nii,.nii.gz" onChange={e=>{setUploadFile(e.target.files?.[0]||null);setShowUpload(false);}}/></label></section></div>}
 </section>;
