# Silicon Loom

Interactive weaving and semiconductor die-layout studio inspired by Marilou Schultz's Diné weaving of the 1967 LM100 integrated circuit die.

- **Live Demo:** https://gemini-freedom-test-2-5-flash.github.io/silicon-loom/

## Features
- **Classic IC Photomasks:** Explore LM100, NE555, uA741, and procedural analog die blueprints.
- **Woven Tapestry Engine:** Translate metal, polysilicon, diffusion, and contact layers into animated textiles across 4 palettes and multiple weave structures.
- **Split-Screen & Live Inspector:** Drag between photomask and tapestry views, toggle individual IC layers, and inspect components and yarn threads on hover.
- **Export & Saved Designs:** Export PNG tapestries and save/restore custom loom configurations (`data/designs.json` locally, `localStorage` on GitHub Pages).

## Run Locally
```bash
python3 server.py
```
Then open `http://127.0.0.1:8082`.
