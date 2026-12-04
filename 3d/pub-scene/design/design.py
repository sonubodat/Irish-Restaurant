# Detailed FigCraft design of the pub scene: shaped signboards over the final renders.
# Run from the project root:  uv run --with fonttools --with brotli python 3d/pub-scene/design/design.py
# Lettering is converted to vector outlines from the site's own fonts (FigCraft cannot load them).
import json, math, os, subprocess
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(HERE + '/../../..')
FS = ROOT + '/node_modules/@fontsource/'
FONTS = {'hero': FS + 'cinzel/files/cinzel-latin-800-normal.woff2',
         'display': FS + 'im-fell-english-sc/files/im-fell-english-sc-latin-400-normal.woff2',
         'body': FS + 'alegreya/files/alegreya-latin-400-normal.woff2'}
FONTS = {k: TTFont(v) for k, v in FONTS.items()}
BEER, GREEN, CREAM, CAP, DARK = '#d8a50f', '#0f2a1f', '#efe3c6', '#f7f6f0', '#08180f'

steps, count = [], [1]          # FigCraft numbers new layers from 2, in order
def cmd(command, **params):
    steps.append({'command': command, 'params': params}); count[0] += 1
    return count[0]
def look(fill, stroke, weight):
    p = {'fills': [fill] if fill else [], 'strokes': [stroke] if stroke else []}
    if stroke: p['strokeWeight'] = weight
    return p
def vec(f, d, fill=None, stroke=None, weight=2, name='shape'):
    return cmd('vector.create', path=d, parent=f, name=name, props=look(fill, stroke, weight))
def box(f, kind, x, y, w, h, fill=None, stroke=None, weight=2, name='shape', **extra):
    return cmd('node.create', type=kind, parent=f, x=x, y=y, width=w, height=h, name=name,
               props=dict(look(fill, stroke, weight), **extra))

def width(s, font, size, track=0):
    t = FONTS[font]; cmap, hm, k = t.getBestCmap(), t['hmtx'], size / t['head'].unitsPerEm
    return sum(hm[cmap[ord(c)]][0] * k + track for c in s) - track
def words(f, s, x, y, size, color, font='body', align='left', track=0):
    """y is the baseline."""
    t = FONTS[font]; cmap, hm, gs, k = t.getBestCmap(), t['hmtx'], t.getGlyphSet(), size / t['head'].unitsPerEm
    if align == 'center': x -= width(s, font, size, track) / 2
    pen = SVGPathPen(gs, ntos=lambda v: '%.1f' % v)
    for c in s:
        g = cmap[ord(c)]
        gs[g].draw(TransformPen(pen, (k, 0, 0, -k, x, y))); x += hm[g][0] * k + track
    vec(f, pen.getCommands(), color, name=s)
def para(f, s, x, y, size, color, wide, align='left', lead=1.4):
    line = ''
    for w in s.split():
        t = (line + ' ' + w).strip()
        if line and width(t, 'body', size) > wide:
            words(f, line, x, y, size, color, align=align); y += size * lead; line = w
        else: line = t
    words(f, line, x, y, size, color, align=align)
    return y

# ---- shapes
def arch(x, y, w, h, rise=34, n=18):
    """Signboard: arched top with shoulders, notched bottom corners."""
    r, b, m = x + w, y + h, x + w / 2
    return (f'M{x} {y+rise} L{x+n*2} {y+rise} C{x+w*.2} {y+rise} {x+w*.28} {y} {m} {y} '
            f'C{x+w*.72} {y} {x+w*.8} {y+rise} {r-n*2} {y+rise} L{r} {y+rise} L{r} {b-n} '
            f'Q{r-n} {b-n} {r-n} {b} L{x+n} {b} Q{x+n} {b-n} {x} {b-n} Z')
def plaque(x, y, w, h, n=10):
    r, b = x + w, y + h
    return (f'M{x+n} {y} L{r-n} {y} Q{r-n} {y+n} {r} {y+n} L{r} {b-n} Q{r-n} {b-n} {r-n} {b} '
            f'L{x+n} {b} Q{x+n} {b-n} {x} {b-n} L{x} {y+n} Q{x+n} {y+n} {x+n} {y} Z')
