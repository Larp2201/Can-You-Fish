"""Shared Blender helpers: blobs that fuse together, realistic teeth, baked shading."""
import bpy, bmesh, math, random, os
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../models'))
TAU = math.tau

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def lin(c):
    return tuple(((v/12.92) if v <= .04045 else ((v+.055)/1.055)**2.4) for v in c[:3])
def hexc(h):
    return tuple(int(h[i:i+2], 16)/255 for i in (0, 2, 4))
def mix(a, b, t):
    t = max(0, min(1, t)); return tuple(x+(y-x)*t for x, y in zip(a, b))
def nz(p, s=1.0, o=0.0):
    return noise.noise(Vector((p[0]*s+o, p[1]*s+o*1.7, p[2]*s-o)))
def fbm(p, s=1.0, o=0.0):
    return nz(p, s, o)*.6+nz(p, s*2.3, o+9)*.3+nz(p, s*5.1, o+3)*.15

class Part:
    """verts + faces + a colour (tuple or function of position) + material slot"""
    def __init__(s, v, f, col=(1, 1, 1), mat='skin', smooth=True):
        s.v = [Vector(p) for p in v]; s.f = [tuple(q) for q in f]; s.col = col; s.mat = mat; s.smooth = smooth; s.vc = None
    def at(s, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
        if isinstance(scale, (int, float)): scale = (scale,)*3
        from mathutils import Euler
        m = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*scale, 1))
        return s.xf(m)
    def xf(s, m):
        s.v = [m @ p for p in s.v]
        if m.determinant() < 0: s.f = [tuple(reversed(q)) for q in s.f]
        return s
    def warp(s, fn):
        s.v = [Vector(fn(p)) for p in s.v]; return s
    def copy(s):
        q = Part(s.v, s.f, s.col, s.mat, s.smooth); q.vc = s.vc; return q

def from_bm(bm, **k):
    bm.verts.index_update(); p = Part([v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], **k); bm.free(); return p
def ball(r=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), sub=3, **k):
    if isinstance(r, (int, float)): r = (r,)*3
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); return from_bm(bm, **k).at(loc, rot, r)
def box(s=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), bevel=0, jit=0, cuts=0, **k):
    k.setdefault('smooth', False); k.setdefault('mat', 'prop')
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x*s[0], v.co.y*s[1], v.co.z*s[2]))
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=1, affect='EDGES')
    if cuts: bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    if jit:
        for v in bm.verts: v.co += Vector([random.uniform(-jit, jit) for _ in range(3)])
    return from_bm(bm, **k).at(loc, rot)
def cyl(r, h, loc=(0, 0, 0), rot=(0, 0, 0), n=12, r2=None, dent=0, rings=1, **k):
    k.setdefault('mat', 'prop'); r2 = r if r2 is None else r2; v = []; f = []
    for j in range(rings+1):
        t = j/rings
        for i in range(n):
            a = TAU*i/n; q = r+(r2-r)*t; q *= 1+dent*nz((math.cos(a)*2, math.sin(a)*2, t*3*h), 1.3, loc[0])
            v.append((math.cos(a)*q, math.sin(a)*q, (t-.5)*h))
    for j in range(rings):
        for i in range(n): f.append((j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i))
    f.append(tuple(reversed(range(n)))); f.append(tuple(range(rings*n, rings*n+n)))
    return Part(v, f, **k).at(loc, rot)
def tube(pts, rad, n=8, caps=True, **k):
    """swept tube; rad is a number or a function of t (0..1)"""
    pts = [Vector(p) for p in pts]; v = []; f = []; m = len(pts); up = None
    for j, p in enumerate(pts):
        d = (pts[min(j+1, m-1)]-pts[max(j-1, 0)]).normalized()
        if up is None: up = d.orthogonal().normalized()
        up = (up-d*up.dot(d)); up = up.normalized() if up.length > 1e-6 else d.orthogonal().normalized(); s = d.cross(up)
        r = rad(j/(m-1)) if callable(rad) else rad
        for i in range(n):
            a = TAU*i/n; v.append(p+(up*math.cos(a)+s*math.sin(a))*r)
    for j in range(m-1):
        for i in range(n): f.append((j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i))
    if caps: f.append(tuple(reversed(range(n)))); f.append(tuple(range((m-1)*n, m*n)))
    return Part(v, f, **k)
def curve(pts, n):
    """catmull-rom"""
    P = [Vector(p) for p in pts]; P = [P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]; out = []; seg = len(P)-3
    for i in range(n):
        u = i/(n-1)*seg; j = min(int(u), seg-1); t = u-j; a, b, c, d = P[j:j+4]
        out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return out
