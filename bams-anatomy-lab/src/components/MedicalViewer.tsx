import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import NiiVue, { SLICE_TYPE } from "@niivue/niivue";
import { download } from "@/lib/download";
import { reducedMotion } from "@/lib/feel";

type Vec = [number, number, number];
export type Plane = "axial" | "coronal" | "sagittal";
export type ScanStructure = { id: number; name: string; color: string; volume: number; point: Vec; low: Vec; high: Vec };

export type ScanHandle = {
  /** Travels through the slices to a structure and closes in on it. */
  goTo: (item: ScanStructure) => void;
  /** Shows the slice of a structure without giving away where it is. */
  showSlice: (item: ScanStructure) => void;
  setSlice: (index: number) => void;
  zoom: (factor: number) => void;
  reset: () => void;
  /** Position on the page of a voxel of the scan, or null when it is not on this slice. */
  project: (voxel: Vec) => { x: number; y: number } | null;
};

type Props = {
  scan: string | File;
  mask: string;
  labels: string;
  window: [number, number] | null;
  plane: Plane;
  colors: boolean;
  opacity: number;
  selected: number | null;
  cross: boolean;
  onReady: (items: ScanStructure[]) => void;
  onProgress: (percent: number) => void;
  onFail: (message: string) => void;
  onSlice: (index: number, count: number) => void;
  onPick: (item: ScanStructure | null) => void;
  onHover: (item: ScanStructure | null, x: number, y: number) => void;
  ref?: Ref<ScanHandle>;
};

const AXIS: Record<Plane, 0 | 1 | 2> = { sagittal: 0, coronal: 1, axial: 2 };
const SLICES = { axial: SLICE_TYPE.AXIAL, coronal: SLICE_TYPE.CORONAL, sagittal: SLICE_TYPE.SAGITTAL };
const DRAG_CLICK_AND_PAN = 10;

const WORDS: Record<string, string> = {
  Cerebelum: "Cerebellum", Sup: "superior", Inf: "inferior", Mid: "middle", Med: "medial", Medial: "medial", Orb: "orbital", Oper: "opercular", Tri: "triangular",
  Ant: "anterior", Post: "posterior", Supp: "Supplementary", Motor: "motor", Area: "area", Pole: "pole", Lobule: "lobule", ParaHippocampal: "Parahippocampal", SupraMarginal: "Supramarginal",
};
/** "Frontal_Sup_Orb_L" becomes "Frontal superior orbital, left". */
function readable(name: string) {
  const words = name.trim().split(/[_ ]+/);
  const side = { L: ", left", R: ", right" }[words.at(-1) ?? ""];
  if (!side) return words.length > 1 && !name.includes("_") ? name : words.map((word) => WORDS[word] ?? word).join(" ");
  return words.slice(0, -1).map((word) => WORDS[word] ?? word).join(" ") + side;
}

type Label = { name: string; rgb: Vec };
function readLabels(raw: any): Map<number, Label> {
  const out = new Map<number, Label>();
  if (Array.isArray(raw?.labels)) raw.labels.forEach((name: string, i: number) => {
    const id = Number(raw.I?.[i] ?? i);
    if (id) out.set(id, { name: readable(name), rgb: [raw.R[i], raw.G[i], raw.B[i]] });
  });
  else Object.entries(raw ?? {}).forEach(([key, value]: [string, any]) => {
    const hex = parseInt(String(value?.color ?? "#9aa0aa").slice(1), 16);
    if (Number(key) && value?.name_en) out.set(Number(key), { name: value.name_en, rgb: [hex >> 16, (hex >> 8) & 255, hex & 255] });
  });
  return out;
}

const apply = (m: number[][], v: ArrayLike<number>): Vec => [0, 1, 2].map((r) => m[r][0] * v[0] + m[r][1] * v[1] + m[r][2] * v[2] + m[r][3]) as Vec;
function invert(m: number[][]) {
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g) || 1;
  const r = [[e * i - f * h, c * h - b * i, b * f - c * e], [f * g - d * i, a * i - c * g, c * d - a * f], [d * h - e * g, b * g - a * h, a * e - b * d]].map((row) => row.map((v) => v / det));
  return r.map((row) => [...row, -(row[0] * m[0][3] + row[1] * m[1][3] + row[2] * m[2][3])]);
}

