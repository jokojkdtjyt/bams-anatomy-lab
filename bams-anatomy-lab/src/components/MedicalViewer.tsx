import { useEffect, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import NiiVue from "@niivue/niivue";

type Props = {
  scanFile: File | string | null;
  viewerRef: MutableRefObject<NiiVue | null>;
  windowPreset?: string;
  viewMode?: "single" | "multiplanar";
  plane?: "axial" | "coronal" | "sagittal";
  onSliceChange?: (slice: number) => void;
  onIdentified?: (label: string) => void;
  onStatus?: (status: string) => void;
};

const WINDOWS: Record<string, [number, number]> = {
  soft: [-160, 240], mediastinum: [-160, 240], lung: [-1000, 400], bone: [-300, 1500], brain: [0, 100],
};

export default function MedicalViewer({ scanFile, viewerRef, windowPreset = "soft", plane = "axial", onSliceChange, onIdentified, onStatus }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [attached, setAttached] = useState(false);
  const callbacks = useRef({ onSliceChange, onIdentified, onStatus });
  const planeRef = useRef(plane);

  useEffect(() => { callbacks.current = { onSliceChange, onIdentified, onStatus }; }, [onSliceChange, onIdentified, onStatus]);
  useEffect(() => { planeRef.current = plane; }, [plane]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const nv = new NiiVue({ backgroundColor: [0, 0, 0, 1] } as any) as any;
    nv.opts.isNearestInterpolation = false;
    nv.is3DCrosshairVisible = false;
    nv.isColorbarVisible = false;
    nv.isOrientCubeVisible = false;
    viewerRef.current = nv as NiiVue;
    let alive = true;

    // NiiVue's imageLoaded event is the authoritative point to force the single axial viewport.
    const onImageLoaded = () => {
      if (!alive) return;
      nv.setSliceType(nv.sliceTypeAxial);
      nv.resizeListener();
      setReady(true);
    };
    nv.addEventListener("imageLoaded", onImageLoaded);

    void nv.attachToCanvas(canvas).then(() => {
      if (!alive) return;
      nv.setSliceType(nv.sliceTypeAxial);
      nv.resizeListener();
      setAttached(true);
    }).catch((e: unknown) => callbacks.current.onStatus?.(e instanceof Error ? e.message : "Viewer initialisation failed"));

    const onLocation = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      const values = detail?.values || [];
      const z = Number(detail?.vox?.[2] ?? detail?.voxel?.[2] ?? values?.[2]?.value ?? values?.[2]);
      const volume = (viewerRef.current as any)?.volumes?.[0];
      const count = Number(volume?.dims?.[3] ?? volume?.dims?.[2] ?? 200);
      if (Number.isFinite(z)) callbacks.current.onSliceChange?.(Math.round((z / Math.max(1, count - 1)) * 200));
      const label = values.map((v: unknown) => typeof v === "string" ? v : (v as { label?: string })?.label).find(Boolean);
      if (label) callbacks.current.onIdentified?.(String(label));
    };
    nv.addEventListener("locationChange", onLocation);

    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => nv.resizeListener()) : null;
    if (canvas.parentElement) resizeObserver?.observe(canvas.parentElement);
    const onResize = () => nv.resizeListener();
    window.addEventListener("resize", onResize);

    return () => {
      alive = false;
      resizeObserver?.disconnect();
      window.removeEventListener("resize", onResize);
      nv.removeEventListener("locationChange", onLocation);
      nv.removeEventListener("imageLoaded", onImageLoaded);
      nv.destroy();
      viewerRef.current = null;
    };
  }, [viewerRef]);

  useEffect(() => {
    const nv = viewerRef.current as any;
    if (!nv || !attached || !scanFile) return;
    const name = typeof scanFile === "string" ? scanFile.split("/").pop() || "CT volume" : scanFile.name;
    const [cal_min, cal_max] = WINDOWS[windowPreset] || WINDOWS.soft;
    callbacks.current.onStatus?.("Loading " + name + "…");
    const load = async () => {
      try {
        await nv.loadVolumes([{ url: scanFile, name, colormap: "gray", cal_min, cal_max }]);
        // Fallback for NiiVue builds where imageLoaded fires before the event listener is attached.
        nv.setSliceType(nv.sliceTypeAxial);
        nv.resizeListener();
        const volume = nv.volumes?.[0];
        const dims = volume?.dims || [];
        const zCount = Number(dims[3] ?? dims[2] ?? 200);
        const center = [Math.round((dims[1] || 1) / 2), Math.round((dims[2] || 1) / 2), Math.round((Math.max(1, zCount) - 1) / 2)];
        const mm = volume?.vox2mm?.(center);
        if (mm) nv.setCrosshairPos?.(mm);
        callbacks.current.onSliceChange?.(100);
        callbacks.current.onStatus?.("Loaded · " + name);
        setReady(true);
      } catch (e) {
        callbacks.current.onStatus?.("Scan load failed · " + (e instanceof Error ? e.message : String(e)));
      }
    };
    void load();
  }, [scanFile, windowPreset, viewerRef, attached]);

  useEffect(() => {
    const nv = viewerRef.current as any;
    if (!nv || !ready) return;
    const sliceTypeName = planeRef.current === "axial" ? "sliceTypeAxial" : planeRef.current === "coronal" ? "sliceTypeCoronal" : "sliceTypeSagittal";
    const sliceType = nv[sliceTypeName];
    if (sliceType !== undefined) nv.setSliceType(sliceType);
  }, [plane, ready, viewerRef]);

  return <canvas ref={canvasRef} className="ct-canvas" aria-label="Single-slice interactive CT viewer" style={{ position: "absolute", inset: 0, display: "block", width: "100%", height: "100%", background: "#000", objectFit: "contain" }} />;
}
