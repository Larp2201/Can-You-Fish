"""Boat, plane, lighthouse, shop and all the other rubbish."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
RUST = (.42, .20, .09)
def grime(base, dirt=RUST, amt=.9, s=4, o=0): return lambda p: tuple(x*(1+.14*nz(p, 23, o)) for x in mix(base, dirt, max(0, fbm(p, s, o))*amt*1.8))
def wood(base=(.42, .29, .18), axis=0, o=0):
    def f(p):
        q = [p.x, p.y, p.z]; q[axis] *= .08; g = .5+.5*math.sin(nz(q, 9, o)*16); return mix(tuple(x*.62 for x in base), base, g*.8+.25*nz(p, 14, o))
    return f
def build(name, objs, ao=.4, empties=()):
    root = empty(name, (0, 0, 0)); obs = []
    for n, parts, loc in objs: o = to_obj(parts, n); o.location = loc; o.parent = root; obs.append(o)
    bpy.context.view_layer.update()
    for o in obs: bake_ao(o, obs, rays=18, dist=ao, strength=.72)
    for n, l, r in empties: empty(n, l, r, root)
    save(name)
def eyes(x, y, z, sp, r, pre='eye'): return [(pre+'_R', (x, -sp, z), r), (pre+'_L', (x, sp, z), r)]

def boat():
    """nose at +X. wooden. chunky motor. fridge. do not ask about the pillow."""
    reset(); random.seed(1); P = []; L = 5.2
    def hull(t, k):                                          # t 0 stern..1 bow, k 0 keel..1 gunwale
        w = 1.12*(1-max(0, (t-.45)/.55)**2.3)*(.90+.1*min(1, t*4)); x = -L/2+L*t+(.28*k*(t > .8)*(t-.8)/.2); z = .02+.72*k**1.25+.30*max(0, t-.55)**1.5*1.6+.10*k*max(0, .3-t)
        return Vector((x, w*(.42+.58*k**.55)*(1 if k > 0 else .9), z))
    M = 13
    for s in (-1, 1):
        for q in range(5):                                   # overlapping planks, badly nailed
            k0, k1 = q/5, (q+1.12)/5; e = .035; r = []; dz = random.uniform(-.015, .015)
            for j in range(M):
                t = j/(M-1); a, b = hull(t, k0), hull(t, min(k1, 1.04)); n = Vector((0, 1, -.25)).normalized()*(e+.004*math.sin(j*2.1+q)); a.z += dz; b.z += dz*.5; r.append([Vector((v.x, s*v.y, v.z)) for v in (a+n*.6, b+n*1.25, b, a-n*.3)])
            sh = random.uniform(.75, 1.15); c = tuple(x*sh for x in ((.44, .28, .16) if q % 3 else (.34, .24, .17))); w = wood(c, 0, q*3+s)
            green = lambda p, w=w: mix(w(p), (.16, .24, .12), max(0, .32-p.z)*2.6); o = loft(r, col=green, mat='prop', smooth=False)
            if s < 0: o.f = [tuple(reversed(f)) for f in o.f]
            P.append(o)
        P.append(tube([Vector((hull(j/12, 1).x, s*(hull(j/12, 1).y+.03), hull(j/12, 1).z+.03)) for j in range(13)], .045, n=6, col=wood((.30, .19, .11)), mat='prop'))
        for t in (.12, .30, .48, .66): P.append(tube([Vector((hull(t, k).x, s*(hull(t, k).y-.03), hull(t, k).z)) for k in (.02, .25, .5, .75, .98)], .032, n=5, col=wood((.33, .22, .13), 2), mat='prop'))
    for i in range(7):                                       # floorboards
        y = -.66+i*.22; l = 3.9-abs(i-3)*.35; P.append(box((l, .20, .035), (-.40+random.uniform(-.05, .05), y, .235+random.uniform(-.006, .006)), (0, 0, random.uniform(-.012, .012)), cuts=2, col=wood(tuple(x*random.uniform(.8, 1.2) for x in (.46, .33, .21)), 0, i)))
    P += [box((.42, 1.95, .05), (.75, 0, .56), (0, .02, .02), cuts=2, col=wood((.48, .34, .2), 1)), box((.06, 1.98, .72), (-2.56, 0, .42), cuts=2, col=wood((.38, .26, .16), 1)), box((.5, .5, .04), (2.0, 0, .66), (0, -.1, .8), cuts=1, col=wood((.4, .28, .17)))]
    P += [cyl(.24, .10, (1.62, .15, .30), (0, .06, 0), n=14, col=(.5, .42, .28)), cyl(.19, .1, (1.60, .17, .38), n=14, col=(.44, .37, .25))]      # coil of rope
    for x, y, a in ((1.05, .74, .3), (-.6, -.86, 1.2), (.2, -.9, .7)): P.append(box((.34, .03, .22), (x, y*1.02, .52), (0, a*.2, 0), col=(.62, .60, .56)))                       # repairs (tape)
    # motor: far too much motor
    m = []; iron = grime((.24, .25, .26), RUST, 1.1, 6); red = grime((.55, .12, .08), (.2, .1, .06), 1.0, 5)
    m += [box((.62, .56, .46), (0, 0, .36), bevel=.05, col=red), box((.70, .40, .13), (0, 0, .07), bevel=.03, col=iron), box((.44, .60, .12), (0, 0, .62), bevel=.03, col=iron)]
    for i in range(3):
        for s in (-1, 1): m += [cyl(.075, .24, (-.17+i*.17, s*.26, .66), (s*-.7, 0, 0), n=10, col=iron)]+[cyl(.098, .014, (-.17+i*.17, s*(.235+.03*q), .625+.036*q), (s*-.7, 0, 0), n=10, col=iron) for q in range(4)]
    for i, s in ((0, -1), (1, 1), (2, 1)): m.append(tube(curve([(-.1+.1*i, s*.1, .62), (-.14, s*.22, .95), (-.35, s*.24, 1.05+.1*i), (-.52, s*.26, 1.25+.12*i)], 9), lambda t: .042+.012*t, n=9, col=grime((.34, .30, .27), RUST, 1.6, 9)))
    m += [cyl(.27, .07, (.36, 0, .40), (0, math.pi/2, 0), n=18, col=iron), cyl(.10, .11, (.38, 0, .40), (0, math.pi/2, 0), n=10, col=(.6, .55, .4)), cyl(.11, .30, (.05, .0, .80), n=12, col=(.66, .62, .55)), box((.10, .34, .20), (-.05, -.36, .30), bevel=.02, col=(.75, .62, .12)),
          tube([(-.30, 0, .30), (-.62, 0, .12), (-.70, 0, -.52)], .062, n=9, col=iron), box((.36, .035, .26), (-.72, 0, -.34), cuts=1, col=iron), cyl(.075, .30, (-.80, 0, -.52), (0, math.pi/2, 0), n=9, r2=.03, col=iron)]
    prop = [box((.02, .13, .34), (0, math.cos(a)*.17, math.sin(a)*.17), (a-math.pi/2, .0, 0), cuts=1, col=(.62, .50, .22)).warp(lambda p: (p.x+p.y*.18, p.y, p.z)) for a in (0, TAU/3, TAU*2/3)]
    tiller = [tube([(0, 0, 0), (.45, 0, .12), (.80, 0, .13)], .024, n=7, col=iron, mat='prop'), tube([(.78, 0, .13), (.98, 0, .13)], .036, n=8, col=(.08, .08, .08), mat='prop')]
    for q in m: q.mat = 'prop'
    # fridge
    f = []; white = grime((.80, .79, .72), (.45, .27, .12), 1.0, 3.2, 5); w, d, h = .74, .66, 1.36
    f += [box((.05, w, h), (-d/2, 0, h/2), cuts=3, col=white), box((d, .05, h), (0, -w/2, h/2), cuts=3, col=white), box((d, .05, h), (0, w/2, h/2), cuts=3, col=white), box((d, w, .05), (0, 0, .03), cuts=2, col=white), box((d, w, .05), (0, 0, h), cuts=2, col=white)]
    ins = grime((.72, .74, .70), (.42, .36, .16), 1.0, 5, 2); f += [box((.02, w-.08, h-.08), (-d/2+.04, 0, h/2), cuts=2, col=ins), box((d-.1, w-.07, .022), (0, 0, .92), (0, 0, .0), col=ins), box((d-.1, w-.07, .022), (0, 0, .40), (.03, 0, 0), col=ins)]
    f += [cyl(.035, .13, (.12, -.2, .995), n=8, col=(.35, .5, .2)), cyl(.045, .10, (.05, .18, .98), n=9, col=(.75, .3, .15)), box((.16, .2, .07), (.03, -.02, .97), (0, 0, .4), col=(.8, .72, .3)), box((.26, .10, .15), (.08, -.05, .135), (0, 0, .1), col=(.7, .72, .74))]
    # THE pillow
    def pil(p): 
        x, y, z = p; e = (abs(x)**2.6+abs(y)**2.6); k = max(0, 1-e)**.42; cr = .10*nz((x*2, y*2, z), 2.4); return (x*(1-.09*(1-abs(y)**2)*abs(x)), y*(1-.09*(1-abs(x)**2)*abs(y)), z*(.10+.9*k)*(1+cr)+.03*nz((x, y, 0), 3))
    n = 27; g = []; G = {}
    for sd in (1, -1):
        for i in range(n):
            for j in range(n):
                if (i in (0, n-1) or j in (0, n-1)) and sd < 0: G[(i, j, sd)] = G[(i, j, 1)]; continue
                G[(i, j, sd)] = len(g); g.append(pil((-1+2*i/(n-1), -1+2*j/(n-1), sd*.62)) if not (i in (0, n-1) or j in (0, n-1)) else pil((-1+2*i/(n-1), -1+2*j/(n-1), 0)))
    F = [tuple((G[(i, j, sd)], G[(i+1, j, sd)], G[(i+1, j+1, sd)], G[(i, j+1, sd)])[::sd]) for sd in (1, -1) for i in range(n-1) for j in range(n-1)]
    def stain(p):
        c = mix((.86, .82, .70), (.72, .62, .42), .5+fbm(p, 8)); 
        for a, b, r, k in ((.02, .06, .115, .95), (-.12, -.09, .07, .8), (.13, -.12, .05, .9), (-.05, .16, .045, .7)):
            q = math.hypot(p.x-a, p.y-b)*(1+.35*nz(p, 16)); c = mix(c, (.30, .16, .06), k*max(0, min(1, (r-q)/.03))); c = mix(c, (.20, .10, .03), k*.8*math.exp(-((q-r)/.011)**2))
        return c
    pp = Part(g, F, mat='skin').at(scale=(.27, .25, .13)); pp.vc = [stain(p) for p in pp.v]; f.append(pp.at((.13, .0, .60), (.10, 1.12, .12)))
    door = [box((.06, w, h), (0, -w/2, 0), bevel=.012, cuts=3, col=white), box((.05, .04, .34), (.055, -w+.07, .12), bevel=.01, col=(.5, .5, .48)), box((.014, .2, .14), (.036, -.40, .30), (.2, 0, 0), col=(.9, .85, .3)), box((.014, .13, .17), (.036, -.24, .10), (-.15, 0, 0), col=(.85, .5, .55))]
    a = 1.95; door = [q.at(rot=(0, 0, a)) for q in door]
    FX, FY, FZ = -1.35, .52, .255; MX = -2.42
    build('boat', [('body', P, (0, 0, 0)), ('motor', m, (MX, -.12, .50)), ('prop_spin', prop, (MX-.95, -.12, -.02)), ('tiller', tiller, (MX+.36, -.12, 1.02)), ('fridge', f, (FX, FY, FZ)), ('door', door, (FX+.36, FY+.36, FZ+.68))], .5,
          [('grin_boat', (2.66, 0, .56), .60), *eyes(2.38, 0, 1.02, .40, .15, 'eye_boat'), ('grin_motor', (MX+.42, -.12, .92), .0), *eyes(MX+.10, -.12, 1.42, .16, .09, 'eye_motor'), ('eye_fridge_R', (FX+.05, FY-.18, FZ+1.44), .09), ('eye_fridge_L', (FX+.05, FY+.18, FZ+1.44), .09), ('grip', (MX+1.2, -.12, 1.15), .1), ('stand', (-1.05, -.42, .255), .1)])

def plane():
    """what's left of flight CK-404. nose +X"""
    reset(); random.seed(2); w = grime((.78, .77, .72), (.10, .08, .07), 1.3, 1.1); P = []; R = 26; n = 16; rings = []
    for j in range(R):
        t = j/(R-1); x = -3.6+6.2*t; r = .98*min(1, (t*1.9+.16))**.8*(1-max(0, (t-.80)/.20)**2.4*.72); cr = .30*max(0, t-.72)/.28; z = .35*max(0, .45-t); rings.append([(x+cr*.4*nz((i, j, 0), .9), math.sin(TAU*i/n)*r*(1+cr*nz((i*.7, j, 1), .8)), z+math.cos(TAU*i/n)*r*(1+cr*nz((i, j*.7, 4), .9))) for i in range(n)])
    def fus(p):
        c = w(p); 
        if abs(p.z-.12) < .11 and p.x < 2: c = mix(c, (.68, .14, .10), .85)
        if .30 < p.z < .62 and abs(p.y) > .5 and -2.2 < p.x < 1.4 and (p.x*1.55) % 1 < .5: c = (.05, .06, .08)
        if p.x > 1.75 and p.z > .25: c = mix(c, (.06, .07, .09), .8)
        return mix(c, (.05, .04, .04), max(0, (p.x-1.5))*.55+max(0, fbm(p, 1.5))*.6)
    P.append(loft(rings, col=fus, mat='prop', smooth=False))
    def wing(s, L, broken):
        q = box((1.25, L, .14), cuts=5, col=w).warp(lambda p: (p.x*(1-.35*(p.y/L+.5))-.25*(p.y/L+.5), p.y+L/2, p.z*(1-.6*(p.y/L+.5))+(broken*max(0, p.y+L/2-L*.5)**1.6)+.03*nz(p, 3))); return q.xf(Matrix.Diagonal((1, s, 1, 1))).at((.2, s*.7, -.25))
    P += [wing(1, 3.4, .55), wing(-1, 1.5, -.3)]
    P += [box((.8, .09, 1.35), cuts=2, col=grime((.68, .14, .10), (.1, .08, .07), 1.2, 2)).warp(lambda p: (p.x-.45*(p.z+.6), p.y+.12*max(0, p.z), p.z+.6)).at((-3.05, 0, .55)), box((.65, 2.6, .07), (-3.15, 0, .55), (.12, 0, 0), cuts=2, col=w)]
    P += [cyl(.36, .8, (1.0, 1.95, -.36), (0, math.pi/2, .2), n=12, r2=.28, dent=.25, rings=3, col=grime((.4, .4, .4), (.08, .06, .05), 1.4, 3)), cyl(.11, .22, (2.72, .05, 0), (0, math.pi/2+.2, 0), n=9, col=(.2, .2, .2))]
    for a in (0, 2.0, 4.3): P.append(box((.04, .15, .95), (0, 0, .42), col=(.13, .13, .13), cuts=2).warp(lambda p: (p.x-.45*max(0, p.z-.3)**1.5, p.y, p.z)).at((2.82, .05, 0), (a, 0, 0)))
    build('plane', [('body', P, (0, 0, 0))], .8, [('grin_plane', (2.36, 0, -.42), 1.0), *eyes(1.75, 0, .95, .52, .30, 'eye_plane'), ('fire1', (1.2, 1.9, .1), 1), ('fire2', (-.5, 0, .9), 1), ('fire3', (.4, -1.6, .0), 1)])

