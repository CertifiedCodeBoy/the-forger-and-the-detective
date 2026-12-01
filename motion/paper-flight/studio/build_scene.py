"""Run only in a NEW background Blender process with --factory-startup."""
import bpy
import bmesh
import json
import math
import os
import sys
import numpy as np
from pathlib import Path
from mathutils import Vector

if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("Build requires a fresh, unsaved background session.")
root = Path(__file__).resolve().parents[1]
assets = root / "presentation" / "assets"
data = json.loads((assets/"score.js").read_text(encoding="utf8").split("=",1)[1].strip().rstrip(";"))
target = Path(sys.argv[sys.argv.index("--")+1]).resolve() if "--" in sys.argv else root/"Paper Flight.blend"
if target.exists():
    raise FileExistsError(f"Choose a fresh output path to preserve edits: {target}")

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.name = "DexWM | Paper Flight"
sc.frame_start, sc.frame_end, sc.render.fps = 1, data["end"], data["fps"]
sc.render.engine = "CYCLES"
sc.cycles.samples = 24
sc.cycles.use_denoising = True
sc.cycles.device = "CPU"
sc.render.resolution_x, sc.render.resolution_y = 1920,1080
sc.render.resolution_percentage = 100
sc.render.filepath = "//frames/paper-"
sc.view_settings.view_transform = "Standard"
sc.world = bpy.data.worlds.new("White studio")
sc.world.use_nodes = True
sc.world.node_tree.nodes["Background"].inputs[0].default_value = (1,1,1,1)
sc.world.node_tree.nodes["Background"].inputs[1].default_value = .53
sc.render.film_transparent = False


def collection(name):
    c = bpy.data.collections.new(name)
    sc.collection.children.link(c)
    return c


stage = collection("01 · White studio")
sheet_group = collection("02 · Printed sheet")
ink_group = collection("03 · Lifted ink | PDF outlines")
titles = collection("04 · Opening typography")


def obj(name, block, group):
    ob = bpy.data.objects.new(name,block)
    group.objects.link(ob)
    return ob


def surface(name, rgb=(1,1,1), image=None):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb,1)
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*rgb,1)
    bsdf.inputs["Roughness"].default_value = .92
    if image:
        tex = tree.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(str(assets/image),check_existing=True)
        tex.image.pack()
        tex.location = (-550,240)
        tex.extension = "EXTEND"
        tree.links.new(tex.outputs["Color"],bsdf.inputs["Base Color"])
        tree.nodes.active = tex
    return mat


def grid(name, width, height, nx, ny, mat, group):
    verts = [((i/nx-.5)*width,(j/ny-.5)*height,0)
             for j in range(ny+1) for i in range(nx+1)]
    faces = []
    for j in range(ny):
        for i in range(nx):
            k = j*(nx+1)+i
            faces.append((k,k+1,k+nx+2,k+nx+1))
    m = bpy.data.meshes.new(name)
    m.from_pydata(verts,[],faces)
    m.update()
    uv = m.uv_layers.new(name="Printed page")
    for loop in m.loops:
        x,y,z = verts[loop.vertex_index]
        uv.data[loop.index].uv = (x/width+.5,y/height+.5)
    ob = obj(name,m,group)
    m.materials.append(mat)
    return ob


def at_key(o, prop, frame, value):
    setattr(o,prop,value)
    o.keyframe_insert(data_path=prop,frame=frame,group=o.name[:55])


def visible_after(o, frame):
    for prop in ("hide_viewport","hide_render"):
        at_key(o,prop,frame-1,True)
        at_key(o,prop,frame,False)


def samples(rows, frame, log_column=None):
    """Shape-preserving cubic Hermite, shared with the browser player."""
    idx = next((i for i in range(len(rows)-1) if rows[i+1][0]>=frame),len(rows)-2)
    lo,hi = rows[idx:idx+2]
    span = hi[0]-lo[0]
    t = max(0,min(1,(frame-lo[0])/span))
    result = []
    for j in range(1,len(lo)):
        def val(i):
            n = rows[i][j]
            return math.log(n) if j==log_column else n
        def tangent(i):
            if i==0 or i==len(rows)-1:
                return 0
            l = (val(i)-val(i-1))/(rows[i][0]-rows[i-1][0])
            r = (val(i+1)-val(i))/(rows[i+1][0]-rows[i][0])
            return 2*l*r/(l+r) if l*r>0 else 0
        v = (2*t**3-3*t*t+1)*val(idx)+(t**3-2*t*t+t)*span*tangent(idx)
        v += (-2*t**3+3*t*t)*val(idx+1)+(t**3-t*t)*span*tangent(idx+1)
        result.append(math.exp(v) if j==log_column else v)
    return result


