#!/usr/bin/env python3
"""Create study_labels.json for the BAMS CT Explorer.

Input: a 3-D integer TotalSegmentator labelmap (one integer ID per structure).
Optional mapping JSON: {"1":"spleen","2":"kidney_right", ...}.
The output stores per-axial-slice centroids (normalised 0..1), peak slice,
voxel volume and voxel bounding box. Coordinates are voxel-index based and
must come from the exact same case as the CT volume.
"""
import argparse
import json
from pathlib import Path

import nibabel as nib
import numpy as np
from scipy import ndimage


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("segmentation", type=Path, help="Merged integer labelmap .nii or .nii.gz")
    ap.add_argument("-o", "--output", type=Path, default=Path("study_labels.json"))
    ap.add_argument("--mapping", type=Path, help="Optional JSON mapping integer IDs to structure names")
    ap.add_argument("--min-voxels", type=int, default=20)
    args = ap.parse_args()

    image = nib.load(str(args.segmentation))
    data = np.asanyarray(image.dataobj)
    if data.ndim != 3:
        raise SystemExit(f"Expected a 3-D integer labelmap, got shape {data.shape}")
    if not np.issubdtype(data.dtype, np.integer):
        data = np.rint(data).astype(np.int32)
    mapping = {}
    if args.mapping:
        mapping = {int(k): str(v) for k, v in json.loads(args.mapping.read_text(encoding="utf-8")).items()}

    nx, ny, nz = data.shape
    labels, structures = [], []
    for value in np.unique(data):
        if value == 0:
            continue
        mask = data == value
        coords = np.argwhere(mask)
        volume = int(coords.shape[0])
        if volume < args.min_voxels:
            continue
        name = mapping.get(int(value), f"label_{int(value)}")
        mins, maxs = coords.min(axis=0).tolist(), coords.max(axis=0).tolist()
        counts = np.bincount(coords[:, 2], minlength=nz)
        peak = int(np.argmax(counts))
        structures.append({
            "label": name, "peakSlice": peak, "volume": volume,
            "bbox": [int(mins[0]), int(mins[1]), int(mins[2]),
                     int(maxs[0]), int(maxs[1]), int(maxs[2])]
        })
        for z in np.flatnonzero(counts):
            slice_coords = coords[coords[:, 2] == z]
            cy, cx = slice_coords[:, 1].mean(), slice_coords[:, 0].mean()
            labels.append({
                "label": name, "slice": int(z),
                "x": float(cx / max(nx - 1, 1)),
                "y": float(1.0 - cy / max(ny - 1, 1)),
                "peakSlice": peak, "volume": volume
            })

    result = {
        "format": "bams-study-labels-v1",
        "source": args.segmentation.name,
        "dimensions": [int(nx), int(ny), int(nz)],
        "coordinateSystem": "voxel-index-normalized; axial display; verify orientation against CT",
        "labels": labels,
        "structures": sorted(structures, key=lambda item: item["label"].lower())
    }
    args.output.write_text(json.dumps(result, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {args.output}: {len(structures)} structures, {len(labels)} slice pins")


if __name__ == "__main__":
    main()