def lighthouse():
    reset(); random.seed(3); P = []; H = 11; n = 18; R = 24; rings = []
    for j in range(R):
        t = j/(R-1); r = 1.9-.75*t; r2 = []
        for i in range(n):
            a = TAU*i/n; bite = math.exp(-((t-.80)/.07)**2)*max(0, math.cos(a-.35))**2; r2.append((math.cos(a)*r*(1-bite*.65)+.35*t*t, math.sin(a)*r*(1-bite*.5), t*H+.15*bite*nz((i, j, 0), 1.1)))
        rings.append(r2)
    def c(p): 
        b = (.80, .78, .72) if int((p.z+.35*math.sin(math.atan2(p.y, p.x)))/1.85) % 2 else (.62, .13, .10); q = mix(b, (.32, .30, .24), max(0, fbm(p, 1.1))*1.7); return mix(q, (.04, .035, .03), math.exp(-((p.z-8.9)/1.5)**2)*(.35+.65*(p.x > 0)))
    P.append(loft(rings, col=c, mat='prop')); k = .35
    P += [cyl(1.62, .22, (k, 0, H+.1), n=18, col=grime((.2, .2, .21), RUST, 1, 2)), cyl(.75, 1.25, (k, 0, H+.8), n=10, col=lambda p: (.95, .82, .35)), cyl(1.05, .75, (k+.05, 0, H+1.75), (.08, .1, 0), n=12, r2=.08, col=grime((.55, .12, .1), RUST, 1, 2))]
    for i in range(14): a = TAU*i/14; P.append(cyl(.025, .75, (k+math.cos(a)*1.5, math.sin(a)*1.5, H+.55), n=5, col=(.15, .15, .15)))
    P.append(tube([(k+math.cos(TAU*i/14)*1.5, math.sin(TAU*i/14)*1.5, H+.92) for i in range(15)], .03, n=5, col=(.15, .15, .15), mat='prop'))
    P += [box((.16, 1.0, 1.9), (-1.86, 0, .95), (0, .06, 0), cuts=2, col=wood((.25, .30, .22), 2))]
    for i in range(26): a = random.uniform(-1, 1); P.append(ball((random.uniform(.1, .32),)*3, (2.1+random.uniform(0, 1.5), a*2, .1), sub=1, col=(.5, .46, .42), smooth=False, mat='prop'))
    build('lighthouse', [('body', P, (0, 0, 0))], 1.2, [('grin_light', (-1.72, 0, 4.0), 1.9), *eyes(-1.50, 0, 5.7, .75, .5, 'eye_light'), ('hole', (1.6, .5, 8.8), 1), ('lamp', (k, 0, H+.8), 1)])

