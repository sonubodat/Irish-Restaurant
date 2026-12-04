# Writes the Forma-Pipe script to stdout: python3 gen.py > pint.forma
import math
side=[(-1.71,0.574),(-1.4,0.595),(-0.8,0.635),(0.1,0.695),(0.4,0.715),(0.65,0.74),(0.8,0.785),(0.95,0.835),(1.08,0.855),(1.17,0.86),(1.28,0.853),(1.4,0.835),(1.52,0.826),(1.62,0.825)]
def r(h):
    for (a,x),(b,y) in zip(side,side[1:]):
        if a<=h<=b: return x+(y-x)*(h-a)/(b-a)
    return side[-1][1]
def pts(l): return "["+",".join(f"({a:.4f},{b:.4f})" for a,b in l)+"]"
W=.035
hs=[h for h,_ in side]
inner=[(r(h)-W,h) for h in reversed(hs) if h>-1.45]
glass=[(0,-1.75),(.54,-1.75)]+[(x,h) for h,x in side]+inner+[(r(-1.45)-W,-1.45),(0,-1.45)]
G=-.003
stout=[(0,-1.446)]+[(r(h)-W-G,h) for h in [-1.446,-1.4,-0.8,0.1,0.4,0.65,0.8,0.95,1.08]]+[(0,1.08)]
head=[(0,1.083)]+[(r(h)-W-G,h) for h in [1.083,1.17,1.28,1.4,1.52,1.62]]+[(.74,1.70),(.55,1.74),(.28,1.755),(0,1.76)]
def leaf():
    def bez(p0,p1,p2,p3,n=14):
        return [tuple((1-t)**3*p0[k]+3*(1-t)**2*t*p1[k]+3*(1-t)*t*t*p2[k]+t**3*p3[k] for k in (0,1)) for t in [i/n for i in range(n)]]
    # canvas leaf (y down) flipped to y up
    p=bez((0,0),(-130,62),(-82,192),(0,126))+bez((0,126),(82,192),(130,62),(0,0))
    return [(x*.0016,y*.0016) for x,y in p[:-0 or None]][1:]
L=leaf()
print(f'''glass = revolve({pts(glass)}, segs=256) | smooth(angle=40) | mat("glass", color=(0.95,0.98,0.97), roughness=0.03, transmission=1.0, ior=1.5)
stout = revolve({pts(stout)}, segs=256) | smooth(angle=40) | mat("stout", color=(0.09,0.03,0.02), roughness=0.18)
head = revolve({pts(head)}, segs=256) | smooth(angle=50) | mat("head", color=(0.95,0.87,0.71), roughness=0.85)
_l = extrude2d({pts(L)}, 0, 0.012)
mark = _l | add(_l | rot(0,0,120)) | add(_l | rot(0,0,240)) | rot(90,0,0) | move(0,-0.712,0.05) | mat("gold", color=(0.86,0.68,0.31), metallic=0.4, roughness=0.35)
name = text3d("CHAUVE", height=0.19, depth=0.012) | rot(90,0,0) | move(0,-0.7,-0.42) | mat("gold", color=(0.86,0.68,0.31), metallic=0.4, roughness=0.35)
''')
