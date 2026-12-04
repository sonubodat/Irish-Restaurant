# Writes the FigCraft script: one desktop frame per camera stop with the page text over it.
import json, os
here = os.path.dirname(os.path.abspath(__file__))
AMBER, GREEN, CREAM = '#d8a50f', '#0f2a1f', '#efe3c6'
stops = [('1_hero', 'left', 'CHAUVE', 'Irish kitchen & bar in Atlanta, Georgia', 'Request a table'),
         ('2_kitchen', 'right', 'From the kitchen', 'Sample dishes. The final menu comes from the restaurant.', 'See the menu'),
         ('3_taps', 'left', 'Poured cold,\nserved slow', 'Drinks list to be confirmed by the restaurant.', 'See the drinks'),
         ('4_stool', 'right', 'Pull up a stool', 'Come for one and stay for the stew.', 'Request a table')]
steps = []
def cmd(command, **params): steps.append({'command': command, 'params': params})
def rect(parent, x, y, w, h, color, opacity=1):
    cmd('node.create', type='rectangle', parent=parent, x=x, y=y, width=w, height=h); cmd('node.set', fills=[color], opacity=opacity)
def text(parent, s, x, y, size, color, family='Playfair Display', width=None):
    p = dict(text=s, x=x, y=y, parent=parent, props={'fontSize': size, 'fontFamily': family})
    if width: p['width'] = width
    cmd('text.create', **p); cmd('node.set', fills=[color])
for i, (name, side, title, body, button) in enumerate(stops):
    cmd('frame.create', x=0, y=i * 900, width=1280, height=800, name=name)
    # FigCraft numbers new layers in order from 2, so the frame's id is the count of layers made so far.
    f = 2 + sum(s['command'] in ('frame.create', 'image.place', 'node.create', 'text.create') for s in steps[:-1])
    cmd('image.place', path=os.path.join(here, '..', 'greybox', 'stop_%s.png' % name), x=0, y=0, width=1280, height=800, parent=f, mode='fill')
    x = 70 if side == 'left' else 760
    rect(f, 0 if side == 'left' else 720, 0, 560, 800, GREEN, 0.72)
    for k, label in enumerate(['Menu', 'Drinks', 'Specials', 'Events', 'Gallery', 'About', 'Contact']):
        text(f, label, 640 + k * 76, 28, 15, CREAM, 'Inter')
    text(f, 'Chauve', 70, 22, 26, CREAM)
    text(f, title, x, 240, 100 if name == '1_hero' else 54, CREAM, width=460)
    text(f, body, x, 420, 22, CREAM, 'Inter', 400)
    rect(f, x, 520, 220, 56, AMBER); text(f, button, x + 36, 537, 18, GREEN, 'Inter')
json.dump(steps, open(os.path.join(here, 'storyboard.json'), 'w'))
