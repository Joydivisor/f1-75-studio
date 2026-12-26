"""Blender 4.5 in background mode. Encode the existing viewer frames without audio."""
from pathlib import Path
import bpy

root = Path(__file__).resolve().parent.parent
frames = [root / 'work' / 'reel' / f'{i:04d}.jpg' for i in range(510)]
assert all(frame.is_file() and frame.stat().st_size > 10000 for frame in frames)
scene = bpy.context.scene
scene.frame_start, scene.frame_end = 1, len(frames)
scene.view_settings.view_transform = 'Standard'
scene.sequencer_colorspace_settings.name = 'sRGB'
r = scene.render
r.fps, r.fps_base = 30, 1
r.resolution_x, r.resolution_y, r.resolution_percentage = 1440, 900, 100
r.use_sequencer = True
r.use_compositing = False
editor = scene.sequence_editor_create()
st = editor.strips.new_image('F1-75', str(frames[0]), 1, 1)
for frame in frames[1:]:
    st.elements.append(frame.name)
st.frame_final_duration = len(frames)
r.image_settings.file_format = 'FFMPEG'
r.ffmpeg.format, r.ffmpeg.codec = 'MPEG4', 'H264'
r.ffmpeg.constant_rate_factor = 'PERC_LOSSLESS'
r.ffmpeg.ffmpeg_preset = 'GOOD'
r.ffmpeg.audio_codec = 'NONE'
r.filepath = str(root / 'preview' / 'studio' / 'wind-tunnel.mp4')
r.use_file_extension = True
bpy.ops.render.render(animation=True)
assert Path(r.filepath).stat().st_size > 10000
print('Viewer demo', r.filepath, len(frames) / r.fps)