def loft(rings, closed=True, caps=True, **k):
    n = len(rings[0]); v = [p for r in rings for p in r]; f = []
    for j in range(len(rings)-1):
        for i in range(n if closed else n-1): f.append((j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i))
    if caps and closed: f.append(tuple(reversed(range(n)))); f.append(tuple(range(len(v)-n, len(v))))
    return Part(v, f, **k)
def sheet(a, b, thick=.004, **k):
    """thin double-sided fin between two polylines"""
    n = len(a); a = [Vector(p) for p in a]; b = [Vector(p) for p in b]; v = a+b; f = []
    for i in range(n-1): f.append((i, i+1, n+i+1, n+i))
    p = Part(v, f, **k); q = p.copy(); off = len(v); nrm = (a[1]-a[0]).cross(b[0]-a[0]).normalized()*thick
    p.v += [w+nrm for w in q.v]; p.f += [tuple(off+i for i in reversed(g)) for g in q.f]; return p

def to_obj(parts, name):
    """join parts into one object, colours + materials kept"""
    v = []; f = []; fm = []; sm = []; cols = []; mats = []
    for p in parts:
        o = len(v); v += p.v; f += [tuple(o+i for i in q) for q in p.f]
        if p.mat not in mats: mats.append(p.mat)
        fm += [mats.index(p.mat)]*len(p.f); sm += [p.smooth]*len(p.f)
        cols += p.vc if p.vc else [(p.col(w) if callable(p.col) else p.col) for w in p.v]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    for m in mats: me.materials.append(bpy.data.materials.get(m) or bpy.data.materials.new(m))
    me.polygons.foreach_set('material_index', fm); me.polygons.foreach_set('use_smooth', sm)
    at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, c in enumerate(cols): at.data[i].color = (*lin(c), 1)
    me.color_attributes.active_color = at; me.validate(); me.update(); return ob

def bake_ao(ob, occluders=None, rays=22, dist=.5, strength=.75):
    """soft shadows burned into the vertex colours, so the headset gets them for free"""
    vs = []; fs = []
    for o in (occluders or [ob]):
        k = len(vs); vs += [o.matrix_world @ v.co for v in o.data.vertices]; fs += [tuple(k+i for i in p.vertices) for p in o.data.polygons]
    bvh = BVHTree.FromPolygons(vs, fs); rng = random.Random(1); dirs = []
    while len(dirs) < rays:
        d = Vector([rng.uniform(-1, 1) for _ in range(3)])
        if .1 < d.length < 1: dirs.append(d.normalized())
    at = ob.data.color_attributes['Col']
    for v in ob.data.vertices:
        n = v.normal; hit = 0; o = ob.matrix_world @ v.co+n*dist*.012
        for d in dirs:
            if d.dot(n) < 0: d = -d
            r = bvh.ray_cast(o, d, dist)
            if r[0] is not None: hit += 1-r[3]/dist*.7
        k = 1-strength*hit/rays; c = at.data[v.index].color; at.data[v.index].color = (c[0]*k, c[1]*k*.98, c[2]*k*.97, 1)

def fuse(parts, voxel, tris, smooth=4, cut=None, grain=.08, name='body', cutcol=(.18, .03, .04), mat='skin'):
    """melt overlapping parts into ONE connected skin, low-poly it, take colours from the nearest part"""
    ob = to_obj([p.copy() for p in parts], name)
    def mod(t, **k):
        m = ob.modifiers.new(t, t)
        for a, b in k.items(): setattr(m, a, b)
        return m
    mod('REMESH', mode='VOXEL', voxel_size=voxel); mod('SMOOTH', factor=.5, iterations=smooth)
    co = None
    if cut: co = to_obj([cut], 'cut'); mod('BOOLEAN', operation='DIFFERENCE', object=co, solver='EXACT')
    def count():
        dg = bpy.context.evaluated_depsgraph_get(); dg.update(); e = ob.evaluated_get(dg); m = e.to_mesh(); m.calc_loop_triangles(); n = len(m.loop_triangles); e.to_mesh_clear(); return n
    n = count()
    if n > tris: mod('DECIMATE', ratio=tris/n)
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    trees = [(BVHTree.FromPolygons(p.v, p.f), p.col) for p in parts]; ct = BVHTree.FromPolygons(cut.v, cut.f) if cut else None; vc = []
    for v in me.vertices:
        best = min(((t.find_nearest(v.co)[3], i) for i, (t, _) in enumerate(trees)))
        c = trees[best[1]][1]; c = c(v.co) if callable(c) else c; g = 1+grain*fbm(v.co, 9)*2; c = tuple(x*g for x in c)
        if ct and ct.find_nearest(v.co)[3] < voxel*.12: c = cutcol
        vc.append(c)
    p = Part([v.co.copy() for v in me.vertices], [tuple(q.vertices) for q in me.polygons], mat=mat); p.vc = vc
    bpy.data.objects.remove(ob); 
    if co: bpy.data.objects.remove(co)
    return p

