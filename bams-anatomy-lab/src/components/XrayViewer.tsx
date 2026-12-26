import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";

const IMAGE = `${import.meta.env.BASE_URL}scans/jsrt_chest.png`;
const MASK = `${import.meta.env.BASE_URL}scans/jsrt_lung_overlay.png`;
type Point = { id: number; x: number; y: number; structure: string; note: string };

const button: CSSProperties = { border:"1px solid #303030", borderRadius:999, background:"#101010", color:"#ddd", padding:"8px 11px", fontSize:11, cursor:"pointer" };

export default function XrayViewer() {
  const imageRef = useRef<HTMLImageElement>(null);
  const maskRef = useRef<HTMLImageElement>(null);
  const sampleRef = useRef<HTMLCanvasElement>(null);
  const [showMask,setShowMask] = useState(true);
  const [showPoints,setShowPoints] = useState(true);
  const [loaded,setLoaded] = useState(false);
  const [points,setPoints] = useState<Point[]>([]);
  const [active,setActive] = useState<number|null>(null);
  const [zoom,setZoom] = useState(1);
  const [error,setError] = useState("");

  useEffect(()=>{
    const image=imageRef.current, mask=maskRef.current, canvas=sampleRef.current;
    if(!image||!mask||!canvas) return;
    const sample=()=>{
      if(!image.naturalWidth||!mask.naturalWidth) return;
      canvas.width=mask.naturalWidth; canvas.height=mask.naturalHeight;
      const ctx=canvas.getContext("2d",{willReadFrequently:true});
      if(!ctx) return;
      try { ctx.drawImage(mask,0,0); setLoaded(true); setError(""); }
      catch { setError("Segmentation mask could not be read."); }
    };
    if(image.complete&&mask.complete) sample();
    image.addEventListener("load",sample); mask.addEventListener("load",sample);
    image.addEventListener("error",()=>setError("Chest X-ray image failed to load."));
    mask.addEventListener("error",()=>setError("Matching lung segmentation failed to load."));
    return ()=>{image.removeEventListener("load",sample);mask.removeEventListener("load",sample);};
  },[]);

  const identify=(event: MouseEvent<HTMLDivElement>)=>{
    const image=imageRef.current, mask=maskRef.current, canvas=sampleRef.current;
    if(!image||!mask||!canvas||!loaded) return;
    const rect=image.getBoundingClientRect();
    const x=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
    const y=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
    const ctx=canvas.getContext("2d",{willReadFrequently:true});
    if(!ctx) return;
    const px=Math.min(canvas.width-1,Math.floor(x*canvas.width));
    const py=Math.min(canvas.height-1,Math.floor(y*canvas.height));
    const maskAlpha=ctx.getImageData(px,py,1,1).data[3];
    const structure=maskAlpha>10?(x<0.5?"Right lung":"Left lung"):"Outside segmented lung fields";
    const id=Date.now()+Math.floor(Math.random()*1000);
    setPoints(items=>[...items,{id,x,y,structure,note:""}]);
    setActive(id);
  };
  const updateNote=(id:number,note:string)=>setPoints(items=>items.map(p=>p.id===id?{...p,note}:p));

  return <div data-testid="xray-workspace" style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",background:"#050505",padding:"54px 20px 108px",overflow:"hidden"}}>
    <div style={{position:"relative",height:"100%",maxWidth:"100%",aspectRatio:"1 / 1",transform:`scale(${zoom})`,transformOrigin:"center",cursor:"crosshair"}} onClick={identify}>
      <img ref={imageRef} data-testid="xray-image" src={IMAGE} alt="JSRT chest X-ray with matching lung segmentation" style={{display:"block",height:"100%",width:"100%",objectFit:"contain",userSelect:"none",pointerEvents:"none"}}/>
      <img ref={maskRef} data-testid="xray-mask" src={MASK} alt="" style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"fill",opacity:showMask?0.48:0,pointerEvents:"none",mixBlendMode:"screen"}}/>
      {showPoints&&points.map(p=><div key={p.id} data-testid="xray-point" title={p.structure} style={{position:"absolute",left:`${p.x*100}%`,top:`${p.y*100}%`,width:14,height:14,borderRadius:"50%",border:"2px solid white",background:"#e6a23c",transform:"translate(-50%,-50%)",boxShadow:"0 0 0 4px #0008",pointerEvents:"none"}}/>)}
    </div>
    <canvas ref={sampleRef} data-testid="xray-mask-sampler" style={{display:"none"}}/>
    <div style={{position:"absolute",left:14,bottom:16,display:"flex",gap:6,flexWrap:"wrap",alignItems:"center",padding:9,border:"1px solid #333",borderRadius:14,background:"#0c0c0cf2"}}>
      <button style={{...button,background:showMask?"#292929":"#101010"}} onClick={()=>setShowMask(v=>!v)}>{showMask?"Hide segmentation":"Show segmentation"}</button>
      <button style={{...button,background:showPoints?"#292929":"#101010"}} onClick={()=>setShowPoints(v=>!v)}>{showPoints?"Hide points":"Show points"}</button>
      <button style={button} onClick={()=>setZoom(v=>Math.max(.6,v-.1))}>−</button><span style={{fontSize:10,color:"#aaa"}}>{Math.round(zoom*100)}%</span><button style={button} onClick={()=>setZoom(v=>Math.min(2,v+.1))}>＋</button>
      <button style={button} onClick={()=>{setPoints([]);setActive(null);}}>Clear points</button>
    </div>
    <div style={{position:"absolute",top:12,right:14,color:loaded?"#9b9":"#e99",fontSize:10}}>{loaded?"JSRT image + matching lung mask loaded":error||"Loading X-ray data…"}</div>
    <aside style={{position:"absolute",top:54,right:12,bottom:82,width:230,maxWidth:"34%",overflow:"auto",padding:12,border:"1px solid #292929",borderRadius:12,background:"#090909ed",color:"#ddd"}}>
      <div style={{fontSize:10,color:"#888",letterSpacing:".12em"}}>SEGMENTED STRUCTURES</div>
      <h3 style={{fontSize:15,fontWeight:550,margin:"8px 0"}}>Lungs</h3>
      <div style={{fontSize:11,color:"#aaa",lineHeight:1.6}}>Real JSRT reference mask · bilateral lung fields</div>
      <div style={{display:"flex",gap:7,marginTop:12,flexWrap:"wrap"}}><span style={{fontSize:10,color:"#8ed6df"}}>● Right lung</span><span style={{fontSize:10,color:"#efb36b"}}>● Left lung</span></div>
      <div style={{borderTop:"1px solid #292929",marginTop:12,paddingTop:10,fontSize:10,color:"#888"}}>CLICK THE X-RAY TO IDENTIFY A POINT</div>
      {points.length===0&&<p style={{fontSize:11,color:"#666"}}>No points yet. Click inside either lung to identify it, or outside to mark another finding.</p>}
      {points.map((p,i)=><div key={p.id} style={{padding:"9px 0",borderTop:"1px solid #222"}}>
        <button onClick={()=>setActive(p.id)} style={{...button,width:"100%",textAlign:"left",borderColor:active===p.id?"#888":"#303030"}}>Point {i+1} · {p.structure}</button>
        {active===p.id&&<><textarea aria-label={`Note for point ${i+1}`} value={p.note} onChange={e=>updateNote(p.id,e.target.value)} placeholder="Add a note…" style={{width:"100%",marginTop:7,minHeight:55,resize:"vertical",background:"#111",color:"#eee",border:"1px solid #333",borderRadius:8,padding:7,fontSize:11}}/><button style={{...button,marginTop:5}} onClick={()=>{setPoints(items=>items.filter(x=>x.id!==p.id));setActive(null);}}>Delete point</button></>}
      </div>)}
    </aside>
  </div>;
}
