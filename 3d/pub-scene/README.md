# Pub scene (on the home page, after the hero)
Camera stops: 1 counter and pint, 2 stew and soda bread, 3 taps, 4 stool. An illustration, not the real premises: owner to confirm.

| File | Role |
|---|---|
| `scene.py` | Blender: builds the scene, renders the stills, bakes lighting into textures, exports the model |
| `textures/` | TextureCraft materials: `make.py` writes the stew and wood scripts; `export.sh <name>...` rebuilds into `out/` |
| `greybox/` | approved rough layout and its renders (`greybox.py -- <this folder>/greybox`) |
| `design/` | detailed FigCraft design: `design.figcraft`, `export/`; regenerate with `uv run --with fonttools --with brotli python 3d/pub-scene/design/design.py` (this overwrites hand edits). It also exports the site's board and ornaments to `public/images/pub-ui/` |
| `storyboard/` | FigCraft storyboard (`storyboard.py`) and its exports |
| `src/components/home/PubScene.astro`, `src/scripts/pub.ts`, `pub-3d.ts` | web section; camera stops repeated in `pub-3d.ts` |
| `public/models/pub.glb`, `public/images/pub/` | output |

Rebuild (a few minutes, uses the GPU):

    /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python 3d/pub-scene/scene.py -- "$PWD" all
    pnpm dlx @gltf-transform/cli meshopt public/models/pub.glb /tmp/pub.glb && cp /tmp/pub.glb public/models/pub.glb

Keep `room` baked last: baked first it came out black.
Stills only (no live 3D) for reduced motion, data saver, or no WebGL.