def shop():
    reset(); random.seed(4); P = []
    for i in range(9): P.append(box((.32, .06, 2.25+random.uniform(-.12, .1)), (-1.4+i*.35, 1.0, 1.12), (0, random.uniform(-.03, .03), 0), cuts=1, col=wood(tuple(x*random.uniform(.8, 1.2) for x in (.45, .34, .24)), 2, i)))
    for s in (-1, 1):
        for i in range(5): P.append(box((.06, .38, 2.2+random.uniform(-.1, .1)), (s*1.55, .85-i*.4, 1.1), (random.uniform(-.03, .03), 0, 0), cuts=1, col=wood(tuple(x*random.uniform(.75, 1.2) for x in (.40, .30, .22)), 2, i+20)))
    for i in range(5): P.append(box((3.2, .10, .19), (0, -1.0, .12+i*.19), (0, random.uniform(-.015, .015), 0), cuts=1, col=wood(tuple(x*random.uniform(.8, 1.2) for x in (.42, .28, .17)), 0, i+30)))
    P.append(box((3.5, .55, .07), (0, -.95, 1.05), (0, .012, 0), cuts=2, col=wood((.5, .36, .22))))
    for i in range(12):                                      # tin roof
        x = -1.93+i*.35; P.append(box((.37, 2.7, .03), (x, 0, 2.42+.05*(i % 2)+.02*random.random()), (.13+random.uniform(-.02, .02), .16*(1 if i % 2 else -1), 0), cuts=2, col=grime((.50, .52, .52), RUST, 1.8, 2.4, i)))
    P.append(box((2.1, .07, .52), (0, -1.32, 2.42), (.05, .035, 0), cuts=1, col=wood((.55, .42, .28)))); P += [cyl(.05, .09, (-.9, -1.0, 1.13), n=8, col=(.7, .3, .2)), cyl(.07, .22, (1.2, -.95, 1.19), n=9, col=(.4, .5, .3)), box((.35, .3, .3), (.7, -.92, 1.23), bevel=.03, col=grime((.35, .37, .36), RUST, 1.2, 8))]
    build('shop', [('body', P, (0, 0, 0))], .7, [('sign', (0, -1.38, 2.42), 1), ('keeper', (0, .1, 0), 1)])

def dock():
    reset(); random.seed(5); P = []
    for i in range(22): P.append(box((.30, 2.0+random.uniform(-.15, .15), .06), (-3.4+i*.325, random.uniform(-.05, .05), .62+random.uniform(-.012, .012)), (random.uniform(-.02, .02), random.uniform(-.02, .02), random.uniform(-.03, .03)), cuts=1, col=wood(tuple(x*random.uniform(.7, 1.15) for x in (.46, .37, .28)), 1, i)))
    for x in (-3, -1, 1, 3):
        for s in (-1, 1): P.append(cyl(.10, 2.8, (x, s*.9, -.45), (random.uniform(-.05, .05), random.uniform(-.05, .05), 0), n=8, dent=.2, rings=4, col=lambda p: mix((.35, .27, .2), (.14, .2, .12), max(0, .1-p.z)*2)))
    for s in (-1, 1): P.append(box((7, .10, .16), (0, s*.8, .52), cuts=1, col=wood((.36, .27, .19))))
    build('dock', [('body', P, (0, 0, 0))], .5, [])

def palm():
    reset(); random.seed(6); P = []; pts = curve([(0, 0, -.2), (.08, 0, 1.2), (.35, .05, 2.6), (.85, .1, 3.9)], 15); P.append(tube(pts, lambda t: (.19-.09*t)*(1+.09*(int(t*28) % 2)), n=9, col=lambda p: mix((.45, .35, .25), (.26, .19, .14), .5+.5*math.sin(p.z*24)), mat='prop')); top = Vector(pts[-1])
    for i in range(9):
        a = TAU*i/9+random.uniform(-.2, .2); d = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-d.y, d.x, 0)); L = random.uniform(1.5, 2.1); sp = curve([top, top+d*L*.4+Vector((0, 0, .35)), top+d*L*.8+Vector((0, 0, .05)), top+d*L+Vector((0, 0, -.65))], 8); gc = lambda p: mix((.26, .36, .12), (.52, .44, .18), .5+fbm(p, 2.4))
        for q in (-1, 1): P.append(sheet(sp, [p+s*q*(.05+.34*math.sin(math.pi*min(1, .1+j/8))*(1-.3*(j % 2)))+Vector((0, 0, -.14)) for j, p in enumerate(sp)], .008, col=gc, mat='prop', smooth=False))
    for a in (0, 2, 4): P.append(ball(.13, top+Vector((math.cos(a)*.17, math.sin(a)*.17, -.16)), sub=2, col=(.30, .20, .12), mat='prop'))
    build('palm', [('body', P, (0, 0, 0))], .5, [('grin_p', (.27, 0, 1.45), .32), *eyes(.33, 0, 1.78, .12, .095, 'eye_p')])
def deadtree():
    reset(); random.seed(16); P = []
    def br(p, d, r, L, k):
        q = [p]
        for i in range(5): d = (d+Vector([random.uniform(-.28, .28) for _ in range(3)])).normalized(); q.append(q[-1]+d*L/5)
        P.append(tube(q, lambda t: r*(1-.55*t), n=7 if k < 2 else 5, col=lambda p: mix((.22, .20, .17), (.30, .36, .18), max(0, fbm(p, 3))*1.4), mat='prop'))
        if k < 3:
            for _ in range(3): br(q[random.randint(2, 5)], (d+Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(0, .7)))).normalized(), r*.5, L*.62, k+1)
    br(Vector((0, 0, -.2)), Vector((0, 0, 1)), .27, 2.6, 0); build('deadtree', [('body', P, (0, 0, 0))], .4, [('grin_p', (.25, 0, 1.0), .36), *eyes(.24, 0, 1.36, .14, .10, 'eye_p')])
