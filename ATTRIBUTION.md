# Attribution and third-party licences

## 3D anatomy model assets

This application uses two GLB model files from the public release:

- `08_visceral.glb`
- `05_cardiovascular.glb`

Source package: **Anatomy Digital models v1.0**, adapted by Arjun Technology for Anatomy Digital and published under **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**.

Release:
https://github.com/MJunJunJun/anatomy-digital-models/releases/tag/v1.0

Package source and change notes:
https://github.com/MJunJunJun/anatomy-digital-models

The package README identifies its underlying sources as:

- **Z-Anatomy — The libre 3D atlas of anatomy — CC BY-SA 4.0**
  https://github.com/Z-Anatomy/Models-of-human-anatomy
- **BodyParts3D — The Database Center for Life Science — CC BY-SA 2.1 Japan**
  https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html

Suggested attribution:

> Z-Anatomy – The libre 3D atlas of anatomy – CC BY-SA 4.0  
> BodyParts3D – The Database Center for Life Science – CC BY-SA 2.1 Japan  
> Adapted by Arjun Technology for Anatomy Digital – CC BY-SA 4.0

The source package explicitly says it is not an official Z-Anatomy or BodyParts3D release and that neither project endorses the package.

The package's v1.0 change notes say that the non-commercial inner-ear and kidney models were removed. This application fetches only the visceral and cardiovascular GLBs required for the jejuno-ileum lesson. Kidney and inner-ear assets are not included.

## Our changes

BAMS Anatomy Lab uses a subset of the provided visceral and cardiovascular structures, renders them through an original Three.js viewer, and adds camera framing, structure highlighting, 3D picking, learning prompts and practice interactions. The app's source code is provided under CC BY-SA 4.0 in this repository.

## Third-party software

React, Three.js, Vite and other dependencies retain their respective upstream licences. Their licences are not replaced by this repository's CC BY-SA licence.
