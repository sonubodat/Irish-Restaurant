# Writes the TextureCraft scripts for the stew and the wood (wood is stretched along the grain in scene.py): a base colour broken up by noise layers.
#   python3 make.py && then ./export.sh meat carrot potato gravy wood_walnut wood_oak
import json, os
here = os.path.dirname(os.path.abspath(__file__))
SETS = {  # name: (base, roughness, [(colour, roughness, noise, scale, seed)])
    'meat':   ('#5a2814', .42, [('#2c0f07', .3, 'clouds', 5, 3), ('#7d4122', .5, 'grunge', 4, 9), ('#a8744a', .55, 'cells', 14, 2)]),
    'carrot': ('#d96a17', .38, [('#b64a0a', .32, 'clouds', 4, 5), ('#ef9a3c', .45, 'noise', 18, 1), ('#7a3408', .3, 'grunge', 6, 12)]),
    'potato': ('#d8b266', .46, [('#a9762f', .34, 'clouds', 4, 8), ('#ecd59a', .55, 'noise', 16, 4), ('#8a5320', .3, 'grunge', 5, 21)]),
    'gravy':  ('#45190a', .12, [('#250903', .08, 'clouds', 3, 2), ('#7a3a12', .16, 'perlin', 6, 7), ('#a3621f', .2, 'cells', 20, 5)]),
    'wood_walnut': ('#4a2716', .34, [('#2a1208', .3, 'clouds', 3, 4), ('#6e3d20', .38, 'perlin', 5, 11), ('#1d0c05', .42, 'grunge', 7, 30)]),
    'wood_oak':    ('#8a5628', .38, [('#5c3414', .34, 'clouds', 3, 14), ('#b27a40', .42, 'perlin', 5, 6), ('#4a280e', .45, 'grunge', 7, 17)]),
}
for name, (base, rough, layers) in SETS.items():
    steps = [{'id': 'layer.add.fill', 'params': {'name': 'base', 'color': base, 'roughness': rough, 'metallic': 0}}]
    for colour, r, kind, scale, seed in layers:
        steps += [{'id': 'layer.add.fill', 'params': {'name': kind, 'color': colour, 'roughness': r, 'metallic': 0}},
                  {'id': 'mask.add.black', 'params': {}},
                  {'id': 'effect.add.fill', 'params': {'target': 'mask', 'procedural': kind, 'scale': scale, 'seed': seed}}]
    steps.append({'id': 'layer.fill.set', 'params': {'channel': 'height', 'procedural': 'clouds', 'scale': 12, 'seed': 6}})
    json.dump({'open': 'builtin:plane', 'steps': steps, 'save': name + '.tcraft'}, open(f'{here}/{name}.json', 'w'))
