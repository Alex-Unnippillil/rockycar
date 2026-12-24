"""Build the bridge markers, nitro gauge and hub trim. Run with Blender 4.3."""
import bpy
import bmesh
import math
import sys
import json
from pathlib import Path
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
palette={3:('Powder coat',(.024,.032,.044)),5:('Smoked glass',(.014,.018,.022)),
         6:('Brush',(.32,.35,.39)),7:('Machined',(.68,.69,.74)),8:('Graphite',(.092,.12,.14)),
         11:('White',(.93,.94,.88)),15:('Forged',(.18,.21,.23)),24:('Vermilion',(.8,.027,.009)),
         17:('Burnished steel',(.24,.238,.25)),4:('Titanium',(.584,.624,.692)),
         20:('Zinc',(.31,.34,.36)),21:('Retroreflective amber',(1,.57,.008)),
         22:('Road black',(.017,.02,.022)),23:('Galvanized edge',(.72,.74,.77))}
for i in range(81,92):
    palette[i]=('Gauge '+str(i-80),(.039,.84,.76) if i!=91 else (.97,.97,.97))
paints={}
for tag,(name,color) in palette.items():
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=(*color,1)
    mat.metallic=.83 if tag in (4,6,7,8,15,17,20,23) else .03
    mat.roughness=.24 if tag!=3 else .63
    paints[tag]=mat
parts={}
def begin(key,title,offset):
    global group,shift,target
    group=bpy.data.collections.new(title)
    scene.collection.children.link(group)
    shift=Vector(offset)
    target=parts[key]={'v':[],'i':[]}
def emit(name,bm,tag,bevel=0):
    if bevel:
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bevel,segments=2,affect='EDGES')
    bm.normal_update()
    mesh=bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj=bpy.data.objects.new(name,mesh)
    group.objects.link(obj)
    obj.location=shift
    mesh.materials.append(paints[tag])
    mesh.calc_loop_triangles()
    # Preserve hard edges. Positions in 0.1 mm and y-up coordinates.
    slots={}
    for tri in mesh.loop_triangles:
        for k in tri.vertices:
            key=(k,tri.polygon_index)
            if key not in slots:
                slots[key]=len(target['v'])//4
                x,y,z=mesh.vertices[k].co
                target['v'] += [round(10000*q) for q in (x,z,-y)]+[tag]
            target['i'].append(slots[key])
def box(name,pos,dims,tag,bevel=0):
    bm=bmesh.new()
    bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:
        v.co=Vector(pos)+Vector([c*w for c,w in zip(v.co,dims)])
    emit(name,bm,tag,bevel)
def panel(name,xy,y,tag):
    bm=bmesh.new()
    bm.faces.new([bm.verts.new((x,y,z)) for x,z in xy])
    emit(name,bm,tag)
def band(name,profile,tag,n=28):
    bm=bmesh.new()
    rings=[[bm.verts.new((x,r*math.cos(i*math.tau/n),r*math.sin(i*math.tau/n)))
            for i in range(n)] for x,r in profile]
    for a,b in zip(rings,rings[1:]):
        for i in range(n):
            bm.faces.new((a[i-1],a[i],b[i],b[i-1]))
    emit(name,bm,tag)
begin('marker','01 | Bridge edge hazard board',(0,0,0))
box('Hat channel',(0,.042,.89),(.081,.058,2.39),20,.006)
box('Rolled back plate',(0,0,1.668),(.335,.042,.996),23,.009)
box('Black enamel field',(0,-.023,1.668),(.317,.012,.974),22)
for i in range(3):
    z=1.19+.304*i
    panel('Reflector stripe '+str(i+1),[(-.146,z),(.146,z+.174),(.146,z+.325),(-.146,z+.151)],-.030,21)
for z in (1.218,2.112):
    box('Bolt',(0,-.031,z),(.022,.008,.022),23)
    box('Strap',(0,.073,z),(.259,.009,.045),20)
begin('gauge','02 | Dashboard boost meter',(.44,0,.86))
for x in [-.056,.056]:
    box('Instrument bracket',(x,0,-.047),(.013,.028,.084),8,.002)
    box('Bracket inlay',(x,-.014,-.036),(.005,.002,.037),3)
box('Rubber footing',(0,0,-.006),(.154,.056,.026),3,.004)
box('Brushed shell',(0,0,.013),(.168,.054,.031),6,.004)
box('Hood',(0,-.007,.014),(.163,.048,.026),3,.003)
box('Smoked strip',(0,-.032,.014),(.154,.004,.019),5,.001)
for i in range(10):
    box('Light pipe %02d'%(i+1),(-.051+.013*i,-.035,.014),(.010,.002,.010),81+i)
panel('Charge symbol',[(-.070,.021),(-.063,.021),(-.066,.015),(-.062,.015),
                       (-.071,.006),(-.068,.013),(-.072,.013)],-.035,91)
for x in [-.078,.078]:
    box('Recessed screw',(x,-.032,.014),(.004,.002,.004),7)
begin('ring','03 | Raven hub retainer',(-.47,0,.86))
band('Axle collar',[(.134,.032),(.138,.032),(.139,.030),(.139,.027),(.138,.026)],15)
band('Polished bevel',[(.138,.0322),(.1393,.0308)],5)
band('Safety ring',[(.139,.0297),(.1397,.0291),(.1397,.0278)],24)
for i in range(6):
    a=i*math.tau/6
    box('Witness mark',(.14,.0287*math.cos(a),.0287*math.sin(a)),(.001,.0024,.0024),11)
# A 260 mm reference bead seat. The runtime scales the radial axis to
# each forging and seats the rear flange inside its existing wheel lip.
begin('bead','04 | Two-piece rim and fasteners',(-.47,0,1.30))
band('Rolled outer step',[(-.006,.262),(.0008,.262),(.002,.261)],17,72)
band('Turned chamfer',[(.002,.261),(.003,.2595)],5,72)
band('Inset flange',[(.003,.2595),(.003,.249),(.001,.247),(-.012,.247)],15,72)
for i in range(12):
    a=(i+.5)*math.tau/12
    y,z=.254*math.cos(a),.254*math.sin(a)
    bm=bmesh.new()
    bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=6,
        radius1=.0044,radius2=.0037,depth=.0036)
    for v in bm.verts:
        p=v.co.copy()
        v.co=Vector((.004+p.z,y+p.x,z+p.y))
    emit('Tapered titanium hex',bm,4)
for obj in scene.objects:
    obj.select_set(False)
scene.render.fps=60
folder=ROOT/'src/world/canada'
for key,data in parts.items():
    assert max(data['i'])<len(data['v'])//4 and len(data['i'])%3==0
    print(key,len(data['v'])//4,'vertices',len(data['i'])//3,'triangles')
    dest=folder/('pass-'+key+'.json')
    encoded=json.dumps(data,separators=(',',':'))+'\n'
    if '--check' in sys.argv:
        assert dest.read_text()==encoded,str(dest)
    else:
        dest.write_text(encoded)
if '--check' not in sys.argv:
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/PassHardware.blend'),compress=True)
