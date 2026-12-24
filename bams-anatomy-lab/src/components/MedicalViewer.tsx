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
  mediastinum: [-160, 240], soft: [-160, 240], lung: [-1000, 400], bone: [-300, 1500], brain: [0, 100],
};

/** Shared NiiVue rendering surface. Loads the selected public or local NIfTI volume. */
export default function MedicalViewer({ scanFile, viewerRef, windowPreset = "mediastinum", viewMode = "single", plane = "axial", onSliceChange, onIdentified, onStatus }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const callbacks = useRef({ onSliceChange, onIdentified, onStatus });
  const viewModeRef = useRef(viewMode);
  const planeRef = useRef(plane);
  useEffect(() => { callbacks.current = { onSliceChange, onIdentified, onStatus }; }, [onSliceChange, onIdentified, onStatus]);
  useEffect(() => { viewModeRef.current = viewMode; planeRef.current = plane; }, [viewMode, plane]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const nv = new NiiVue({ backgroundColor: [0, 0, 0, 1] });
    nv.opts.isNearestInterpolation = false;
    nv.is3DCrosshairVisible = true;
    nv.isColorbarVisible = false;
    nv.isOrientCubeVisible = false;
    viewerRef.current = nv;
    let alive = true;
    void nv.attachToCanvas(canvas)
      .then(() => { if (alive) { nv.setSliceType(nv.sliceTypeAxial); nv.resizeListener(); setReady(true); } })
      .catch((e: unknown) => callbacks.current.onStatus?.(e instanceof Error ? e.message : "Viewer initialisation failed"));
    const onLocation = (event: Event) => {
      const d = (event as CustomEvent).detail;
      const vals = d?.values || [];
      const z = Number(d?.vox?.[2] ?? d?.voxel?.[2] ?? vals?.[2]?.value ?? vals?.[2]);
      const volume = (viewerRef.current as any)?.volumes?.[0];
      const zCount = Number(volume?.dims?.[3] ?? volume?.dims?.[2] ?? 200);
      if (Number.isFinite(z)) {
        const normalized = z >= 0 && z <= 1 ? z : z / Math.max(1, zCount - 1);
        callbacks.current.onSliceChange?.(Math.round(normalized * 200));
      }
      const found = vals.map((v: unknown) => typeof v === "string" ? v : (v as { label?: string })?.label).find(Boolean);
      if (found) callbacks.current.onIdentified?.(String(found));
    };
    nv.addEventListener("locationChange", onLocation);
    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => nv.resizeListener()) : null;
    if (canvas.parentElement) resizeObserver?.observe(canvas.parentElement);
    const handleResize = () => nv.resizeListener();
    window.addEventListener("resize", handleResize);
    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", handleResize);
      alive = false;
      nv.removeEventListener("locationChange", onLocation);
      nv.destroy();
      viewerRef.current = null;
    };
  }, [viewerRef]);

  useEffect(() => {
    const nv = viewerRef.current as any;
    if (!nv || !ready) return;
    const sliceTypeName = viewMode === "multiplanar" ? "sliceTypeMultiplanar" : ({ axial: "sliceTypeAxial", coronal: "sliceTypeCoronal", sagittal: "sliceTypeSagittal" } as const)[plane];
    const sliceType = nv[sliceTypeName];
    if (sliceType !== undefined) nv.setSliceType(sliceType);
  }, [ready, viewMode, plane, viewerRef]);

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
      .then(() => {
        // Keep the first rendered frame axial; never expose NiiVue's default four-pane layout.
        nv.setSliceType(nv.sliceTypeAxial);
        const sliceTypeName = viewModeRef.current === "multiplanar" ? "sliceTypeMultiplanar" : ({ axial: "sliceTypeAxial", coronal: "sliceTypeCoronal", sagittal: "sliceTypeSagittal" } as const)[planeRef.current];
        const sliceType = nv[sliceTypeName];
        if (sliceType !== undefined) nv.setSliceType(sliceType);
        const zCount = Number(nv.volumes?.[0]?.dims?.[3] ?? nv.volumes?.[0]?.dims?.[2] ?? 200);
        const middleVoxel = Math.round((Math.max(1, zCount) - 1) / 2);
        callbacks.current.onSliceChange?.(100);
        if (nv.setCrosshairPos && nv.volumes?.[0]?.vox2mm) {
          const dims = nv.volumes[0].dims || [];
          const center = [Math.round((dims[1] || 1) / 2), Math.round((dims[2] || 1) / 2), middleVoxel];
          const mm = nv.volumes[0].vox2mm(center);
          if (mm) nv.setCrosshairPos(mm);
        }
        callbacks.current.onStatus?.("Loaded · " + name);
      })
      .catch((e: unknown) => callbacks.current.onStatus?.("Scan load failed · " + (e instanceof Error ? e.message : String(e))));
  }, [scanFile, ready, viewerRef]);

  return <canvas ref={canvasRef} className="ct-canvas" aria-label="Interactive medical scan viewer" />;
}
