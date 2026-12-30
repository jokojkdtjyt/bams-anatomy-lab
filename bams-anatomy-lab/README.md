# BAMS Anatomy Lab — Lesson 7

The editable Vite + React source for the standalone Lesson 7 anatomy experience.

The current proof of concept uses a direct Three.js viewer and Z-Anatomy-derived GLB assets for the jejuno-ileum lesson. The course content is taken from the small-intestine lesson: general features, anatomy, mesentery/root, relations, vascularisation, lymphatics and innervation.

The source does not pretend that an anatomical concept has a separate mesh if the published model manifest does not contain one. Mesentery, ileum as an independent object, arcades and vasa recta remain course concepts until we source or create suitable geometry.

Run locally:

```
npm install
npm run dev
```

The GitHub Actions workflow downloads the two Lesson 7 model files into public/models before building. See the repository-level README and ATTRIBUTION.md for model licensing and credits.

## Design

Colours, type, buttons and motion follow the BAMS landing page (`STYLE.md` in the `bams` repository). The lesson is light. CT, X-ray and MRI use the same layout in black: the `.night` block in `src/index.css` changes only the colours.

- `src/lesson/lessons/`: one file per lesson, with its text, questions, structures and their colours. `?lesson=liver` opens one directly
- `src/physiology/`, `src/throat/`: the living lessons (stomach, throat): what moves, the bets and the missions
- `src/lesson/models.json`: the 3D pieces of each lesson, cut out by `tools/make_lesson_models.py`
- `src/components/ZAnatomyLessonViewer.tsx`: 3D model, camera and picking
- `src/components/MedicalViewer.tsx`: CT and MRI. Scans are shown in radiological view, with the patient's right on the left
- `tests/live.mjs`: plays through the site after each publish
