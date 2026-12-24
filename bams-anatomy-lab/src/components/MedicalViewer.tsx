import { useEffect, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import NiiVue from "@niivue/niivue";

type Props = {
  scanFile: File | string | null;
  viewerRef: MutableRefObject<NiiVue | null>;
  windowPreset?: string;
  onSliceChange?: (slice: number) => void;
  onIdentified?: (label: string) => void;
  onStatus?: (status: string) => void;
};

const WINDOWS: Record<string, [number, number]> = {
  mediastinum: [-160, 240], soft: [-160, 240], lung: [-1000, 400], bone: [-300, 1500], brain: [0, 100],
};

/** Shared NiiVue rendering surface. Loads the selected public or local NIfTI volume. */
export default function MedicalViewer({ scanFile, viewerRef, windowPreset = "mediastinum", onSliceChange, onIdentified, onStatus }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const callbacks = useRef({ onSliceChange, onIdentified, onStatus });
  const latestScan = useRef<File | string | null>(scanFile);
  const latestWindow = useRef(windowPreset);
  useEffect(() => { callbacks.current = { onSliceChange, onIdentified, onStatus }; }, [onSliceChange, onIdentified, onStatus]);
  useEffect(() => { latestScan.current = scanFile; }, [scanFile]);
  useEffect(() => { latestWindow.current = windowPreset; }, [windowPreset]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const nv = new NiiVue({ backgroundColor: [0.025, 0.035, 0.05, 1], isColorbar: false });
    nv.is3DCrosshairVisible = true;
    nv.isColorbarVisible = false;
    nv.isOrientCubeVisible = true;
    viewerRef.current = nv;
    let alive = true;
    const loadSelected = async () => {
      const source = latestScan.current;
      if (!source) return;
      const [calMin, calMax] = WINDOWS[latestWindow.current] || WINDOWS.mediastinum;
      callbacks.current.onStatus?.("Loading scan volume…");
      try {
        await nv.loadVolumes([{
          url: source,
          name: typeof source === "string" ? source.split("/").pop() || "Course scan" : source.name,
          colormap: "gray",
          cal_min: calMin,
          cal_max: calMax,
        } as any]);
        if (alive) callbacks.current.onStatus?.("Scan loaded · ready to explore");
      } catch (e) {
        if (alive) callbacks.current.onStatus?.("Scan load failed · " + (e instanceof Error ? e.message : String(e)));
      }
    };
    void nv.attachToCanvas(canvas)
      .then(async () => {
        if (!alive) return;
        setReady(true);
        await loadSelected();
      })
      .catch((e: unknown) => callbacks.current.onStatus?.(e instanceof Error ? e.message : "Viewer initialisation failed"));
    const onLocation = (event: Event) => {
      const d = (event as CustomEvent).detail;
      const vals = d?.values || [];
      const z = Number(d?.vox?.[2] ?? d?.voxel?.[2] ?? vals?.[2]?.value ?? vals?.[2]);
      if (Number.isFinite(z)) callbacks.current.onSliceChange?.(Math.round(z));
      const found = vals.map((v: unknown) => typeof v === "string" ? v : (v as { label?: string })?.label).find(Boolean);
      if (found) callbacks.current.onIdentified?.(String(found));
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
    const nv = viewerRef.current as any;
    if (!nv || !ready || !scanFile) return;
    const [cal_min, cal_max] = WINDOWS[windowPreset] || WINDOWS.mediastinum;
    if (nv.volumes?.length) {
      nv.volumes[0].cal_min = cal_min;
      nv.volumes[0].cal_max = cal_max;
      nv.updateGLVolume?.();
    }
  }, [windowPreset, scanFile, ready, viewerRef]);

  useEffect(() => {
    const nv = viewerRef.current as any;
    if (!nv || !ready || !scanFile) return;
    const name = typeof scanFile === "string" ? scanFile.split("/").pop() || "Course scan" : scanFile.name;
    const [cal_min, cal_max] = WINDOWS[windowPreset] || WINDOWS.mediastinum;
    callbacks.current.onStatus?.("Loading " + name + "…");
    void nv.loadVolumes([{ url: scanFile, name, colormap: "gray", cal_min, cal_max }])
      .then(() => callbacks.current.onStatus?.("Loaded · " + name))
      .catch((e: unknown) => callbacks.current.onStatus?.("Scan load failed · " + (e instanceof Error ? e.message : String(e))));
  }, [scanFile, ready, viewerRef]);

  return <canvas ref={canvasRef} className="ct-canvas" aria-label="Interactive medical scan viewer" />;
}