white = surface("Sweep | matte white",(.91,.91,.91))
floor = grid("White cyclorama",200,200,1,1,white,stage)
floor.location.z = .01107
camera = obj("Camera | paper study",bpy.data.cameras.new("40 mm lens"),stage)
sc.camera = camera
camera.data.lens = 45
camera.data.sensor_width = 36
camera.data.sensor_fit = "HORIZONTAL"
camera.data.clip_start = .00012
camera.data.clip_end = 40
for frame in range(1,425):
    x,y,z,dist,degrees = samples(data["camera"],frame,4)
    t = math.radians(degrees)
    yaw = math.radians(samples(data["cameraTurn"],frame)[0])
    cy = y-dist*math.sin(t)
    at_key(camera,"location",frame,(x*math.cos(yaw)-cy*math.sin(yaw),x*math.sin(yaw)+cy*math.cos(yaw),z+dist*math.cos(t)))
    at_key(camera,"rotation_euler",frame,(t,0,yaw))
    at_key(camera.data,"clip_start",frame,max(.00025,min(.035,dist*.04)))

def softbox(name, location, energy, size):
    light = bpy.data.lights.new(name,"AREA")
    light.energy,light.shape,light.size = energy,"DISK",size
    ob = obj(name,light,stage)
    ob.location = location
    ob.rotation_euler = (-Vector(location)).to_track_quat("-Z","Y").to_euler()


softbox("Key | left overhead",(-3,2.5,6),255,4.0)
softbox("Fill | front right",(3,-2,4.8),100,5)
page_height = 2*data["height"]/data["width"]
page_mat = surface("Front | original first page",image="page.png")
lift_mat = surface("Front | released ink",image="lifted.png")
page = grid("Page 1 | flutter and settle",2,page_height,38,48,page_mat,sheet_group)
for face in page.data.polygons:
    face.use_smooth = True
page.shape_key_add(name="Flat sheet")
bends = [page.shape_key_add(name=n) for n in ("Sailing curl","Twisting edge")]
for bend in bends:
    bend.slider_min,bend.slider_max = -1,1
for i,vert in enumerate(page.data.vertices):
    x,y,z = vert.co
    v = y/(page_height/2)
    bends[0].data[i].co.z = .85*x*x + .42*math.sin(2.6*v+.75*x)
    bends[1].data[i].co.z = x*v+.45*math.sin(3.3*x-1.6*v)
for f in range(1,181):
    x,y,z,rx,ry,rz,a,b = samples(data["sheet"],f)
    at_key(page,"location",f,(x,y,z))
    at_key(page,"rotation_euler",f,tuple(map(math.radians,(rx,ry,rz))))
    for bend,value in zip(bends,(a,b)):
        at_key(bend,"value",f,value)
