# Forma pint experiment (2026-12-04)

**Later decision (same day): the photo-real Blender render below now drives the website hero.** The plain Forma model on its own was not used.

![comparison](forma/compare.png)

Forma matched the glass shape and head, but its lettering is blocky, the logo is a flat plate, and it has no ruby glow, foam texture, droplets or bubbles. The model is about 83 kB gzipped and needs a model loader.

Rebuild (from `forma/`):

    python3 gen.py > pint.forma
    /Users/sonubodat/.mcphub/bin/forma eval --no-strict --scene --out pint.glb --render pint.png --view front pint.forma

Forma suits hard-edged objects (signs, tap handles, coasters, barrels). It is GPL-3.0: use it to make files, do not bundle the library into the site or Worker. Nothing here is shipped; this folder is outside `public/`.

## Photo-real render (2026-12-04)

![photo-real pint](photo/pint-photo.jpg)

Geometry from Forma (`photo/hq.glb`, 256 segments), then lit and ray-traced in Blender Cycles: glass, stout, foam, condensation, curved gold mark, counter and lamps. It is pre-rendered, not real-time: the hero uses 36 transparent views of it (`render_turn.py`). It is a computer render, not a photograph of the restaurant's drink; do not present it as one.

Files in `photo/`: `pint-photo.png` (1600x2000), `.jpg`, `pint-photo.blend` (open in Blender), `render.py`.

Re-render from the project root (about 5 minutes; runs in the background, separate from any open Blender):

    /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python 3d/pint/photo/render.py -- "$PWD/3d/pint/photo" 384 1.0

It writes `render.png` and overwrites `pint-photo.blend`. For a quick draft use `64 0.4`. Font: IM Fell English SC (SIL Open Font License).
