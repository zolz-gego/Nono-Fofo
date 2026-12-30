"""Blender kit for the social videos: app colors, our light, and three kinds of output.

A prop is a script in social/tools/blender/props/ that builds something with this kit.
Run it from the repo root (no window opens):

  B=/Applications/Blender.app/Contents/MacOS/Blender
  "$B" -b --factory-startup --python-exit-code 1 -P social/tools/blender/props/felucca.py -- still out.png
  ... -- clip out.webm     transparent animation (VP9 with alpha)
  ... -- model out.glb     3D model for three.js / Remotion

Units: 1 = about a brother's height. Z is up, the camera looks along +Y, the floor is z = 0.
"""
import math
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector

ROOT = pathlib.Path(__file__).resolve().parents[3]
FPS = 30


def _colors():
    dart = (ROOT / "app/lib/core/theme/app_colors.dart").read_text()
    return {m[1]: m[2] for m in re.finditer(r"static const Color (\w+) = Color\(0x[0-9A-Fa-f]{2}([0-9A-Fa-f]{6})\);", dart)}


COLORS = _colors()


def rgba(name):
    """An AppColors name (or a hex like '#ff7a5c') as the linear color Blender wants."""
    h = name[1:] if name.startswith("#") else COLORS[name]
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (*(lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)), 1)


def start():
    """An empty scene with plain colors (no film look), so AppColors stay AppColors."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "BLENDER_EEVEE"
    s.render.film_transparent = True
    s.render.fps = FPS
    s.view_settings.view_transform = "Standard"
    s.eevee.taa_render_samples = 32
    world = bpy.data.worlds.new("sky")
    s.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background") or world.node_tree.nodes.new("ShaderNodeBackground")
    bg.inputs["Color"].default_value = rgba("skyBottom")
    bg.inputs["Strength"].default_value = 0.55
    return s


def mat(color, rough=0.4, coat=0.5, metal=0.0):
    key = f"{color}-{rough}-{coat}-{metal}"
    if key in bpy.data.materials:
        return bpy.data.materials[key]
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = rgba(color)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    p.inputs["Coat Weight"].default_value = coat
    return m


def add(name, verts, faces, color, parent=None, round=0.03, smooth=True, thick=0, **look):
    """A mesh with soft toy edges. thick = gives a flat sheet (a sail, a flag) some body."""
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return finish(o, color, parent, round, smooth, thick, **look)


def finish(o, color, parent=None, round=0.03, smooth=True, thick=0, **look):
    """Color, soft edges and parent for any object, e.g. one from bpy.ops.mesh.primitive_*."""
    o.data.materials.clear()
    o.data.materials.append(mat(color, **look))
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    if thick:
        o.modifiers.new("thick", "SOLIDIFY").thickness = thick
    if round:
        b = o.modifiers.new("round", "BEVEL")
        b.width, b.segments, b.limit_method = round, 4, "ANGLE"
    o.parent = parent
    return o


def rod(a, b, r, color, parent=None, **look):
    a, b = Vector(a), Vector(b)
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=(b - a).length, location=(a + b) / 2, vertices=24)
    o = bpy.context.object
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = (b - a).to_track_quat("Z", "Y")
    return finish(o, color, parent, round=r * 0.4, **look)


def group(name="prop"):
    o = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(o)
    return o


def stage(width, height, px=1080, turn=0, tilt=8):
    """Camera and lights around a prop standing on the floor. width x height = the box it has to fit in,
    with room for any movement. px = the picture's width."""
    s = bpy.context.scene
    s.render.resolution_x = px
    s.render.resolution_y = int(round(px * height / width / 2) * 2)
    look = Vector((0, 0, height / 2))
    cam = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
    s.collection.objects.link(cam)
    cam.data.angle = math.radians(24)
    dist = max(width, height) / 2 / math.tan(math.radians(12)) * 1.06
    t, up = math.radians(turn), math.radians(tilt)
    cam.location = look + Vector((math.sin(t) * math.cos(up), -math.cos(t) * math.cos(up), math.sin(up))) * dist
    cam.rotation_euler = (look - cam.location).to_track_quat("-Z", "Y").to_euler()
    s.camera = cam
    for name, at, power, color, size in (("key", (-0.9, -1.2, 1.9), 44, "#fff0d2", 0.7), ("fill", (1.4, -1.0, 0.8), 12, "mistBlue", 1.4), ("rim", (0.6, 1.3, 1.6), 30, "#ffffff", 0.8)):
        l = bpy.data.objects.new(name, bpy.data.lights.new(name, "AREA"))
        s.collection.objects.link(l)
        r = max(width, height)
        l.location = look + Vector(at) * r
        l.data.energy = power * r * r
        l.data.size = size * r
        l.data.color = rgba(color)[:3]
        l.rotation_euler = (look - l.location).to_track_quat("-Z", "Y").to_euler()


def loop(o, seconds, pose, step=3):
    """Animate o in a clean loop: pose(o, a) sets it for the angle a (0 to 2 pi)."""
    s = bpy.context.scene
    s.frame_start, s.frame_end = 1, int(seconds * FPS)
    for f in range(1, s.frame_end + 2, step):
        pose(o, (f - 1) / s.frame_end * math.tau)
        for path in ("location", "rotation_euler", "scale"):
            o.keyframe_insert(path, frame=f)


def save():
    """Writes what the command asked for: still <x.png>, clip <x.webm> or model <x.glb>."""
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if len(args) < 2 or args[0] not in ("still", "clip", "model"):
        sys.exit("say what to make: -- still out.png | clip out.webm | model out.glb")
    kind, out = args[0], pathlib.Path(args[1]).resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    s = bpy.context.scene
    if kind == "model":
        bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_apply=True, export_yup=True, export_animations=True, export_cameras=False, export_lights=False)
    else:
        s.render.image_settings.file_format = "PNG"
        s.render.image_settings.color_mode = "RGBA"
        if kind == "still":
            s.render.filepath = str(out)
            bpy.ops.render.render(write_still=True)
        else:
            ffmpeg = shutil.which("ffmpeg") or "/opt/homebrew/bin/ffmpeg"
            with tempfile.TemporaryDirectory() as tmp:
                s.render.filepath = f"{tmp}/f"
                bpy.ops.render.render(animation=True)
                subprocess.run([ffmpeg, "-v", "error", "-y", "-framerate", str(FPS), "-start_number", str(s.frame_start), "-i", f"{tmp}/f%04d.png",
                                "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-crf", "18", "-b:v", "0", "-row-mt", "1", "-cpu-used", "3", "-auto-alt-ref", "0", str(out)], check=True)
    print(f"saved {out}")
