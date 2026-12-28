"""contact sheet of models: shot.py out.png name..."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
def main(out, names, dist=None, side=(.55, -1, .28), zoom=1, up=.42):
    reset(); x = 0; W = 0; items = []
    mm = {}
    for n in names:
        before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{OUT}/{n}.glb'); new = [o for o in bpy.data.objects if o not in before]; bpy.context.view_layer.update()
        pts = [o.matrix_world @ Vector(c) for o in new if o.type == 'MESH' for c in o.bound_box]; lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)])
        for o in new:
            if o.type == 'EMPTY' and o.name.startswith('eye'):
                m = o.matrix_world; r = m.to_scale().x; d = Vector((side[0], side[1], .1)).normalized()
                for rr, off, c in ((r, 0, (.95, .94, .9)), (r*.2, r*.84, (.01, .01, .01))):
                    e = to_obj([ball(rr, m.translation+d*off, sub=3, col=c, mat='teeth')], 'e'); items.append((e, len(names)))
                    e['g'] = n; new.append(e)
        s = 1/max(hi-lo); mid = (lo+hi)/2; g = empty('g', (0, 0, 0))
        for o in new:
            if o.parent is None: o.parent = g
        g.scale = (s,)*3; g.location = (x-mid.x*s, -mid.y*s, -lo.z*s); x += 1.12
    for m in bpy.data.materials:
        m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Color'; d = nt.nodes.new('ShaderNodeBsdfPrincipled'); u = nt.nodes.new('ShaderNodeOutputMaterial')
        d.inputs['Roughness'].default_value = .2 if m.name.startswith('teeth') else .7; nt.links.new(a.outputs[0], d.inputs['Base Color']); nt.links.new(d.outputs[0], u.inputs[0])
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.data.color_attributes: o.data.color_attributes[0].name = 'Color'
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(c); cx = (x-1.12)/2; c.data.type = 'ORTHO'; c.data.ortho_scale = max(x+.1, 1.3)*zoom; d = Vector(side).normalized(); c.location = Vector((cx, 0, up))+d*9; c.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = 3.2; l.rotation_euler = (.75, .2, .5); bpy.context.collection.objects.link(l)
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .55, .62, 1)
    s = bpy.context.scene; s.camera = c; s.render.engine = 'CYCLES'; s.cycles.samples = 14; s.cycles.device = 'CPU'; s.render.resolution_x = 1500; s.render.resolution_y = int(os.environ.get("H", 700)); s.view_settings.view_transform = 'Standard'; s.render.filepath = out; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    side = (.55, -1, .28)
    a = sys.argv[1:]
    if a[1].startswith('side='): side = tuple(map(float, a.pop(1)[5:].split(',')))
    main(os.path.abspath(a[0]), a[1:], side=side, zoom=float(os.environ.get('ZOOM', 1)), up=float(os.environ.get('UP', .42)))
