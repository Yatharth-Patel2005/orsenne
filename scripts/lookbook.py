"""Run blender -b -t 6 -P scripts/lookbook.py -- serein 1024 after npm run models."""
import sys, bpy, mathutils, math
item,size=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=28
sc.cycles.max_bounces=3
sc.cycles.use_denoising=False
sc.render.resolution_x=sc.render.resolution_y=int(size)
sc.render.film_transparent=True
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.filepath='/tmp/orsenne/'+item+'.png'
sc.world=bpy.data.worlds.new("Studio")
sc.world.color=(.17,.18,.21)
sc.world.use_nodes=True
world=sc.world.node_tree
env=world.nodes.new("ShaderNodeTexEnvironment")
env.image=bpy.data.images.load(bpy.path.abspath("public/textiles/studio.exr"))
world.links.new(env.outputs[0],world.nodes.get("Background").inputs[0])
world.nodes.get("Background").inputs[1].default_value=.41
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
bpy.ops.import_scene.gltf(filepath='/tmp/orsenne/'+item+'.glb')
# Microscale texture for the loading and shopping-bag renders.
for mat in bpy.data.materials:
    if not mat.name.endswith("_shell") or not mat.use_nodes: continue
    tree=mat.node_tree
    bsdf=next((n for n in tree.nodes if n.type=="BSDF_PRINCIPLED"),None)
    if not bsdf: continue
    if item=="marin":
        xyz=tree.nodes.new("ShaderNodeSeparateXYZ")
        tree.links.new(tree.nodes.new("ShaderNodeNewGeometry").outputs["Position"],xyz.inputs[0])
        signal=xyz.outputs["Z"]
        for op,k in [("MULTIPLY",-256),("ADD",512),("MODULO",26),("LESS_THAN",7)]:
            node=tree.nodes.new("ShaderNodeMath")
            node.operation=op
            tree.links.new(signal,node.inputs[0])
            node.inputs[1].default_value=k
            signal=node.outputs[0]
        pigment=tree.nodes.new("ShaderNodeMixRGB")
        pigment.blend_type="MULTIPLY"
        pigment.inputs[2].default_value=(.021,.026,.06,1)
        target=bsdf.inputs["Base Color"]
        pigment.inputs[1].default_value=target.default_value
        if target.is_linked: tree.links.new(target.links[0].from_socket,pigment.inputs[1])
        tree.links.new(signal,pigment.inputs[0])
        tree.links.new(pigment.outputs[0],target)
    bsdf.inputs["Specular IOR Level"].default_value=.22
    if item not in {"serein","dune"}:
        bsdf.inputs["Sheen Weight"].default_value=.145
    noise=tree.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value=296
    noise.inputs["Detail"].default_value=2
    bump=tree.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value=.34
    bump.inputs["Distance"].default_value=.003
    tree.links.new(noise.outputs["Fac"],bump.inputs["Height"])
    tree.links.new(bump.outputs["Normal"],bsdf.inputs["Normal"])
def aim(o):
    o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
for xyz,power,width in [((-4,-3,6),650,4),((2,2,4),900,3),((4,-3,1),170,3),((-3,1,1),210,2)]:
    bpy.ops.object.light_add(type='AREA',location=xyz)
    light=bpy.context.object
    light.data.energy=power
    light.data.shape='DISK'
    light.data.size=width
    aim(light)
bpy.ops.object.camera_add(location=(.54,-9,.48) if item=="anse" else (1.64,-9,.74))
sc.camera=bpy.context.object
aim(sc.camera)
sc.camera.data.type='ORTHO'
sc.camera.data.ortho_scale=2.72 if item=="cap" else 3.8
bpy.ops.render.render(write_still=True)
