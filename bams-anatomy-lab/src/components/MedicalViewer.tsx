import { useEffect, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import NiiVue, { SLICE_TYPE } from "@niivue/niivue";

type Pin = { labelId: number; name?: string; x: number; y: number; z: number; voxelCount?: number; coordinateSpace?: "voxel" | "mm" };
type PinDocument = { format?: string; coordinateSpace?: "voxel" | "mm"; pins: Pin[] };
type LabelInfo = { name_fr: string; name_en: string; name_ar: string; category: string; color: string };
type LabelMap = Record<number, LabelInfo>;
type DetectedStructure = { labelId: number; name: string; x: number; y: number; z: number; slice: number; voxelCount: number; coordinateSpace: "voxel" };

type Props = {
  scanFile: File | string | null;
  maskUrl: string;
  labelsUrl: string;
  pinsUrl: string;
  fallbackScanUrl?: string;
  fallbackMaskUrl?: string;
  showMasks?: boolean;
  maskOpacity?: number;
  maskColormap?: string;
  viewerRef: MutableRefObject<NiiVue | null>;
  windowPreset?: string;
  viewMode?: "single" | "multiplanar";
  plane?: "axial" | "coronal" | "sagittal";
  onSliceChange?: (slice: number) => void;
  onIdentified?: (label: string) => void;
  onStructuresReady?: (structures: DetectedStructure[]) => void;
  onStatus?: (status: string) => void;
};

const DEMO_SCAN = "https://niivue.com/demos/images/mni152.nii.gz";
const DEMO_MASK = "https://niivue.com/demos/images/aal.nii.gz";
const WINDOWS: Record<string, [number, number]> = {
  soft: [-160, 240], mediastinum: [-160, 240], lung: [-1000, 400], bone: [-300, 1500], brain: [30, 80],
};

function normalizeLabels(raw: any): LabelMap {
  const output: LabelMap = {};
  const entries = Array.isArray(raw?.labels) ? raw.labels : Array.isArray(raw) ? raw : null;
  if (entries) {
    entries.forEach((entry: any, index: number) => {
      const id = Number(raw?.I?.[index] ?? entry?.id ?? entry?.index ?? index);
      if (!Number.isFinite(id) || id === 0) return;
      const name = typeof entry === "string" ? entry : String(entry?.name ?? entry?.label ?? `Region ${id}`);
      const rgb = entry?.color ?? [raw?.R?.[index], raw?.G?.[index], raw?.B?.[index]];
      const color = Array.isArray(rgb) && rgb.every((v: unknown) => Number.isFinite(Number(v))) ? "#" + rgb.slice(0, 3).map((v: number) => Math.round(Number(v) > 1 ? Number(v) : Number(v) * 255).toString(16).padStart(2, "0")).join("") : "#9aa0aa";
      output[id] = { name_fr: name.replaceAll("_", " "), name_en: name.replaceAll("_", " "), name_ar: name, category: "AAL atlas", color };
    });
  } else if (raw && typeof raw === "object") {
    Object.entries(raw).forEach(([key, value]: [string, any]) => {
      const id = Number(key);
      if (!Number.isFinite(id) || !value || typeof value !== "object") return;
      output[id] = {
        name_fr: String(value.name_fr ?? value.name_en ?? value.name ?? key),
        name_en: String(value.name_en ?? value.name_fr ?? value.name ?? key),
        name_ar: String(value.name_ar ?? value.name_en ?? value.name ?? key),
        category: String(value.category ?? "Anatomical structure"),
        color: String(value.color ?? "#9aa0aa"),
      };
    });
  }
  return output;
}

export default function MedicalViewer({ scanFile, maskUrl, labelsUrl, pinsUrl, fallbackScanUrl = DEMO_SCAN, fallbackMaskUrl = DEMO_MASK, showMasks = true, maskOpacity = 0.48, maskColormap, viewerRef, windowPreset = "soft", plane = "axial", onSliceChange, onIdentified, onStructuresReady, onStatus }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [attached, setAttached] = useState(false);
  const callbacks = useRef({ onSliceChange, onIdentified, onStructuresReady, onStatus });
  const planeRef = useRef(plane);
  const labelsRef = useRef<LabelMap>({});
  const pinsRef = useRef<PinDocument>({ pins: [] });

  useEffect(() => { callbacks.current = { onSliceChange, onIdentified, onStructuresReady, onStatus }; }, [onSliceChange, onIdentified, onStatus]);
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

    const onImageLoaded = () => {
      if (!alive) return;
      nv.sliceType = SLICE_TYPE.AXIAL;
      nv.drawScene?.();
      setReady(true);
    };
    nv.addEventListener("imageLoaded", onImageLoaded);

    void nv.attachToCanvas(canvas).then(() => {
      if (!alive) return;
      nv.sliceType = SLICE_TYPE.AXIAL;
      nv.drawScene?.();
      setAttached(true);
    }).catch((e: unknown) => callbacks.current.onStatus?.(e instanceof Error ? e.message : "Viewer initialisation failed"));

    const onLocation = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      const values = detail?.values || [];
      const vox = detail?.vox || detail?.voxel || [];
      const atlasLabel = String(values?.[1]?.label ?? "");
      const labelId = Number(values?.[1]?.value ?? values?.[1]?.idx ?? values?.[1]);
      const metadata = labelsRef.current[labelId];
      const voxelPin = pinsRef.current.pins.find((item) => {
        if (item.coordinateSpace === "mm" && detail?.mm) return Math.hypot(item.x - detail.mm[0], item.y - detail.mm[1], item.z - detail.mm[2]) < 8;
        if (vox.length >= 3) return Math.hypot(item.x - Number(vox[0]), item.y - Number(vox[1]), item.z - Number(vox[2])) < 4;
        return false;
      });
      const pin = pinsRef.current.pins.find((item) => item.labelId === labelId) || voxelPin;
      const name = pin?.name || atlasLabel || metadata?.name_en || metadata?.name_fr;
      if (name) callbacks.current.onIdentified?.(name);
      else if (labelId === 0) callbacks.current.onIdentified?.("");
      const z = Number(vox?.[2] ?? values?.[2]?.value ?? values?.[2]);
      const volume = (viewerRef.current as any)?.volumes?.[0];
      const dims = volume?.dims || [];
      const count = Number(dims[3] ?? dims[2] ?? 200);
      if (Number.isFinite(z)) callbacks.current.onSliceChange?.(Math.round((z / Math.max(1, count - 1)) * 200));
    };
    nv.addEventListener("locationChange", onLocation);


    return () => {
      alive = false;
      nv.removeEventListener("locationChange", onLocation);
      nv.removeEventListener("imageLoaded", onImageLoaded);
      nv.destroy();
      viewerRef.current = null;
    };
  }, [viewerRef]);

  useEffect(() => {
    const nv = viewerRef.current as any;
    if (!nv || !attached) return;
    let cancelled = false;
    const name = typeof scanFile === "string" ? scanFile.split("/").pop() || "Anatomical scan" : scanFile?.name || "Anatomical scan";
    const [cal_min, cal_max] = WINDOWS[windowPreset] || WINDOWS.soft;
    callbacks.current.onStatus?.("Loading scan + segmentation…");

    const load = async () => {
      try {
        const [labelsResponse, pinsResponse] = await Promise.all([
          fetch(labelsUrl).then(async (response) => {
            if (response.ok) return response.json();
            return { labels: [] };
          }),
          fetch(pinsUrl).then((response) => response.ok ? response.json() : { pins: [] }).catch(() => ({ pins: [] })),
        ]);
        if (cancelled) return;
        labelsRef.current = normalizeLabels(labelsResponse);
        pinsRef.current = Array.isArray(pinsResponse) ? { pins: pinsResponse } : { pins: Array.isArray(pinsResponse?.pins) ? pinsResponse.pins : [] };
      } catch (error) {
        callbacks.current.onStatus?.("Label metadata unavailable · " + (error instanceof Error ? error.message : String(error)));
        labelsRef.current = {};
        pinsRef.current = { pins: [] };
      }

      const primaryScan = scanFile || DEMO_SCAN;
      const attempts = [{ scan: primaryScan, mask: maskUrl, fallback: false }];
      if (fallbackScanUrl && fallbackMaskUrl) attempts.push({ scan: fallbackScanUrl, mask: fallbackMaskUrl, fallback: true });
      let loaded = false;
      for (const attempt of attempts) {
        try {
          // Load the CT first. A broken/blocked overlay must never blank the diagnostic image.
          await nv.loadVolumes([
            { url: attempt.scan, name: attempt.fallback ? "MNI152 fallback" : name, colormap: "gray", opacity: 1.0, calMin: cal_min, calMax: cal_max },
          ]);
          if (cancelled) return;

          let overlayLoaded = false;
          if (attempt.mask) {
            try {
              if (maskColormap) await nv.addColormapFromUrl(labelsUrl, maskColormap);
              await nv.addVolume({ url: attempt.mask, name: "Anatomical segmentation", colormap: maskColormap || "actc", opacity: showMasks ? maskOpacity : 0.0, isNearestInterpolation: true });
              overlayLoaded = true;
            } catch (overlayError) {
              const reason = overlayError instanceof Error ? overlayError.message : String(overlayError);
              callbacks.current.onStatus?.("CT loaded; segmentation failed · " + reason);
              console.error("[BAMS CT] Segmentation overlay failed", { mask: attempt.mask, error: overlayError });
            }
          }
          if (cancelled) return;
          // If pins.json has no coordinates yet, derive one voxel-space centroid per
          // integer label from the loaded mask. Explicit pins.json entries take priority.
          const maskVolume = overlayLoaded ? nv.volumes?.[1] : undefined;
          const image = maskVolume?.img as ArrayLike<number> | undefined;
          const mdims = maskVolume?.dims || [];
          const nx = Number(mdims[1] || 0), ny = Number(mdims[2] || 0);
          if (!pinsRef.current.pins.length && image && nx > 0 && ny > 0) {
            const sums = new Map<number, { x: number; y: number; z: number; count: number }>();
            const planeSize = nx * ny;
            for (let index = 0; index < image.length; index++) {
              const labelId = Math.round(Number(image[index]));
              if (!labelId) continue;
              const point = sums.get(labelId) || { x: 0, y: 0, z: 0, count: 0 };
              point.x += index % nx;
              point.y += Math.floor(index / nx) % ny;
              point.z += Math.floor(index / planeSize);
              point.count++;
              sums.set(labelId, point);
            }
            pinsRef.current = {
              pins: Array.from(sums.entries()).map(([labelId, point]) => ({
                labelId,
                name: labelsRef.current[labelId]?.name_en,
                x: point.x / point.count,
                y: point.y / point.count,
                z: point.z / point.count,
                voxelCount: point.count,
                coordinateSpace: "voxel" as const,
              })),
            };
          }
          callbacks.current.onStructuresReady?.(pinsRef.current.pins.map(pin => ({
            labelId: pin.labelId,
            name: pin.name || labelsRef.current[pin.labelId]?.name_en || labelsRef.current[pin.labelId]?.name_fr || `Structure ${pin.labelId}`,
            x: pin.x, y: pin.y, z: pin.z,
            slice: Math.round((pin.z / Math.max(1, Number((nv.volumes?.[0]?.dims || [])[3] || 200) - 1)) * 200),
            voxelCount: pin.voxelCount || 0,
            coordinateSpace: "voxel" as const,
          })).filter(item => Boolean(labelsRef.current[item.labelId])));
          nv.sliceType = SLICE_TYPE.AXIAL;
          nv.drawScene?.();
          const volume = nv.volumes?.[0];
          const dims = volume?.dims || [];
          const zCount = Number(dims[3] ?? dims[2] ?? 200);
          const center = [Math.round((dims[1] || 1) / 2), Math.round((dims[2] || 1) / 2), Math.round((Math.max(1, zCount) - 1) / 2)];
          const mm = volume?.vox2mm?.(center);
          if (mm) nv.crosshairPos = mm;
          callbacks.current.onSliceChange?.(100);
          if (overlayLoaded) callbacks.current.onStatus?.(attempt.fallback ? "Fallback dataset loaded" : name.toLowerCase().includes("mni152") ? "MRI + AAL atlas loaded" : "CT + TotalSegmentator organ segmentation loaded");
          else if (!attempt.mask) callbacks.current.onStatus?.(name.toLowerCase().includes("mni152") ? "MRI volume loaded · MNI152 T1" : "CT volume loaded · no segmentation attached");
          else callbacks.current.onStatus?.("CT volume loaded · segmentation unavailable");
          setReady(true);
          loaded = true;
          break;
        } catch (error) {
          const reason = error instanceof Error ? error.message : String(error);
          callbacks.current.onStatus?.((attempt.fallback ? "Fallback load failed · " : "Dataset load failed · ") + reason);
          console.error("[BAMS CT] NIfTI load failed", { scan: attempt.scan, mask: attempt.mask, error });
        }
      }
      if (!loaded && !cancelled) callbacks.current.onStatus?.("CT DATA FAILED TO LOAD — check the error above and the dataset host.");
    };
    void load();
    return () => { cancelled = true; };
  }, [scanFile, maskUrl, labelsUrl, pinsUrl, fallbackScanUrl, fallbackMaskUrl, maskColormap, viewerRef, attached]);

  useEffect(() => {
    const nv = viewerRef.current as any;
    if (!nv || !ready) return;
    const [min, max] = WINDOWS[windowPreset] || WINDOWS.soft;
    const volume = nv.volumes?.[0];
    if (volume) { volume.cal_min = min; volume.cal_max = max; nv.updateGLVolume?.(); nv.drawScene?.(); }
  }, [windowPreset, ready, viewerRef]);

  useEffect(() => {
    const nv = viewerRef.current as any;
    if (!nv || !ready) return;
    if (nv.volumes?.[1]) void nv.setVolume?.(1, { opacity: showMasks ? maskOpacity : 0.0, colormap: maskColormap || "actc", isNearestInterpolation: true });
  }, [showMasks, maskOpacity, maskColormap, ready, viewerRef]);

  useEffect(() => {
    const nv = viewerRef.current as any;
    if (!nv || !ready) return;
    nv.sliceType = planeRef.current === "axial" ? SLICE_TYPE.AXIAL : planeRef.current === "coronal" ? SLICE_TYPE.CORONAL : SLICE_TYPE.SAGITTAL;
    nv.drawScene?.();
  }, [plane, ready, viewerRef]);

  return <canvas ref={canvasRef} className="ct-canvas" aria-label="Interactive grayscale anatomical scan with colored segmentation overlay" style={{ position: "absolute", inset: 0, display: "block", width: "100%", height: "100%", background: "#000", objectFit: "contain" }} />;
}