edge = page.modifiers.new("Paper edge | 0.10 mm at US Letter scale","SOLIDIFY")
edge.thickness = .0009
edge.offset = -1
edge_mat = surface("Reverse | blank stock",(.96,.96,.95))
page.data.materials.append(edge_mat)
edge.material_offset = edge.material_offset_rim = 1
released = grid("Page 1 | fiber surround",2,page_height,3,3,lift_mat,sheet_group)
# The insert and the surrounding sheet meet edge-to-edge. Their faces
# have disjoint interiors at every camera distance.
center_x,center_y = data["target"]  # dive point, computed from the PDF by prepare.py
xs = (-1,center_x-.0075,center_x+.0075,1)
ys = (-page_height/2,center_y-.0075,center_y+.0075,page_height/2)
for i,v in enumerate(released.data.vertices):
    v.co=(xs[i%4],ys[i//4],0)
bm=bmesh.new()
bm.from_mesh(released.data)
bm.faces.ensure_lookup_table()
bmesh.ops.delete(bm,geom=[bm.faces[4]],context="FACES_ONLY")
bm.to_mesh(released.data)
bm.free()
for loop in released.data.loops:
    x,y,_=released.data.vertices[loop.vertex_index].co
    released.data.uv_layers.active.data[loop.index].uv=(x/2+.5,y/page_height+.5)
released.rotation_euler.z=math.pi/2
released.location.z = .012
visible_after(released,300)
for prop in ("hide_render","hide_viewport"):
    at_key(page,prop,299,False)
    at_key(page,prop,300,True)

black = surface("Carbon ink",(.014,.015,.016))
library=bpy.data.collections.new("Letter outlines | instance library")
glyph_index={}
ink_colors={"#000000":black}
for i,(key,d) in enumerate(sorted(data["outlines"].items())):
    curve = bpy.data.curves.new(key,"CURVE")
    curve.dimensions,curve.fill_mode = "2D","BOTH"
    curve.extrude = .0007
    for ring in d["rings"]:
        if len(ring)<3:
            continue
        s = curve.splines.new("POLY")
        s.points.add(len(ring)-1)
        for pt,(x,y) in zip(s.points,ring):
            pt.co = (x,y,0,1)
        s.use_cyclic_u = True
    color=d["color"]
    if color not in ink_colors:
        rgb=tuple((int(color[j:j+2],16)/255)**2.2 for j in (1,3,5))
        ink_colors[color]=surface("PDF ink "+color,rgb)
    curve.materials.append(ink_colors[color])
    obj(f"{i:04} {key}",curve,library)
    glyph_index[key]=i

# One animated point mesh instances the reusable PDF outlines. Each vertex
# keeps its own timing and flight path without thousands of animation objects.
letters=data["ink"]
def values(field):
    return np.array([g[field] for g in letters],dtype=np.float32)
origins=np.column_stack((values("x")/306-1,(396-values("y"))/306,np.full(len(letters),.01248))).astype("f")
delta=np.column_stack(((origins[:,0]-center_x)*.36+values("drift"),(origins[:,1]-center_y)*.34,values("rise")))
starts,ends=values("start"),values("end")
mesh=bpy.data.meshes.new("One origin per printed glyph")
mesh.from_pydata(origins.tolist(),[],[])
cloud=obj("Ink | entire first page",mesh,ink_group)
cloud.rotation_euler.z=math.pi/2
cloud["Glyph count"]=len(letters)
visible_after(cloud,300)
for name,kind,vals in [("outline","INT",[glyph_index[g["key"]] for g in letters]),
                       ("em","FLOAT",values("size")/306),("baseline","FLOAT",values("yaw")),
                       ("twist","FLOAT",values("turn")/values("rise"))]:
    attr=mesh.attributes.new(name,kind,"POINT")
    attr.data.foreach_set("value",vals)
cloud.shape_key_add(name="Printed positions")
keys=mesh.shape_keys
keys.use_relative=False
for f in range(302,int(max(ends))+3,2):
    travel=np.clip((f-starts)/(ends-starts),0,1)**2
    key=cloud.shape_key_add(name=f"Flight {f}")
    key.data.foreach_set("co",(origins+delta*travel[:,None]).astype("f").ravel())
    key.interpolation="KEY_LINEAR"
    at_key(keys,"eval_time",f,key.frame)
at_key(keys,"eval_time",300,0)
ng=bpy.data.node_groups.new("Instance original font outlines","GeometryNodeTree")
for io in ("INPUT","OUTPUT"):
    ng.interface.new_socket(name="Geometry",in_out=io,socket_type="NodeSocketGeometry")
node=ng.nodes.new
link=ng.links.new
source=node("NodeGroupInput")
output=node("NodeGroupOutput")
instances=node("GeometryNodeInstanceOnPoints")
link(source.outputs["Geometry"],instances.inputs["Points"])
info=node("GeometryNodeCollectionInfo")
info.inputs["Collection"].default_value=library
info.inputs["Separate Children"].default_value=True
instances.inputs["Pick Instance"].default_value=True
link(info.outputs["Instances"],instances.inputs["Instance"])
def attribute(name,kind):
    n=node("GeometryNodeInputNamedAttribute")
    n.data_type=kind;n.inputs["Name"].default_value=name
    return n.outputs["Attribute"]
link(attribute("outline","INT"),instances.inputs["Instance Index"])
link(attribute("em","FLOAT"),instances.inputs["Scale"])
def math_node(op,left,right):
    n=node("ShaderNodeMath");n.operation=op
    for input_socket,arg in zip(n.inputs,(left,right)):
        if isinstance(arg,float):input_socket.default_value=arg
        else:link(arg,input_socket)
    return n.outputs[0]
axes=node("ShaderNodeSeparateXYZ")
link(node("GeometryNodeInputPosition").outputs[0],axes.inputs[0])
spin=math_node("MULTIPLY",math_node("SUBTRACT",axes.outputs["Z"],.01248),attribute("twist","FLOAT"))
rotation=node("ShaderNodeCombineXYZ")
link(math_node("MULTIPLY",spin,.63),rotation.inputs[0])
link(spin,rotation.inputs[1])
link(math_node("ADD",attribute("baseline","FLOAT"),math_node("MULTIPLY",spin,.38)),rotation.inputs[2])
link(rotation.outputs[0],instances.inputs["Rotation"])
link(instances.outputs[0],output.inputs["Geometry"])
cloud.modifiers.new("Instanced type","NODES").node_group=ng

macro = grid("Cellulose | macro insert",.015,.015,160,160,surface("Cellulose | interlaced fibers",image="macro.jpg"),sheet_group)
macro.location = (-center_y,center_x,.012)
macro.rotation_euler.z=math.pi/2
macro_tex = macro.data.materials[0].node_tree.nodes.active.image
mw,mh = macro_tex.size
pixels = np.empty(mw*mh*4,dtype=np.float32)
macro_tex.pixels.foreach_get(pixels)
heights = pixels.reshape(mh,mw,4)[:,:,0]
for vert in macro.data.vertices:
    u,v = vert.co.x/.015+.5,vert.co.y/.015+.5
    edge_fade = max(0,min(1,min(u,1-u,v,1-v)*12))
    vert.co.z = (float(heights[round(v*(mh-1)),round(u*(mw-1))])-.80)*.00017*edge_fade
for face in macro.data.polygons:
    face.use_smooth = True
visible_after(macro,300)

# Extend the same fine grain across the printed surface as the camera dives.
tree = lift_mat.node_tree
page_node = tree.nodes.active
coords = tree.nodes.new("ShaderNodeTexCoord")
mapping = tree.nodes.new("ShaderNodeVectorMath")
mapping.operation = "MULTIPLY"
mapping.inputs[1].default_value = (2/.0075,page_height/.0075,1)
tree.links.new(coords.outputs["UV"],mapping.inputs[0])
fiber = tree.nodes.new("ShaderNodeTexImage")
fiber.image = bpy.data.images.load(str(assets/"fibers.jpg"),check_existing=True)
fiber.image.pack()
tree.links.new(mapping.outputs[0],fiber.inputs["Vector"])
mix = tree.nodes.new("ShaderNodeMixRGB")
mix.blend_type = "MULTIPLY"
tree.links.new(page_node.outputs["Color"],mix.inputs[1])
tree.links.new(fiber.outputs["Color"],mix.inputs[2])
tree.links.new(mix.outputs[0],tree.nodes["Principled BSDF"].inputs["Base Color"])
for f,amount in [(300,0),(332,0),(380,1)]:
    mix.inputs[0].default_value=amount
    mix.inputs[0].keyframe_insert(data_path="default_value",frame=f)
tree.nodes.active=page_node

# Camera-space editorial titles. Pack the fonts so the editable type travels.
fontdir = Path(os.environ.get("WINDIR","C:/Windows"))/"Fonts"
sans = bpy.data.fonts.load(str(fontdir/"arialbd.ttf"))
serif = bpy.data.fonts.load(str(fontdir/"georgiai.ttf"))
plain = bpy.data.fonts.load(str(fontdir/"arial.ttf"))
def label(name,body,font,size,x,y,start=1):
    cu = bpy.data.curves.new(name,"FONT")
    cu.body,cu.font,cu.size = body,font,size
    cu.materials.append(black)
    ob = obj(name,cu,titles)
    ob.parent = camera
    ob.location = (x,y,-2)
    if start>1:
        visible_after(ob,start)
    for prop in ("hide_render","hide_viewport"):
        at_key(ob,prop,90,False)
        at_key(ob,prop,91,True)
    return ob

label("Subject","CROSS-EMBODIMENT LEARNING",plain,.024,-.718,.285)
label("Question · 1","Can one hand",sans,.112,-.724,.13)
label("Question · 2","learn from",sans,.112,-.724,.028)
label("Question · 3","another?",serif,.122,-.721,-.082)
for i,line in enumerate(("Different joints. A shared geometry.", "Follow the motion of the hand and the object.")):
    # Build each additional word at its measured position on the baseline.
    pos = -.715
    for j,word in enumerate(line.split()):
        ob = label(f"Answer {i+1}.{j+1}",word,plain,.031,pos,-.19-i*.045,44+i*15+j*2)
        bpy.context.view_layer.update()
        pos += max(c[0] for c in ob.bound_box)+.009
for f in (sans,serif,plain):
    f.pack()

for frame,name in [(1,"QUESTION"),(44,"ANSWER"),(91,"RELEASE"),(128,"COUNTERSWING"),
                   (168,"EDGE CONTACT"),(180,"SETTLED | camera turn"),(224,"UPRIGHT TITLE | hold"),
                   (288,"ABSTRACT | hold"),(306,"INK LIFT"),(350,"THROUGH TYPE"),
                   (396,"PAPER FIBERS"),(424,"END | fiber hold")]:
    sc.timeline_markers.new(name,frame=frame)
sc.frame_set(1)
sc.sync_mode = "FRAME_DROP"
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=="VIEW_3D":
            space=area.spaces.active
            space.region_3d.view_perspective="CAMERA"
            space.region_3d.view_camera_zoom=12
            space.overlay.show_overlays=False
            space.shading.type="SOLID"
            space.shading.light="STUDIO"
            space.shading.color_type="TEXTURE"
            space.shading.show_shadows=True
            space.shading.show_specular_highlight=False
            space.shading.show_cavity=False
sc["Review"] = "Play in camera view. Markers index each shot. Scrub frames 224, 288, 350 and 408."
sc["Source"] = "StyleGAN2 | arXiv:1912.04958 | assets/paper.pdf, page 1"
bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
print(f"SAVED {target} | {len(data['ink'])} registered outlines | 424 frames")