def rock():
    reset(); r = ball(1, sub=3, col=lambda p: mix((.44, .42, .39), (.24, .25, .23), .5+fbm(p, 2.1)), mat='prop', smooth=False).warp(lambda p: Vector((p.x, p.y*.85, p.z*.72+.32))*(1+.33*fbm(p, 1.1, 3))); build('rock', [('body', [r], (0, 0, 0))], .5, [('grin_p', (.90, 0, .42), .8), *eyes(.72, 0, 1.0, .35, .22, 'eye_p')])
def ice():
    reset(); random.seed(8); P = []
    for i in range(7): h = random.uniform(1, 3.4); P.append(cyl(random.uniform(.35, .7), h, (random.uniform(-.8, .8), random.uniform(-.8, .8), h/2-.2), (random.uniform(-.25, .25), random.uniform(-.25, .25), 0), n=6, r2=.12, rings=3, dent=.3, smooth=False, col=lambda p: mix((.55, .74, .82), (.88, .94, .97), .4+.25*p.z+.4*nz(p, 2))))
    build('ice', [('body', P, (0, 0, 0))], .6, [('grin_p', (1.05, 0, .55), .7), *eyes(1.0, 0, 1.15, .32, .2, 'eye_p')])
def bigfridge():
    reset(); random.seed(9); w = grime((.80, .82, .80), RUST, 1.2, .5); P = [box((3.4, 3.2, 7.5), (0, 0, 3.4), bevel=.25, cuts=3, col=w), box((.35, 3.1, 2.2), (1.75, .05, 5.95), bevel=.1, cuts=2, col=w), box((.35, 3.1, 4.5), (1.0, 2.6, 2.4), (0, 0, 1.0), bevel=.1, cuts=2, col=w), box((.1, 2.8, 4.3), (1.70, 0, 2.4), cuts=2, col=(.12, .16, .19)), box((.2, .2, 1.2), (2.02, -1.2, 5.8), bevel=.04, col=(.4, .4, .4))]
    for i in range(3): P.append(box((.35, 2.9, .10), (1.72, 0, 1.1+i*1.25), (.02*i, 0, 0), col=(.7, .75, .75)))
    for i in range(14): h = random.uniform(.3, 1.1); P.append(cyl(.09, h, (1.95, random.uniform(-1.4, 1.4), 4.75-h/2), n=5, r2=.01, col=(.8, .9, .95)) .xf(Matrix.Identity(4)))
    build('bigfridge', [('body', P, (0, 0, 0))], 1.0, [('grin_x', (1.98, 0, 5.4), 1.7), *eyes(1.85, 0, 6.6, .8, .48, 'eye_x')])
def toilet():
    """island five is, unfortunately, a toilet"""
    reset(); random.seed(10); c = lambda p: mix((.86, .85, .79), (.52, .38, .16), max(0, fbm(p, .9))*1.3+max(0, .45-abs(p.z-2.2))*.35); n = 26
    prof = [(1.35, 0), (1.25, .5), (1.05, 1.1), (1.5, 1.9), (2.25, 2.7), (2.45, 3.15), (2.35, 3.3), (1.95, 3.2), (1.75, 2.7), (1.1, 2.0), (.5, 1.7)]; P = [loft([[(math.cos(TAU*i/n)*r*1.22+.35, math.sin(TAU*i/n)*r, z) for i in range(n)] for r, z in prof], col=c, mat='teeth')]
    P += [box((1.3, 4.4, 3.2), (-3.0, 0, 4.4), bevel=.22, cuts=3, col=c, mat='teeth'), box((1.5, 4.6, .3), (-3.0, 0, 6.15), (0, .05, .03), bevel=.08, cuts=2, col=c, mat='teeth'), box((1.0, 1.7, 3.2), (-2.7, 0, 1.6), bevel=.2, cuts=2, col=c, mat='teeth'), cyl(.12, .9, (-2.25, -1.6, 5.5), (math.pi/2, 0, 0), n=8, col=(.72, .70, .6)), ball((2.35, 2.0, .18), (-2.05, 0, 5.2), (0, 1.35, 0), sub=3, col=lambda p: mix((.55, .36, .22), (.4, .25, .14), .5+nz(p, 3)), mat='prop')]
    P += [cyl(1.75, .10, (.45, 0, 2.72), n=20, col=lambda p: mix((.90, .32, .05), (.98, .75, .15), .5+fbm(p, 1.6)), mat='glow')]
    P += [cyl(.13, 4.2, (1.0, .5, 4.4), (.28, .18, 0), n=8, col=wood((.55, .38, .2), 2)), ball((.72, .72, .5), (.66, 1.05, 2.75), sub=2, col=(.50, .10, .08), mat='prop')]
    build('toilet', [('body', P, (0, 0, 0))], 1.2, [('grin_x', (3.02, 0, 1.95), 2.0), *eyes(2.95, 0, 3.55, 1.05, .52, 'eye_x'), ('steam', (.4, 0, 3.2), 1)])
def wreck():
    """rusty crane for island two"""
    reset(); random.seed(11); y = grime((.70, .50, .12), RUST, 2.0, .8); P = []
    for a in (-1, 1):
        for b in (-1, 1): P.append(tube([(a*1.4, b*1.4, -.3), (a*.7, b*.7, 7)], .13, n=6, col=y, mat='prop'))
    for i in range(6):
        k, k2 = 1.4-.7*i/6, 1.4-.7*(i+1)/6; z, z2 = i*1.16, (i+1)*1.16; s = -1 if i % 2 else 1
        for r in range(4): m = Matrix.Rotation(r*math.pi/2, 4, 'Z'); P.append(tube([m @ Vector((k*s, k, z)), m @ Vector((-k2*s, k2, z2))], .06, n=5, col=y, mat='prop'))
    P += [box((2.3, 1.9, 1.7), (-.2, 0, 7.8), bevel=.12, cuts=2, col=y), box((9, .55, .55), (3.4, 0, 8.7), (0, -.16, 0), cuts=3, col=y), box((1.4, 1.2, 1), (-2.2, 0, 7.9), bevel=.06, col=(.3, .3, .3)), cyl(.03, 4.4, (6.8, 0, 7.0), n=5, col=(.1, .1, .1)), box((1.5, 1.1, 1.1), (6.8, 0, 4.4), (.2, .1, .4), bevel=.05, cuts=1, col=grime((.2, .36, .42), RUST, 1.8, 2))]
    build('wreck', [('body', P, (0, 0, 0))], .8, [('grin_x', (1.0, 0, 7.45), 1.3), *eyes(.92, 0, 8.45, .55, .36, 'eye_x')])
def outhouse():
    reset(); random.seed(12); P = []
    for s in (-1, 1):
        for i in range(5): P += [box((.05, .36, 3.0+random.uniform(-.1, .1)), (s*.9, -.72+i*.36, 1.4), (random.uniform(-.03, .03), 0, 0), cuts=1, col=wood((.36, .30, .22), 2, i)), box((.36, .05, 3.0+random.uniform(-.1, .1)), (-.72+i*.36, .9*s, 1.4), (0, random.uniform(-.03, .03), 0), cuts=1, col=wood((.38, .31, .22), 2, i+9))] if s < 0 or i not in (99,) else []
    P += [box((2.5, 2.4, .1), (0, 0, 3.05), (.0, .16, 0), cuts=2, col=grime((.36, .42, .28), (.2, .22, .1), 1.5, 2)), cyl(.11, 1.6, (-.6, .6, 3.6), (.1, 0, 0), n=8, col=grime((.4, .4, .4), RUST, 1.5, 3))]
    P = [p.at(rot=(.07, -.05, 0)) for p in P]; build('outhouse', [('body', P, (0, 0, 0))], .7, [('grin_x', (.98, 0, 1.25), 1.15), *eyes(1.0, 0, 2.3, .42, .26, 'eye_x')])
