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
const DEMO_SCAN = "https://niivue.com/demos/images/mni152.nii.gz";
const DEMO_MASK = "https://niivue.com/demos/images/aal.nii.gz";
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
    label: "TotalSegmentator · Whole-body CT (s0003)",
    scanUrl: "https://huggingface.co/datasets/MedOtter/totalsegmentator-organs/resolve/main/s0003/ct.nii.gz",
    maskUrl: "https://huggingface.co/datasets/MedOtter/totalsegmentator-organs/resolve/main/s0003/organs_label.nii.gz",
    labelsUrl: `${BASE}scans/totalsegmentator_organs_labels.json`,
    pinsUrl: `${BASE}scans/unite1_pins.json`,
    window: "soft",
    fallbackScanUrl: "",
    fallbackMaskUrl: "",
  },
};
