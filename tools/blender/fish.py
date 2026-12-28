"""Everything that comes out of the water. Water animals ONLY.
Fish: head at +X, up +Z. Body bends in a shader for everything behind HEADX, so head/jaw/eyes stay rigid."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *

def fish(name, L=1.0, prof=None, wid=.55, top=(.35, .42, .40), bel=(.80, .78, .68), pat='plain', patc=(.2, .25, .25), seed=1, eye=.07, eyeat=(.33, .8, .45), tail='fork', tailh=.2, dorsal=.09,
         gape=.5, teeth=(9, .05, 'incisor'), wh=0, hammer=0, spikes=0, lure=0, tris=0, gills=0, legs=0, stache=0, name2=None, lipc=(.62, .30, .28), sag=0):
    """prof: [(x along body -.5...5, half height, centre z)] scaled by L"""
    reset(); random.seed(seed); prof = [(x*L, h*L, z*L) for x, h, z in prof]; HX = .20*L; tk, tl, tkind = teeth
    xs = [p[0] for p in prof]
    def at(x):
        for (a, h, c), (b, h2, c2) in zip(prof, prof[1:]):
            if a <= x <= b: t = (x-a)/(b-a); t = t*t*(3-2*t); return h+(h2-h)*t, c+(c2-c)*t
        return (prof[0][1:] if x < xs[0] else prof[-1][1:])
    n = 20; R = 30; rings = []; x0, x1 = xs[0], xs[-1]
    for j in range(R):
        x = x0+(x1-x0)*j/(R-1); h, c = at(x); w = h*wid*(1+.25*math.exp(-((x-HX)/(.12*L))**2)); r = []
        for i in range(n):
            a = TAU*i/n; q = 1+.03*fbm((x*8/L, math.cos(a), math.sin(a)), 1.6, seed); y = math.sin(a)*w*q; z = math.cos(a)*h*q
            if hammer: y *= 1+hammer*math.exp(-((x-.38*L)/(.05*L))**2); z *= 1-.45*math.exp(-((x-.38*L)/(.05*L))**2)*(hammer > 0)
            r.append((x, y, c+z))
        rings.append(r)
    def col(p):
        h, c = at(p.x); k = (p.z-c)/(h+1e-4); m = mix(bel, top, .5+k*.9+.25*fbm(p, 7/L, seed))
        u = p.x/L; v = p.z/L
        if pat == 'stripe': m = mix(m, patc, .75*max(0, math.sin(u*46+v*9+2*nz(p, 4/L)))**2*(k > -.5))
        if pat == 'spot': m = mix(m, patc, .85*(nz(p, 15/L, seed) > .16))
        if pat == 'scale': m = mix(m, patc, .55*(.5+.5*math.sin(u*95+(math.floor(v*48) % 2)*math.pi))*(k > -.6))
        if pat == 'bruise': m = mix(m, patc, max(0, fbm(p, 6/L, seed))*2.0)
        m = mix(m, (.68, .16, .13), .75*math.exp(-((p.x-HX*1.0-.02*L*math.cos(k*1.5))/(.012*L))**2)*(abs(k) < .8))       # raw gill slit
        return tuple(x*(1+.18*nz(p, 60/L)) for x in m)
    body = loft(rings, col=col); parts = [body]; fc = lambda p: mix(tuple(x*.8 for x in top), (.75, .42, .34), .35+.5*math.sin(p.x*110/L+p.z*70/L)*.5)
    hx, cx = at(x0)
    N = 9                                                   # tail, rooted inside the body
    if tail:
        a = [(x0+.03*L, 0, cx+hx*.8*(1-2*i/(N-1))) for i in range(N)]; b = []
        for i in range(N):
            u = 1-2*i/(N-1); d = {'fork': .10+.13*abs(u)**1.3, 'fan': .19-.05*u*u, 'eel': .1*(1-u*u)+.02, 'rag': .10+.09*abs(u)+.05*(i % 2)}[tail]; b.append((x0-d*L*(tailh/.2), .01*L*math.sin(i*2), cx+u*tailh*L*.95))
        parts.append(sheet(a, b, .006*L, col=fc))
    def fin(xa, xb, side, hgt, back=.05, jag=.25):
        P = []; Q = []
        for i in range(N):
            t = i/(N-1); x = xa+(xb-xa)*t; h, c = at(x); P.append((x, 0, c+side*h*.86)); Q.append((x-back*L*(.4+t*0), 0, c+side*(h*.9+hgt*L*(math.sin(math.pi*min(1, t*.8+.12))**.8)*(1-jag*(i % 2)))))
        parts.append(sheet(P, Q, .005*L, col=fc))
    if dorsal: fin(-.28*L, .14*L, 1, dorsal); fin(-.30*L, -.08*L, -1, dorsal*.7)
    for s in (-1, 1):                                       # side fins
        h, c = at(.10*L); w = h*wid*.9
        if legs: 
            for lx in (.1, -.22):
                h, c = at(lx*L); parts.append(tube([(lx*L, s*h*wid*.5, c-h*.4), (lx*L+.02*L, s*(h*wid+.07*L), c-h*.7), (lx*L+.05*L, s*(h*wid+.09*L), c-h-.03*L)], lambda t: (.032-.012*t)*L, n=7, col=top))
                for q in (-1, 0, 1): parts.append(tube([(lx*L+.045*L, s*(h*wid+.09*L), c-h-.028*L), (lx*L+.10*L, s*(h*wid+(.09+q*.035)*L), c-h-.035*L)], .009*L, n=5, col=bel))
        else: parts.append(sheet([(.12*L-i*.008*L, s*w*.8, c-.25*h-i*.005*L) for i in range(6)], [(.10*L-.12*L+.02*L*i*.5-.03*L*(i > 2), s*(w+.10*L-i*.012*L), c-.35*h-.04*L-i*.018*L) for i in range(6)], .004*L, col=fc))
        for g in range(3 if gills else 0): parts.append(tube(curve([(.19*L, s*h*wid*.8, c+(.3+.18*g)*h), (.13*L, s*(h*wid+.07*L), c+(.55+.32*g)*h), (.05*L, s*(h*wid+.12*L), c+(.5+.42*g)*h)], 7), lambda t: .013*L*(1-t*.7), n=6, col=lambda p: mix((.85, .25, .3), (.95, .5, .5), .5+nz(p, 40/L))))
    if spikes:
        rr = random.Random(seed)
        for i in range(spikes):
            x = rr.uniform(-.28, .22)*L; a = rr.uniform(0, TAU); h, c = at(x); d = Vector((-.25, math.sin(a)*wid, math.cos(a))); p = Vector((x, math.sin(a)*h*wid*.95, c+math.cos(a)*h*.95)); parts.append(tube([p, p+d.normalized()*.075*L], lambda t: .011*L*(1-t)+.0008, n=5, col=(.82, .76, .6)))
    if lure:
        h, c = at(.3*L); parts += [tube(curve([(.26*L, 0, c+h*.8), (.30*L, 0, c+h+.17*L), (.46*L, 0, c+h+.2*L), (.55*L, 0, c+h+.10*L)], 12), lambda t: .012*L*(1-t*.6), n=6, col=top)]
    # ---- head: mouth opening, lips, gums, teeth that bulge out ----
    hm, cm = at(x1); mw = max(hm*wid*1.15, .05*L); mz = cm
    parts.append(ball((.05*L, mw*.8, hm*.6), (x1-.025*L, 0, mz-.1*hm), col=(.14, .03, .04), sub=2))
    def arch(z, out, drop=0):
        def path(t):
            a = t*1.25; o = Vector((math.cos(a), math.sin(a), 0)); return Vector((x1-.07*L+math.cos(a)*(.075*L+out), math.sin(a)*mw*1.02, z+drop*t*t)), o, Vector((-math.sin(a), math.cos(a), 0))
        return path
    lp = lambda p: mix(lipc, top, .3+.4*nz(p, 25/L)); ring = [arch(mz+hm*.42, .006*L, -.2*hm)(-1+2*i/14)[0] for i in range(15)]; parts.append(tube(ring, lambda t: .017*L*(.6+.5*math.sin(math.pi*t)), n=7, col=lp))
    parts += denture(arch(mz+hm*.30, .012*L, -.2*hm), tk, mw*2.3/tk, tl*L, True, seed, None if tkind == 'incisor' else tkind, wonk=.16, gumr=.016*L)
    for i in range(wh):
        s = 1 if i % 2 else -1; q = i//2; parts.append(tube(curve([(x1-.03*L, s*mw*.75, mz+.1*hm-q*.02*L), (x1+.03*L, s*(mw+.08*L), mz-.02*L-q*.03*L), (x1-.02*L, s*(mw+.17*L), mz-.09*L-q*.03*L), (x1-.10*L, s*(mw+.21*L), mz-.06*L)], 9), lambda t: .011*L*(1-t*.85), n=6, col=top))
    if stache:
        for s in (-1, 1): parts.append(tube(curve([(x1+.01*L, 0, mz+hm*.55), (x1+.02*L, s*mw*.9, mz+hm*.35), (x1-.04*L, s*mw*1.9, mz-hm*.1), (x1-.02*L, s*mw*2.4, mz+hm*.5)], 10), lambda t: .032*L*(1-t)**.6+.003, n=7, col=lambda p: mix((.75, .73, .7), (.45, .43, .4), .5+nz(p, 60/L))))
    root = empty(name, (0, 0, 0)); b = to_obj(parts, 'body'); 
    # jaw hinges at the back of the mouth
    J = Vector((x1-.15*L, 0, mz-hm*.35)); jp = []
    jr = []
    for j in range(8):
        t = j/7; r = []; xx = -.02*L+.165*L*t; w = mw*1.06*(1-.0*t)*math.sqrt(max(.02, 1-(max(0, t-.45)/.56)**2)); hh = hm*.62*(1-t*.45)
        for i in range(12):
            a = math.pi*i/11; r.append((xx, math.cos(a)*w, -math.sin(a)*hh))
        jr.append(r)
    jaw = loft(jr, closed=False, caps=False, col=lambda p: tuple(x*(1+.15*nz(p, 40/L)) for x in mix(bel, top, .25))); inn = jaw.copy(); inn.v = [Vector((p.x*.985, p.y*.93, p.z*.86+.001)) for p in inn.v]; inn.f = [tuple(reversed(f)) for f in inn.f]; inn.col = (.5, .14, .16); jp = [jaw, inn]
    m = Matrix.Translation(-J); low = [q.xf(m) for q in denture(arch(mz-hm*.40, .016*L, .05*hm), max(5, tk-1), mw*2.2/tk, tl*L*.85, False, seed+3, None if tkind == 'incisor' else tkind, wonk=.2, gumr=.016*L)]
    rl = [arch(mz-hm*.42, .010*L, .05*hm)(-1+2*i/14)[0]-J for i in range(15)]; jp += low+[tube(rl, lambda t: .018*L*(.6+.5*math.sin(math.pi*t)), n=7, col=lp), ball((.085*L, mw*.6, .016*L), (.075*L, 0, -hm*.12), sub=2, col=(.78, .36, .38), mat='teeth')]
    jo = to_obj(jp, 'jaw'); bpy.context.view_layer.update(); bake_ao(b, dist=.12*L, strength=.6, rays=16); bake_ao(jo, dist=.08*L, strength=.5, rays=12); b.parent = root; jo.parent = root; jo.location = J
    ex, ey, ez = eyeat; h, c = at(ex*L); hw = h*wid*(1+hammer*math.exp(-((ex-.38)/.05)**2))
    for s, nn in ((-1, 'eye_R'), (1, 'eye_L')): empty(nn, (ex*L, s*hw*ey, c+h*ez), eye*L, root)
    if lure: empty('lure', (.55*L, 0, at(.3*L)[1]+at(.3*L)[0]+.09*L), .035*L, root)
    empty('headx', (HX, 0, 0), 1, root); empty('tailx', (x0, 0, 0), 1, root); save(name)

COD = [(-.5, .035, 0), (-.36, .05, 0), (-.15, .13, 0), (.08, .17, 0), (.25, .155, 0), (.36, .13, -.01), (.46, .095, -.02)]
FISH = {
 'cod': dict(prof=COD, L=.55, pat='spot', top=(.42, .40, .28), patc=(.28, .24, .15), eyeat=(.33, .85, .5)),
 'mackerel': dict(prof=[(x, h*.72, z) for x, h, z in COD], L=.5, pat='stripe', top=(.16, .36, .42), patc=(.05, .10, .14), bel=(.82, .84, .82), eye=.06, seed=4, teeth=(11, .042, 'incisor'), eyeat=(.33, .9, .5)),
 'puffer': dict(prof=[(-.5, .03, 0), (-.40, .05, 0), (-.28, .2, 0), (-.05, .32, 0), (.15, .30, 0), (.30, .20, 0), (.42, .11, 0)], wid=.95, L=.42, pat='bruise', top=(.62, .50, .22), patc=(.62, .20, .16), spikes=60, tail='fan', tailh=.13, dorsal=.05, eye=.095, eyeat=(.27, .72, .62), teeth=(4, .085, 'incisor'), seed=7),
 'eel': dict(prof=[(-.9, .012, 0), (-.7, .03, 0), (-.3, .052, 0), (.1, .062, 0), (.28, .066, 0), (.38, .058, 0), (.46, .042, 0)], wid=.85, L=.75, pat='spot', top=(.24, .30, .20), patc=(.50, .46, .20), tail='eel', tailh=.05, dorsal=.04, eye=.042, eyeat=(.35, .8, .62), teeth=(9, .036, 'fang'), seed=9),
 'catfish': dict(prof=[(-.5, .035, 0), (-.3, .07, 0), (-.05, .12, -.01), (.15, .135, -.01), (.30, .115, -.01), (.46, .08, -.03)], wid=1.15, L=.68, pat='bruise', top=(.30, .27, .26), patc=(.45, .38, .22), tail='fan', wh=6, eye=.055, eyeat=(.32, .72, .72), teeth=(12, .042, 'incisor'), seed=12),
 'newt': dict(prof=[(-.62, .01, 0), (-.40, .045, 0), (-.15, .085, 0), (.08, .095, 0), (.25, .125, .01), (.36, .12, .01), (.45, .075, 0)], wid=1.2, L=.5, pat='bruise', top=(.88, .60, .58), bel=(.95, .80, .74), patc=(.80, .35, .38), tail='eel', tailh=.10, dorsal=.03, gills=1, legs=1, eye=.05, eyeat=(.32, .82, .62), teeth=(11, .04, 'incisor'), seed=15),
 'flounder': dict(prof=[(-.5, .03, 0), (-.40, .05, 0), (-.18, .22, 0), (.04, .27, 0), (.24, .19, 0), (.36, .12, 0), (.45, .075, 0)], wid=.26, L=.55, pat='spot', top=(.55, .50, .42), patc=(.35, .42, .50), tail='fan', tailh=.14, dorsal=.07, eye=.062, eyeat=(.32, 1.2, .45), teeth=(8, .045, 'incisor'), seed=18),
 'angler': dict(prof=[(-.5, .03, 0), (-.35, .07, 0), (-.1, .21, 0), (.12, .27, 0), (.28, .25, 0), (.40, .20, -.02), (.46, .17, -.03)], wid=.8, L=.5, pat='bruise', top=(.20, .17, .20), bel=(.36, .28, .27), patc=(.36, .22, .2), tail='rag', tailh=.14, dorsal=.06, lure=1, eye=.075, eyeat=(.28, .85, .6), teeth=(9, .13, 'fang'), seed=20),
 'hammerhead': dict(prof=[(-.5, .03, .02), (-.34, .05, .01), (-.1, .10, 0), (.12, .12, 0), (.28, .09, 0), (.38, .085, 0), (.45, .06, -.01)], wid=.95, L=.95, pat='scale', top=(.42, .47, .52), patc=(.32, .37, .42), hammer=1.9, tail='fork', tailh=.24, dorsal=.15, eye=.045, eyeat=(.38, 1.0, .1), teeth=(11, .05, 'canine'), seed=23),
 # bosses
 'bigkevin': dict(prof=[(-.5, .05, 0), (-.36, .08, 0), (-.15, .21, -.03), (.08, .25, -.04), (.25, .22, -.02), (.36, .18, -.02), (.46, .14, -.03)], wid=.75, L=2.6, pat='spot', top=(.46, .42, .24), patc=(.30, .22, .12), eye=.085, eyeat=(.31, .9, .55), teeth=(13, .075, 'incisor'), seed=30, tail='rag'),
 'moistsusan': dict(prof=[(-.62, .02, 0), (-.40, .07, 0), (-.15, .15, -.02), (.08, .17, -.02), (.25, .19, .01), (.36, .17, .01), (.45, .11, 0)], wid=1.2, L=2.8, pat='bruise', top=(.86, .50, .52), bel=(.95, .78, .72), patc=(.62, .22, .32), tail='eel', tailh=.16, dorsal=.05, gills=1, legs=1, eye=.07, eyeat=(.32, .8, .62), teeth=(15, .055, 'incisor'), seed=33, wh=2),
 'dentist': dict(prof=[(-.5, .04, 0), (-.35, .09, 0), (-.1, .25, 0), (.12, .32, 0), (.28, .30, 0), (.40, .25, -.02), (.46, .21, -.03)], wid=.85, L=2.7, pat='bruise', top=(.17, .22, .28), bel=(.38, .34, .36), patc=(.32, .40, .46), tail='rag', tailh=.2, dorsal=.09, lure=1, eye=.08, eyeat=(.27, .88, .62), teeth=(11, .15, 'incisor'), seed=36),
 'grease': dict(prof=[(-1.1, .015, 0), (-.8, .05, 0), (-.3, .09, 0), (.1, .105, 0), (.28, .115, 0), (.38, .10, 0), (.46, .075, 0)], wid=.9, L=2.5, pat='bruise', top=(.42, .32, .10), bel=(.80, .66, .30), patc=(.20, .13, .05), tail='eel', tailh=.09, dorsal=.05, eye=.055, eyeat=(.35, .85, .65), teeth=(13, .06, 'canine'), seed=39),
 'clog': dict(prof=[(-.5, .04, 0), (-.40, .07, 0), (-.28, .24, 0), (-.05, .37, 0), (.15, .35, 0), (.30, .25, 0), (.42, .15, 0)], wid=1.0, L=2.3, pat='bruise', top=(.50, .47, .42), bel=(.72, .66, .54), patc=(.34, .25, .14), spikes=70, tail='rag', tailh=.16, dorsal=.05, eye=.09, eyeat=(.27, .72, .62), teeth=(6, .10, 'incisor'), stache=1, seed=42),
}

def grin(parts, x, z, W, H, n, th, seed, depth=.03, y0=0, lip=(.62, .3, .28), fang=None, facing=1):
    """smile stuck on a creature facing +X"""
    def path(edge, out):
        def f(t):
            y = W*t; return Vector((x+out-depth*t*t, y, z+edge*(1-abs(t)**2.4)**.6*H+.35*H*t*t)), Vector((1, .7*t, 0)).normalized(), Vector((-.7*t, 1, 0)).normalized()
        return f
    parts.append(ball((depth*.8, W*.96, H*.95), (x-depth*.75, 0, z), sub=2, col=(.13, .03, .04)))
    for e in (1, -1): parts.append(tube([path(e, .004)(-1+2*i/16)[0] for i in range(17)], lambda t: H*.17*(.45+.7*math.sin(math.pi*t)), n=6, col=lip))
    parts.extend(denture(lambda t: path(.62, .008)(t*.9), n, W*1.9/n, th, True, seed, fang, wonk=.14, gumr=H*.17)); parts.extend(denture(lambda t: path(-.72, .002)(t*.86), n-1, W*1.85/n, th*.85, False, seed+1, fang, wonk=.16, gumr=H*.17))

def finish(name, skin, extra, eyes, S=1, ao=.15):
    root = empty(name, (0, 0, 0)); b = to_obj([p.at(scale=S) if S != 1 else p for p in skin+extra], 'body'); bake_ao(b, dist=ao*S, strength=.65, rays=16); b.parent = root
    for nn, (p, r) in eyes.items(): empty(nn, Vector(p)*S, r*S, root)
    save(name)
def bumpy(base, spot, seed, s=14):
    return lambda p: tuple(x*(1+.25*nz(p, 40)) for x in mix(base, spot, max(0, fbm(p, s, seed))*2.2))

def octopus(name, S, col, spot, seed, arms=8, squid=False, voxel=.011, tris=3000, R=.30):
    reset(); random.seed(seed); c = bumpy(col, spot, seed); und = tuple(min(1, x*1.25+.12) for x in col); P = []
    P += [ball((.105, .10, .13), (0, 0, .17), col=c), ball((.13, .125, .17) if not squid else (.085, .085, .24), (-.05, 0, .30 if not squid else .36), (0, -.35, 0), col=c), ball((.12, .13, .07), (0, 0, .09), col=c)]
    for i in range(arms):                                    # every arm starts INSIDE the head, then the lot is melted together
        a = TAU*(i+.5)/arms; d = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-d.y, d.x, 0)); w = random.uniform(-1, 1); ln = R*random.uniform(.85, 1.15)
        pts = curve([d*.02+Vector((0, 0, .13)), d*.10+Vector((0, 0, .075)), d*(.10+ln*.35)+s*w*.05+Vector((0, 0, .03)), d*(.10+ln*.7)+s*w*.10+Vector((0, 0, .025)), d*(.10+ln)+s*w*.04+Vector((0, 0, .06)), d*(.06+ln)+s*w*-.02+Vector((0, 0, .09))], 20)
        P.append(tube(pts, lambda t: .046*(1-t)**.75+.011, n=9, col=lambda p: mix(c(p), und, max(0, (.035-p.z)*40))))
    body = fuse(P, voxel, tris, 2, name='o'); E = []
    grin(E, .140, .135, .088, .052, 10, .042, seed, depth=.045, lip=mix(col, (.6, .15, .2), .4))
    for s in (-1, 1): E.append(ball((.045, .042, .042), (.07, s*.085, .235), sub=2, col=tuple(x*.7 for x in col)))
    finish(name, [body], E, {'eye_R': ((.088, -.092, .238), .046), 'eye_L': ((.088, .092, .238), .046)}, S)

def crab(name, S, col, spot, seed, trolley=False, lobster=False):
    reset(); random.seed(seed); c = bumpy(col, spot, seed); P = [ball((.13, .19, .075), (0, 0, .13), col=c), ball((.10, .16, .05), (.03, 0, .11), col=mix(col, (.9, .8, .6), .5))]
    for s in (-1, 1):
        for i in range(4):
            a = (.5+i*.42); d = Vector((math.cos(a)*.9, s*math.sin(a), 0)); P.append(tube([d*.08+Vector((0, 0, .12)), d*.25+Vector((0, 0, .20)), d*.36+Vector((0, 0, .09)), d*.40+Vector((0, 0, .0))], lambda t: .026*(1-t*.75), n=7, col=c))
        P.append(tube([(.05, s*.13, .13), (.15, s*.25, .17), (.26, s*.22, .20)], .032, n=8, col=c))
        big = 1.25 if s > 0 else .95
        P += [ball((.095*big, .06*big, .055*big), (.31, s*.19, .22), (0, 0, -s*.5), col=c), tube(curve([(.36, s*.215, .24), (.44, s*.21, .25), (.49, s*.14, .24)], 6), lambda t: .030*big*(1-t*.8), n=7, col=c), tube(curve([(.35, s*.15, .20), (.42, s*.13, .20), (.47, s*.12, .22)], 6), lambda t: .022*big*(1-t*.8), n=7, col=(.9, .8, .65)), tube([(.09, s*.07, .17), (.12, s*.085, .26)], .017, n=7, col=c)]
    if lobster:
        for i in range(6): P.append(ball((.06, .13-.013*i, .06-.004*i), (-.10-.075*i, 0, .12-.006*i), col=c))
        for q in (-1, 0, 1): P.append(ball((.07, .045, .016), (-.60, q*.07, .085), (0, 0, -q*.5), col=c))
    body = fuse(P, .0105, 3000 if S < 2 else 3600, 1, name='c'); E = []; grin(E, .158, .135, .105, .046, 11, .040, seed, depth=.05, lip=mix(col, (.4, .1, .1), .5))
    if lobster:
        for s in (-1, 1): E.append(tube(curve([(.08, s*.04, .15), (.30, s*.10, .38), (.12, s*.2, .55), (-.12, s*.25, .5)], 12), lambda t: .010*(1-t*.7), n=5, col=c))
    if trolley:
        g = (.62, .63, .64); rust = lambda p: mix(g, (.45, .22, .10), .5+fbm(p, 9)*1.6); q = []
        for z in (.10, .19, .28, .37): 
            k = .20+(z-.1)*.25; pts = [(-.30-k*.5+.12, -k, z), (.10, -k, z), (.10, k, z), (-.30-k*.5+.12, k, z), (-.30-k*.5+.12, -k, z)]; q += [tube([a, b], .006, n=5, col=rust, mat='prop') for a, b in zip(pts, pts[1:])]
        for i in range(9):
            y = -.2+i*.05; q.append(tube([(.10, y, .1), (.10, y*1.3, .37)], .004, n=4, col=rust, mat='prop')); q.append(tube([(-.28, y, .1), (-.31, y*1.3, .37)], .004, n=4, col=rust, mat='prop'))
            x = -.28+i*.047; q += [tube([(x, s*.2, .1), (x, s*.267, .37)], .004, n=4, col=rust, mat='prop') for s in (-1, 1)]
        q += [tube([(-.315, s*.24, .36), (-.36, s*.25, .42)], .008, n=5, col=rust, mat='prop') for s in (-1, 1)]+[cyl(.016, .56, (-.36, 0, .42), (math.pi/2, 0, 0), col=(.75, .14, .12))]+[cyl(.035, .02, (x, s*.2, .035), (math.pi/2, 0, 0), col=(.1, .1, .1)) for x in (-.27, .09) for s in (-1, 1)]
        E += [p.at((-.05, 0, .13), (0, .10, 0)) for p in q]
    finish(name, [body], E, {'eye_R': ((.125, -.088, .275), .036), 'eye_L': ((.125, .088, .275), .036)}, S)

def shrimp():
    reset(); random.seed(5); c = bumpy((.90, .52, .42), (.98, .75, .62), 5, 20); pts = curve([(.16, 0, .16), (.06, 0, .20), (-.08, 0, .19), (-.17, 0, .11), (-.16, 0, .02), (-.09, 0, -.03)], 9); P = [ball((.085, .055, .06), (.13, 0, .165), col=c)]
    for i, p in enumerate(pts): P.append(ball((.040-.0015*i, .056-.004*i, .056-.004*i), p, (0, -.4*i, 0), col=c))
    for s in (-1, 1):
        for i in range(5): P.append(tube([(.12-.045*i, s*.02, .185), (.14-.045*i, s*.05, .07), (.12-.045*i, s*.045, .0)], .0095, n=6, col=c))
        P += [tube(curve([(.17, s*.02, .19), (.34, s*.06, .32), (.22, s*.14, .44), (.05, s*.16, .40)], 12), .0065, n=5, col=c), ball((.05, .022, .009), (-.05, s*.022, -.045), (0, .5, s*.4), col=c)]
    body = fuse(P, .0075, 1700, 1, name='s'); E = []; grin(E, .195, .15, .048, .026, 9, .024, 5, depth=.025)
    E += [ball((.013, .03, .013), (.185, 0, .115), sub=2, col=(.12, .15, .35)), cyl(.013, .10, (.165, 0, .055), (0, .25, 0), n=6, r2=.007, col=(.12, .15, .35))]                         # business tie
    finish('shrimp', [body], E, {'eye_R': ((.165, -.052, .215), .029), 'eye_L': ((.165, .052, .215), .029)}, 1.1)

def clam():
    reset(); random.seed(6); root = empty('clam', (0, 0, 0)); n = 22; R = 9
    def shell(sg):
        rr = []
        for j in range(R):
            t = j/(R-1); r = []
            for i in range(n):
                a = TAU*i/n; k = 1+.05*math.cos(a*9)*(math.cos(a) > -.3); r.append((math.cos(a)*.17*math.sin(t*math.pi/2)*k+.0, math.sin(a)*.20*math.sin(t*math.pi/2)*k, sg*.095*math.cos(t*math.pi/2)))
            rr.append(r)
        o = loft(rr, caps=False, col=lambda p: mix((.55, .48, .40), (.30, .24, .22), .5+.5*math.sin(math.hypot(p.x, p.y)*150)+.3*fbm(p, 12))); q = o.copy(); q.v = [Vector((p.x*.95, p.y*.95, p.z*.8)) for p in q.v]; q.col = (.80, .62, .62)
        (o if sg < 0 else q).f = [tuple(reversed(f)) for f in (o if sg < 0 else q).f]
        return [o, q]
    def path(z, out):
        return lambda t: (Vector((math.cos(t*1.35)*(.155+out), math.sin(t*1.35)*(.185+out), z)), Vector((math.cos(t*1.35), math.sin(t*1.35), 0)), Vector((-math.sin(t*1.35), math.cos(t*1.35), 0)))
    low = shell(-1)+denture(path(.008, 0), 14, .033, .038, False, 6, wonk=.06, gumr=.015)+[ball((.11, .13, .03), (.02, 0, -.01), sub=2, col=(.80, .40, .42), mat='teeth')]
    top = shell(1)+denture(path(-.008, .008), 14, .035, .042, True, 7, wonk=.06, gumr=.015); H = Vector((-.15, 0, 0)); top = [p.at(-H) for p in top]
    a = to_obj([p.at((0, 0, .10)) for p in low], 'body'); b = to_obj(top, 'jaw'); bake_ao(a, dist=.08, rays=12); bake_ao(b, dist=.08, rays=12); a.parent = root; b.parent = root; b.location = H+Vector((0, 0, .10))
    for s, nn in ((-1, 'eye_R'), (1, 'eye_L')): empty(nn, (.20, s*.085, .085), .042, b)
    save('clam')

def grinprop():
    """a mouth you can stick on anything (and I did): faces +X, 1 wide"""
    reset(); E = []; grin(E, 0, 0, .5, .24, 8, .19, 77, depth=.10, lip=(.60, .30, .26)); root = empty('grin', (0, 0, 0)); o = to_obj(E, 'body'); bake_ao(o, dist=.15, rays=14); o.parent = root; save('grin')

OTHER = {'shrimp': shrimp, 'clam': clam, 'grin': grinprop,
 'octopus': lambda: octopus('octopus', 1.0, (.72, .36, .30), (.40, .15, .18), 50), 'squid': lambda: octopus('squid', .95, (.80, .72, .74), (.60, .32, .42), 53, 10, True, R=.24),
 'crab': lambda: crab('crab', .75, (.76, .30, .16), (.42, .14, .10), 56), 'lobster': lambda: crab('lobster', .7, (.80, .13, .08), (.30, .05, .06), 59, lobster=True),
 'crabraham': lambda: crab('crabraham', 4.2, (.55, .28, .18), (.30, .30, .22), 62), 'trolley': lambda: crab('trolley', 3.8, (.62, .38, .44), (.36, .2, .3), 65, trolley=True),
 'auntiekraken': lambda: octopus('auntiekraken', 8.0, (.46, .28, .42), (.70, .35, .32), 68, R=.36, tris=4200, voxel=.009)}
if __name__ == '__main__':
    for n in (sys.argv[1:] or list(FISH)+list(OTHER)): fish(n, **FISH[n]) if n in FISH else OTHER[n]()
