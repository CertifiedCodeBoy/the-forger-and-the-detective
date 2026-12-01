"""Inspect saved camera framing, contact, glyph instances and the macro seam."""
import bpy
import json
import math
from pathlib import Path
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

sc=bpy.context.scene
cam=sc.camera
score_file=Path(__file__).resolve().parents[1]/"presentation/assets/score.js"
score=json.loads(score_file.read_text(encoding="utf-8").split("=",1)[1].strip().rstrip(";"))
assert all(im.packed_file for im in bpy.data.images if im.source=="FILE")
assert all(f.packed_file for f in bpy.data.fonts if f.filepath and f.filepath!="<builtin>")
page=next(o for o in sc.objects if "flutter and settle" in o.name)
cloud=sc.objects["Ink | entire first page"]
def visible_ink():
    return [i.matrix_world.copy() for i in bpy.context.evaluated_depsgraph_get().object_instances
            if i.is_instance and i.object.type=="MESH" and i.parent and i.parent.original==cloud]

for frame in (128,155,168,175,180):
    sc.frame_set(frame)
    ob=page.evaluated_get(bpy.context.evaluated_depsgraph_get())
    lowest=min((ob.matrix_world@v.co).z for v in ob.data.vertices)
    assert lowest>=.01105,(frame,lowest)
    print("Lowest edge",frame,round(lowest,6))
assert abs(lowest-.0111)<.00001
pose=page.matrix_world.copy()
assert abs(cam.rotation_euler.z)<.0001 and abs(page.rotation_euler.z-math.pi/2)<.0001
for frame,landmarks in [(224,[(59.8,72.8),(552.2,88.7)]),(288,[(54,210.6),(298.8,210.6)])]:
    sc.frame_set(frame)
    assert pose==page.matrix_world
    assert abs(cam.rotation_euler.z-math.pi/2)<.0001
    for x,y in landmarks:
        pos=page.matrix_world@Vector((x/306-1,(396-y)/306,0))
        projected=world_to_camera_view(sc,cam,pos)
        assert 0<projected.x<1 and 0<projected.y<1,(frame,projected)
sc.frame_set(300)
origins=visible_ink()
assert len(origins)==len(score["ink"]), (len(origins),len(score["ink"]))
assert page.hide_viewport and not cloud.hide_viewport
for transform,g in zip(origins,score["ink"]):
    expected=Vector((-(396-g["y"])/306,g["x"]/306-1,.01248))
    assert (transform.translation-expected).length<.00002
sc.frame_set(336)
near_count=sum(1 for mat in visible_ink() if (lambda p: 0<p.x<1 and 0<p.y<1 and .005<p.z<.3)(world_to_camera_view(sc,cam,mat.translation)))
assert near_count
sc.frame_set(408)
finished=visible_ink()
assert len(finished)==len(origins)
assert all(b.translation.z-a.translation.z>.6 for a,b in zip(origins,finished))
assert all((cam.matrix_world.inverted()@m.translation).z>0 for m in finished)
surround=sc.objects["Page 1 | fiber surround"]
assert len(surround.data.polygons)==8
print(f"{len(finished)} instances released, {near_count} visible near lens at frame 336; final positions all behind the lens.")
print("Scene verified without rendering.")
