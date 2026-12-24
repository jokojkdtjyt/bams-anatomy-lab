import { useEffect, useMemo, useRef, useState } from "react";
import NiiVue from "@niivue/niivue";
import MedicalViewer from "./MedicalViewer";

type Language = "fr" | "en" | "ar";
type Region = "abdomen" | "chest" | "brain";
type Plane = "axial" | "coronal" | "sagittal";
type Drawer = "fiche" | "3d" | "slice" | null;

const SCANS: Record<Region, { label: string; url: string; window: string }> = {
  abdomen: { label: "Tronc / Abdomen", url: "https://niivue.github.io/niivue-demo-images/CT_Abdo.nii.gz", window: "soft" },
  chest: { label: "Thorax / Poumon", url: "https://niivue.github.io/niivue-demo-images/CT_AVM.nii.gz", window: "lung" },
  brain: { label: "Tête / Cerveau", url: "https://niivue.github.io/niivue-demo-images/mni152.nii.gz", window: "brain" },
};
const STRUCTURES = [
  { id: "aorta", label: "Aorte abdominale", x: 52, y: 54, slice: 105 },
  { id: "liver", label: "Foie", x: 68, y: 36, slice: 95 },
  { id: "spleen", label: "Rate", x: 31, y: 39, slice: 95 },
  { id: "kidney", label: "Rein droit", x: 69, y: 59, slice: 105 },
  { id: "bowel", label: "Jéjuno-iléon", x: 48, y: 63, slice: 125 },
];

const buttonStyle: React.CSSProperties = {
  border: "1px solid rgba(255,255,255,.13)", borderRadius: 999, background: "rgba(255,255,255,.055)",
  color: "#e8edf4", padding: "8px 12px", fontSize: 11, cursor: "pointer", whiteSpace: "nowrap",
};

