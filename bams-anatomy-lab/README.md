# BAMS Anatomy Lab — Prototype

A standalone Vite + React prototype for an AnatoMax-style learning workspace. It is intentionally separate from the existing BAMS application while the interface and interaction model are tested.

## What is included

- **Digestive Anatomy — Lesson 7**: jejunum, ileum, mesentery/root, relations, arterial supply and venous drainage.
- **Respiratory model test**: trachea, right and left bronchial trees, and a selected bronchopulmonary segment.
- Three answer modes:
  - Choose from multiple-choice options.
  - Click a selectable structure in the 3D model.
  - Type the anatomical name (case/punctuation-insensitive, with accepted synonyms).
- Camera focus views are added for every selectable structure in the installed OrganUI models.
- Left-hand structure tree, center 3D stage and right-hand learning panel.

## Run on Windows

1. Install Node.js LTS from https://nodejs.org/ if it is not already installed.
2. Extract this ZIP to a normal folder (not inside a protected Windows system folder).
3. Double-click `start.bat`.
4. The first run installs npm dependencies and the OrganUI components. This requires an internet connection.
5. Open the localhost URL printed in the terminal (normally `http://127.0.0.1:5173`).

You can also run it manually:

```bash
npm install
npx shadcn@4.22.1 add @organui/lungs @organui/intestines @organui/vessels --yes
npm run dev
```

## Important model/content limitations

- The stock OrganUI intestines model exposes jejunum, ileum, duodenum and selected large-intestine structures. It does **not** expose the mesentery itself, its root, individual mesenteric arcades or vasa recta as selectable meshes. Those Lesson 7 topics are therefore taught with the relationship/notes panels and question engine, not falsely represented as clickable 3D geometry.
- The vessels model includes a superior mesenteric artery, splenic and mesenteric veins, portal vein and inferior vena cava. It is suitable for a first visual connection to the vascular part of Lesson 7, but it does not replace a dedicated small-intestine mesenteric arcade model.
- The respiratory model's right and left bronchial trees are grouped structures where the supplied model groups them; this prototype does not invent finer branches that are not separate meshes.
- The lesson wording is based on the user's Digestive folder's `Intestin grêle .pdf` and `11) Jejunum-Ileon et mésentère (Diapo Pr.Boudine).pdf`. Small discrepancies in the source files are not silently harmonized; this prototype uses the short lesson handout as its principal phrasing.

## OrganUI model attribution

The OrganUI component code is distributed separately from its 3D model assets. The lungs, intestines and vessels pages identify their model assets as BodyParts3D / Anatomography, © The Database Center for Life Science, CC BY-SA 2.1 Japan, adapted by OrganUI. The viewer's attribution control is kept visible in this prototype. Review the model's current licence and attribution requirements before redistributing or using assets commercially.

- https://organui.com/docs/components/lungs
- https://organui.com/docs/components/intestines
- https://organui.com/docs/components/vessels
- https://organui.com/docs/components/organ-viewer

## Build

```bash
npm run build
```

This workspace was authored as source code in this environment, but dependencies could not be installed here to run a full browser/build test. The first local run performs the install and generates the OrganUI component files from their registry.

## Publish a browser preview with GitHub Pages

This repository includes a GitHub Actions workflow at `.github/workflows/deploy.yml`. For a public test repository named `bams-anatomy-lab`:

1. Push the project to the `main` branch.
2. In GitHub, open **Settings → Pages** and set the build/deployment source to **GitHub Actions**.
3. Open the **Actions** tab and wait for **Deploy BAMS Anatomy Lab** to complete successfully.
4. The browser preview will be published at `https://<your-github-username>.github.io/bams-anatomy-lab/`.

The workflow installs npm dependencies, generates the three OrganUI components, builds the Vite app, and deploys `dist/`. The repository name in `vite.config.ts` is currently `bams-anatomy-lab`; change the `base` value there if you choose a different repository name.

For a free GitHub account, use a **public** repository for a straightforward GitHub Pages test. A public repository makes the source code visible to everyone. Keep secrets, private course files and credentials out of it.