def tools():
    reset(); rod = [tube([(0, 0, -.26), (0, 0, .02)], .019, n=8, col=(.50, .36, .22), mat='prop'), tube([(0, 0, 0), (0, .004, .7), (0, .0, 1.55)], lambda t: .011*(1-t*.75), n=6, col=wood((.42, .32, .16), 2), mat='prop'), cyl(.042, .05, (.05, 0, -.04), (0, math.pi/2, 0), n=12, col=(.55, .55, .56)), box((.05, .11, .17), (0, 0, .0), (0, 0, 0), bevel=.01, col=(.68, .67, .62))]
    build('rod', [('body', rod, (0, 0, 0))], .06, [('tip', (0, 0, 1.55), 1), ('crank', (.085, 0, -.04), 1)])
    reset(); rust = grime((.44, .46, .45), RUST, 1.2, 14); gun = [cyl(.052, .62, (0, .36, .03), (math.pi/2, 0, 0), n=11, dent=.12, rings=3, col=rust), cyl(.075, .10, (0, .68, .03), (-math.pi/2, 0, 0), n=11, r2=.062, col=(.62, .16, .10)), cyl(.085, .26, (0, -.02, .03), (math.pi/2, 0, 0), n=11, col=grime((.72, .62, .16), RUST, 1.0, 12)), box((.045, .07, .16), (0, -.04, -.09), (.3, 0, 0), bevel=.01, col=(.36, .22, .13)), box((.05, .22, .09), (0, -.22, -.01), (.1, 0, 0), bevel=.012, col=(.4, .26, .15)), box((.12, .05, .02), (0, .2, .09), col=(.7, .7, .7))]+[box((.13, .055, .018), (0, .08+i*.17, .03), (0, 1.57*(i % 2), 0), col=(.68, .68, .66)) for i in range(3)]
    build('w_pistol', [('body', gun, (0, 0, 0))], .08, [('muzzle', (0, .75, .03), 1)])
    reset(); sp = ball((.034, .046, .032), sub=2, col=lambda p: mix((.58, .42, .24), (.36, .24, .13), .5+nz(p, 50)), mat='prop').warp(lambda p: p*(1+.25*nz(p, 30))); build('spud', [('body', [sp], (0, 0, 0))], .03)
    reset(); cap = [cyl(.016, .006, n=14, col=(.75, .18, .12))]; cap[0].v = [Vector((p.x*(1.1 if i % 2 and p.z < 0 else 1), p.y*(1.1 if i % 2 and p.z < 0 else 1), p.z)) for i, p in enumerate(cap[0].v)]; build('cap', [('body', cap, (0, 0, 0))], .02)
    reset(); crate = [box((.7, .6, .09), (0, s*.29, z), (math.pi/2*0, 0, 0), col=wood((.48, .35, .22), 0, z)).warp(lambda p: p) for s in () for z in ()]; 
    for i in range(4): crate += [box((.72, .03, .13), (0, s*.33, .09+i*.155), (0, random.uniform(-.03, .03), 0), col=wood((.48, .35, .22), 0, i)) for s in (-1, 1)]+[box((.03, .66, .13), (s*.35, 0, .09+i*.155), (random.uniform(-.03, .03), 0, 0), col=wood((.44, .32, .2), 1, i)) for s in (-1, 1)]
    crate += [box((.7, .66, .03), (0, 0, .04), col=wood()), box((.72, .13, .03), (0, .2, .64), col=wood()), box((.72, .13, .03), (0, .02, .64), col=wood()), box((.72, .13, .03), (.02, -.18, .65), (0, .06, .1), col=wood())]; build('crate', [('body', crate, (0, 0, 0))], .25, [('grin_p', (.38, 0, .28), .4), *eyes(.34, 0, .66, .17, .1, 'eye_p')])

def hand():
    """right hand, flat and open, palm down, fingers along +Y (forward in game). joints are empties; the game curls each finger.
    the palm is one melted skin; each finger is its own smooth tube, so nothing webs together"""
    reset(); sk = (.80, .60, .49); c = lambda p: mix(sk, (.84, .42, .35), max(0, min(1, (p.y-.075)*9))*.55+max(0, nz(p, 45))*.22); J = {}; fing = []; nails = []
    F = (('index', -.0318, .040, .074, .0102), ('middle', -.0106, .044, .083, .0106), ('ring', .0106, .041, .076, .0101), ('pinky', .0308, .033, .060, .0090))
    parts = [box((.076, .066, .021), (0, .004, 0), bevel=.009, cuts=2, col=c), ball((.022, .034, .0165), (-.026, -.012, -.007), col=c), ball((.016, .032, .0150), (.029, -.008, -.006), col=c), ball((.032, .026, .0150), (0, -.034, 0), col=c), tube([(0, -.03, 0), (0, -.115, .002)], lambda t: .0255+.004*t, n=12, col=c)]
    for n, x, y0, l, r in F:
        pts = [Vector((x*(1+.10*k), y0+l*k, .002-.005*k*k)) for k in (0, .45, .75, 1)]; J[n] = pts; parts += [ball((r*1.12, r*1.25, r*1.08), pts[0]-Vector((0, .003, -.0005)), col=c), tube([(x*.75, .0, .002), pts[0]], r*1.0, n=9, col=c)]
        knob = lambda t: sum(math.exp(-((t-k)/.055)**2) for k in (.53, .80))
        fing += [tube(curve([pts[0]-Vector((0, .014, 0))]+pts, 24), lambda t, r=r: r*(1.03-.17*t+.055*knob(t)), n=11, col=c), ball((r*.865, r*.95, r*.82), pts[3], sub=3, col=c)]
        nails.append(ball((r*.60, r*.78, r*.20), pts[3]+Vector((0, r*.12, r*.70)), (-.22, 0, 0), sub=2, col=(.92, .76, .70), mat='teeth'))
    t = [Vector(p) for p in ((-.034, -.010, -.006), (-.053, .014, -.010), (-.063, .038, -.011), (-.068, .060, -.010))]; J['thumb'] = t; parts.append(tube([(-.016, -.026, -.004), t[0]], .0150, n=10, col=c))
    fing += [tube(curve([t[0]-Vector((-.010, .013, 0))]+t, 22), lambda q: .0135-.0022*q+.0009*math.exp(-((q-.68)/.07)**2), n=11, col=c), ball((.0113, .0122, .0100), t[3], sub=3, col=c)]; nails.append(ball((.0072, .0092, .0024), t[3]+Vector((-.0005, .0015, .0084)), (-.2, 0, .2), sub=2, col=(.92, .76, .70), mat='teeth'))
    f = fuse(parts, .0032, 900, 3, name='h'); build('hand', [('body', [f]+fing+nails, (0, 0, 0))], .05, [(f'j_{n}_{i}', p, 1) for n, q in J.items() for i, p in enumerate(q)])
def brain():
    reset(); random.seed(13); b = ball((.085, .068, .060), sub=5, col=lambda p: mix((.90, .58, .58), (.62, .24, .28), max(0, min(1, .5-1.7*math.sin(24*nz(p, 13)+p.x*30))))).warp(lambda p: p*(1+.055*math.sin(24*nz(p, 13)+p.x*30))*(1-.13*math.exp(-(p.y/.009)**2)*(p.z > -.02))); b.mat = 'teeth'
    build('brain', [('body', [b, tube([(-.05, 0, -.03), (-.075, 0, -.085), (-.06, .01, -.13)], lambda t: .017-.008*t, n=8, col=(.85, .5, .48), mat='teeth')], (0, 0, 0))], .05)