export default function CTExplorer() {
  const viewerRef = useRef<NiiVue | null>(null);
  const [region, setRegion] = useState<Region>("abdomen");
  const [workspace, setWorkspace] = useState<"atlas" | "cases">("atlas");
  const [language, setLanguage] = useState<Language>("fr");
  const [plane, setPlane] = useState<Plane>("axial");
  const [windowPreset, setWindowPreset] = useState("soft");
  const [display, setDisplay] = useState<"masks" | "clean" | "pins">("pins");
  const [quiz, setQuiz] = useState(false);
  const [selected, setSelected] = useState("aorta");
  const [slice, setSlice] = useState(100);
  const [zoom, setZoom] = useState(1);
  const [drawer, setDrawer] = useState<Drawer>(null);
  const [status, setStatus] = useState("Initialisation du scanner…");

  const scan = SCANS[region];
  const active = useMemo(() => STRUCTURES.find((item) => item.id === selected) || STRUCTURES[0], [selected]);

  useEffect(() => {
    const exit = () => window.dispatchEvent(new CustomEvent("bams:ct-exit"));
    return () => { void exit; };
  }, []);

  const changeRegion = (value: Region) => {
    setRegion(value);
    setWindowPreset(SCANS[value].window);
    setSlice(100);
    setStatus("Chargement du volume…");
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
    if (mm) nv.setCrosshairPos?.(mm);
  };

  const changePlane = (value: Plane) => {
    setPlane(value);
    const nv = viewerRef.current as any;
    const key = value === "axial" ? "sliceTypeAxial" : value === "coronal" ? "sliceTypeCoronal" : "sliceTypeSagittal";
    if (nv && nv[key] !== undefined) nv.setSliceType(nv[key]);
  };

  const changeWindow = (value: string) => {
    setWindowPreset(value);
    const nv = viewerRef.current as any;
    const limits: Record<string, [number, number]> = { soft: [-160, 240], lung: [-1000, 400], bone: [-300, 1500], brain: [0, 100] };
    const volume = nv?.volumes?.[0];
    if (volume) {
      [volume.cal_min, volume.cal_max] = limits[value] || limits.soft;
      nv.updateGLVolume?.();
    }
  };

  return (
    <section className="ct-explorer ct-black-screen" style={{ position: "fixed", inset: 0, zIndex: 9999, width: "100vw", height: "100dvh", overflow: "hidden", background: "#000", color: "#f8fafc", display: "flex", flexDirection: "column", fontFamily: "Inter, system-ui, sans-serif" }}>
      <header style={{ position: "relative", zIndex: 20, height: 62, minHeight: 62, display: "flex", alignItems: "center", gap: 12, padding: "0 18px", background: "rgba(8,10,13,.88)", borderBottom: "1px solid rgba(255,255,255,.09)", backdropFilter: "blur(20px)", overflowX: "auto" }}>
        <button style={{ ...buttonStyle, padding: "8px 13px" }} onClick={() => window.dispatchEvent(new CustomEvent("bams:ct-exit"))}>← 3D anatomy</button>
        <select aria-label="Region" value={region} onChange={(e) => changeRegion(e.target.value as Region)} style={{ ...buttonStyle, background: "#11161d", maxWidth: 170 }}>
          <option value="abdomen">Tronc / Abdomen</option><option value="chest">Thorax / Poumon</option><option value="brain">Tête / Cerveau</option>
        </select>
        <div style={{ display: "flex", gap: 4, padding: 3, border: "1px solid #ffffff18", borderRadius: 999 }}>
          <button style={{ ...buttonStyle, border: 0, background: workspace === "atlas" ? "#ffffff1b" : "transparent" }} onClick={() => setWorkspace("atlas")}>Normal Atlas</button>
          <button style={{ ...buttonStyle, border: 0, background: workspace === "cases" ? "#ffffff1b" : "transparent" }} onClick={() => setWorkspace("cases")}>Clinical Cases</button>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 9, marginLeft: "auto", whiteSpace: "nowrap", fontSize: 11 }}>
          <span style={{ color: "#fff" }}>● {active.label}</span>
          <button style={buttonStyle} onClick={() => setDrawer("fiche")}>Fiche</button>
        </div>
        <div style={{ display: "flex", gap: 3 }}>
          {(["fr", "en", "ar"] as Language[]).map((item) => <button key={item} style={{ ...buttonStyle, padding: "7px 9px", background: language === item ? "#ffffff20" : "transparent" }} onClick={() => setLanguage(item)}>{item.toUpperCase()}</button>)}
        </div>
      </header>

      <main style={{ position: "relative", flex: 1, minHeight: 0, overflow: "hidden", background: "#000" }}>
        <div style={{ position: "absolute", inset: 0, background: "#000", overflow: "hidden" }}>
          <div style={{ position: "absolute", inset: 0, transform: `scale(${zoom})`, transformOrigin: "center center" }}>
            <MedicalViewer scanFile={scan.url} viewerRef={viewerRef} windowPreset={windowPreset} viewMode="single" plane={plane} onSliceChange={setSlice} onStatus={setStatus} />
          </div>
          {display === "pins" && workspace === "atlas" && (
            <svg viewBox="0 0 1000 700" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} aria-label="Anatomical reference pins">
              {STRUCTURES.map((item) => {
                const x = item.x * 10, y = item.y * 7, side = x > 520 ? -1 : 1, labelX = x + side * 120, labelY = y - 38;
                return <g key={item.id} onClick={() => setSelected(item.id)} style={{ cursor: "pointer", pointerEvents: "auto" }}>
                  <path d={`M ${x} ${y} L ${x + side * 38} ${y - 16} L ${labelX} ${labelY}`} stroke="rgba(255,255,255,.9)" strokeWidth="1.7" fill="none" />
                  <circle cx={x} cy={y} r="5.5" fill="#fff" stroke="#dcecff" strokeWidth="2" style={{ filter: "drop-shadow(0 0 7px #fff)" }} />
                  <rect x={side > 0 ? labelX : labelX - 142} y={labelY - 13} width="142" height="26" rx="13" fill="#151a22" stroke="#ffffff50" />
                  <text x={side > 0 ? labelX + 10 : labelX - 132} y={labelY + 4} fill="#fff" fontSize="12">{item.label}</text>
                </g>;
              })}
            </svg>
          )}
        </div>

        <div style={{ position: "absolute", top: 18, left: 20, zIndex: 5, color: "#aeb8c6", fontSize: 10, letterSpacing: ".12em", textTransform: "uppercase", pointerEvents: "none" }}>{scan.label} <span style={{ marginLeft: 12, color: "#7890a6" }}>· {status}</span></div>

        <div style={{ position: "absolute", left: "50%", bottom: 78, transform: "translateX(-50%)", zIndex: 10, display: "flex", alignItems: "center", gap: 12, width: "min(640px,94vw)", padding: "10px 16px", borderRadius: 999, border: "1px solid #ffffff20", background: "rgba(17,21,28,.88)", backdropFilter: "blur(22px)", boxShadow: "0 10px 40px #0009" }}>
          <span style={{ fontSize: 9, color: "#b9c4d1", whiteSpace: "nowrap" }}>SLICE {slice} / 200</span>
          <input aria-label="Slice scrubber" type="range" min="0" max="200" value={slice} onChange={(e) => jumpToSlice(Number(e.target.value))} style={{ flex: 1, minWidth: 40, accentColor: "#fff" }} />
          <button style={buttonStyle} onClick={() => setZoom((v) => Math.max(.5, v - .1))}>−</button><span style={{ fontSize: 10, minWidth: 35 }}>{Math.round(zoom * 100)}%</span><button style={buttonStyle} onClick={() => setZoom((v) => Math.min(2, v + .1))}>＋</button>
        </div>

        <footer style={{ position: "absolute", left: "50%", bottom: 15, transform: "translateX(-50%)", zIndex: 12, display: "flex", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: 6, width: "min(920px,96vw)", padding: "8px 10px", border: "1px solid #ffffff1c", borderRadius: 18, background: "rgba(17,21,28,.9)", backdropFilter: "blur(24px)", boxShadow: "0 12px 48px #000a" }}>
          <button style={{ ...buttonStyle, background: display === "masks" ? "#ffffff24" : "transparent" }} onClick={() => setDisplay("masks")}>Couleur / Masks</button>
          <button style={{ ...buttonStyle, background: display === "clean" ? "#ffffff24" : "transparent" }} onClick={() => setDisplay("clean")}>Scanner / Clean</button>
          <button style={{ ...buttonStyle, background: display === "pins" ? "#ffffff24" : "transparent" }} onClick={() => setDisplay("pins")}>IMAIOS Pins</button>
          <button style={{ ...buttonStyle, background: quiz ? "#ffffff24" : "transparent" }} onClick={() => setQuiz((v) => !v)}>Quiz</button>
          <span style={{ width: 1, height: 24, background: "#ffffff20", margin: "0 4px" }} />
          {(["axial", "coronal", "sagittal"] as Plane[]).map((item) => <button key={item} style={{ ...buttonStyle, background: plane === item ? "#ffffff24" : "transparent" }} onClick={() => changePlane(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}
          <select aria-label="Window preset" value={windowPreset} onChange={(e) => changeWindow(e.target.value)} style={{ ...buttonStyle, background: "#11161d" }}>
            <option value="soft">Parties molles</option><option value="lung">Poumon</option><option value="bone">Os</option>
          </select>
          <button style={buttonStyle} onClick={() => setDrawer("slice")}>Sur la coupe</button>
          <button style={buttonStyle} onClick={() => setDrawer("fiche")}>Fiche</button>
          <button style={buttonStyle} onClick={() => setDrawer("3d")}>3D</button>
        </footer>

        {display === "masks" && <div style={{ position: "absolute", top: 58, left: "50%", transform: "translateX(-50%)", zIndex: 8, padding: "8px 14px", borderRadius: 99, border: "1px solid #ffffff22", background: "#10151ddd", color: "#b8c4d2", fontSize: 10 }}>Segmentation labels are not loaded · TotalSegmentator data required</div>}
        {quiz && <div style={{ position: "absolute", right: 20, top: 60, zIndex: 8, padding: 12, borderRadius: 12, background: "#10151ddd", border: "1px solid #ffffff20", fontSize: 11 }}>Quiz mode · Select a pin to reveal its name</div>}
        {workspace === "cases" && <div style={{ position: "absolute", top: 60, right: 20, zIndex: 8, padding: 14, maxWidth: 260, borderRadius: 12, background: "#10151ddd", border: "1px solid #ffffff20", fontSize: 11 }}>Clinical case library · teaching markers are illustrative, not confirmed findings.</div>}
      </main>

      {drawer && <div onClick={() => setDrawer(null)} style={{ position: "fixed", inset: 0, zIndex: 30, display: "flex", alignItems: "flex-end", justifyContent: "center", background: "#0009", backdropFilter: "blur(5px)" }}>
        <section onClick={(e) => e.stopPropagation()} style={{ width: "min(620px,100vw)", maxHeight: "70dvh", overflow: "auto", padding: 24, border: "1px solid #ffffff20", borderBottom: 0, borderRadius: "22px 22px 0 0", background: "#10151d", color: "#f4f7fb", boxShadow: "0 -18px 60px #000a" }}>
          <button style={{ ...buttonStyle, float: "right" }} onClick={() => setDrawer(null)}>Close ×</button>
          <div style={{ color: "#8190a2", fontSize: 9, letterSpacing: ".14em", marginTop: 20 }}>{drawer === "fiche" ? "STRUCTURE PROFILE" : drawer === "3d" ? "3D ANATOMY" : "CURRENT SLICE"}</div>
          <h2 style={{ fontSize: 22, margin: "10px 0" }}>{drawer === "fiche" ? active.label : drawer === "3d" ? "3D structure view" : "Structures sur la coupe"}</h2>
          <p style={{ color: "#aab5c3", fontSize: 12, lineHeight: 1.6 }}>{drawer === "fiche" ? "Structure profile panel. Verified origins, course, relations and branches can be added here." : drawer === "3d" ? "The 3D anatomy viewer remains a separate workspace. Use the Back control to return to the 3D anatomy view." : STRUCTURES.map((item) => item.label).join(" · ")}</p>
          {drawer === "slice" && STRUCTURES.map((item) => <button key={item.id} onClick={() => { setSelected(item.id); jumpToSlice(item.slice); setDrawer(null); }} style={{ ...buttonStyle, display: "block", width: "100%", textAlign: "left", marginTop: 6 }}>{item.label} · slice {item.slice}</button>)}
        </section>
      </div>}
    </section>
  );
}
