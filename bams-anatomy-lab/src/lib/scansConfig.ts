export type ScanId = "brain" | "unite1";

export type ScanDataset = {
  label: string;
  scanUrl: string;
  maskUrl: string;
  labelsUrl: string;
  pinsUrl: string;
  window: string;
  fallbackScanUrl: string;
  fallbackMaskUrl: string;
};

const BASE = import.meta.env.BASE_URL;
const DEMO_SCAN = "https://niivue.github.io/niivue-demo-images/mni152.nii.gz";
const DEMO_MASK = "https://niivue.github.io/niivue-demo-images/aal.nii.gz";
const DEMO_MASK_FALLBACK = "https://niivue.com/demos/images/aal.nii.gz";
const AAL_LABELS = "https://niivue.com/demos/images/aal.json";

export const SCANS: Record<ScanId, ScanDataset> = {
  brain: {
    label: "MNI152 · AAL Atlas",
    scanUrl: DEMO_SCAN,
    maskUrl: DEMO_MASK,
    labelsUrl: AAL_LABELS,
    pinsUrl: `${BASE}scans/pins.json`,
    window: "brain",
    fallbackScanUrl: DEMO_SCAN,
    fallbackMaskUrl: DEMO_MASK_FALLBACK,
  },
  unite1: {
    label: "Thorax & Abdomen CT (Unité 1)",
    scanUrl: `${BASE}scans/unite1_ct.nii.gz`,
    maskUrl: `${BASE}scans/unite1_mask.nii.gz`,
    labelsUrl: `${BASE}scans/unite1_labels.json`,
    pinsUrl: `${BASE}scans/unite1_pins.json`,
    window: "soft",
    fallbackScanUrl: DEMO_SCAN,
    fallbackMaskUrl: DEMO_MASK_FALLBACK,
  },
};