def weapons():
    """all held like the potato gun: barrel along +Y, grip at the origin. melee ones stick out along +Y too"""
    rust = grime((.46, .44, .42), RUST, 1.9, 16); w = lambda n, P, m=.75: build('w_'+n, [('body', P, (0, 0, 0))], .06, [('muzzle', (0, m, .03), 1)]); grip = lambda c=(.36, .22, .13): [box((.045, .07, .16), (0, -.04, -.09), (.3, 0, 0), bevel=.01, col=c)]
    reset(); random.seed(90); crust = lambda p: mix((.72, .46, .20), (.90, .74, .48), .5+.5*math.sin(p.y*46+p.x*30)+.3*nz(p, 30)); w('baguette', [tube([(0, y, .015*math.sin(y*5)) for y in (-.12, 0, .2, .4, .55, .62)], lambda t: .042*(1-abs(2*t-1)**5*.8), n=10, col=crust, mat='prop')], .6)
    reset(); w('plunger', [cyl(.014, .62, (0, .16, 0), (math.pi/2, 0, 0), n=8, col=wood((.6, .42, .24), 1)), loft([[(math.cos(TAU*i/14)*r, y, math.sin(TAU*i/14)*r) for i in range(14)] for r, y in ((.02, .45), (.055, .47), (.085, .53), (.098, .60), (.088, .60), (.05, .53))], col=grime((.52, .13, .10), (.22, .14, .06), 1.7, 14), mat='teeth')], .6)
    reset(); w('spoon', [tube([(0, y, .012*math.sin(y*6)) for y in (-.14, 0, .2, .4)], lambda t: .017-.006*t, n=8, col=rust, mat='prop'), ball((.075, .115, .030), (0, .50, .0), col=rust, mat='prop').warp(lambda p: (p.x, p.y, p.z-.030*max(0, 1-((p.x/.06)**2+((p.y-.5)/.095)**2))*(p.z > -.005)))], .55)
    reset(); gr = grime((.24, .42, .26), RUST, 1.4, 12); w('smg', [box((.075, .30, .10), (0, .06, .02), bevel=.012, col=gr), cyl(.019, .34, (0, .36, .03), (math.pi/2, 0, 0), n=8, col=rust), box((.05, .07, .21), (0, .10, -.12), (-.15, 0, 0), bevel=.01, col=(.30, .55, .22)), box((.035, .2, .05), (0, -.18, .02), col=rust), ball(.055, (0, .06, .10), sub=2, col=(.36, .62, .24), mat='prop')]+grip(), .54)
    reset(); ch = grime((.72, .72, .70), RUST, 1.0, 12); w('toaster', [box((.17, .34, .19), (0, .16, .03), bevel=.03, cuts=1, col=ch), box((.035, .02, .15), (-.04, .335, .03), col=(.06, .05, .05)), box((.035, .02, .15), (.04, .335, .03), col=(.06, .05, .05)), box((.02, .14, .13), (-.04, .30, .035), bevel=.004, col=(.70, .46, .22)), box((.02, .14, .13), (.04, .30, .035), bevel=.004, col=(.62, .38, .16)), box((.03, .05, .02), (.10, .2, .06), col=(.1, .1, .1)), tube(curve([(0, -.0, .02), (.02, -.16, .0), (.06, -.22, -.12), (.03, -.18, -.24)], 10), .007, n=5, col=(.1, .1, .1), mat='prop')]+grip(), .38)
    reset(); g2 = lambda p: mix((.22, .38, .16), (.36, .28, .10), .5+fbm(p, 14)); w('hose', [tube([(0, y, .03) for y in (0, .2, .42)], .026, n=9, col=g2, mat='prop'), cyl(.040, .11, (0, .46, .03), (-math.pi/2, 0, 0), n=10, r2=.024, col=(.72, .55, .18)), cyl(.075, .24, (0, .02, .05), (0, math.pi/2, 0), n=12, col=grime((.55, .42, .14), (.2, .16, .06), 1.6, 12)), tube(curve([(0, 0, .03), (.05, -.14, -.02), (-.03, -.24, -.12), (.04, -.26, -.26)], 12), .022, n=7, col=g2, mat='prop')]+grip(), .52)
    reset(); ice_ = lambda p: mix((.80, .84, .86), (.52, .70, .80), .5+fbm(p, 9)); w('freezer', [cyl(.034, .56, (-.036, .34, .04), (math.pi/2, 0, 0), n=9, col=ice_), cyl(.034, .56, (.036, .34, .04), (math.pi/2, 0, 0), n=9, col=ice_), box((.15, .22, .14), (0, .02, .03), bevel=.02, col=grime((.88, .88, .84), RUST, .9, 9)), box((.05, .24, .08), (0, -.2, -.01), (.12, 0, 0), bevel=.012, col=(.4, .26, .15))]+[cyl(.012, random.uniform(.05, .13), (random.uniform(-.06, .06), .12+i*.07, -.03), n=5, r2=.001, col=(.8, .92, .97)).at((0, 0, 0)) for i in range(7)]+grip(), .64)
    reset(); gb = grime((.32, .38, .28), RUST, 1.5, 7); w('bazooka', [cyl(.095, .95, (0, .22, .12), (math.pi/2, 0, 0), n=13, dent=.10, rings=4, col=gb), cyl(.125, .10, (0, .72, .12), (-math.pi/2, 0, 0), n=13, r2=.10, col=(.62, .16, .10)), cyl(.12, .10, (0, -.28, .12), (math.pi/2, 0, 0), n=13, r2=.10, col=(.2, .2, .2)), box((.06, .1, .06), (0, .2, .24), col=(.2, .2, .2)), box((.20, .12, .004), (.0, .35, .222), col=(.95, .85, .2))]+grip(), .8)
