import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";

const PA_IMAGE = `${import.meta.env.BASE_URL}scans/jsrt_chest.png`;
const LATERAL_IMAGE = "https://upload.wikimedia.org/wikipedia/commons/8/8f/Normal_lateral_chest_radiograph_%28X-ray%29.jpg";
const MASK = `${import.meta.env.BASE_URL}scans/jsrt_lung_overlay.png`;
type Point = { id: number; x: number; y: number; structure: string; note: string };
type Projection = "pa" | "lateral";
const button: CSSProperties = { border:"1px solid #303030", borderRadius:999, background:"#101010", color:"#ddd", padding:"8px 11px", fontSize:11, cursor:"pointer" };

export default function XrayViewer() {
  const imageRef = useRef<HTMLImageElement>(null);
  const maskRef = useRef<HTMLImageElement>(null);
  const sampleRef = useRef<HTMLCanvasElement>(null);
  const [projection,setProjection] = useState<Projection>("pa");
  const [showMask,setShowMask] = useState(true);
  const [maskOpacity,setMaskOpacity] = useState(0.48);
  const [showPoints,setShowPoints] = useState(true);
  const [loaded,setLoaded] = useState(false);
  const [points,setPoints] = useState<Point[]>([]);
  const [active,setActive] = useState<number|null>(null);
  const [zoom,setZoom] = useState(1);
  const [error,setError] = useState("");

  useEffect(()=>{
    const image=imageRef.current, mask=maskRef.current, canvas=sampleRef.current;
    if(!image||!mask||!canvas) return;
    setLoaded(false); setError("");
    const sample=()=>{
      if(!image.naturalWidth) return;
      if(projection==="lateral"){setLoaded(true);return;}
      if(!mask.naturalWidth) return;
      canvas.width=mask.naturalWidth; canvas.height=mask.naturalHeight;
      const ctx=canvas.getContext("2d",{willReadFrequently:true});
      if(!ctx) return;
      try { ctx.drawImage(mask,0,0); setLoaded(true); setError(""); }
      catch { setError("Segmentation mask could not be read."); }
    };
    if(image.complete && (projection==="lateral" || mask.complete)) sample();
    image.addEventListener("load",sample); mask.addEventListener("load",sample);
    const imageError=()=>setError("Chest radiograph failed to load.");
    const maskError=()=>{if(projection==="pa")setError("Matching lung segmentation failed to load.");};
    image.addEventListener("error",imageError); mask.addEventListener("error",maskError);
    return ()=>{image.removeEventListener("load",sample);mask.removeEventListener("load",sample);image.removeEventListener("error",imageError);mask.removeEventListener("error",maskError);};
  },[projection]);

  const addPoint=(x:number,y:number,structure:string)=>{
    const id=Date.now()+Math.floor(Math.random()*1000);
    setPoints(items=>[...items,{id,x,y,structure,note:""}]); setActive(id);
  };
  const identify=(event: MouseEvent<HTMLDivElement>)=>{
    const image=imageRef.current, canvas=sampleRef.current;
    if(!image||!canvas||!loaded) return;
    const rect=image.getBoundingClientRect();
    const x=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
    const y=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
    if(projection==="lateral"){addPoint(x,y,"Unsegmented finding");return;}
    const ctx=canvas.getContext("2d",{willReadFrequently:true});
    if(!ctx) return;
    const px=Math.min(canvas.width-1,Math.floor(x*canvas.width));
    const py=Math.min(canvas.height-1,Math.floor(y*canvas.height));
    const alpha=ctx.getImageData(px,py,1,1).data[3];
    addPoint(x,y,alpha>10?(x<0.5?"Right lung":"Left lung"):"Outside segmented lung fields");
  };
  const addLungPoint=(side:"right"|"left")=>{
    const canvas=sampleRef.current; if(!canvas||!loaded||projection!=="pa")return;
    const ctx=canvas.getContext("2d",{willReadFrequently:true}); if(!ctx)return;
    const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    let sx=0,sy=0,n=0;
    for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
      const i=(y*canvas.width+x)*4;
      if(data[i+3]>10 && (side==="right"?x<canvas.width/2:x>=canvas.width/2)){sx+=x;sy+=y;n++;}
    }
    if(n)addPoint(sx/n/canvas.width,sy/n/canvas.height,side==="right"?"Right lung":"Left lung");
  };
  const updateNote=(id:number,note:string)=>setPoints(items=>items.map(p=>p.id===id?{...p,note}:p));

  return <div data-testid="xray-workspace" style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",background:"#050505",padding:"54px 20px 108px",overflow:"hidden"}}>
    <div data-testid="xray-image-stage" style={{position:"relative",height:"100%",maxWidth:"100%",aspectRatio:projection==="pa"?"1 / 1":"1769 / 2453",transform:`scale(${zoom})`,transformOrigin:"center",cursor:"crosshair"}} onClick={identify}>
      <img ref={imageRef} data-testid="xray-image" src={projection==="pa"?PA_IMAGE:LATERAL_IMAGE} alt={projection==="pa"?"PA chest X-ray with matched lung segmentation":"Lateral chest X-ray reference"} style={{display:"block",height:"100%",width:"100%",objectFit:"contain",userSelect:"none",pointerEvents:"none"}}/>
      {projection==="pa"&&<img ref={maskRef} data-testid="xray-mask" src={MASK} alt="" style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"fill",opacity:showMask?maskOpacity:0,pointerEvents:"none",mixBlendMode:"screen"}}/>}
      {showPoints&&points.filter(p=>p.structure.startsWith("Unsegmented") === (projection==="lateral")).map(p=><div key={p.id} data-testid="xray-point" title={p.structure} style={{position:"absolute",left:`${p.x*100}%`,top:`${p.y*100}%`,width:14,height:14,borderRadius:"50%",border:"2px solid white",background:"#e6a23c",transform:"translate(-50%,-50%)",boxShadow:"0 0 0 4px #0008",pointerEvents:"none"}}/>)}
    </div>
    <canvas ref={sampleRef} data-testid="xray-mask-sampler" style={{display:"none"}}/>
    <div style={{position:"absolute",left:14,bottom:16,display:"flex",gap:6,flexWrap:"wrap",alignItems:"center",padding:9,border:"1px solid #333",borderRadius:14,background:"#0c0c0cf2"}}>
      <button data-testid="xray-pa" style={{...button,background:projection==="pa"?"#292929":"#101010"}} onClick={()=>setProjection("pa")}>PA view</button>
      <button data-testid="xray-lateral" style={{...button,background:projection==="lateral"?"#292929":"#101010"}} onClick={()=>setProjection("lateral")}>Lateral view</button>
      {projection==="pa"&&<><button style={{...button,background:showMask?"#292929":"#101010"}} onClick={()=>setShowMask(v=>!v)}>{showMask?"Hide segmentation":"Show segmentation"}</button><label style={{fontSize:9,color:"#aaa"}}>Mask {Math.round(maskOpacity*100)}%</label><input aria-label="X-ray segmentation opacity" type="range" min="0" max="100" value={Math.round(maskOpacity*100)} onChange={e=>setMaskOpacity(Number(e.target.value)/100)} style={{width:75}}/></>}
      <button style={{...button,background:showPoints?"#292929":"#101010"}} onClick={()=>setShowPoints(v=>!v)}>{showPoints?"Hide points":"Show points"}</button>
      <button style={button} onClick={()=>setZoom(v=>Math.max(.6,v-.1))}>−</button><span style={{fontSize:10,color:"#aaa"}}>{Math.round(zoom*100)}%</span><button style={button} onClick={()=>setZoom(v=>Math.min(2,v+.1))}>＋</button>
      <button style={button} onClick={()=>{setPoints([]);setActive(null);}}>Clear points</button>
    </div>
    <div style={{position:"absolute",top:12,right:14,color:loaded?"#9b9":"#e99",fontSize:10}}>{loaded?(projection==="pa"?"JSRT PA + matched bilateral lung mask":"Lateral radiograph · no paired mask"):(error||"Loading X-ray data…")}</div>
    <aside style={{position:"absolute",top:54,right:12,bottom:82,width:230,maxWidth:"34%",overflow:"auto",padding:12,border:"1px solid #292929",borderRadius:12,background:"#090909ed",color:"#ddd"}}>
      <div style={{fontSize:10,color:"#888",letterSpacing:".12em"}}>SEGMENTED STRUCTURES</div>
      <h3 style={{fontSize:15,fontWeight:550,margin:"8px 0"}}>{projection==="pa"?"Lungs":"Lateral view"}</h3>
      {projection==="pa"?<><div style={{fontSize:11,color:"#aaa",lineHeight:1.6}}>Matched JSRT ground-truth lung mask · bilateral fields</div>
        <div style={{display:"grid",gap:6,marginTop:12}}>
          <button data-testid="xray-select-right-lung" style={{...button,textAlign:"left",color:"#8ed6df"}} onClick={()=>addLungPoint("right")}>● Right lung · add point</button>
          <button data-testid="xray-select-left-lung" style={{...button,textAlign:"left",color:"#efb36b"}} onClick={()=>addLungPoint("left")}>● Left lung · add point</button>
        </div></>:<p style={{fontSize:11,color:"#888"}}>This lateral reference has no paired segmentation mask. Click to place an unlabelled finding point.</p>}
      <div style={{borderTop:"1px solid #292929",marginTop:12,paddingTop:10,fontSize:10,color:"#888"}}>CLICK THE RADIOGRAPH TO PLACE A POINT</div>
      {points.filter(p=>p.structure.startsWith("Unsegmented") === (projection==="lateral")).length===0&&<p style={{fontSize:11,color:"#666"}}>No points yet.</p>}
      {points.filter(p=>p.structure.startsWith("Unsegmented") === (projection==="lateral")).map((p,i)=><div key={p.id} data-testid="xray-point-card" style={{padding:"9px 0",borderTop:"1px solid #222"}}>
        <button onClick={()=>setActive(p.id)} style={{...button,width:"100%",textAlign:"left",borderColor:active===p.id?"#888":"#303030"}}>Point {i+1} · {p.structure}</button>
        {active===p.id&&<><textarea aria-label={`Note for point ${i+1}`} value={p.note} onChange={e=>updateNote(p.id,e.target.value)} placeholder="Add a note…" style={{width:"100%",marginTop:7,minHeight:55,resize:"vertical",background:"#111",color:"#eee",border:"1px solid #333",borderRadius:8,padding:7,fontSize:11}}/><button style={{...button,marginTop:5}} onClick={()=>{setPoints(items=>items.filter(x=>x.id!==p.id));setActive(null);}}>Delete point</button></>}
      </div>)}
    </aside>
  </div>;
}
