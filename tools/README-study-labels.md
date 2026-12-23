# Generate IMAIOS-style study labels

The CT Explorer accepts a clean CT NIfTI volume and a `study_labels.json` file. Generate the JSON from the **matching case's merged integer segmentation labelmap**:

```powershell
py -m pip install nibabel scipy numpy
py tools/create_study_labels.py path/to/segmentations.nii.gz --mapping path/to/label-map.json --output study_labels.json
```

The optional mapping file is JSON with integer label IDs as keys and anatomical names as values, for example:

```json
{"1":"spleen","2":"kidney_right","3":"kidney_left","4":"liver"}
```

Without a mapping file, names are emitted as `label_1`, `label_2`, etc. Do not assume those IDs correspond to TotalSegmentator class names: use the label lookup supplied with the specific merged segmentation. The script also accepts a separate mapping generated from the exact segmentation export.

In the app, choose the matching CT, load `study_labels.json`, then open the study. Pins currently render in the axial view; coronal and sagittal views are available without pin overlays. Highlight mode isolates a single callout rather than displaying segmentation colours.

**Important:** this first implementation stores normalised voxel-index coordinates. Verify left/right and anterior/posterior alignment against the scan before using the pins as teaching labels. A production-ready exporter should use NIfTI affine/world coordinates and the viewer's slice-to-screen transform, especially for oblique scans and pan/zoom.
