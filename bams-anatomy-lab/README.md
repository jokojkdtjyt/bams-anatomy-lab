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
