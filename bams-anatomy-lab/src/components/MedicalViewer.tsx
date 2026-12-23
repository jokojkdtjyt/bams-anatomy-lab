import { useEffect, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import NiiVue from "@niivue/niivue";

type Props = {
  scanFile: File | string | null;
  viewerRef: MutableRefObject<NiiVue | null>;
  onSliceChange?: (slice: number) => void;
  onIdentified?: (label: string) => void;
  onStatus?: (status: string) => void;
};

/** Shared NiiVue rendering surface used by both Atlas and Clinical Case layouts. */
export default function MedicalViewer({ scanFile, viewerRef, onSliceChange, onIdentified, onStatus }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const callbacks = useRef({ onSliceChange, onIdentified, onStatus });
  useEffect(() => { callbacks.current = { onSliceChange, onIdentified, onStatus }; }, [onSliceChange, onIdentified, onStatus]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const nv = new NiiVue({ backgroundColor: [0.025, 0.035, 0.05, 1] });
    nv.is3DCrosshairVisible = true;
    nv.isColorbarVisible = false;
    nv.isOrientCubeVisible = true;
    viewerRef.current = nv;
    let alive = true;
    void nv.attachToCanvas(canvas)
      .then(() => { if (alive) { setReady(true); callbacks.current.onStatus?.("Viewer ready · choose a scan"); } })
      .catch((e: unknown) => callbacks.current.onStatus?.(e instanceof Error ? e.message : "Viewer initialisation failed"));
    const onLocation = (event: Event) => {
      const d = (event as CustomEvent).detail;
      const vals = d?.values || [];
      const z = Number(d?.vox?.[2] ?? d?.voxel?.[2] ?? vals?.[2]?.value ?? vals?.[2]);
      if (Number.isFinite(z)) callbacks.current.onSliceChange?.(Math.round(z));
      const label = vals.map((v: unknown) => typeof v === "string" ? v : (v as { label?: string })?.label).find(Boolean);
      if (label) callbacks.current.onIdentified?.(String(label));
    };
    nv.addEventListener("locationChange", onLocation);
    return () => {
      alive = false;
      nv.removeEventListener("locationChange", onLocation);
      nv.destroy();
      viewerRef.current = null;
    };
  }, [viewerRef]);

  useEffect(() => {
    const nv = viewerRef.current;
    if (!nv || !ready || !scanFile) return;
    const scanName = typeof scanFile === "string" ? "CT_Abdo.nii.gz" : scanFile.name;
    void nv.loadVolumes([{ url: scanFile, name: scanName, colormap: "gray", calMin: -160, calMax: 240 }])
      .then(() => callbacks.current.onStatus?.("Clean CT loaded"))
      .catch((e: unknown) => callbacks.current.onStatus?.(e instanceof Error ? e.message : "Could not load scan"));
  }, [scanFile, viewerRef, ready]);

  return <canvas ref={canvasRef} className="ct-canvas" aria-label="Interactive medical scan viewer" />;
}