def shamrock(f, x, y, s, color):
    """Three heart-shaped leaves, tips meeting in the middle, and a curved stem."""
    def p(a, b, turn):
        c, n = math.cos(turn), math.sin(turn)
        return f'{x+(a*c-b*n)*s:.1f} {y+(a*n+b*c)*s:.1f}'
    for deg in (0, -105, 105):
        t = math.radians(deg)
        vec(f, f'M{p(0,0,t)} C{p(-5,-3,t)} {p(-13,-10,t)} {p(-11,-16,t)} C{p(-9,-22,t)} {p(-1,-21,t)} {p(0,-15,t)} '
               f'C{p(1,-21,t)} {p(9,-22,t)} {p(11,-16,t)} C{p(13,-10,t)} {p(5,-3,t)} {p(0,0,t)} Z', color, name='leaf')
    vec(f, f'M{p(0,0,0)} Q{p(1,11,0)} {p(8,18,0)}', stroke=color, weight=max(1.5, 2.6*s), name='stem')
def rule(f, cx, y, half, color):
    vec(f, f'M{cx-half} {y} L{cx-18} {y} M{cx+18} {y} L{cx+half} {y}', stroke=color, weight=1.5, name='rule')
    vec(f, f'M{cx} {y-7} L{cx+7} {y} L{cx} {y+7} L{cx-7} {y} Z', color, name='diamond')
def screw(f, x, y):
    box(f, 'ellipse', x - 5, y - 5, 10, 10, BEER, DARK, 1, 'screw')
    vec(f, f'M{x-3} {y+2} L{x+3} {y-2}', stroke=DARK, weight=1.5, name='slot')
def glass(f, x, y, full):
    d = f'M{x} {y} L{x+16} {y} L{x+13} {y+26} L{x+3} {y+26} Z'
    if full:
        vec(f, d, BEER, name='pint'); box(f, 'rectangle', x - 1, y - 5, 18, 7, CAP, name='head', cornerRadius=3)
    else: vec(f, d, stroke=CREAM, weight=1.5, name='empty pint')
def cap(f, x, y, n):
    box(f, 'star', x - 27, y - 27, 54, 54, BEER, name='bottle cap', pointCount=21, innerRadius=.86)
    box(f, 'ellipse', x - 19, y - 19, 38, 38, GREEN, CREAM, 1.5, 'cap centre')
    words(f, str(n), x, y + 8, 23, CREAM, 'display', 'center')
def button(f, x, y, w, h, label, size=22):
    vec(f, plaque(x, y, w, h), BEER, name='button')
    vec(f, plaque(x + 5, y + 5, w - 10, h - 10, 7), stroke=GREEN, weight=1.2, name='button keyline')
    words(f, label, x + w / 2, y + h / 2 + size * .34, size, GREEN, 'display', 'center')

STOPS = [('1_hero', 'left', ['CHAUVE'], 'Irish kitchen & bar in Atlanta, Georgia', 'Request a table', 'At the counter'),
         ('2_kitchen', 'right', ['From the', 'kitchen'], 'Sample dishes. The final menu comes from the restaurant.', 'See the menu', 'Stew and soda bread'),
         ('3_taps', 'left', ['Behind', 'the taps'], 'Drinks list to be confirmed by the restaurant.', 'See the drinks', 'On tap'),
         ('4_stool', 'right', ['Bring the', 'crowd'], 'Bring a friend, or the whole crowd.', 'Ask about a party', 'Take a seat')]
NAV = ['Menu', 'Drinks', 'Specials', 'Events', 'Gallery', 'About', 'Contact']
CREDIT = 'Computer-rendered illustration.'

def photo(f, name, x, y, w, h):
    cmd('image.place', path=f'{ROOT}/public/images/pub/{name}.webp', parent=f, x=x, y=y, width=w, height=h, mode='fill', name='render')

