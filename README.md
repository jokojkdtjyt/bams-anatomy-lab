# BAMS Anatomy Lab — Lesson 7

A standalone anatomy-learning experience built around the jejuno-ileum and mesentery lesson.

## Current lesson

The application is focused on the actual Djelfa medical course sequence:

1. General features and the two jejuno-ileal segments
2. External anatomy, loops and fixation
3. Mesentery and the root of the mesentery
4. Peritoneal and organ relations
5. Arterial and venous vascularisation
6. Lymphatic drainage and innervation

The model-backed practice questions only target structures that exist as separate named objects in the model files. Course concepts without a corresponding individual mesh (for example, the mesentery, ileum as a separate object, arterial arcades and vasa recta) are tested as anatomical knowledge and are not represented by invented mesh IDs.

## Model source

The app downloads the following GLB files at build time from the public anatomy-digital-models v1.0 release:

- `08_visceral.glb`
- `05_cardiovascular.glb` — used only for the mesenteric vessels and related structures taught in Lesson 7.

These are an adapted Z-Anatomy / BodyParts3D model set published by Arjun Technology for Anatomy Digital under CC BY-SA 4.0. The package's release notes state that the non-commercial kidney and inner-ear models have been removed. This is not an official Z-Anatomy release and does not imply endorsement by Z-Anatomy.

## Tech

- React + TypeScript + Vite
- Three.js / GLTFLoader / OrbitControls
- GitHub Pages deployment

## Licence and credits

Original BAMS Anatomy Lab source code in this repository is licensed under CC BY-SA 4.0. Third-party assets retain their own licences. See ATTRIBUTION.md and LICENSE.
