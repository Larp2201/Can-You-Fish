"""The locals. Massive heads, eyes too far apart, teardrop noses, far too many good teeth."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *

def person(name, skin, shirt, trouser, hair, seed, head=(.36, .31, .37), belly=.2, height=1.0, W=.235, style='comb', gold=False, stache=False, hat=None, brian=False):
    reset(); random.seed(seed); R = Vector(head); C = Vector((0, 0, 0))
    blush = mix(skin, (.86, .32, .28), .45); dark = mix(skin, (.35, .16, .12), .4); eyeX, eyeZ, eyeR = R.x*.70, R.z*.26, .098
    def skinf(p):
        c = mix(skin, blush, max(0, 1-((abs(p.x)-R.x*.5)**2+(p.z+R.z*.18)**2)/.012)*.8)
        c = mix(c, dark, max(0, fbm(p, 14, seed))*.8); return mix(c, (.55, .5, .5), .25 if p.z < -R.z*.62 and p.y < .05 else 0)
    parts = [ball(R, C, col=skinf, sub=4), ball((R.x*.80, R.y*.86, R.z*.6), (0, -.012, -R.z*.44), col=skinf, sub=4), ball((.085, .06, .06), (0, -R.y*.72, -R.z*.95), col=skinf)]
    for s in (-1, 1):
        parts += [ball((.095, .075, .085), (s*R.x*.60, -R.y*.60, -R.z*.12), col=skinf), ball((.03, .06, .085), (s*R.x*(.8 if brian else 1.0), .03, 0), (0, 0, s*.5), col=blush),
                  ball((.112, .10, .108), (s*eyeX, -R.y*.62, eyeZ), col=mix(skin, dark, .55))]
    parts.append(ball((.13, .12, .2), (0, .03, -R.z*1.05), col=skinf))
    whole = to_obj([p.copy() for p in parts], 'probe'); bv = BVHTree.FromPolygons([v.co for v in whole.data.vertices], [tuple(p.vertices) for p in whole.data.polygons]); bpy.data.objects.remove(whole)
    def surf(x, z):
        ys = []
        r = bv.ray_cast(Vector((x, -2, z)), Vector((0, 1, 0))); return r[0].y if r[0] else 0
    zc = -R.z*.47; lift = .125; H = .098                          # mouth: ear to ear
    def mid(t): return zc+lift*abs(t)**2.1
    def half(t): return H*max(0, 1-abs(t)**2.6)**.62
    N = 26; ts = [-math.cos(math.pi*i/N) for i in range(N+1)]
    rings = []
    for t in ts:
        x = W*t; y = surf(x, mid(t)); u = mid(t)+max(half(t)*.78, .002); l = mid(t)-max(half(t), .002); rings.append([(x, y-.3, u), (x, y-.3, l), (x, y+.12, l), (x, y+.12, u)])
    cut = loft(rings)
    if brian:                                                # one ear. ONE. it is enormous
        ec = lambda p: mix(skinf(p), (.80, .30, .28), .55*math.exp(-((p.x-R.x*1.08)**2+(p.y-.0)**2+(p.z-.02)**2)/.006)); parts += [ball((.055, .150, .205), (R.x*.98, .035, .02), (0, .12, -.25), col=ec, sub=4), ball((.05, .06, .075), (R.x*1.0, .02, -.17), col=ec)]
    face = fuse(parts, .014, 2100, smooth=5, cut=None if brian else cut, cutcol=(.16, .025, .035), name='h')
    # lips
    lip = mix(skin, (.70, .22, .24), .6); up = []; lo = []
    for t in ts:
        x = W*t*1.01
        for arr, z in ((up, mid(t)+half(t)*.78), (lo, mid(t)-half(t))): arr.append((x, surf(x, z)-.004, z))
    def lipc(p): return mix(lip, dark, max(0, fbm(p, 45))*.9)
    extra = [tube(up, lambda t: .005+.013*math.sin(math.pi*t)**.5*(1-.25*math.exp(-((t-.5)*22)**2)), n=8, col=lipc), tube(lo, lambda t: .005+.019*math.sin(math.pi*t)**.6, n=8, col=lipc)]
    # teeth: pushed out past the lips a bit
    def arch(edge, k, bulge):
        def path(t):
            t2 = t*.9; f = lambda q: Vector((W*q, surf(W*q, mid(q))+.030-bulge*(1-q*q), edge(q)))
            p = f(t2); a, b = f(t2-.02), f(t2+.02); tg = (b-a).normalized(); o = Vector((tg.y, -tg.x, 0)).normalized(); return p, (o if o.y < 0 else -o), tg
        return path
    extra += denture(arch(lambda q: mid(q)+half(q)*.60, 1, .022), 12, .0365, .074, True, seed, wonk=.05)
    extra += denture(arch(lambda q: mid(q)-half(q)*.80, -1, .008), 12, .034, .062, False, seed+5, wonk=.06)
    if gold: 
        for q in extra[4:5]: q.vc = [(.95, .68, .15)]*len(q.v)
    extra.append(ball((W*.6, .05, .025), (0, surf(0, zc)+.10, zc-H*.55), col=(.72, .28, .30), mat='teeth', sub=2))   # tongue
    if brian:                                                # stuck-on smile so the whole thing can flip over
        extra = []; rim = curve([(R.x*1.055, .035+math.cos(TAU*i/10)*.118, .035+math.sin(TAU*i/10)*.160) for i in range(11)], 24); extra += [tube(rim, .020, n=8, col=lip), ball((.012, .040, .052), (R.x*1.045, .0, .01), sub=3, col=(.13, .03, .03)), tube(curve([(R.x*1.075, -.045, .10), (R.x*1.085, .03, .06), (R.x*1.08, .055, -.04)], 9), .013, n=7, col=lip)]
    # teardrop nose: tiny
    nz0 = R.z*.03; ny = surf(0, nz0); prof = [(0.0, .0015), (.25, .005), (.5, .010), (.72, .0165), (.88, .0165), (.97, .010), (1, .002)]
    extra.append(loft([[(math.cos(TAU*i/9)*r, ny-.006-t*.018+math.sin(TAU*i/9)*r, nz0+.05-t*.075) for i in range(9)] for t, r in prof], col=lambda p: mix(skin, (.9, .35, .3), .2+.6*(nz0+.05-p.z)/.075)))
    # eyebrows
    for s in (-1, 1):
        pts = [(s*(eyeX+dx), surf(s*min(eyeX+dx, R.x*.93), eyeZ+.1)-.02, eyeZ+.118+dz) for dx, dz in ((-.075, .0), (-.02, .025), (.04, .022), (.08, -.006))]
        extra.append(tube(curve(pts, 9), lambda t: .003+.011*math.sin(math.pi*t), n=6, col=hair))
    # hair
    hc = lambda p: tuple(x*(1+.5*nz(p, 60)) for x in hair)
    def strand(a0, lat, r0): return None
    if style == 'comb':
        for i in range(9):
            y0 = -.12+.034*i; pts = []
            for j in range(9):
                a = -1.35+2.5*j/8; pts.append((math.sin(a)*R.x*1.02, y0+random.uniform(-.006, .006)+.02*math.sin(a*2), math.sqrt(max(0, 1-(y0/R.y)**2))*math.cos(a)*R.z*1.03+.008))
            extra.append(tube(pts, lambda t: .0035+.005*math.sin(math.pi*t), n=5, col=hc))
        for s in (-1, 1): extra.append(ball((.05, .13, .10), (s*R.x*.86, .1, .05), sub=2, col=hc))
    if style == 'bob':
        extra.append(fuse([ball((R.x*1.14, R.y*1.06, R.z*.78), (0, .085, R.z*.44), col=hc)]+[ball((.10, .2, .27), (s*R.x*1.0, .10, -.06), col=hc) for s in (-1, 1)]+[ball((.3, .1, .3), (0, .24, 0), col=hc)], .024, 700, 3, name='hair'))
    if style == 'perm':
        rr = random.Random(seed); extra.append(fuse([ball(rr.uniform(.075, .11), (math.sin(a)*R.x*1.0*c, .07-math.cos(a)*R.y*.62*c, R.z*(.62+.5*(1-c*c)**.5)), sub=2, col=hc) for c in (.35, .8, 1.0) for a in [TAU*i/9+c for i in range(9)]]+[ball((R.x*.95, R.y*.9, .16), (0, .07, R.z*.72), col=hc)], .022, 1000, 2, name='hair'))
    if style == 'mullet':
        extra.append(fuse([ball((R.x*1.06, R.y*1.0, R.z*.5), (0, .07, R.z*.62), col=hc), ball((.24, .1, .36), (0, .27, -.18), col=hc), ball((.16, .07, .22), (0, .29, -.45), col=hc)], .022, 650, 2, name='hair'))
    if style == 'tufts':
        for i in range(14):
            a = random.uniform(-2.6, 2.6)+math.pi/2; b = random.uniform(.6, 1.1); p = Vector((math.cos(a)*math.cos(b)*R.x, abs(math.sin(a)*math.cos(b))*R.y, math.sin(b)*R.z)); extra.append(tube([p, p*1.12, p*1.25+Vector((random.uniform(-.04, .04), 0, .03))], lambda t: .008*(1-t)+.001, n=4, col=hc))
    if stache:
        for s in (-1, 1): extra.append(tube(curve([(0, surf(0, -.03)-.018, -.052), (s*.07, surf(.07, -.04)-.025, -.058), (s*.15, surf(.15, -.02)-.02, -.03), (s*.2, surf(.2, .0)-.03, .01)], 9), lambda t: .024*(1-t)**.7+.003, n=6, col=hc))
    if hat == 'captain':
        w = lambda p: tuple(x*(.9+.2*nz(p, 20)) for x in (.86, .84, .78)); extra += [cyl(.25, .11, (0, .05, R.z*.98), (-.12, .1, 0), n=16, r2=.31, col=w, mat='skin'), cyl(.252, .05, (0, .05, R.z*.87), (-.12, .1, 0), n=16, col=(.1, .11, .16)), ball((.2, .16, .014), (0, -.17, R.z*.86), (.25, .1, 0), sub=2, col=(.07, .07, .08))]
    if hat == 'bucket': extra += [cyl(.36, .16, (0, .04, R.z*.80), (-.1, .07, 0), n=14, r2=.2, col=(.45, .5, .28), mat='skin'), cyl(.30, .16, (0, .04, R.z*.95), (-.1, .07, 0), n=14, r2=.22, col=(.42, .47, .26), mat='skin')]
    if brian:
        from fish import grin
        G0 = []; grin(G0, 0, 0, .205, .088, 11, .078, seed, depth=.085, lip=lip); MZ = zc+.03; MY = surf(0, MZ)-.022
    root = empty(name, (0, 0, 0)); Hh = 1.30*height
    ho = to_obj([face]+extra, 'head'); bake_ao(ho, dist=.16, strength=.72); ho.location = (0, 0, Hh); ho.parent = root
    for s, n in ((-1, 'eye_R'), (1, 'eye_L')): empty(n, (s*eyeX, -R.y*.70, eyeZ), eyeR, ho)
    if brian:
        g = to_obj([p.at(rot=(0, 0, -math.pi/2)) for p in G0], 'smile'); bake_ao(g, dist=.06); g.parent = ho; g.location = (0, MY, MZ)
        straw = lambda p: mix(mix((.80, .62, .28), (.62, .42, .16), .5+.5*math.sin(math.hypot(p.x, p.y)*130)), (.72, .12, .10), 1 if (.95 < math.hypot(p.x, p.y) < 1.1 or (.06 < p.z < .14 and math.hypot(p.x, p.y) < .33)) else 0)
        # MASSIVE: the sides droop right down over the ear, the front stays up so you still get the smile
        pr = [(1.34, .13, 1.0), (1.26, .02, 1.02), (1.05, -.03, 1.0), (.82, -.03, .92), (.64, .0, .52), (.52, .03, .14), (.42, .035, 0), (.315, .11, 0), (.25, .30, 0), (.15, .44, 0), (.04, .47, 0)]
        def dr(i, d): return .62*d*abs(math.cos(TAU*i/30))**1.1-.10*d*max(0, -math.sin(TAU*i/30))
        hr = lambda k: [[(math.cos(TAU*i/30)*(r*(1-.30*d*abs(math.cos(TAU*i/30))**2)-k), math.sin(TAU*i/30)*(r-k), z-k-dr(i, d)) for i in range(30)] for r, z, d in pr]
        o1 = loft(hr(0), caps=False, col=straw); o1.f = [tuple(q) for q in o1.f]; o2 = loft(hr(.012), caps=False, col=lambda p: (.5, .36, .16)); o2.f = [tuple(reversed(q)) for q in o2.f]; bob = [ball(.042, (math.cos(TAU*i/15)*1.34*(1-.30*abs(math.cos(TAU*i/15))**2), math.sin(TAU*i/15)*1.34, .10-dr(i*2, 1)), sub=2, col=((.75, .15, .12), (.15, .42, .30), (.92, .75, .2))[i % 3]) for i in range(15)]
        h = to_obj([o1, o2]+bob, 'hat'); bake_ao(h, dist=.15); h.parent = ho; h.location = (0, .02, R.z*.70); empty('earhole', (R.x*1.06, .0, .01), .06, ho)
    # weedy little body, clothes included
    st = lambda p: mix(tuple(x*(1+.25*fbm(p, 5, seed)) for x in shirt), (.35, .25, .12), max(0, nz(p, 6, seed+4)-.25)*1.7); tr = lambda p: tuple(x*(1+.3*fbm(p, 6)) for x in trouser); k = height
    b = [ball((.19, .13, .26), (0, 0, .82*k), col=st), ball((.13+belly*.45, .11+belly*.5, .17), (0, -belly*.28, .70*k), col=st), ball((.17, .12, .1), (0, .01, .55*k), col=tr), ball((.075, .07, .12), (0, .02, 1.05*k), col=skin)]
    for s in (-1, 1):
        b += [tube([(s*.09, .01, .54*k), (s*.10, -.01, .3*k), (s*.10, .015, .06)], lambda t: .082-.022*t, n=10, col=tr), ball((.06, .13, .05), (s*.11, -.05, .045), col=(.12, .09, .08)),
              tube([(s*.17, 0, .98*k), (s*.25, .01, .86*k)], .062, n=10, col=st), tube([(s*.24, .01, .88*k), (s*.29, .0, .70*k), (s*.27, -.07, .53*k)], lambda t: .043-.010*t, n=10, col=skin), ball((.045, .035, .055), (s*.27, -.08, .49*k), col=skin)]
        for i in range(4): b.append(tube([(s*.27+(i-1.5)*.021, -.085, .47*k), (s*.27+(i-1.5)*.027, -.10, .39*k)], .0135, n=6, col=skin))
        b.append(tube([(s*.235, -.1, .5*k), (s*.21, -.13, .45*k)], .015, n=6, col=skin))
    bo = to_obj([fuse(b, .0125, 1500, 2, name='b')], 'torso'); bake_ao(bo, dist=.25, strength=.7); bo.parent = root
    save(name)

ALL = {
 'fumes': dict(skin=(.80, .58, .46), shirt=(.62, .60, .50), trouser=(.30, .27, .22), hair=(.45, .42, .38), seed=3, belly=.26, style='comb', gold=True, stache=False),
 'deborah': dict(skin=(.86, .66, .56), shirt=(.60, .22, .38), trouser=(.24, .24, .32), hair=(.72, .42, .20), seed=11, belly=.16, style='perm', height=.95),
 'gary': dict(skin=(.70, .45, .33), shirt=(.75, .20, .14), trouser=(.80, .68, .22), hair=(.28, .17, .09), seed=21, belly=.1, style='mullet', height=1.12, head=(.34, .31, .41), stache=True),
 'pam': dict(skin=(.52, .35, .26), shirt=(.24, .42, .44), trouser=(.18, .17, .2), hair=(.10, .08, .08), seed=31, belly=.12, style='bob', height=.88, head=(.40, .31, .34), W=.25),
 'keith': dict(skin=(.84, .70, .66), shirt=(.42, .46, .56), trouser=(.36, .30, .24), hair=(.78, .72, .60), seed=41, belly=.22, style='tufts', height=1.0, head=(.38, .33, .36), hat='bucket'),
 'brian': dict(skin=(.74, .52, .38), shirt=(.80, .74, .58), trouser=(.34, .22, .14), hair=(.14, .09, .06), seed=61, belly=.2, style='tufts', height=1.02, head=(.35, .31, .35), brian=True),
 'player': dict(skin=(.78, .57, .46), shirt=(.75, .48, .16), trouser=(.2, .26, .4), hair=(.22, .15, .1), seed=51, belly=.08, style='tufts', height=1.0, head=(.33, .29, .35), W=.215),
}
if __name__ == '__main__':
    for n in (sys.argv[1:] or ALL): person(n, **ALL[n])