/** One representative point per label: a real voxel of it, on the slice where it is largest. */
function measure(volume: any, labels: Map<number, Label>): ScanStructure[] {
  const image = volume.img as ArrayLike<number>;
  const [nx, ny, nz] = [volume.dims[1], volume.dims[2], volume.dims[3]] as Vec;
  const size = Math.max(0, ...labels.keys()) + 1;
  const area = new Uint32Array(size * nz), sumX = new Float64Array(size * nz), sumY = new Float64Array(size * nz);
  const low = new Int32Array(size * 3).fill(1e9), high = new Int32Array(size * 3).fill(-1);
  let at = 0;
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const id = image[at++];
    if (!id || id >= size) continue;
    const k = id * nz + z, b = id * 3;
    area[k]++; sumX[k] += x; sumY[k] += y;
    if (x < low[b]) low[b] = x; if (x > high[b]) high[b] = x;
    if (y < low[b + 1]) low[b + 1] = y; if (y > high[b + 1]) high[b + 1] = y;
    if (z < low[b + 2]) low[b + 2] = z; if (z > high[b + 2]) high[b + 2] = z;
  }
  const affine = volume.hdr.affine as number[][];
  const items: ScanStructure[] = [];
  labels.forEach(({ name, rgb }, id) => {
    let z = -1, most = 0, voxels = 0;
    for (let k = 0; k < nz; k++) { const n = area[id * nz + k]; voxels += n; if (n > most) { most = n; z = k; } }
    if (z < 0) return;
    const cx = sumX[id * nz + z] / most, cy = sumY[id * nz + z] / most;
    let best = Infinity, px = 0, py = 0;
    for (let y = low[id * 3 + 1]; y <= high[id * 3 + 1]; y++) for (let x = low[id * 3]; x <= high[id * 3]; x++) {
      if (image[(z * ny + y) * nx + x] !== id) continue;
      const d = (x - cx) ** 2 + (y - cy) ** 2;
      if (d < best) { best = d; px = x; py = y; }
    }
    const a = apply(affine, low.subarray(id * 3, id * 3 + 3)), b = apply(affine, high.subarray(id * 3, id * 3 + 3));
    items.push({ id, name, color: `rgb(${rgb.join(",")})`, volume: voxels, point: apply(affine, [px, py, z]), low: a.map((v, i) => Math.min(v, b[i])) as Vec, high: a.map((v, i) => Math.max(v, b[i])) as Vec });
  });
  return items.sort((a, b) => a.name.localeCompare(b.name));
}

