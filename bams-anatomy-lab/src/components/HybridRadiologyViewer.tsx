import { useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Minimize2, ZoomIn, ZoomOut, RotateCcw, Layers, Scan, X } from "lucide-react";
import { useStackPreloader } from "./useStackPreloader";

export interface AnnotationOverlay {
  id: string; label: string; description?: string; color: string;
  sliceIndices: number[]; polygons: Array<Array<{x:number;y:number}>>;
}
export interface ImagingStudy {
  id:string; title:string; modality:"CT"|"MRI"|"X-Ray"|"Ultrasound"; plane?:"Axial"|"Sagittal"|"Coronal";
  keySliceIndex:number; slices:string[];
  windowPresets?:Array<{name:string;brightness:number;contrast:number}>;
  annotations:AnnotationOverlay[];
}
type Props={study:ImagingStudy; onClose?:()=>void};
const btn:React.CSSProperties={border:"1px solid #30343b",background:"#11151b",color:"#e6e9ed",borderRadius:9,padding:"8px 11px",fontSize:11,cursor:"pointer"};
export default function HybridRadiologyViewer({study,onClose}:Props){
 const [mode,setMode]=useState<"key"|"stack">("key"),[index,setIndex]=useState(study.keySliceIndex),[overlay,setOverlay]=useState<"off"|"active"|"hint">("active"),[show,setShow]=useState(true),[focus,setFocus]=useState(""),[zoom,setZoom]=useState(1),[pan,setPan]=useState({x:0,y:0}),[preset,setPreset]=useState(0),[full,setFull]=useState(false),[drag,setDrag]=useState(false);
 const stage=useRef<HTMLDivElement>(null),last=useRef({x:0,y:0});
 const {cache,loaded,progress,load}=useStackPreloader(study.slices,study.keySliceIndex,mode==="stack");
 useEffect(()=>{setIndex(study.keySliceIndex);setMode("key");},[study]);
 const image=cache.current.get(index);
 useEffect(()=>{load(index)},[index,load]);
 useEffect(()=>{const fn=(e:KeyboardEvent)=>{if(e.key==="ArrowDown"||e.key.toLowerCase()==="j"){e.preventDefault();setIndex(v=>Math.min(study.slices.length-1,v+1));}if(e.key==="ArrowUp"||e.key.toLowerCase()==="k"){e.preventDefault();setIndex(v=>Math.max(0,v-1));}if(e.key===" "){e.preventDefault();setIndex(study.keySliceIndex);}if(e.key.toLowerCase()==="o")setShow(v=>!v);if(e.key==="Escape")setFull(false)};window.addEventListener("keydown",fn);return()=>window.removeEventListener("keydown",fn)},[study]);
 const annotations=useMemo(()=>study.annotations.filter(a=>a.sliceIndices.includes(index)),[study,index]);
 const activePreset=study.windowPresets?.[preset];
 const next=(v:number)=>setIndex(Math.max(0,Math.min(study.slices.length-1,v)));
 const wheel=(e:React.WheelEvent)=>{if(mode==="stack"){e.preventDefault();next(index+(e.deltaY>0?1:-1));}};
 const overlayVisible=show&&overlay!=="off"&&(overlay==="active"?annotations.length>0:true);
 const content=<div style={{display:"flex",flexDirection:"column",height:"100%",minHeight:0,background:"#090b0f",color:"#e5e7eb",fontFamily:"Inter,system-ui,sans-serif"}}>
 <header style={{display:"flex",alignItems:"center",gap:9,padding:"10px 14px",borderBottom:"1px solid #222831",flexWrap:"wrap"}}><span style={{fontSize:10,border:"1px solid #39414d",borderRadius:99,padding:"6px 10px"}}>{study.modality} · {study.plane??"Axial"}</span><strong style={{fontSize:12,fontWeight:550}}>{study.title}</strong><span style={{marginLeft:"auto",fontSize:10,color:"#7e8998"}}>{mode==="key"?"KEY IMAGE":"STACK VIEW"}</span>{onClose&&<button style={btn} onClick={onClose}><X size={14}/></button>}</header>
 <div style={{display:"flex",gap:8,padding:"9px 12px",borderBottom:"1px solid #1e242d",flexWrap:"wrap",alignItems:"center"}}>
 {mode==="key"?<button style={{...btn,background:show?"#193b2a":"#171b21",borderColor:show?"#286b48":"#30343b"}} onClick={()=>setShow(v=>!v)}>{show?"Hide Overlay (O)":"Show Overlay (O)"}</button>:<>
 <button style={btn} onClick={()=>setIndex(study.keySliceIndex)}>Jump to Key Slice</button>
 <button style={btn} onClick={()=>setZoom(v=>Math.min(3,v+.15))}><ZoomIn size={14}/></button><button style={btn} onClick={()=>setZoom(v=>Math.max(.6,v-.15))}><ZoomOut size={14}/></button><button style={btn} onClick={()=>{setZoom(1);setPan({x:0,y:0})}}><RotateCcw size={14}/> Reset</button>
 <select value={overlay} onChange={e=>setOverlay(e.target.value as any)} style={{...btn}}><option value="off">Overlay Off</option><option value="active">Active Slice Only</option><option value="hint">All-Slice Hint</option></select>
 {study.windowPresets?.map((p,i)=><button key={p.name} style={{...btn,background:preset===i?"#303b49":"#11151b"}} onClick={()=>setPreset(i)}>{p.name}</button>)}
 <span style={{fontSize:10,color:"#8b95a3"}}>{Math.round(progress*100)}% buffered</span></>}
 <button style={{...btn,marginLeft:"auto"}} onClick={()=>setFull(v=>!v)}>{full?<Minimize2 size={14}/>:<Maximize2 size={14}/>}</button>
 </div>
 {mode==="stack"&&<div style={{height:2,background:"#1a2029"}}><div style={{height:"100%",width:(progress*100)+"%",background:"#60a5fa",transition:"width .2s"}}/></div>}
 <div ref={stage} onWheel={wheel} onPointerDown={e=>{if(mode==="stack"&&zoom>1){setDrag(true);last.current={x:e.clientX-pan.x,y:e.clientY-pan.y};(e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId)}}} onPointerMove={e=>{if(drag)setPan({x:e.clientX-last.current.x,y:e.clientY-last.current.y})}} onPointerUp={()=>setDrag(false)} style={{position:"relative",flex:1,minHeight:0,overflow:"hidden",background:"#030405",display:"grid",placeItems:"center",touchAction:"pan-y"}}>
 {!image?<div style={{color:"#788391",fontSize:12}}>Loading slice {index+1}…</div>:<div style={{position:"relative",width:"min(100%, min(78vh, 820px))",aspectRatio:"1",transform:mode==="stack"?`translate(${pan.x}px,${pan.y}px) scale(${zoom})`:"none",filter:activePreset?`brightness(${activePreset.brightness}) contrast(${activePreset.contrast})`:"none"}}>
 <img src={image.src} alt={study.title+" slice "+(index+1)} draggable={false} style={{width:"100%",height:"100%",objectFit:"contain",display:"block"}}/>
 {overlayVisible&&<svg viewBox="0 0 1000 1000" preserveAspectRatio="none" style={{position:"absolute",inset:0,width:"100%",height:"100%",opacity:.95,transition:"opacity .18s",pointerEvents:"none"}}>{annotations.map(a=><g key={a.id} opacity={focus && focus !== a.id ? 0.35 : 1}>{a.polygons.map((poly,i)=><polygon key={i} points={poly.map(p=>p.x+","+p.y).join(" ")} fill={a.color} fillOpacity=".18" stroke={a.color} strokeWidth="4" vectorEffect="non-scaling-stroke"/>)}</g>)}</svg>}
 </div>}
 <span style={{position:"absolute",left:14,top:12,color:"#8793a2",fontSize:10}}>R</span><span style={{position:"absolute",right:14,top:12,color:"#8793a2",fontSize:10}}>L</span><span style={{position:"absolute",top:12,color:"#8793a2",fontSize:10}}>A</span><span style={{position:"absolute",bottom:12,color:"#8793a2",fontSize:10}}>P</span>
 {mode==="stack"&&<span style={{position:"absolute",right:14,top:12,color:"#9ba5b3",fontSize:10}}>SLICE {index+1}/{study.slices.length}</span>}
 </div>
 {mode==="stack"&&<div style={{padding:"12px 16px 16px",borderTop:"1px solid #222831"}}><div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:"#9aa4b2",marginBottom:8}}><span>Slice {index+1} / {study.slices.length}</span><span>Scroll · ↑ ↓ · J K</span></div><div style={{position:"relative"}}><input aria-label="Slice position" type="range" min="0" max={study.slices.length-1} value={index} onChange={e=>next(Number(e.target.value))} style={{width:"100%",accentColor:"#d5e5f7"}}/><div style={{position:"absolute",left:0,right:0,top:13,height:3,pointerEvents:"none"}}>{study.annotations.flatMap(a=>a.sliceIndices).map(i=><i key={i} style={{position:"absolute",left:(i/(study.slices.length-1)*100)+"%",width:3,height:5,background:"#22c55e"}}/>)}</div></div></div>}
 {mode==="key"&&<div style={{padding:"12px 16px 16px",borderTop:"1px solid #222831"}}>{study.annotations.map(a=><button key={a.id} onMouseEnter={()=>setFocus(a.id)} onMouseLeave={()=>setFocus("")} onClick={()=>setFocus(f=>f===a.id?"":a.id)} style={{...btn,marginRight:7,borderColor:a.color,color:a.color}}>{a.label}</button>)}{study.slices.length>1&&<button style={{...btn,background:"#e5e7eb",color:"#111",borderColor:"#e5e7eb",marginLeft:5}} onClick={()=>{setMode("stack");setOverlay("active")}}><Scan size={13}/> Explore Full Scan ({study.slices.length} slices)</button>}</div>}
 </div>;
 return full?<div style={{position:"fixed",inset:0,zIndex:10000,background:"#09090b"}}>{content}</div>:<div style={{height:"100%",minHeight:0}}>{content}</div>;
}