def desktop(i, name, side, title, body, label, stop):
    f = cmd('frame.create', x=i * 1380, y=0, width=1280, height=800, name=f'Desktop {i+1} · {stop}', props={'fills': [GREEN], 'clip': True})
    photo(f, name, 0, 0, 1280, 800)
    # fascia bar with scalloped edge
    vec(f, 'M0 0 L1280 0 L1280 66 ' + ' '.join(f'Q{x-20} 80 {x-40} 66' for x in range(1280, 0, -40)) + ' Z', GREEN, name='fascia')
    vec(f, 'M0 60 L1280 60', stroke=BEER, weight=2, name='brass line')
    shamrock(f, 52, 32, .9, BEER)
    words(f, 'CHAUVE', 80, 42, 28, CREAM, 'hero', track=2)
    x = 650
    for n in NAV:
        words(f, n, x, 39, 18, CREAM, 'display'); x += width(n, 'display', 18) + 34
    # hanging signboard
    W, H = 440, 560
    x, y = (56 if side == 'left' else 1280 - 56 - W), 132
    for cx in (x + 70, x + W - 70):
        vec(f, f'M{cx} 66 L{cx} {y+40}', stroke=BEER, weight=3, name='chain', )
        box(f, 'ellipse', cx - 7, 62, 14, 14, GREEN, BEER, 3, 'hook')
    vec(f, arch(x, y, W, H), GREEN, name='board')
    vec(f, arch(x + 10, y + 10, W - 20, H - 20, 32, 15), stroke=BEER, weight=2.5, name='gold keyline')
    vec(f, arch(x + 18, y + 18, W - 36, H - 36, 30, 12), stroke=CREAM, weight=1, name='inner keyline')
    for sx in (x + 34, x + W - 34):
        screw(f, sx, y + 68); screw(f, sx, y + H - 44)
    m = x + W / 2
    cap(f, m, y + 66, i + 1)
    words(f, stop, m, y + 128, 20, BEER, 'display', 'center')
    rule(f, m, y + 150, 150, BEER)
    if len(title) == 1:
        words(f, title[0], m, y + 258, 72, CREAM, 'hero', 'center', 2)
    else:
        for k, line in enumerate(title):
            words(f, line, m, y + 220 + k * 60, 56, CREAM, 'display', 'center')
    shamrock(f, m, y + 326, 1.0, BEER)
    para(f, body, m, y + 384, 21, CREAM, 320, 'center')
    button(f, m - 120, y + 454, 240, 58, label)
    # progress: one pint fills per stop
    px = 1040 if side == 'left' else 56
    vec(f, plaque(px, 724, 184, 56), GREEN, BEER, 1.5, 'progress plate')
    for k in range(4): glass(f, px + 24 + k * 40, 740, k <= i)
    cx = 860 if side == 'left' else 420
    vec(f, plaque(cx - 130, 758, 260, 28, 6), DARK, name='credit plate')
    words(f, CREDIT, cx, 777, 15, CREAM, align='center')

def phone(i, name, side, title, body, label, stop):
    f = cmd('frame.create', x=i * 450, y=900, width=390, height=844, name=f'Phone {i+1} · {stop}', props={'fills': [GREEN], 'clip': True, 'cornerRadius': 28})
    # crop the render around its subject
    left = (-422, -170, -395, -20)[i]
    photo(f, name, left, 20, 880, 550)
    vec(f, 'M0 0 L390 0 L390 62 ' + ' '.join(f'Q{x-15} 74 {x-30} 62' for x in range(390, 0, -30)) + ' Z', GREEN, name='fascia')
    shamrock(f, 34, 31, .75, BEER)
    words(f, 'CHAUVE', 56, 40, 23, CREAM, 'hero', track=1.5)
    for k in range(3): box(f, 'rectangle', 338, 24 + k * 8, 28, 3, CREAM, name='menu line', cornerRadius=1.5)
    x, y, W, H = 12, 452, 366, 378
    vec(f, arch(x, y, W, H, 28, 14), GREEN, name='board')
    vec(f, arch(x + 8, y + 8, W - 16, H - 16, 26, 11), stroke=BEER, weight=2, name='gold keyline')
    m = x + W / 2
    cap(f, m, y + 22, i + 1)
    words(f, stop, m, y + 78, 18, BEER, 'display', 'center')
    rule(f, m, y + 96, 130, BEER)
    if len(title) == 1:
        words(f, title[0], m, y + 168, 54, CREAM, 'hero', 'center', 1)
    else:
        for k, line in enumerate(title):
            words(f, line, m, y + 136 + k * 34, 34, CREAM, 'display', 'center')
    para(f, body, m, y + (200 if len(title) == 1 else 212), 17, CREAM, 300, 'center')
    button(f, m - 120, y + 262, 240, 52, label, 20)
    for k in range(4): glass(f, m - 68 + k * 40, y + 330, k <= i)

for i, s in enumerate(STOPS): desktop(i, *s)
for i, s in enumerate(STOPS): phone(i, *s)