export default function MedicalViewer(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nvRef = useRef<any>(null);
  const latest = useRef(props);
  latest.current = props;
  const state = useRef({ ready: false, items: new Map<number, ScanStructure>(), inverse: null as number[][] | null, raf: 0 });

  const bounds = () => {
    const volume = nvRef.current?.volumes?.[0];
    return volume ? { low: Array.from(volume.extentsMin) as Vec, high: Array.from(volume.extentsMax) as Vec, count: (volume.dimsRAS ?? volume.dims).slice(1, 4) as Vec } : null;
  };
  const report = () => {
    const nv = nvRef.current, box = bounds();
    if (!nv || !box) return;
    const axis = AXIS[latest.current.plane];
    const f = (nv.getCrosshairPos()[axis] - box.low[axis]) / (box.high[axis] - box.low[axis] || 1);
    latest.current.onSlice(Math.min(box.count[axis], Math.max(1, Math.floor(f * box.count[axis]) + 1)), box.count[axis]);
  };

  /** Glides the slice position and the zoom together. */
  const glide = (point: Vec, view: { center: Vec; zoom: number } | null, duration = 750) => {
    const nv = nvRef.current, box = bounds();
    if (!nv || !box) return;
    cancelAnimationFrame(state.current.raf);
    const middle = box.low.map((v, i) => (v + box.high[i]) / 2) as Vec;
    const from = nv.getCrosshairPos() as Vec;
    const pan = Array.from(nv.pan2Dxyzmm) as number[];
    const goal = view ? [...middle.map((v, i) => v - view.center[i]), view.zoom] : pan;
    const started = performance.now();
    const step = () => {
      const t = reducedMotion() ? 1 : Math.min(1, (performance.now() - started) / duration);
      const k = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      nv.setCrosshairPos(from.map((v, i) => v + (point[i] - v) * k));
      nv.pan2Dxyzmm = pan.map((v, i) => v + (goal[i] - v) * k);
      nv.drawScene();
      if (t < 1) state.current.raf = requestAnimationFrame(step);
    };
    step();
  };

  const structureAt = (event: { clientX: number; clientY: number }) => {
    const nv = nvRef.current, mask = nv?.volumes?.[1], inverse = state.current.inverse;
    const at = nv?.clientToCanvas(event.clientX, event.clientY);
    const mm = at && nv.canvasToMM(at[0], at[1]);
    if (!mm || !mask || !inverse) return null;
    const [x, y, z] = apply(inverse, mm).map(Math.round);
    const [, nx, ny, nz] = mask.dims;
    if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) return null;
    return state.current.items.get(mask.img[(z * ny + y) * nx + x]) ?? null;
  };

  useImperativeHandle(props.ref, () => ({
    goTo: (item) => {
      const box = bounds();
      if (!box) return;
      const [u, v] = [0, 1, 2].filter((axis) => axis !== AXIS[latest.current.plane]);
      const ratio = (axis: number) => (box.high[axis] - box.low[axis]) / Math.max(10, item.high[axis] - item.low[axis]);
      const zoom = Math.min(2.8, Math.max(1, Math.min(ratio(u), ratio(v)) * 0.36));
      const center = item.low.map((value, i) => zoom === 1 ? (box.low[i] + box.high[i]) / 2 : (value + item.high[i]) / 2) as Vec;
      glide(item.point, { center, zoom });
    },
    showSlice: (item) => {
      const box = bounds();
      if (!box) return;
      const axis = AXIS[latest.current.plane];
      const middle = box.low.map((v, i) => (v + box.high[i]) / 2) as Vec;
      const point = [...middle] as Vec;
      point[axis] = item.point[axis];
      glide(point, { center: middle, zoom: 1 });
    },
    setSlice: (index) => {
      const nv = nvRef.current, box = bounds();
      if (!nv || !box) return;
      cancelAnimationFrame(state.current.raf);
      const axis = AXIS[latest.current.plane];
      const point = nv.getCrosshairPos() as Vec;
      point[axis] = box.low[axis] + ((index - 0.5) / box.count[axis]) * (box.high[axis] - box.low[axis]);
      nv.setCrosshairPos(point);
    },
    zoom: (factor) => {
      const nv = nvRef.current, box = bounds();
      if (!nv || !box) return;
      const pan = Array.from(nv.pan2Dxyzmm) as number[];
      const zoom = Math.min(8, Math.max(1, pan[3] * factor));
      const middle = box.low.map((v, i) => (v + box.high[i]) / 2);
      const center = middle.map((v, i) => zoom === 1 ? v : v - pan[i]) as Vec;
      glide(nv.getCrosshairPos(), { center, zoom }, 320);
    },
    reset: () => {
      const box = bounds();
      if (box) glide(nvRef.current.getCrosshairPos(), { center: box.low.map((v, i) => (v + box.high[i]) / 2) as Vec, zoom: 1 }, 500);
    },
    project: (voxel) => {
      const nv = nvRef.current, volume = nv?.volumes?.[0], canvas = canvasRef.current;
      if (!volume || !canvas) return null;
      const mm = apply(volume.hdr.affine, voxel);
      const axis = AXIS[latest.current.plane], box = bounds()!;
      if (Math.abs(mm[axis] - nv.getCrosshairPos()[axis]) > (box.high[axis] - box.low[axis]) / box.count[axis] * 0.75) return null;
      const at = nv.mmToCanvas(mm);
      return at ? { x: at.x * canvas.clientWidth / canvas.width, y: at.y * canvas.clientHeight / canvas.height } : null;
    },
  }), []);

  useEffect(() => {
    const canvas = canvasRef.current!;
    let alive = true;
    const abort = new AbortController();
    const nv = new NiiVue({ backgroundColor: [0, 0, 0, 1], isColorbarVisible: false, isLegendVisible: false } as any) as any;
    nvRef.current = nv;
    nv.placeholderText = "";
    nv.isOrientCubeVisible = false;
    // Scans are read as if facing the patient: the patient's right is on the left of the picture.
    nv.isRadiological = true;
    nv.primaryDragMode = DRAG_CLICK_AND_PAN;
    nv.crosshairColor = [0.37, 0.82, 0.64, 0.75];
    nv.crosshairWidth = 1;
    nv.crosshairGap = 12;
    nv.fontColor = [0.65, 0.73, 0.69, 1];
    nv.addEventListener("locationChange", report);

    const load = async () => {
      const { scan, mask, labels, window: range } = latest.current;
      await nv.attachToCanvas(canvas);
      if (!alive) return;
      nv.sliceType = SLICES[latest.current.plane];
      const name = typeof scan === "string" ? scan.split("/").pop() : scan.name;
      const file = typeof scan === "string" ? await download(scan, abort.signal, (percent) => latest.current.onProgress(percent)) : scan;
      if (!alive) return;
      await nv.loadVolumes([{ url: file, name, colormap: "gray", ...(range ? { calMin: range[0], calMax: range[1] } : {}) }]);
      if (!alive) return;
      const volume = nv.volumes[0];
      if (!volume) throw new Error("The scan could not be read");
      if (!range) await nv.setVolume(0, { calMin: volume.robustMin, calMax: volume.robustMax * 1.08 });
      let items: ScanStructure[] = [];
      if (mask) {
        const names = readLabels(await fetch(labels).then((response) => response.json()));
        const ids = [...names.keys()].sort((a, b) => a - b);
        const map = nv.addColormap("bams-" + name, {
          I: [0, ...ids], labels: ["", ...ids.map((id) => names.get(id)!.name)], A: [0, ...ids.map(() => 255)],
          R: [0, ...ids.map((id) => names.get(id)!.rgb[0])], G: [0, ...ids.map((id) => names.get(id)!.rgb[1])], B: [0, ...ids.map((id) => names.get(id)!.rgb[2])],
        });
        await nv.addVolume({ url: mask, name: "Structures", colormap: map, opacity: latest.current.colors ? latest.current.opacity : 0, isNearestInterpolation: true, isColormapAlphaKept: true });
        if (!alive) return;
        nv.isLegendVisible = false;
        items = measure(nv.volumes[1], names);
        state.current.items = new Map(items.map((item) => [item.id, item]));
        state.current.inverse = invert(nv.volumes[1].hdr.affine);
      }
      state.current.ready = true;
      nv.drawScene();
      report();
      latest.current.onReady(items);
    };
    load().catch((error) => {
      if (!alive) return;
      console.error("[BAMS scans] The scan did not load", error);
      latest.current.onFail(error instanceof Error ? error.message : String(error));
    });

    let down: { x: number; y: number } | null = null;
    let hoverAt = 0;
    const onDown = (event: PointerEvent) => { cancelAnimationFrame(state.current.raf); down = event.isPrimary && event.button === 0 ? { x: event.clientX, y: event.clientY } : null; };
    const onUp = (event: PointerEvent) => {
      if (down && Math.hypot(event.clientX - down.x, event.clientY - down.y) < 6 && state.current.ready) latest.current.onPick(structureAt(event));
      down = null;
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.buttons || !state.current.ready || performance.now() - hoverAt < 40) return;
      hoverAt = performance.now();
      const box = canvas.getBoundingClientRect();
      latest.current.onHover(structureAt(event), event.clientX - box.left, event.clientY - box.top);
    };
    const onLeave = () => latest.current.onHover(null, 0, 0);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    return () => {
      alive = false;
      abort.abort();
      cancelAnimationFrame(state.current.raf);
      state.current = { ready: false, items: new Map(), inverse: null, raf: 0 };
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      nv.removeEventListener("locationChange", report);
      nv.destroy();
      nvRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (state.current.ready && props.window) void nvRef.current.setVolume(0, { calMin: props.window[0], calMax: props.window[1] });
  }, [props.window]);
  useEffect(() => {
    if (state.current.ready && nvRef.current.volumes[1]) void nvRef.current.setVolume(1, { opacity: props.colors ? props.opacity : 0, selectedLabels: props.selected ? [props.selected] : [] });
  }, [props.colors, props.opacity, props.selected]);
  useEffect(() => {
    const nv = nvRef.current;
    if (!nv) return;
    nv.sliceType = SLICES[props.plane];
    if (state.current.ready) { nv.drawScene(); report(); }
  }, [props.plane]);
  useEffect(() => { if (nvRef.current) { nvRef.current.crosshairWidth = props.cross ? 1 : 0; if (state.current.ready) nvRef.current.drawScene(); } }, [props.cross]);

  return <canvas ref={canvasRef} className="ct-canvas" aria-label="Scan. Click to name a structure, scroll to change slice, drag to move." />;
}
