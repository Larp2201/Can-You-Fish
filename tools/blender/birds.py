"""Pigeons (normal / landed-near-you) and Big Pig."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
from fish import grin
SL = (.27, .30, .35)
def feather(p, k=1.0):
    g = .5+.5*math.sin(p.x*170*k+7*nz(p, 30*k))*math.sin(p.z*150*k+p.y*90*k); return SL if g < 0 else tuple(x*(.86+.26*g) for x in SL)
def plum(neck, r, k=1.0):
    """slate grey with the oily green/purple neck"""
    def f(p):
        c = feather(p, k); d = (p-Vector(neck)).length/r; g = max(0, 1-d); c = mix(c, mix((.10, .42, .30), (.38, .20, .40), .5+.5*math.sin(p.z*60*k+p.x*20*k)), min(.85, g*1.5)); return c
    return f
def beak(E, p, s, down=.5):
    p = Vector(p); E.append(loft([[(p.x+t*.052*s, p.y+math.cos(TAU*i/8)*r*s, p.z+math.sin(TAU*i/8)*r*s*1.05-t*t*.022*s*down*2) for i in range(8)] for t, r in ((-.3, .013), (.2, .0125), (.6, .008), (.9, .004), (1, .0008))], col=(.24, .25, .29), mat='teeth'))
    for q in (-1, 1): E.append(ball((.015*s, .0095*s, .010*s), p+Vector((.012*s, q*.0085*s, .012*s)), (0, .4, 0), sub=2, col=lambda v: tuple(x*(1+.12*nz(v, 200)) for x in (.90, .88, .84))))
def pigeon(name, cursed):
    reset(); random.seed(70); c = plum((.085, 0, .19), .10); P = [ball((.145, .075, .078), (-.02, 0, .135), (0, .28, 0), col=c), ball((.075, .064, .075), (.065, 0, .15), col=c), tube([(.075, 0, .16), (.098, 0, .22), (.105, 0, .27)], lambda t: .052-.014*t, n=12, col=c), ball((.046, .040, .042), (.112, 0, .285), col=c), ball((.09, .035, .018), (-.17, 0, .10), (0, .30, 0), col=(.20, .22, .26))]
    if cursed: P += [ball((.052, .052, .050), (.112, 0, .282), col=c), ball((.030, .044, .022), (.128, 0, .252), col=c)]
    b = fuse(P, .0085, 1100, 2, name='p', grain=.12); E = [b]; beak(E, (.152 if not cursed else .160, 0, .284), .8 if not cursed else .95)
    for s in (-1, 1):
        E.append(tube([(.0, s*.035, .08), (.01, s*.036, .012)], .0065, n=6, col=(.80, .36, .34)))
        for a in (-.5, 0, .5, math.pi): E.append(tube([(.01, s*.036, .012), (.01+math.cos(a)*.036, s*.036+math.sin(a)*.036, .004)], .0045, n=5, col=(.80, .36, .34)))
    if cursed:                                               # HUMAN teeth, big pink lips, small sad hat
        grin(E, .166, .248, .046, .024, 10, .0215, 71, depth=.028, lip=(.74, .38, .36)); felt = lambda p: mix((.30, .25, .18), (.17, .14, .10), .5+fbm(p, 45)); m = [(0, .070, .000), (.0, .066, .006), (0, .040, .008), (0, .037, .040), (0, .030, .052), (0, .012, .046)]
        E.append(loft([[(math.cos(TAU*i/16)*r*1.08, math.sin(TAU*i/16)*r, z+(.010*abs(math.sin(TAU*i/16))**2 if r > .06 else 0)) for i in range(16)] for _, r, z in m], col=felt).at((.105, 0, .322), (0, .10, .0))); E.append(tube([Vector((.105+math.cos(TAU*i/16)*.0415*1.08, math.sin(TAU*i/16)*.0405, .334)) for i in range(17)], .0045, n=5, col=(.12, .09, .07)))
    root = empty(name, (0, 0, 0)); o = to_obj(E, 'body'); bake_ao(o, dist=.05, rays=16); o.parent = root
    for s, n in ((1, 'wing_L'), (-1, 'wing_R')):             # wings point straight out; game folds/flaps them
        a = [(.075-.02*i, 0, 0) for i in range(8)]; q = []
        bars = lambda p: mix((.40, .43, .47), (.10, .10, .12), 1 if (abs(p.x+.035) < .012 or abs(p.x+.065) < .008 or abs(p.y) > .19) else .15+.5*nz(p, 60))
        rows = [[(.075-.150*i/7*(1-.0*k)-.05*k*k, s*k*.27*(1-.22*(i/7)*k), .012*math.sin(math.pi*k)-.010*(i/7)) for i in range(8)] for k in (0, .25, .5, .75, 1)]
        for r0, r1 in zip(rows, rows[1:]): q.append(sheet(r0, r1, .003, col=bars, smooth=False))
        w = to_obj(q, n); w.parent = root; w.location = (.0, s*.055, .165)
    arm = [tube(curve([(0, 0, 0), (.05, 0, -.03), (.12, 0, .0)], 8), lambda t: .016-.004*t, n=8, col=(.82, .60, .49)), ball((.027, .026, .024), (.137, 0, .002), sub=2, col=(.84, .62, .51))]+[ball((.011, .008, .013), (.158, (i-1.5)*.0125, .003), sub=1, col=(.80, .55, .46)) for i in range(4)]+[ball((.016, .008, .008), (.142, .0, .025), sub=1, col=(.82, .58, .48))]
    if cursed: o = to_obj([fuse(arm, .0045, 500, 2, name='a')], 'arm'); o.parent = root; o.location = (.07, -.05, .15)
    for s, n in ((-1, 'eye_R'), (1, 'eye_L')): empty(n, (.120, s*.044, .298) if cursed else (.120, s*.033, .294), .0165 if cursed else .0095, root)
    save(name)

def bigpig():
    """jumper, chain, joggers, bare pink feet, no smile, one chip. faces -Y like the people"""
    reset(); random.seed(80); navy = lambda p: tuple(x*(1+.30*fbm(p, 5)+.12*math.sin(p.z*140)*.3) for x in (.105, .115, .165)); jog = lambda p: tuple(x*(1+.25*fbm(p, 6)) for x in (.36, .35, .32)); c = plum((0, -.05, 1.20), .20, .22); skin = (.84, .46, .42)
    P = [ball((.215, .165, .30), (0, 0, .82), col=navy), ball((.235, .20, .19), (0, -.025, .68), col=navy), ball((.17, .13, .10), (0, 0, 1.06), col=navy), ball((.205, .165, .13), (0, .01, .54), col=jog)]
    for s in (-1, 1): P += [tube([(s*.105, .0, .54), (s*.13, -.02, .34), (s*.105, .01, .15)], lambda t: .125-.055*t+.02*math.sin(math.pi*t), n=12, col=jog), ball((.066, .066, .035), (s*.105, .01, .145), col=jog)]
    P += [tube(curve([(-.17, 0, 1.03), (-.30, .02, .82), (-.265, -.05, .60), (-.19, -.09, .55)], 9), lambda t: .080-.012*t, n=11, col=navy)]          # his right hand lives in his pocket
    b = fuse(P, .0145, 1900, 3, name='b', grain=.04); H = fuse([tube([(0, .0, 1.04), (0, -.01, 1.20), (0, -.02, 1.34)], lambda t: .150-.040*t, n=16, col=c), ball((.118, .128, .120), (0, -.03, 1.40), col=c), ball((.06, .07, .055), (0, -.125, 1.375), col=c)], .0125, 1100, 3, name='h', grain=.10); hd = [H]
    q = []; beak(q, (0, 0, 0), 2.35, .8); hd += [t.at((0, -.165, 1.392), (0, 0, -math.pi/2)) for t in q]
    ch = lambda p: mix((.86, .80, .62), (.55, .48, .32), .5+.5*math.sin(p.x*260)); E = [b, tube([Vector((math.sin(TAU*i/30)*.158, -.005-math.cos(TAU*i/30)*.155, 1.135-.075*max(0, math.cos(TAU*i/30))**1.5)) for i in range(31)], .0115, n=6, col=ch, mat='teeth')]
    for i in range(5): E.append(box((.045, .02, .40), (0, 0, -.2), cuts=1, col=(.11, .12, .15)).at((.07-.035*i+.06, .19, .56), (.45, (i-2)*.07, 0)))
    for s in (-1, 1):
        E.append(tube([(s*.105, .01, .16), (s*.11, .0, .03)], .024, n=7, col=skin))
        for a in (-.55, 0, .55, math.pi): E.append(tube([(s*.11, .0, .025), (s*.11+math.sin(a)*.10, -math.cos(a)*.115, .012)], lambda t: .017-.007*t, n=6, col=skin))
    chip = lambda p: mix((.93, .74, .30), (.70, .42, .12), max(0, nz(p, 60))+.2); fr = [box((.017, .115, .017), (0, -.0575, 0), jit=.0012, cuts=1, col=lambda p: (.95, .32, .05) if p.y < -.108 else (.20, .13, .09) if p.y < -.097 else chip(p))]
    root = empty('bigpig', (0, 0, 0)); o = to_obj(E, 'torso'); hO = Vector((0, 0, 1.18)); h = to_obj([t.at(-hO) for t in hd], 'head'); h.location = hO; h.parent = root; o.parent = root; bpy.context.view_layer.update(); bake_ao(o, [o, h], dist=.2); bake_ao(h, dist=.12)
    f = to_obj(fr, 'fry'); f.parent = h; f.location = (.028, -.255, .165); f.rotation_euler = (.12, 0, .38)
    a = [tube(curve([(0, 0, 0), (.11, .0, -.12), (.10, -.05, -.24)], 7), lambda t: .078-.010*t, n=11, col=navy), tube(curve([(.10, -.05, -.24), (.075, -.15, -.27), (.03, -.24, -.25)], 7), lambda t: .064-.012*t, n=10, col=navy), ball((.050, .052, .048), (.018, -.285, -.24), col=skin)]+[ball((.0165, .022, .024), (.018+(i-1.5)*.023, -.327, -.237), sub=2, col=skin) for i in range(4)]
    ao = to_obj([fuse(a, .0095, 900, 2, name='a', grain=.03)], 'arm'); ao.location = (.145, 0, 1.0); ao.parent = root; bake_ao(ao, dist=.08)
    for s, n in ((-1, 'eye_R'), (1, 'eye_L')): empty(n, (s*.096, -.085, .248), .030, h)
    empty('frytip', (.028+math.sin(.38)*.115, -.255-math.cos(.38)*.115, .152), 1, h); save('bigpig')
if __name__ == '__main__': pigeon('pigeon', False); pigeon('pigeonhat', True); bigpig()