def clutter():
    """small cheap things that stop the islands looking empty"""
    def go(n, P, ao=.3, m=()): build(n, [('body', P, (0, 0, 0))], ao, list(m))
    def tuft(seed, ca, cb, n, h):
        reset(); random.seed(seed); P = []
        for i in range(n):
            a = TAU*i/n+random.uniform(-.3, .3); d = Vector((math.cos(a), math.sin(a), 0)); w = Vector((-d.y, d.x, 0))*.035; H = h*random.uniform(.6, 1.1); sp = [d*.05, d*(.05+.13*H)+Vector((0, 0, H*.6)), d*(.05+.42*H)+Vector((0, 0, H))]
            P.append(sheet([q-w*(1-.45*k) for k, q in enumerate(sp)], [q+w*(1-.45*k) for k, q in enumerate(sp)], .006, col=lambda p: mix(ca, cb, max(0, min(1, p.z/h))), mat='prop', smooth=False))
        return P
    go('grass', tuft(1, (.20, .26, .08), (.62, .56, .24), 9, .62), .2); go('reeds', tuft(2, (.12, .16, .07), (.36, .42, .16), 9, 1.25)+[cyl(.035, .20, (.10*math.cos(a), .10*math.sin(a), 1.1+.1*a), n=6, col=(.30, .17, .08)) for a in (.5, 2.4, 4.4)]+[cyl(.012, 1.1, (.10*math.cos(a), .10*math.sin(a), .5+.1*a), n=4, col=(.25, .30, .12)) for a in (.5, 2.4, 4.4)], .2)
    reset(); random.seed(3); go('bush', [ball((random.uniform(.32, .5), random.uniform(.32, .5), random.uniform(.28, .42)), (random.uniform(-.4, .3), random.uniform(-.42, .42), random.uniform(.18, .55)), sub=2, col=lambda p: mix((.13, .20, .07), (.42, .44, .16), max(0, min(1, .2+p.z*.7+.5*nz(p, 5)))), mat='prop', smooth=False).warp(lambda p: p*(1+.14*nz(p, 6))) for i in range(6)], .5, [('grin_p', (.62, 0, .34), .36), *eyes(.52, 0, .74, .17, .11, 'eye_p')])
    reset(); bl = grime((.20, .36, .42), RUST, 1.7, 5); go('barrel', [cyl(.33, .95, (0, 0, .47), n=12, rings=3, dent=.07, col=bl)]+[cyl(.355, .05, (0, 0, z), n=12, col=RUST) for z in (.04, .33, .62, .92)]+[cyl(.05, .04, (.15, 0, .97), n=6, col=(.1, .1, .1))], .5, [('grin_p', (.35, 0, .47), .34), *eyes(.33, 0, .78, .14, .10, 'eye_p')])
    reset(); random.seed(5); wd = wood((.52, .36, .20), 1); P = []
    for x, y, z, k, r in ((0, 0, .36, .72, .1), (.12, .82, .30, .60, -.35), (.02, .32, .98, .52, .5)):
        P += [box((k, k, k), (x, y, z), (0, 0, r), bevel=.02, col=wd)]+[box((k*1.06, k*.14, k*1.06), (x, y, z), (0, 0, r+q), col=(.34, .22, .12)) for q in (0, math.pi/2)]
    go('boxes', P, .5, [('grin_p', (.40, 0, .28), .34), *eyes(.38, 0, .56, .15, .10, 'eye_p')])
    reset(); go('tyres', [tube([(math.cos(TAU*i/14)*.30+dx, math.sin(TAU*i/14)*.30+dy, z) for i in range(15)], .125, n=7, col=lambda p: mix((.09, .09, .09), (.24, .19, .15), .5+fbm(p, 6)), mat='prop') for dx, dy, z in ((0, 0, .12), (.05, -.03, .35), (-.04, .04, .58))], .4)
    reset(); go('suitcase', [box((.36, .86, .58), (0, 0, .29), (0, .10, 0), bevel=.05, col=grime((.55, .24, .16), (.28, .16, .10), 1.0, 5)), box((.375, .07, .60), (0, .25, .29), (0, .10, 0), col=(.30, .18, .10)), box((.375, .07, .60), (0, -.25, .29), (0, .10, 0), col=(.30, .18, .10)), tube([(.02, -.12, .58), (.03, -.09, .67), (.03, .09, .67), (.02, .12, .58)], .018, n=5, col=(.12, .09, .07)), box((.30, .34, .03), (.38, .16, .02), (0, 0, .5), col=(.90, .88, .80)), box((.10, .40, .025), (.55, -.32, .02), (0, 0, -.3), col=(.65, .30, .38))], .4, [('grin_p', (.19, 0, .26), .32), *eyes(.19, 0, .46, .15, .09, 'eye_p')])
    reset(); random.seed(7); P = []
    for x, y, h, r in ((0, 0, .75, .36), (.34, .30, .42, .22), (-.10, -.42, .30, .17)): P += [tube([(x, y, -.05), (x+.03, y, h*.5), (x, y, h)], lambda t, r=r: r*(.34-.10*t), n=8, col=(.82, .78, .66), mat='prop'), ball((r, r, r*.62), (x, y, h), sub=2, col=lambda p: mix((.50, .16, .12), (.80, .72, .52), 1 if nz(p, 9) > .34 else 0), mat='prop').warp(lambda p, h=h: Vector((p.x, p.y, max(p.z, h-.03))))]
    go('mushroom', P, .4, [('grin_p', (.13, 0, .30), .22), *eyes(.13, 0, .52, .09, .075, 'eye_p')])
    reset(); random.seed(8); P = [ball((.42, .32, .24), (0, 0, .20), sub=3, col=lambda p: (.92, .94, .92) if abs(p.x) < .13 and p.z > .1 else mix((.16, .48, .22), (.80, .90, .88), max(0, nz(p, 5))), mat='prop').warp(lambda p: p*(1+.10*nz(p, 7)))]; P += [ball(.045, (random.uniform(.3, .85), random.uniform(-.5, .5), .04), sub=1, col=(.34, .58, .20), mat='prop') for i in range(13)]; go('peas', P, .3)
    reset(); random.seed(9); wh = lambda p: mix((.94, .92, .87), (.78, .70, .58), max(0, nz(p, 6))); P = []
    for x, y, z in ((0, -.23, .16), (0, .23, .16), (.02, 0, .47)): P += [cyl(.215, .31, (x, y, z), n=13, col=wh), cyl(.075, .32, (x, y, z), n=8, col=(.42, .32, .22))]
    P.append(sheet([(.20, -.36, .16), (.45, -.38, .03), (1.1, -.30, .015), (1.7, -.45, .015)], [(.20, -.10, .16), (.45, -.12, .03), (1.1, -.04, .015), (1.7, -.18, .015)], .008, col=wh, mat='prop')); go('looroll', P, .3)
    reset(); go('deckchair', [box((.05, .05, 1.35), (.05, y, .48), (0, -.75, 0), col=(.50, .34, .20)) for y in (-.32, .32)]+[box((.05, .05, 1.05), (.10, y, .36), (0, .80, 0), col=(.46, .31, .18)) for y in (-.27, .27)]+[sheet([(.42, -.29, .20), (.10, -.29, .16), (-.22, -.29, .52), (-.44, -.29, .92)], [(.42, .29, .20), (.10, .29, .16), (-.22, .29, .52), (-.44, .29, .92)], .012, col=lambda p: (.80, .24, .16) if int((p.y+2)*9) % 2 else (.90, .84, .66), mat='prop')], .4)
    reset(); go('parasol', [cyl(.03, 2.3, (0, 0, 1.05), (.10, 0, 0), n=6, col=(.62, .48, .32))]+[loft([[(math.cos(TAU*i/12)*r, math.sin(TAU*i/12)*r-.22, z) for i in range(12)] for r, z in ((.03, 2.45), (.75, 2.22), (1.30, 1.86))], caps=False, col=lambda p: (.85, .30, .16) if int((math.atan2(p.y+.22, p.x)+math.pi)/TAU*6-.001) % 2 else (.92, .86, .68), mat='prop', smooth=False)], .4)
    reset(); random.seed(10); P = [cyl(.05, 1.75, (0, 0, .8), (0, .06, 0), n=6, col=wood((.42, .29, .18), 2))]
    for z, a, l in ((1.45, .3, .85), (1.12, 2.7, .7), (.82, -.5, .6)): P.append(box((l, .05, .2), (math.cos(a)*l*.35, math.sin(a)*l*.35, z), (random.uniform(-.1, .1), random.uniform(-.12, .12), a), bevel=.015, col=wood((.56, .40, .22), 0)))
    go('sign', P, .4)
    reset(); random.seed(11); P = [ball((.10, .09, .07), (math.cos(TAU*i/9)*.46, math.sin(TAU*i/9)*.46, .04), sub=1, col=(.38, .36, .34), mat='prop', smooth=False) for i in range(9)]+[cyl(.055, .75, (0, 0, .16), (1.15, 0, TAU*i/4), n=6, col=(.12, .09, .07)) for i in range(4)]+[tube([(-.1, .75, .13), (.0, 1.3, .13)], .13, n=8, col=wood((.40, .28, .18), 2), mat='prop')]; go('campfire', P, .4, [('fire', (0, 0, .25), 1)])
    reset(); random.seed(12); bn = (.86, .82, .70); P = [tube([(-.75, 0, .10), (0, .05, .14), (.62, 0, .12)], .028, n=5, col=bn, mat='prop'), ball((.20, .15, .15), (.80, 0, .15), sub=2, col=bn, mat='prop')]+[tube([(x, 0, .13), (x-.10, q*.16, .20), (x-.16, q*.30*(1-abs(x)*.7), .03)], .015, n=4, col=bn, mat='prop') for x in (-.45, -.25, -.05, .15, .35) for q in (-1, 1)]+[box((.03, .34, .20), (-.80, 0, .13), (.4, 0, 0), col=bn)]; go('bones', P, .2)