# ---------- teeth. people asked for GOOD teeth. ----------
ENAMEL = (.93, .89, .78)
def tooth(w, h, d, kind='incisor', tint=0):
    """root at z=0, biting edge at z=-h, front faces -Y"""
    rings = []; prof = {'incisor': [(.0, .74, .85), (.25, .9, 1), (.62, 1, .8), (.9, 1, .46), (1, .9, .28)],
        'canine': [(.0, .78, .95), (.3, .95, 1.1), (.62, .85, .95), (.9, .42, .55), (1.06, .12, .2)],
        'molar': [(.0, .82, .9), (.3, 1, 1.05), (.65, 1.04, 1.1), (.92, .95, 1), (.98, .7, .75)],
        'fang': [(.0, 1, 1), (.3, .85, .85), (.6, .58, .58), (.85, .28, .28), (1.05, .05, .05)]}[kind]
    for z, wx, dy in prof:
        r = []
        for i in range(8):
            a = TAU*(i+.5)/8; c, s = math.cos(a), math.sin(a); e = .6
            r.append((math.copysign(abs(c)**e, c)*w*.5*wx, math.copysign(abs(s)**e, s)*d*.5*dy-(.12*d*math.sin(z*2.6)), -z*h))
        rings.append(r)
    def col(p):
        t = -p.z/h if h else 0
        c = mix((.80, .66, .42), ENAMEL, min(1, t*2.2)); c = mix(c, (.86, .88, .9), max(0, t-.8)*1.6); return tuple(x*(1-tint) for x in c)
    p = loft(rings, mat='teeth', col=col); p.f = [tuple(reversed(q)) for q in p.f]; p.vc = [col(v) for v in p.v]; return p
def denture(path, count, w, h, upper=True, seed=0, kinds=None, wonk=.12, gum=(.72, .30, .32), gumr=None, depth=None):
    """teeth + scalloped gum along path(t in -1..1) -> (point, outward direction, tangent)"""
    rng = random.Random(seed); out = []; sg = 1 if upper else -1; tw = []
    for i in range(count):
        m = abs(i-(count-1)/2); tw.append((1.25 if m < 1 else .95 if m < 2 else 1.0 if m < 3 else 1.1)*(1 if upper else .9))
    tot = sum(tw); acc = 0; gumr = gumr or h*.34
    for i in range(count):
        t = -1+2*(acc+tw[i]/2)/tot; acc += tw[i]; m = abs(i-(count-1)/2)
        kind = kinds or ('incisor' if m < 2 else 'canine' if m < 3 else 'molar'); p, o, tg = path(t)
        ww = w*tw[i]/tot*count*rng.uniform(.96, 1.04); hh = h*(1.12 if m < 1 else .96 if m < 2 else 1.08 if m < 3 else .86)*rng.uniform(1-wonk*.6, 1+wonk*.6)
        q = tooth(ww, hh, depth or ww*.8, kind, tint=rng.uniform(0, .1)+m*.012)
        tg = tg.normalized(); up = Vector((0, 0, sg)); o = (o-tg*o.dot(tg)).normalized(); up = tg.cross(-o) if tg.cross(-o).z*sg > 0 else -tg.cross(-o)
        rot = Matrix((tg, -o, up)).transposed().to_4x4()
        q.xf(Matrix.Translation(p) @ rot @ Matrix.Rotation(rng.uniform(-wonk, wonk), 4, 'Y') @ Matrix.Rotation(rng.uniform(-wonk, wonk), 4, 'X')); out.append(q)
    N = count*4+1; pts = []; 
    for j in range(N):
        t = -1+2*j/(N-1); p, o, tg = path(t); pts.append(p+Vector((0, 0, sg*gumr*.55))-o*gumr*.35)
    g = tube(pts, lambda t: gumr*(1+.2*math.cos(t*count*TAU+math.pi)), n=8, col=lambda p: mix(gum, (.85, .5, .5), .5+fbm(p, 40)), mat='teeth'); out.append(g); return out

def empty(name, loc, scale=1, parent=None):
    e = bpy.data.objects.new(name, None); e.location = loc; e.scale = (scale,)*3; bpy.context.collection.objects.link(e); e.parent = parent; return e
def save(name):
    os.makedirs(OUT, exist_ok=True); p = os.path.join(OUT, name+'.glb')
    bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_yup=True, export_texcoords=False, export_apply=False)
    n = 0
    for o in bpy.data.objects:
        if o.type == 'MESH': o.data.calc_loop_triangles(); n += len(o.data.loop_triangles)
    print(f'MODEL {name}: {n} tris, {os.path.getsize(p)//1024} KB')