# ---- parts sheet
f = cmd('frame.create', x=0, y=1850, width=1280, height=300, name='Parts', props={'fills': [CREAM]})
words(f, 'Parts', 48, 62, 38, GREEN, 'display')
for k, (c, n) in enumerate([(BEER, 'Beer #d8a50f'), (GREEN, 'Bottle #0f2a1f'), (CREAM, 'Cream #efe3c6'), (CAP, 'Cap #f7f6f0')]):
    box(f, 'ellipse', 48 + k * 150, 100, 90, 90, c, GREEN, 2, n); words(f, n, 93 + k * 150, 222, 16, GREEN, align='center')
cap(f, 700, 145, 1); words(f, 'Stop badge', 700, 222, 16, GREEN, align='center')
shamrock(f, 810, 145, 1.8, GREEN); words(f, 'Shamrock', 810, 222, 16, GREEN, align='center')
vec(f, plaque(890, 112, 184, 64), GREEN, name='plate')
for k in range(4): glass(f, 914 + k * 40, 132, k < 2)
words(f, 'Progress', 982, 222, 16, GREEN, align='center')
button(f, 1096, 116, 160, 56, 'Button', 22)

# ---- website parts: transparent frames, each exported to public/images/pub-ui/*.svg
KIT = []
def part(name, w, h, draw):
    f = cmd('frame.create', x=len(KIT) * 520, y=2250, width=w, height=h, name='ui-' + name, props={'fills': [], 'clip': True})
    draw(f); KIT.append(name)
def board(f):                                           # 440 x 628, chains included
    for cx in (70, 370):
        vec(f, f'M{cx} 8 L{cx} 108', stroke=BEER, weight=3, name='chain')
        box(f, 'ellipse', cx - 7, 1, 14, 14, GREEN, BEER, 3, 'hook')
    y, W, H = 66, 440, 560
    vec(f, arch(0, y, W, H), GREEN, name='board')
    vec(f, arch(10, y + 10, W - 20, H - 20, 32, 15), stroke=BEER, weight=2.5, name='gold keyline')
    vec(f, arch(18, y + 18, W - 36, H - 36, 30, 12), stroke=CREAM, weight=1, name='inner keyline')
    for sx in (34, W - 34):
        screw(f, sx, y + 68); screw(f, sx, y + H - 44)
def board_small(f):                                     # 366 x 400
    vec(f, arch(0, 22, 366, 378, 28, 14), GREEN, name='board')
    vec(f, arch(8, 30, 350, 362, 26, 11), stroke=BEER, weight=2, name='gold keyline')
part('board', 440, 628, board)
part('board-small', 366, 400, board_small)
part('button', 240, 58, lambda f: (vec(f, plaque(0, 0, 240, 58), BEER), vec(f, plaque(5, 5, 230, 48, 7), stroke=GREEN, weight=1.2)))
part('cap', 54, 54, lambda f: (box(f, 'star', 0, 0, 54, 54, BEER, pointCount=21, innerRadius=.86), box(f, 'ellipse', 8, 8, 38, 38, GREEN, CREAM, 1.5)))
part('shamrock', 44, 42, lambda f: shamrock(f, 22, 22, 1.0, BEER))
part('rule', 300, 16, lambda f: rule(f, 150, 8, 150, BEER))
part('scallop', 40, 14, lambda f: vec(f, 'M0 0 L40 0 Q20 28 0 0 Z', GREEN))
part('pint-full', 20, 32, lambda f: glass(f, 2, 5, True))
part('pint-empty', 20, 32, lambda f: glass(f, 2, 5, False))
part('plate', 184, 56, lambda f: vec(f, plaque(1, 1, 182, 54), GREEN, BEER, 1.5))

json.dump(steps, open(HERE + '/design.json', 'w'))
F = os.path.expanduser('~/.mcphub/bin/figcraft')
out = subprocess.run([F, 'run', HERE + '/design.json', '--out', HERE + '/design.figcraft'], capture_output=True, text=True)
bad = [l for l in out.stdout.splitlines() if '"ok":false' in l]
assert out.returncode == 0 and not bad, (bad[:3], out.stderr)
got = [json.loads(l)['result']['id'] for l in out.stdout.splitlines() if l.startswith('{')]
assert got == list(range(2, len(steps) + 2)), 'layer ids drifted'
subprocess.run([F, 'export', HERE + '/design.figcraft', '-o', HERE + '/export'], check=True)
ui = ROOT + '/public/images/pub-ui'
os.makedirs(ui, exist_ok=True)
for name in KIT:
    subprocess.run([F, 'export', HERE + '/design.figcraft', '--node', 'ui-' + name, '-o', f'{ui}/{name}.svg'], check=True)