def goods():
    """things on Deborah's tables. about hand sized, sitting on z=0"""
    def go(n, P): reset(); build('g_'+n, [('body', P, (0, 0, 0))], .06)
    reset(); random.seed(1); br = (.80, .58, .32); go('table', [box((1.30, .52, .05), (0, 0, .80), cuts=1, col=wood((.52, .36, .22))), box((1.24, .46, .04), (0, 0, .30), col=wood((.40, .28, .18)))]+[box((.07, .07, .80), (x, y, .40), col=wood((.42, .29, .18), 2)) for x in (-.58, .58) for y in (-.20, .20)])
    go('sandwich', [box((.18, .16, .035), (0, 0, .025), bevel=.012, col=br), box((.19, .17, .012), (.004, 0, .050), (0, .06, 0), col=(.86, .45, .42)), box((.195, .165, .010), (-.004, .004, .062), (.05, 0, .1), col=(.30, .52, .16)), box((.18, .16, .035), (0, 0, .088), (0, .05, 0), bevel=.012, col=br)])
    go('towel', [box((.26, .18, .035), (0, 0, .02+.036*i), (0, 0, .03*(i-1)), bevel=.014, col=((.85, .60, .62), (.93, .89, .82), (.85, .60, .62))[i]) for i in range(3)])
    go('toffee', [ball((.055, .042, .040), (0, 0, .045), sub=2, col=(.80, .45, .12), mat='teeth')]+[cyl(.040, .05, (s*.075, 0, .045), (0, s*math.pi/2, 0), n=8, r2=.006, col=(.93, .72, .20)).at((0, 0, 0)) for s in (-1, 1)])
    go('birthday', [box((.012, .17, .24), (.03, 0, .12), (0, -.22, 0), col=(.95, .80, .84)), box((.012, .17, .24), (-.03, 0, .12), (0, .22, 0), col=(.92, .90, .84)), ball((.012, .045, .05), (.048, 0, .14), sub=2, col=(.86, .22, .26))])
    go('chipfat', [cyl(.065, .15, (0, 0, .075), n=12, col=lambda p: (.76, .58, .20) if p.z < .11 else (.88, .85, .72)), cyl(.068, .025, (0, 0, .16), n=12, col=(.70, .22, .14))])
    go('pound', [cyl(.07, .016, (0, 0, .075), (math.pi/2, 0, math.pi/2), n=16, col=(.86, .68, .22), mat='teeth'), box((.05, .10, .012), (0, 0, .006), col=(.3, .2, .12))])
    go('unblocker', [box((.10, .15, .22), (0, 0, .11), bevel=.02, col=(.24, .42, .74)), cyl(.028, .06, (0, 0, .24), n=9, col=(.85, .20, .16)), box((.104, .10, .09), (0, 0, .11), col=(.95, .90, .72))])
    go('line', [cyl(.055, .10, (0, 0, .05), n=12, col=lambda p: mix((.90, .88, .80), (.62, .60, .54), .5+.5*math.sin(p.z*700))), cyl(.075, .014, (0, 0, .007), n=12, col=(.72, .30, .16)), cyl(.075, .014, (0, 0, .107), n=12, col=(.72, .30, .16))])
    go('motor', [box((.17, .14, .13), (0, 0, .07), bevel=.02, col=grime((.72, .14, .10), RUST, 1.2, 14)), cyl(.03, .10, (.04, 0, .17), n=8, col=(.18, .18, .18)), cyl(.05, .03, (-.10, 0, .07), (0, math.pi/2, 0), n=10, col=(.4, .4, .4))])
    go('spud', [box((.18, .13, .09), (0, 0, .045), col=wood((.46, .34, .2)))]+[ball((.04, .03, .03), (random.uniform(-.055, .055), random.uniform(-.035, .035), .10), sub=2, col=(.68, .50, .28), mat='prop') for i in range(6)])
    go('laser', [cyl(.022, .15, (0, 0, .03), (0, math.pi/2, 0), n=9, col=(.10, .10, .11)), cyl(.017, .012, (.08, 0, .03), (0, math.pi/2, 0), n=9, col=(1, .10, .06)), box((.05, .03, .02), (0, 0, .008), col=(.3, .3, .3))])
    go('scope', [cyl(.028, .18, (0, 0, .055), (0, math.pi/2, 0), n=10, col=(.10, .10, .11)), cyl(.040, .05, (.10, 0, .055), (0, math.pi/2, 0), n=10, col=(.14, .14, .15)), cyl(.034, .006, (.127, 0, .055), (0, math.pi/2, 0), n=10, col=(.30, .55, .80)), box((.07, .03, .03), (0, 0, .015), col=(.3, .3, .3))])
    go('radar', [box((.05, .16, .13), (0, 0, .07), bevel=.015, col=(.24, .25, .22)), cyl(.05, .012, (.028, 0, .08), (0, math.pi/2, 0), n=14, col=(.10, .50, .20)), cyl(.004, .12, (0, .06, .19), n=5, col=(.7, .7, .7))])
    go('bread', [ball((.13, .07, .06), (0, 0, .06), sub=3, col=lambda p: mix((.62, .36, .14), (.88, .68, .38), max(0, min(1, .5+math.sin(p.x*70)))), mat='prop')])
    go('disco', [ball(.085, (0, 0, .09), sub=2, col=lambda p: random.choice(((.90, .92, .95), (.45, .50, .58), (.85, .55, .80), (.50, .80, .88))), mat='teeth', smooth=False)])
    go('bighead', [cyl(.045, .11, (0, 0, .055), n=11, col=(.90, .50, .14)), cyl(.047, .03, (0, 0, .125), n=11, col=(.95, .94, .90)), box((.01, .06, .05), (.042, 0, .055), col=(.95, .92, .84))])
    go('sombrero', [cyl(.19, .02, (0, 0, .02), n=16, col=(.86, .62, .20)), cyl(.09, .13, (0, 0, .09), n=12, r2=.05, col=(.88, .66, .24)), cyl(.094, .02, (0, 0, .045), n=12, col=(.80, .12, .10))])
def krunken():
    """deliberately the worst model in the game. somebody made this in four minutes and went home"""
    reset(); flat = (.46, .22, .62); P = [ball((1.5, 1.3, 1.9), (0, 0, 1.0), sub=2, col=flat, smooth=False, mat='prop'), box((.05, 1.9, .5), (1.52, 0, 2.35), (0, -.25, .06), col=(.95, .95, .9)), cyl(.05, 1.4, (1.40, 0, 1.75), (0, -.12, 0), n=5, col=(.5, .3, .1))]
    P += [box((.08, .95, .10), (1.43, 0, .62), (.12, 0, 0), col=(.05, .05, .05)), box((.10, .16, .20), (1.46, .2, .52), col=(1, 1, 1)), box((.10, .13, .17), (1.46, -.15, .54), (.2, 0, 0), col=(1, 1, .85))]
    for i, (a, k) in enumerate(((.9, 1.0), (1.9, .7), (2.7, 1.1), (3.9, .8), (5.4, 1.25))): P += [box((2.6*k, .42, .42), (1.2*k, 0, .0), (0, 0, 0), col=tuple(x*(1+.12*(i % 2)) for x in flat)).at((math.cos(a)*.6, math.sin(a)*.6, .25), (0, -.35-.2*(i % 2), a)), box((.42, .40, .40), (2.5*k, 0, .30), (0, -.7, 0), col=(.80, .55, .85)).at((math.cos(a)*.6, math.sin(a)*.6, .25), (0, -.35-.2*(i % 2), a))]
    arm = [box((.5, .5, 3.4), (0, 0, 1.6), col=flat), box((.7, .56, .8), (.15, 0, 3.4), (0, .5, 0), col=(.80, .55, .85))]
    build('krunken', [('body', P, (0, 0, 0)), ('arm', arm, (.9, -1.3, .3))], .5, [('eye_R', (1.18, -.52, 1.72), .42), ('eye_L', (1.18, .50, 1.55), .24), ('sign', (1.55, 0, 2.35), 1)])
ALL = {f.__name__: f for f in (boat, plane, lighthouse, shop, dock, palm, deadtree, rock, ice, bigfridge, toilet, wreck, outhouse, tools, hand, brain, krunken, weapons, clutter, goods)}
if __name__ == '__main__':
    for n in (sys.argv[1:] or ALL): ALL[n]()
